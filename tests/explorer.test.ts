import assert from 'node:assert/strict';
import test from 'node:test';
import {
  board,
  compareEntries,
  csv,
  filteredStudies,
  library,
  models,
  pick,
  rank,
  scoreRows,
  scores,
} from '../lib/explorer.ts';

test('rank within one release, preserving ties, zero and missing scores', () => {
  const original = board('qwen3-8-flash-next', 'deepswe-1-1');
  const entry = {
    ...original,
    study: { ...original.study, models: models.slice(0, 5) },
    test: { ...original.test, values: [0, 90, null, 90, 11] },
  };
  const rows = rank(entry);
  assert.deepEqual(
    rows.map((r) => r.score),
    [90, 90, 11, 0, null],
  );
  assert.deepEqual(
    rows.map((r) => r.rank),
    [1, 1, 3, 4, null],
  );
  assert.deepEqual(
    rows.map((r) => r.gap),
    [0, 0, 79, 90, null],
  );
  assert.equal(original.study.id, 'qwen3-8-flash-next');
});

test('shared rows, selected columns and blanks survive export in the same order as the table', () => {
  const all = scoreRows(library);
  assert.equal(all.filter((row) => typeof row[8] === 'number').length, scores);
  const chosen = pick('claude-sonnet-5-6,claude-opus-5-6,claude-sonnet-5-6', models);
  assert.equal(chosen.length, 2);
  const wanted = compareEntries(chosen).filter((e) => e.both);
  const out = filteredStudies(
    new URLSearchParams({ models: chosen.map((m) => m.id).join(','), scope: 'common' }),
  );
  assert.ok(wanted.length > 0);
  assert.equal(out.flatMap((s) => s.rows).length, wanted.length);
  for (const entry of wanted) {
    const study = out.find((s) => s.id === entry.study.id)!;
    assert.deepEqual(study.models, chosen);
    assert.deepEqual(study.rows.find((r) => r.id === entry.test.id)?.values, entry.values);
  }
  assert.deepEqual(filteredStudies(new URLSearchParams('models=unknown,claude-opus-5-6&scope=common')), []);
  assert.deepEqual(filteredStudies(new URLSearchParams('models=')), []);
});

test('CSV preserves zero, leaves missing values blank and quotes text for spreadsheets', () => {
  assert.equal(csv([[0, null, '=SUM(1,2)', '"abc"']]), '"0","","\'=SUM(1,2)","""abc"""\r\n');
});
