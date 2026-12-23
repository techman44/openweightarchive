import {requestRate,canCompare,status,quality,sameModel,directory} from '../lib/explorer.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { getPlatformProxy, unstable_splitSqlQuery } from 'wrangler';
import {
  benchlabIntake, createIntake, getPublished, listPublished, reviewedRecord,
  type BenchlabRecord,
} from '../lib/server/benchlab.ts';

const base = 'https://example.com/api/benchlab/';
const hash = '1'.repeat(64);
const schema = 'owa.submit.v1';
const opts = { configPath: 'wrangler.jsonc', persist: false as const, remoteBindings: false, envFiles: [] };

function sample(): BenchlabRecord {
  const totals = { prompt_tokens: 100, completion_tokens: 40, cached_tokens: 25, reasoning_tokens: 20, cache_write_tokens: null, tool_count: 3 };
  return {
    schema: 'openweight-archives/v1', publisher: 'Example Lab',
    benchmark: {
      id: 'swe_bench_pro', name: 'SWE-bench Pro V2', harness: 'Scale · mini-SWE-agent',
      version: 'V2 · 66f92766', metric: 'Resolved',
    },
    model: {
      name: 'Example/Model-32B', source: 'reviewed', quantization: 'Q4_K_M',
      hf_repo: 'Example/Model-32B', hf_revision: 'a'.repeat(40),
      hardware: 'Example GPU', engine: 'vLLM', gpu_count: 1,
    },
    judge: null,
    protocol: {
      scope: 'full', trials: 1, gbench_revision: null, group_size: 8,
      agent_concurrency: 2, overlap_groups: false, prefetch_images: false,
      settings: {
        temperature: 1, top_p: 0.95, max_tokens: 65536, seed: null, context_limit: 262144,
        thinking: 'default', effort: 'default', judge_max_tokens: null,
      },
    },
    result: {
      status: 'cancelled', expected: 642, recorded: 3, graded: 3, passed: 2, coverage: 3 / 642,
      score: null, unit: 'fraction', partial_proportion: 2 / 3,
    },
    performance: {
      calls: 4, failed: 0, truncated: 0, average_ttft_ms: 27, average_visible_ms: 30, average_thinking_ms: null,
      average_elapsed_ms: 211, average_tpot_ms: 20, average_tokens_s: 50, cache_ratio: 0.25,
      totals, reported_totals: { ...totals },
      coverage: {
        prompt_tokens: 4, completion_tokens: 4, cached_tokens: 4, reasoning_tokens: 4, cache_write_tokens: 0,
        tool_count: 4, ttft_ms: 4, visible_ms: 4, thinking_ms: 0, elapsed_ms: 4, tpot_ms: 4, tokens_s: 4,
      },
    },
    comparability: {
      full_score: false, leaderboard_comparable: false,
      flags: ['incomplete', 'incomplete_grades', 'no_final_report'],
    },
    evidence: {
      protocol_sha256: hash, configuration_sha256: hash, result_sha256: null,
      grades_sha256: hash, selection_sha256: hash, report_sha256: null, driver_report_sha256: null,
    },
    record_sha256: '',
  };
}

test('match the model repository and require complete runs on the same problem set and protocol', () => {
  const a={id:hash,published_at:'2026-12-01',record:sample()};
  assert.equal(status(a),'Partial');
  assert.equal(quality(a),'—');
  assert.equal(canCompare([a,{...a,id:'b'}]),false);
  a.record.model.hf_repo='MISTRALAI/NemoChonk-Nano-95B-A7B-Preview';
  const match=directory([a]).filter(model=>sameModel(model,a.record.model));
  assert.equal(match.length,1);
  assert.equal(match[0].id,'mistral-5-nano-preview');
  Object.assign(a.record.result,{status:'completed',score:0,passed:0,graded:642,recorded:642,coverage:1,partial_proportion:null});
  Object.assign(a.record.comparability,{full_score:true,flags:[]});
  Object.assign(a.record.evidence,{result_sha256:hash,report_sha256:hash});
  const b=structuredClone(a);
  b.id='b'.repeat(64);
  assert.equal(quality(b),'0.0%');
  assert.equal(canCompare([a,b]),true);
  b.record.evidence.selection_sha256='c'.repeat(64);
  assert.equal(canCompare([a,b]),false);
  b.record.evidence.selection_sha256=hash;
  b.record.evidence.protocol_sha256='f'.repeat(64);
  assert.equal(canCompare([a,b]),false);
  b.record.evidence.protocol_sha256=hash;
  b.record.result.status='cancelled';
  assert.equal(canCompare([a,b]),false);
});

function stamp(record: BenchlabRecord) {
  const input = { ...record } as Partial<BenchlabRecord>;
  delete input.record_sha256;
  const stable = JSON.stringify(input, (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]])) : value);
  return { ...record, record_sha256: createHash('sha256').update(stable).digest('hex') };
}

function packet(action: string, data: Record<string, unknown> = {}) {
  return JSON.stringify({ schema, action, issued_at: Math.floor(Date.now()/1000), nonce: randomBytes(16).toString('hex'), ...data });
}

async function signing() {
  const keys = await crypto.subtle.generateKey({ name: 'Ed25519' }, false, ['verify','sign']) as CryptoKeyPair;
  const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', keys.publicKey)).toString('base64');
  const endpoint = createIntake(publicKey);
  async function request(action: string, text: string, bytes = text, type = 'application/json') {
    const sig = await crypto.subtle.sign('Ed25519', keys.privateKey, new TextEncoder().encode(text));
    return new Request(base + action, { method: 'POST', body: bytes, headers: {
      'X-Archive-Signature': Buffer.from(sig).toString('base64'), 'Content-Type': type,
    } });
  }
  return { publicKey, endpoint, request };
}

test('output rate uses paired coverage and drops unverifiable legacy rates',async()=>{
  const record=sample(),p=record.performance;
  assert.deepEqual(requestRate(p),{value:40000/(211*4),count:4});
  p.coverage.completion_tokens=3;
  p.totals.completion_tokens=null;
  assert.equal(requestRate(p),null);
  p.request_window={calls:3,completion_tokens:40,elapsed_us:800000};
  const valid=stamp(record);
  assert.deepEqual(await reviewedRecord(valid),valid);
  assert.deepEqual(requestRate(p),{value:50,count:3});
  for(const wrong of [{calls:4},{calls:0},{completion_tokens:39},{elapsed_us:0},{elapsed_us:1000000}]){
    const changed=structuredClone(record);
    Object.assign(changed.performance.request_window!,wrong);
    assert.equal(await reviewedRecord(stamp(changed)),null);
  }
});

test('strict aggregate schema keeps reviewed partial grades separate from complete scores', async () => {
  const ok = stamp(sample());
  assert.deepEqual(await reviewedRecord(ok), ok);
  assert.equal(await reviewedRecord({ ...ok, publisher: 'Different' }), null);
  const complete = sample();
  Object.assign(complete.result, { status: 'completed', recorded: 642, graded: 642, passed: 0, score: 0, coverage: 1, partial_proportion: null });
  Object.assign(complete.evidence, { report_sha256: hash, result_sha256: hash });
  complete.comparability = { full_score: true, leaderboard_comparable: false, flags: [] };
  assert.equal((await reviewedRecord(stamp(complete)))?.result.score, 0);
  const legacy = sample();
  legacy.model = { name: 'Example-32B', quantization: null, source: 'reviewed' };
  delete legacy.protocol.agent_concurrency;
  delete legacy.protocol.overlap_groups;
  delete legacy.protocol.prefetch_images;
  assert.deepEqual(await reviewedRecord(stamp(legacy)), stamp(legacy));

  const bad: Array<(r: BenchlabRecord) => unknown> = [
    r => Object.assign(r, { prompt: 'private input' }),
    r => Object.assign(r.protocol.settings, { notes: 'free text' }),
    r => Object.assign(r.performance.coverage, { endpoint: 'https://example.com' }),
    r => Object.assign(r.model, { source: 'anonymous', name: null }),
    r => Object.assign(r.model, { name: 'localhost' }),
    r => Object.assign(r.model, { name: 'private.example.com' }),
    r => Object.assign(r.model, { name: 'hf_' + 'a'.repeat(32) }),
    r => Object.assign(r.model, { hf_repo: 'https://example.org/m' }),
    r => Object.assign(r.model, { hf_repo: null }),
    r => Object.assign(r.model, { hf_revision: 'main' }),
    r => Object.assign(r.model, { gpu_count: -1 }),
    r => Object.assign(r.benchmark, { metric: 'custom claim' }),
    r => Object.assign(r.benchmark, { version: 'unreviewed' }),
    r => Object.assign(r.result, { status: 'running' }),
    r => Object.assign(r.result, { graded: 4 }),
    r => Object.assign(r.result, { coverage: 1 }),
    r => Object.assign(r.result, { passed: 4 }),
    r => Object.assign(r.result, { partial_proportion: 0.25 }),
    r => Object.assign(r.result, { score: 1 }),
    r => Object.assign(r.protocol, { agent_concurrency: 5 }),
    r => Object.assign(r.comparability, { full_score: true }),
    r => Object.assign(r.comparability, { flags: [] }),
    r => Object.assign(r.comparability, { leaderboard_comparable: true }),
    r => Object.assign(r.performance.totals, { cached_tokens: 0 }),
    r => Object.assign(r.evidence, { selection_sha256: 'missing' }),
    r => Object.assign(r.performance.coverage, { ttft_ms: 7 }),
  ];
  for (const change of bad) {
    const record = sample();
    change(record);
    assert.equal(await reviewedRecord(stamp(record)), null, String(change));
  }
});

test('D1 keeps drafts private, makes transitions atomic, and never restores a withdrawal', async t => {
  const platform = await getPlatformProxy<Env>(opts);
  t.after(() => platform.dispose());
  const db = platform.env.OWA_DB;
  const status = () => benchlabIntake(new Request(base + 'status'), 'status', db);
  const before = await status();
  assert.equal(before.status, 503);
  assert.equal((await before.json()).signed_upload, false);
  for (const file of ['0001_archive', '0003_benchlab']) {
    const text = await readFile(new URL('../migrations/' + file + '.sql', import.meta.url), 'utf8');
    await db.batch(unstable_splitSqlQuery(text).map(sql => db.prepare(sql)));
  }
  const healthy = await status();
  assert.equal(healthy.status, 200);
  assert.deepEqual(await healthy.json(), { schema, signed_upload: true, key_id: '94fa89c52f1f7e7a' });
  const { endpoint, request, publicKey } = await signing();
  const send = async (action: string, text: string) => endpoint(await request(action, text), action, db);
  const record = stamp(sample());
  const id = record.record_sha256;
  const check = packet('validate', { record });
  assert.deepEqual(await (await send('validate', check)).json(), { ok: true, status: 'valid', action: 'validate', id });
  assert.equal((await send('validate', check)).status, 409);
  assert.equal((await send('validate', packet('validate'))).status, 200);
  assert.equal(await db.prepare('SELECT COUNT(*) FROM benchlab_nonces').first('COUNT(*)'), 0);
  assert.deepEqual(await listPublished(db), []);
  assert.equal(await getPublished(db, id), null);
  const early = packet('publish', {id});
  assert.equal((await send('publish', early)).status, 404);
  const draft = packet('draft', {record});
  const copies = await Promise.all([send('draft', draft), send('draft', draft)]);
  assert.deepEqual(copies.map(r => r.status).sort(), [200,409]);
  assert.deepEqual(await copies.find(r => r.ok)!.json(), { ok: true, action: 'draft', status: 'draft', id });
  assert.equal((await send('draft',packet('draft',{record}))).status, 200);
  assert.equal(await db.prepare('SELECT count(*) AS n FROM benchlab_records').first('n'), 1);
  assert.deepEqual(await listPublished(db), []);
  assert.equal(await getPublished(db, id), null);
  assert.equal((await createIntake(publicKey)(await request('publish', early), 'publish', db)).status, 409);
  assert.equal(await getPublished(db, id), null, 'a rejected transition cannot be replayed after a draft arrives');
  const publish = packet('publish', {id});
  assert.deepEqual(await (await send('publish', publish)).json(), {ok:true, action:'publish', status:'published', id});
  const publicRecord = await getPublished(db, id);
  assert.deepEqual(publicRecord?.record, record);
  assert.ok(publicRecord?.published_at.endsWith('Z'));
  assert.deepEqual(await listPublished(db), [publicRecord]);
  assert.equal((await send('publish', publish)).status, 409);
  assert.equal((await send('publish',packet('publish',{id}))).status, 200);
  assert.equal((await send('draft',packet('draft',{record}))).status, 409);
  assert.deepEqual(await getPublished(db,id),publicRecord);
  await assert.rejects(db.prepare("UPDATE benchlab_records SET status='draft',published_at=NULL WHERE id=?").bind(id).run());
  const revoke = packet('withdraw',{id});
  assert.deepEqual(await (await send('withdraw', revoke)).json(), {ok:true,action:'withdraw',status:'withdrawn',id});
  assert.equal(await getPublished(db,id),null);
  assert.deepEqual(await listPublished(db),[]);
  assert.equal((await send('publish',packet('publish',{id}))).status,409);
  assert.equal((await send('draft',packet('draft',{record}))).status,409);
  assert.equal((await send('withdraw',packet('withdraw',{id}))).status,200);
  const removed = await db.prepare('SELECT status, record_json FROM benchlab_records WHERE id=?').bind(id).first();
  assert.deepEqual(removed,{status:'withdrawn',record_json:null});
});

test('only signatures on the exact UTF-8 command, matching action and recent timestamp are accepted', async () => {
  const { request, endpoint } = await signing();
  const noDatabase = {} as D1Database;
  const probe = packet('validate');
  const run = (req: Request, action = 'validate') => endpoint(req, action, noDatabase);
  assert.equal((await run(new Request(base + 'validate', {method:'POST',headers:{'Content-Type':'application/json'},body:probe}))).status,401);
  assert.equal((await run(await request('validate',probe,probe + ' '))).status,401);
  assert.equal((await run(await request('validate',probe,probe,'text/plain'))).status,415);
  assert.equal((await run(await request('validate',probe),'publish')).status,400);
  assert.equal((await run(await request('validate',packet('validate',{nonce:'short'})))).status,400);
  assert.equal((await run(await request('validate',packet('validate',{secret: 'private'})))).status,400);
  assert.equal((await run(await request('validate',probe.replace('{','{"\\u0061ction":"draft",')))).status,400);
  assert.equal((await run(await request('validate','x'.repeat(32769)))).status,413);
  for (const shift of [-120,120]) {
    const expired = packet('validate',{issued_at: Math.floor(Date.now()/1000)+shift});
    assert.equal((await run(await request('validate',expired))).status,401);
  }
  const unsigned = stamp(sample());
  unsigned.publisher = 'Changed Label';
  const rejection = await run(await request('draft',packet('draft',{record:unsigned})),'draft');
  assert.equal(rejection.status,422);
  assert.equal((await rejection.text()).includes('Changed Label'),false);
  const other = await signing();
  assert.equal((await run(await other.request('validate',probe))).status,401);
  assert.equal((await benchlabIntake(await request('validate',probe),'validate',noDatabase)).status,401);
  const ok = await run(await request('validate',probe));
  assert.deepEqual(await ok.json(),{ok:true,status:'valid',action:'validate',id:null});
});
