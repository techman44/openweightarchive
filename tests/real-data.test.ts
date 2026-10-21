import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadRegisterFile, registerRows } from '../lib/register.ts';
import { benchmarkSchema, modelSchema } from '../lib/schemas.ts';
const json = async (path: string) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const manifest = await json('../fixtures/benchmarks.json');
const model = modelSchema.parse(await json('../src/content/models/deepseek-v4-1-flash-1017.json'));
const entries = await Promise.all(manifest.map(async ({ file, ...entry }: { file: string }) => benchmarkSchema.parse({ ...entry, run: await loadRegisterFile(new URL(`../fixtures/${file}`, import.meta.url)) })));
const rows = registerRows(entries, [model]);

test('public manifest has only real records and both speed arms preserve supplied medians', () => {
  assert.equal(entries.length, 4);
  assert.ok(entries.every(entry => entry.provenance !== 'fixture'));
  assert.equal(model.fixture, false);
  assert.deepEqual(rows.filter(r => r.arm === 'ARM 1 / styles01' && r.unit === 'tok/s').map(r => r.score), [91.2, 49.5, 102]);
  assert.deepEqual(rows.filter(r => r.arm === 'ARM 2 / MiaAI kit').map(r => r.score), [38.2, 23.9, 49.2]);
  assert.ok(rows.filter(r => r.unit === 'tok/s').every(r => r.n === 3 && r.config.max_gen_toks === 512));
});
test('classics scores, sample counts and stderr derive from the original source artifact', async () => {
  const source = await json('../public/evidence/classics-1024.json');
  for (const [task, sourceTask, metric, stderr] of [
    ['gsm8k / flexible-extract', 'gsm8k_cot', 'exact_match,flexible-extract', 'exact_match_stderr,flexible-extract'],
    ['math500 / math_verify', 'minerva_math500', 'math_verify,none', 'math_verify_stderr,none'],
    ['ifeval / prompt-strict', 'ifeval', 'prompt_level_strict_acc,none', 'prompt_level_strict_acc_stderr,none'],
  ]) {
    const row = rows.find(r => r.task === task)!;
    assert.equal(row.score, source.results[sourceTask][metric] * 100);
    assert.equal(row.stderr, source.results[sourceTask][stderr] * 100);
    assert.equal(row.n, source.results[sourceTask].sample_len);
    assert.equal(row.config.max_gen_toks, 1024);
  }
});
test('invalid coding and ARC results remain unavailable, never zero or verified', () => {
  for (const task of ['humaneval', 'mbpp', 'ARC']) {
    const row = rows.find(r => r.task === task)!;
    assert.equal(row.score, null);
    assert.equal(row.status, 're-running');
    assert.match(row.note, /8192/);
  }
  assert.ok(!rows.some(r => r.task.toLowerCase().includes('hle')));
});
test('needle preserves pass and elapsed time without inventing generation settings', () => {
  const row = rows.find(r => r.suite === 'Long context')!;
  assert.equal(row.score, 100.6);
  assert.equal(row.status, 'pass');
  assert.equal(row.config.max_gen_toks, null);
  assert.equal(row.config.temperature, null);
  assert.match(row.task, /194,871/);
});
