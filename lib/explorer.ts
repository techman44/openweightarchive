import { studies, type Study, type StudyModel, type StudyRow } from './references.ts';
import type { PublishedRecord } from './server/benchlab.ts';

export type Entry = { study: Study; test: StudyRow };
export const library: Entry[] = studies.flatMap((study) => study.rows.map((test) => ({ study, test })));
export const publishers = [...new Set(studies.map((s) => s.publisher))];
export const categories = [...new Set(library.map(({ test }) => test.category))].sort();
export const models = [
  ...new Map(studies.flatMap((study) => study.models.map((m) => [m.id, m] as const))).values(),
];
export const scores = library.reduce(
  (n, { test }) => n + test.values.filter((value) => value !== null).length,
  0,
);
export const tests = [...new Map(library.map(({ test }) => [test.id, test])).values()];
export const requestRate = (p: PublishedRecord['record']['performance']) => {
  const pair = p.request_window;
  if (pair) return { value: (pair.completion_tokens * 1e6) / pair.elapsed_us, count: pair.calls };
  // A legacy record can only supply a paired rate if both fields cover *every* call.
  if (
    !p.failed &&
    p.calls > 0 &&
    p.coverage.completion_tokens === p.calls &&
    p.coverage.elapsed_ms === p.calls &&
    p.totals.completion_tokens !== null &&
    p.average_elapsed_ms &&
    p.average_elapsed_ms > 0
  ) {
    return { value: (p.totals.completion_tokens * 1000) / (p.calls * p.average_elapsed_ms), count: p.calls };
  }
  return null;
};
export const defaultStudy = 'inkling-2-small';
export const defaultTest = 'deepswe-1-1';
export const highlights = [
  [defaultStudy, defaultTest],
  ['anthropic-claude-5-6', 'terminal-bench-4-1'],
  ['qwen3-8-flash-next', 'gpqa-diamond'],
].map(([source, id]) => library.find(({ study, test }) => study.id === source && test.id === id)!);
export const percent = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(1) + '%');
export const format = (n?: number | null, unit = '', digits = 0) =>
  n == null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: digits }) + unit;
export const day = (value: string | null) =>
  value
    ? new Date(value.slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Undated';
export const compactName = (m: StudyModel) => m.name.replace(/^(DeepSeek|Qwen|MiniMax)-/, '$1 ');
export const testTitle = (test: StudyRow) =>
  tests.some((other) => other.name === test.name && other.id !== test.id)
    ? test.name + ' · ' + test.metric
    : test.name;
export const boardURL = (s: Study, t: StudyRow) => '/?study=' + s.id + '&test=' + t.id;
export const compareURL = (ids: string[], mode = 'models') => '/compare?' + mode + '=' + ids.join(',');
export const relative = (m: StudyModel) => '/models/' + m.id;
export const hf = (r: PublishedRecord['record']['model']) =>
  r.hf_repo ? 'https://huggingface.co/' + r.hf_repo + (r.hf_revision ? '/tree/' + r.hf_revision : '') : null;
export const quant = (item: PublishedRecord) =>
  [item.record.model.quantization, item.record.model.engine].filter(Boolean).join(' · ');
export const system = (item: PublishedRecord) =>
  [item.record.model.gpu_count ? item.record.model.gpu_count + ' ×' : '', item.record.model.hardware]
    .filter(Boolean)
    .join(' ') || 'Undisclosed';
export const status = (item: PublishedRecord) =>
  item.record.protocol.scope === 'sample'
    ? 'Sample'
    : item.record.result.status !== 'completed' || item.record.result.coverage < 1
      ? 'Partial'
      : item.record.comparability.full_score
        ? 'Full run'
        : item.record.benchmark.id === 'aiperf'
          ? 'Performance'
          : 'Review only';
export const quality = (item: PublishedRecord) =>
  item.record.comparability.full_score && item.record.result.score != null
    ? percent(item.record.result.score * 100)
    : '—';
export const coverage = (item: PublishedRecord) =>
  format(item.record.result.recorded) + ' / ' + format(item.record.result.expected);
export const unit = (item: PublishedRecord) =>
  ['deepswe', 'deepswe_terminus', 'swe_bench_pro', 'swe_bench_multilingual', 'swe_verified'].includes(
    item.record.benchmark.id,
  )
    ? 'issues'
    : item.record.benchmark.id === 'aiperf'
      ? 'requests'
      : 'trials';

export function directory(records: PublishedRecord[] = []) {
  const entries = models.slice();
  for (const {
    record: { model },
  } of records) {
    if (entries.some((m) => sameModel(m, model))) continue;
    const key = model.hf_repo || model.name;
    const slug = key
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = 'archive-' + slug;
    if (!slug || entries.some((m) => m.id === id)) continue;
    entries.push({
      id,
      name: model.name,
      maker: model.hf_repo?.split('/')[0] || 'Archive',
      weights: 'unknown',
      ...(model.hf_repo ? { href: 'https://huggingface.co/' + model.hf_repo } : {}),
    });
  }
  return entries;
}
export function sameModel(model: StudyModel, run: PublishedRecord['record']['model']) {
  if (run.hf_repo) return model.href?.toLowerCase() === 'https://huggingface.co/' + run.hf_repo.toLowerCase();
  return model.name.toLowerCase() === run.name.toLowerCase();
}
export function board(studyId: string | null, testId: string | null): Entry {
  const exact = library.find((e) => (!studyId || e.study.id === studyId) && e.test.id === testId);
  return exact || library.find((e) => e.study.id === studyId) || highlights[0];
}
export function rank(entry: Entry) {
  const result = entry.study.models
    .map((model, column) => ({ model, score: entry.test.values[column], column }))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const top = result[0].score;
  return result.map((row) => ({
    ...row,
    rank: row.score == null ? null : result.findIndex((x) => x.score === row.score) + 1,
    gap: row.score == null || top == null ? null : Number((top - row.score).toFixed(3)),
  }));
}
export function pick<T extends { id: string }>(ids: string | null, available: T[], fallback: T[] = []) {
  if (ids === null) return fallback;
  return [...new Set(ids.split(','))]
    .slice(0, 4)
    .map((id) => available.find((m) => m.id === id))
    .filter((x): x is T => !!x);
}
export function compareEntries(selected: StudyModel[]) {
  return library
    .map(({ study, test }) => {
      const values = selected.map((m) => test.values[study.models.findIndex((x) => x.id === m.id)] ?? null);
      const valid = values.filter((v): v is number => v != null);
      const best = valid.length >= 2 ? Math.max(...valid) : null;
      return {
        study,
        test,
        values,
        count: valid.length,
        best,
        both: valid.length === selected.length && selected.length >= 2,
      };
    })
    .filter((e) => e.count > 0);
}
export function canCompare(records: PublishedRecord[]) {
  const first = records[0]?.record;
  return (
    records.length >= 2 &&
    records.every(
      ({ record: r }) =>
        r.comparability.full_score &&
        r.result.score != null &&
        r.result.status === 'completed' &&
        r.result.coverage === 1 &&
        r.protocol.scope === 'full' &&
        !!r.evidence.selection_sha256 &&
        !!r.evidence.protocol_sha256 &&
        r.benchmark.id === first.benchmark.id &&
        r.evidence.protocol_sha256 === first.evidence.protocol_sha256 &&
        r.judge?.name === first.judge?.name &&
        (!r.judge || !!r.judge.name) &&
        r.result.expected === first.result.expected &&
        r.evidence.selection_sha256 === first.evidence.selection_sha256,
    )
  );
}
export function csv(rows: Array<Array<string | number | null>>) {
  return (
    rows
      .map((row) =>
        row
          .map((v) => {
            let cell = v == null ? '' : String(v);
            if (typeof v === 'string' && /^[\t\r\n =+@-]/.test(cell)) cell = "'" + cell;
            return '"' + cell.replaceAll('"', '""') + '"';
          })
          .join(','),
      )
      .join('\r\n') + '\r\n'
  );
}
// Keep score vectors and model columns in sync for JSON and CSV, even if
// a report only covered part of the comparison.
export function filteredStudies(params: URLSearchParams): Study[] {
  const ids = params.has('models')
    ? [...new Set(params.get('models')!.split(',').filter(Boolean))].slice(0, 4)
    : null;
  const shared = params.get('scope') === 'common';
  return studies.flatMap((study) => {
    if (params.has('study') && params.get('study') !== study.id) return [];
    const columns = ids
      ? ids.map((id) => study.models.findIndex((m) => m.id === id)).filter((i) => i >= 0)
      : study.models.map((_, i) => i);
    if (!columns.length || (shared && (columns.length < 2 || (ids && columns.length !== ids.length))))
      return [];
    const rows = study.rows
      .filter((row) => !params.has('test') || row.id === params.get('test'))
      .map((row) => ({
        ...row,
        values: columns.map((i) => row.values[i]),
      }))
      .filter((row) =>
        shared ? row.values.every((v) => v !== null) : !ids || row.values.some((v) => v !== null),
      );
    return rows.length ? [{ ...study, models: columns.map((i) => study.models[i]), rows }] : [];
  });
}
export function scoreRows(list: Entry[]) {
  return [
    [
      'source',
      'date',
      'source_url',
      'benchmark',
      'metric',
      'model',
      'model_url',
      'access',
      'score_percent',
      'protocol_note',
      'study_note',
    ],
    ...list.flatMap(({ study, test }) =>
      study.models.flatMap((model, i) => [
        [
          study.title,
          study.date,
          study.url,
          test.name,
          test.metric,
          model.name,
          model.href ?? '',
          model.weights,
          test.values[i],
          test.note,
          study.notes,
        ],
      ]),
    ),
  ];
}
