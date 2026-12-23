import { z } from 'astro/zod';
import { json } from './http.ts';

const SCHEMA = 'owa.submit.v1';
const PUBLIC_KEY = 'Tl1/OwS9I3UwvHK2lhtzsDk1O24rYiDvhPqGX9Bo360=';
const MAX_BYTES = 32 * 1024;
const SKEW = 90;
const encoder = new TextEncoder();

// Benchmark metadata is an explicit, versioned allowlist. It must never double as
// a channel for operator notes, custom prompts, provider labels or endpoint URLs.
type Protocol = readonly [name: string, version: string, harness: string, metric: string, cases: number, trials: number, judge: boolean];
const catalogue: Record<string, Protocol> = {
  deepswe: ["DeepSWE 1.1", "1.1 · 6d6f1344 · b26211ed · 2.4.6", "Pier · mini-SWE-agent", "Pass@1", 113, 1, false],
  deepswe_terminus: ["DeepSWE · Terminus-2", "1.1 · 6d6f1344", "Harbor · Terminus-2", "Pass@1", 113, 1, false],
  swe_bench_pro: ["SWE-bench Pro V2", "V2 · 66f92766", "Scale · mini-SWE-agent", "Resolved", 642, 1, false],
  swe_bench_multilingual: ["SWE-bench Multilingual", "2.4.6 · 5.0.2", "mini-SWE-agent · SWE-bench", "Resolved", 300, 1, false],
  nl2repo: ["NL2Repo-Bench", "781a1da1", "Benchlab agent · NL2RepoBench", "Mean test pass rate", 104, 1, false],
  atlas_qa: ["SWE Atlas · Codebase QnA", "1.1 · b3cdddf4 · 2.4.6", "Scale · Harbor · mini-SWE-agent", "Mean pass@1", 124, 3, true],
  atlas_tw: ["SWE Atlas · Test Writing", "1.1 · b3cdddf4 · 2.4.6", "Scale · Harbor · mini-SWE-agent", "Mean pass@1", 90, 3, true],
  atlas_rf: ["SWE Atlas · Refactoring", "1.1 · b3cdddf4 · 2.4.6", "Scale · Harbor · mini-SWE-agent", "Mean pass@1", 70, 3, true],
  swe_verified: ["SWE-bench Verified", "Verified · 500", "mini-SWE-agent · SWE-bench", "Resolved", 500, 1, false],
  terminal_bench_4: ["Terminal-Bench 4.1", "4.1.0", "Harbor · Terminus-2", "Mean reward", 66, 5, false],
  terminal_cpu: ["Terminal-Bench 4.1 · CPU", "4.1.0 CPU", "Harbor · Terminus-2", "Mean reward", 63, 5, false],
  terminal_bench_science: ["Terminal-Bench-Science", "0.1.0", "Harbor · Terminus-2", "Mean reward", 70, 5, false],
  humaneval_plus: ["HumanEval+", "0.3.1 · 0.1.10", "EvalPlus", "Pass@1", 164, 1, false],
  mbpp_plus: ["MBPP+", "0.3.1 · 0.2.0", "EvalPlus", "Pass@1", 378, 1, false],
  aider_polyglot: ["Aider Polyglot", "5dc9490b · 7e0611e7", "Aider · Exercism", "Pass@2", 225, 1, false],
  bigcodebench: ["BigCodeBench", "v0.1.4 · 09dd993f", "BigCodeBench · gBench", "Instruct pass@1", 2280, 1, false],
  mmlu_pro: ["MMLU-Pro", "f418b116 · b189ec76", "TIGER-Lab · gBench", "Accuracy", 12032, 1, false],
  aime: ["AIME 2026", "2026 · b89f2f0a", "MathArena · gBench", "Mean accuracy", 30, 4, false],
  hmmt: ["HMMT · February 2026", "2026 · b89f2f0a", "MathArena · gBench", "Mean accuracy", 33, 4, false],
  lcb: ["LiveCodeBench v6", "release_v6 · 28fef95e", "gBench · LiveCodeBench", "Code generation pass@1", 1976, 10, false],
  ifbench: ["IFBench", "0.2.0 · 36e538d6", "AllenAI IFBench", "Strict prompt accuracy", 300, 1, false],
  gpqa_diamond: ["GPQA Diamond", "652c89d0", "OpenAI simple-evals", "Accuracy", 198, 10, false],
  hle: ["Humanity’s Last Exam", "5a81a4c7 · 22ed3074", "CAIS · model judge", "Judge accuracy", 2500, 1, true],
  hle_text: ["HLE · text only", "5a81a4c7 · 22ed3074", "CAIS · model judge", "Judge accuracy", 2158, 1, true],
  hle_diamond: ["HLE-Diamond", "04eeb7ef · 22ed3074", "CAIS · model judge", "Judge accuracy", 1000, 1, true],
  aa_lcr: ["AA-LCR", "v1.1 · 9a77ef56", "Artificial Analysis · long context", "Judge accuracy", 100, 1, true],
  bfcl_core: ["BFCL v4 · core", "2026.3.23", "Berkeley · BFCL", "Pooled accuracy", 4441, 1, false],
  bfcl_memory: ["BFCL v4 · memory", "2026.3.23", "Berkeley · BFCL", "Memory accuracy", 465, 1, false],
  bfcl_web: ["BFCL v4 · web search", "2026.3.23 · SerpAPI", "Berkeley · BFCL", "Web accuracy", 200, 1, false],
  bfcl: ["BFCL v4 · overall", "2026.3.23 · SerpAPI", "Berkeley · BFCL", "Overall accuracy", 5106, 1, false],
  tau2: ["τ²-Bench", "English base · 9daa383b", "τ²-Bench", "Average reward", 278, 4, true],
  ale_docker: ["Agents’ Last Exam · Docker", "1.1 · 2e91edd3", "gBench · Terminus-2", "Task score", 78, 1, false],
  ruler: ["RULER", "db43f92f", "NVIDIA RULER · gBench", "Mean accuracy", 39000, 1, false],
  aiperf: ["AIPerf", "0.15.0", "NVIDIA AIPerf", "Throughput and latency", 100, 1, false],
  lme_ifeval: ["IFEval · full", "0.4.13", "lm-eval", "Strict prompt accuracy", 541, 1, false],
  lme_arc: ["ARC-Challenge · chat", "0.4.13", "lm-eval", "Filtered exact match", 1172, 1, false],
  lme_gsm8k: ["GSM8K · CoT", "0.4.13", "lm-eval", "Strict match", 1319, 1, false],
  lme_math500: ["MATH-500 · Minerva", "0.4.13", "lm-eval", "Math-Verify", 500, 1, false],
  erqa: ["ERQA", "5bba4882", "DeepMind · ERQA", "Exact letter", 400, 1, false],
  realworldqa: ["RealWorldQA", "17e7f75e", "xAI · Benchlab grader", "Exact answer", 765, 1, false],
  mathvision: ["MathVision", "96ba5622", "MathVision · MATH-V", "Accuracy", 3040, 1, false],
  charxiv: ["CharXiv · reasoning", "7ebe88f7", "Princeton · CharXiv", "Judge accuracy", 1000, 1, true],
  jobbench: ["JobBench · main", "63da70a2 · b6ccd87d", "Harbor 0.22.0 · Terminus-2", "Mean weighted reward", 65, 1, true],
  claweval: ["ClawEval-MM · full", "5680b8b1 · 101 tasks", "Claw-Eval · sandbox", "Pass@3", 101, 3, true],
  claw_offline: ["ClawEval-MM · offline", "5680b8b1 · 98 offline", "Claw-Eval · sandbox", "Pass³ · all three", 98, 3, true],
  recreation_web: ["RecreationBench · Web", "ee01f2bd · 284341f8 · local v1", "Benchlab browser · RecreationWorld", "Mean Web score", 50, 1, false],
};
const binaryIssues = new Set(['swe_bench_pro', 'swe_bench_multilingual', 'swe_verified', 'deepswe', 'deepswe_terminus']);

const sha = z.string().regex(/^[a-f0-9]{64}$/);
const commit = z.string().regex(/^[a-f0-9]{40}$/);
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const positive = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const ratio = z.number().min(0).max(1);
const timing = z.number().min(0).max(1e12).nullable();
const privateText = /(?:^|[^a-z0-9])(?:auto\w*|alias|default|unknown|candidate|judge|unavailable|proxy|router|localhost|litellm|bearer|password|token|secret|api[ _-]?key|hf_|sk[-_]|gh[pousr]_|xox[a-z]-|(?:r|b|ep|dep|s)_[a-f0-9]{10,}|(?:deploy|host|server)[_-])|\d+\.\d+\.\d+\.\d+|[a-z0-9]{32,}|\d{9,}|(?<![0-9])\.|\.(?![0-9])/i;
const publicText = z.string().min(1).max(150).refine((s) =>
  s === s.trim() && !s.includes('  ') && /[A-Za-z]/.test(s) && !privateText.test(s)
  && !/^(model|none|unspecified|same|n\/a|na)$/i.test(s)
);
const modelName = publicText.max(120).regex(/^(?:[A-Za-z0-9][A-Za-z0-9._-]{0,39}\/)?[A-Za-z0-9][A-Za-z0-9 ._+-]{0,119}$/);
const description = publicText.max(80).regex(/^[A-Za-z0-9][A-Za-z0-9 ._+()-]*$/);
const repo = publicText.regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}\/[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/)
  .refine((s) => !/--|\.\.|\.git$|[-.]$/i.test(s));
const flags = z.enum([
  'anonymous_judge', 'identity_changed', 'judge_identity_changed', 'identity_unobserved',
  'judge_identity_unobserved', 'failed_calls', 'truncated', 'unmatched_tool_history',
  'measurement_mismatch', 'incomplete_grades', 'no_final_report', 'report_mismatch', 'score_mismatch',
  'invalid_issue_grades', 'sample', 'incomplete', 'errors', 'resumed', 'operator_confirmed_on_resume',
  'protocol_mismatch', 'performance_only', 'recorded_count_mismatch', 'missing_evidence',
]);
const counters = ['prompt_tokens', 'completion_tokens', 'reasoning_tokens', 'cached_tokens', 'cache_write_tokens', 'tool_count'] as const;
const times = ['ttft_ms', 'visible_ms', 'thinking_ms', 'elapsed_ms', 'tpot_ms', 'tokens_s'] as const;
const measurements = z.object({
  calls: count, failed: count, truncated: count,
  average_ttft_ms: timing, average_visible_ms: timing, average_thinking_ms: timing,
  average_elapsed_ms: timing, average_tpot_ms: timing, average_tokens_s: timing,
  request_window: z.object({calls: positive, completion_tokens: count, elapsed_us: positive}).strict().optional(),
  cache_ratio: ratio.nullable(),
  totals: z.record(z.enum(counters), count.nullable()),
  reported_totals: z.record(z.enum(counters), count.nullable()),
  coverage: z.record(z.enum([...counters, ...times]), count),
}).strict();

const recordSchema = z.object({
  schema: z.literal('openweight-archives/v1'),
  publisher: publicText.regex(/^[A-Za-z][A-Za-z0-9 &_\-]{0,63}$/).nullable(),
  benchmark: z.object({
    id: z.string().max(64), name: z.string().max(100), version: z.string().max(100),
    harness: z.string().max(100), metric: z.string().max(100),
  }).strict(),
  model: z.object({
    name: modelName, source: z.literal('reviewed'),
    quantization: publicText.regex(/^[A-Za-z0-9][A-Za-z0-9 ._+-]{0,39}$/).nullable(),
    hardware: description.nullish(), engine: description.nullish(),
    gpu_count: positive.max(10000).nullish(), hf_repo: repo.nullish(), hf_revision: commit.nullish(),
  }).strict(),
  judge: z.object({ name: modelName.nullable(), source: z.enum(['anonymous', 'reviewed']) }).strict().nullable(),
  protocol: z.object({
    scope: z.enum(['full', 'sample']), trials: positive, gbench_revision: commit.nullable(),
    group_size: positive.nullable(),
    agent_concurrency: positive.max(4).optional(),
    overlap_groups: z.boolean().optional(), prefetch_images: z.boolean().optional(),
    settings: z.object({
      temperature: z.number().min(0).max(10).nullable(), top_p: ratio.nullable(), max_tokens: positive.nullable(),
      seed: z.number().int().nullable(), context_limit: positive.nullable(), judge_max_tokens: positive.nullable(),
      thinking: z.enum(['default', 'on', 'off']).nullable(),
      effort: z.enum(['default', 'none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']).nullable(),
    }).strict(),
    load: z.object({
      concurrency: z.array(positive).min(1).max(100), requests_per_level: positive,
      warmup_per_level: count, input_tokens: positive, random_seed: z.number().int(),
    }).strict().optional(),
  }).strict(),
  result: z.object({
    status: z.enum(['completed', 'cancelled', 'partial', 'interrupted', 'failed']),
    expected: positive, recorded: positive, graded: positive.nullable(), passed: count.nullable(),
    coverage: ratio, score: ratio.nullable(), unit: z.literal('fraction').nullable(),
    partial_proportion: ratio.nullable(),
  }).strict(),
  performance: measurements.extend({ judge: measurements.optional() }).strict(),
  comparability: z.object({
    full_score: z.boolean(), leaderboard_comparable: z.literal(false), flags: z.array(flags).max(32),
  }).strict(),
  evidence: z.object({
    protocol_sha256: sha, configuration_sha256: sha, result_sha256: sha.nullable(),
    selection_sha256: sha.optional(), grades_sha256: sha.optional(),
    report_sha256: sha.nullable(), driver_report_sha256: sha.nullish(),
  }).strict(),
  record_sha256: sha,
}).strict();

export type BenchlabRecord = z.infer<typeof recordSchema>;
export type PublishedRecord = { id: string; published_at: string; record: BenchlabRecord };

function metricsConsistent(m: z.infer<typeof measurements>): boolean {
  if (m.failed > m.calls || m.truncated > m.calls || Object.values(m.coverage).some(n => n > m.calls)) return false;
  for (const field of counters) {
    const n = m.coverage[field];
    if ((n === 0) !== (m.reported_totals[field] === null)) return false;
    if (m.totals[field] !== (n === m.calls ? m.reported_totals[field] : null)) return false;
  }
  if(m.request_window){
    const {calls,completion_tokens,elapsed_us}=m.request_window;
    if(calls>Math.min(m.calls-m.failed,m.coverage.completion_tokens,m.coverage.elapsed_ms))return false;
    const reported=m.reported_totals.completion_tokens;
    if(reported===null||completion_tokens>reported||(calls===m.coverage.completion_tokens && completion_tokens!==reported))return false;
    if(m.average_elapsed_ms===null)return false;
    // The producer stores millisecond durations to three decimal places.
    const totalMicros=m.average_elapsed_ms*m.coverage.elapsed_ms*1000;
    if(elapsed_us>totalMicros+1 || (calls===m.coverage.elapsed_ms&&Math.abs(elapsed_us-totalMicros)>1))return false;
  }
  return times.every((field) => (m.coverage[field] === 0) === (m[`average_${field}`] === null));
}

function consistent(r: BenchlabRecord): boolean {
  const { benchmark: b, protocol: p, result: v, model, evidence, performance, comparability } = r;
  if (!Object.hasOwn(catalogue, b.id)) return false;
  const [name, version, harness, metric, cases, trials, judge] = catalogue[b.id];
  const load = b.id === 'aiperf';
  const sample = p.scope === 'sample';
  const incomplete = v.status !== 'completed' || v.recorded < v.expected;
  const marks = comparability.flags;
  if (marks.some((f, i) => i > 0 && marks[i - 1] >= f)) return false;
  if (name !== b.name || version !== b.version || harness !== b.harness || metric !== b.metric || p.trials !== trials) return false;
  if (model.hf_revision && !model.hf_repo) return false;
  if (b.id !== 'swe_bench_pro' && (p.agent_concurrency != null || p.overlap_groups != null || p.prefetch_images != null)) return false;
  if (p.gbench_revision && p.gbench_revision !== '43ff386b6f6a47194f604ff3557e833ad995447f') return false;
  if (judge !== Boolean(r.judge) || judge !== Boolean(performance.judge)) return false;
  if (r.judge && (r.judge.name === null) !== (r.judge.source === 'anonymous')) return false;
  if (marks.includes('anonymous_judge') !== (r.judge?.source === 'anonymous')) return false;
  if (marks.includes('performance_only') !== load || marks.includes('sample') !== sample) return false;
  if (incomplete && !marks.includes('incomplete')) return false;
  if (v.recorded > v.expected || (!load && (sample ? v.expected > cases * trials : v.expected !== cases * trials))) return false;
  if (v.status === 'completed' && !evidence.result_sha256) return false;

  const layers = performance.judge ? [performance, performance.judge] : [performance];
  for (const layer of layers) {
    if (!metricsConsistent(layer)) return false;
    if (layer.failed && !marks.includes('failed_calls')) return false;
    if (layer.truncated && !marks.includes('truncated')) return false;
  }

  const denominator = v.graded ?? v.recorded;
  if (Math.abs(v.coverage - denominator / v.expected) > 1e-12) return false;
  if (load) {
    if (!p.load || v.recorded !== performance.calls || v.unit !== null || v.graded !== null) return false;
    if (v.passed !== null || v.partial_proportion !== null || evidence.selection_sha256 || evidence.grades_sha256) return false;
    if (v.expected !== p.load.requests_per_level * p.load.concurrency.length) return false;
  } else {
    if (p.load || v.unit !== 'fraction' || !v.graded || v.graded > v.recorded) return false;
    if (!evidence.selection_sha256 || !evidence.grades_sha256) return false;
    if (v.graded !== v.expected && !marks.includes('incomplete_grades')) return false;
    if (v.passed !== null && (!binaryIssues.has(b.id) || v.passed > v.graded)) return false;
    if (v.partial_proportion !== null) {
      if ((!sample && v.graded === v.expected) || v.passed === null) return false;
      if (Math.abs(v.partial_proportion - v.passed / v.graded) > 1e-12) return false;
    }
  }
  if (comparability.full_score !== (v.score !== null)) return false;
  if (v.score !== null) {
    if (marks.length || incomplete || sample || load || v.graded !== v.expected) return false;
    if (layers.some(layer => !layer.calls)) return false;
    if (!b.id.startsWith('lme_') && !evidence.report_sha256) return false;
    if (binaryIssues.has(b.id) && (v.passed === null || Math.abs(v.score - v.passed / v.graded) > 0.0001)) return false;
  }
  return true;
}

// Match the producer's sorted, compact, UTF-8 JSON. It converts integral floats
// to integers and spells sub-0.0001 exponents with at least two digits.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    const items = Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    return '{' + items.map(([key, v]) => JSON.stringify(key) + ':' + canonical(v)).join(',') + '}';
  }
  if (typeof value === 'number' && value !== 0 && Math.abs(value) < 0.0001) {
    return value.toExponential().replace(/e-(\d)$/, 'e-0$1');
  }
  return JSON.stringify(value);
}

async function sha256(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}

export async function reviewedRecord(raw: unknown): Promise<BenchlabRecord | null> {
  const parsed = recordSchema.safeParse(raw);
  if (!parsed.success || !consistent(parsed.data)) return null;
  const { record_sha256: id, ...record } = parsed.data;
  return id === await sha256(encoder.encode(canonical(record))) ? parsed.data : null;
}

interface Row {id: string; published_at: string; record_json: string}

async function fromRow(row: Row): Promise<PublishedRecord | null> {
  try {
    const record = await reviewedRecord(JSON.parse(row.record_json));
    if (record && record.record_sha256 === row.id) return { id: row.id, published_at: row.published_at, record };
  } catch { /* Corrupt records must stay out of both public views. */ }
  return null;
}

const published = "SELECT id, published_at, record_json FROM benchlab_records WHERE status='published'";

export async function listPublished(db: D1Database, offset = 0): Promise<PublishedRecord[]> {
  if (!Number.isSafeInteger(offset) || offset < 0) return [];
  const rows = await db.prepare(published + ' ORDER BY published_at DESC, id LIMIT 100 OFFSET ?').bind(offset).all<Row>();
  return (await Promise.all(rows.results.map(fromRow))).filter((r): r is PublishedRecord => r !== null);
}

export async function getPublished(db: D1Database, id: string): Promise<PublishedRecord | null> {
  if (!sha.safeParse(id).success) return null;
  const row = await db.prepare(published + ' AND id=?').bind(id).first<Row>();
  return row ? fromRow(row) : null;
}

const envelope = z.object({
  schema: z.literal(SCHEMA), action: z.enum(['validate', 'draft', 'publish', 'withdraw']),
  issued_at: positive, nonce: z.string().regex(/^[a-f0-9]{32}$/),
});
const commandSchema = z.discriminatedUnion('action', [
  envelope.extend({ action: z.literal('validate'), record: z.unknown().optional() }).strict(),
  envelope.extend({ action: z.literal('draft'), record: z.unknown() }).strict(),
  envelope.extend({ action: z.literal('publish'), id: sha }).strict(),
  envelope.extend({ action: z.literal('withdraw'), id: sha }).strict(),
]);
type Command = z.infer<typeof commandSchema>;
const reject = (error: string, status: number) => json({ ok: false, error }, status);

function decode(text: string, size: number): Uint8Array<ArrayBuffer> | null {
  if (text.length !== Math.ceil(size / 3) * 4) return null;
  try {
    const raw = atob(text);
    if (raw.length !== size || btoa(raw) !== text) return null;
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  } catch { return null; }
}

async function bodyBytes(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const bytes = new Uint8Array(MAX_BYTES);
  let used = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return bytes.slice(0, used);
      if (used + value.byteLength > MAX_BYTES) { await reader.cancel(); return null; }
      bytes.set(value, used);
      used += value.byteLength;
    }
  } finally { reader.releaseLock(); }
}

function parseCommand(bytes: Uint8Array): Command | null {
  try {
    const raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    // JSON.parse normally collapses repeated keys. Reject ambiguously signed objects,
    // including duplicates written using different Unicode escapes.
    const stack: Set<string>[] = [];
    for (const match of raw.matchAll(/"(?:[^"\\]|\\.)*"|[{}]/g)) {
      if (match[0] === '{') {
        if (stack.length >= 12) return null;
        stack.push(new Set());
      } else if (match[0] === '}') stack.pop();
      else if (/^\s*:/.test(raw.slice(match.index + match[0].length))) {
        const seen = stack.at(-1);
        const name = JSON.parse(match[0]);
        if (!seen || seen.has(name) || ['__proto__', 'constructor', 'prototype'].includes(name)) return null;
        seen.add(name);
      }
    }
    const cmd = commandSchema.safeParse(JSON.parse(raw));
    return cmd.success ? cmd.data : null;
  } catch { return null; }
}

async function save(db: D1Database, cmd: Command, record: BenchlabRecord | null, now: number) {
  const id = 'id' in cmd ? cmd.id : record?.record_sha256;
  if (!id || cmd.action === 'validate') return reject('invalid_command', 400);
  const date = new Date(now * 1000).toISOString();
  const desired = { draft: 'draft', publish: 'published', withdraw: 'withdrawn' }[cmd.action];
  let mutation: ReturnType<D1Database['prepare']>;
  if (cmd.action === 'draft') {
    mutation = db.prepare(
      "INSERT INTO benchlab_records (id,status,record_json,created_at) VALUES (?,'draft',?,?) ON CONFLICT(id) DO NOTHING"
    ).bind(id, JSON.stringify(record), date);
  } else if (cmd.action === 'publish') {
    mutation = db.prepare(
      "UPDATE benchlab_records SET status='published',published_at=? WHERE id=? AND status='draft'"
    ).bind(date, id);
  } else {
    mutation = db.prepare(
      "UPDATE benchlab_records SET status='withdrawn',record_json=NULL,withdrawn_at=? WHERE id=? AND status IN ('draft','published')"
    ).bind(date, id);
  }

  try {
    // A D1 batch is transactional, including nonce reservation across isolates.
    // A command targeting a nonexistent record consumes its nonce as well.
    const results = await db.batch<{status:string}>([
      db.prepare('DELETE FROM benchlab_nonces WHERE issued_at < ?').bind(now - 300),
      db.prepare('INSERT INTO benchlab_nonces (nonce,issued_at) VALUES (?,?)').bind(cmd.nonce, cmd.issued_at),
      mutation,
      db.prepare('SELECT status FROM benchlab_records WHERE id=?').bind(id),
    ]);
    const status = results[3].results[0]?.status;
    if (!status) return reject('unknown_record', 404);
    if (status !== desired) return reject('invalid_transition', 409);
    return json({ ok: true, action: cmd.action, status, id });
  } catch (error) {
    if (error instanceof Error && /UNIQUE constraint failed: benchlab_nonces\.nonce/.test(error.message)) {
      return reject('replayed_command', 409);
    }
    return reject('storage_unavailable', 503);
  }
}

async function verifier(key: string) {
  const raw = decode(key, 32);
  if (!raw) throw new Error('Invalid verifier configuration.');
  return {
    key: await crypto.subtle.importKey('raw', raw, { name: 'Ed25519' }, false, ['verify']),
    id: (await sha256(raw)).slice(0, 16),
  };
}

// The production route pins the verifier below. Request data never selects a key.
export function createIntake(publicKey: string) {
  let key: ReturnType<typeof verifier> | undefined;
  const validated = new Map<string, number>();
  return async (request: Request, action: string, db: D1Database): Promise<Response> => {
    if (action === 'status') {
      if (request.method !== 'GET') return reject('method_not_allowed', 405);
      let id: string | null = null;
      try {
        id = (await (key ??= verifier(publicKey))).id;
        await db.prepare(
          'SELECT r.id,r.status,r.record_json,r.created_at,r.published_at,r.withdrawn_at,n.nonce,n.issued_at ' +
          'FROM benchlab_records r, benchlab_nonces n LIMIT 0'
        ).all();
        return json({ schema: SCHEMA, signed_upload: true, key_id: id });
      } catch { return json({ schema: SCHEMA, signed_upload: false, key_id: id }, 503); }
    }
    if (!['validate','draft','publish','withdraw'].includes(action)) return reject('not_found', 404);
    if (request.method !== 'POST') return reject('method_not_allowed', 405);
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return reject('unsupported_media_type', 415);
    }
    if (Number(request.headers.get('content-length')) > MAX_BYTES) return reject('body_too_large', 413);
    const signature = decode(request.headers.get('X-Archive-Signature') ?? '', 64);
    if (!signature) return reject('signature_required', 401);
    try {
      const payload = await bodyBytes(request);
      if (!payload) return reject('body_too_large', 413);
      const trusted = await (key ??= verifier(publicKey));
      if (!await crypto.subtle.verify('Ed25519', trusted.key, signature, payload)) return reject('bad_signature', 401);
      const cmd = parseCommand(payload);
      if (!cmd || cmd.action !== action) return reject('invalid_command', 400);
      const now = Math.floor(Date.now() / 1000);
      if (Math.abs(cmd.issued_at - now) > SKEW) return reject('expired_command', 401);
      const record = 'record' in cmd ? await reviewedRecord(cmd.record) : null;
      if ((cmd.action === 'draft' || 'record' in cmd) && !record) return reject('invalid_record', 422);
      if (cmd.action === 'validate') {
        // A validation can never change D1. Suppress repeated checks within this isolate.
        for (const [nonce, expires] of validated) if (expires < now) validated.delete(nonce);
        if (validated.has(cmd.nonce)) return reject('replayed_command', 409);
        if (validated.size >= 4096) return reject('too_many_checks', 429);
        validated.set(cmd.nonce, cmd.issued_at + SKEW);
        return json({ ok: true, action, status: 'valid', id: record?.record_sha256 ?? null });
      }
      return await save(db, cmd, record, now);
    } catch {
      return reject('intake_unavailable', 503);
    }
  };
}

export const benchlabIntake = createIntake(PUBLIC_KEY);
