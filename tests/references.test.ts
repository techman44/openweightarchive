import assert from 'node:assert/strict';
import test from 'node:test';
import { studies, type StudyModel } from '../lib/references.ts';

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const publishers = new Set([
  'www.anthropic.com', 'openai.com', 'huggingface.co', 'thinkingmachines.ai', 'blog.google', 'www.alibabacloud.com',
]);

function publicUrl(href: string) {
  const url = new URL(href);
  assert.equal(url.protocol, 'https:');
  assert.ok(publishers.has(url.hostname), href);
  assert.equal(url.username + url.password + url.port + url.search, '');
  return url;
}

test('each study preserves the source date and one column per model', () => {
  const identities = new Map<string, StudyModel>();
  const metrics = new Map<string, string[]>();
  const reports = new Set<string>();
  for (const study of studies) {
    assert.match(study.id, slug);
    assert.ok(!reports.has(study.id), study.id);
    reports.add(study.id);
    assert.ok(study.publisher && study.title && study.notes);
    publicUrl(study.url);
    assert.ok(study.date);
    assert.equal(new Date(study.date).toISOString().slice(0, 10), study.date);
    assert.equal(study.models.length, new Set(study.models.map((m) => m.id)).size);
    assert.equal(study.rows.length, new Set(study.rows.map((r) => r.id)).size);
    for (const [column, model] of study.models.entries()) {
      assert.match(model.id, slug);
      assert.ok(model.name && model.maker && model.href);
      const url = publicUrl(model.href);
      if (model.weights === 'open') {
        assert.equal(url.hostname, 'huggingface.co');
        assert.match(url.pathname, /^\/[\w.-]+\/[\w.-]+$/);
      } else if (model.weights === 'closed') {
        assert.notEqual(url.hostname, 'huggingface.co');
      }
      assert.ok(study.rows.some((row) => row.values[column] !== null), model.id);
      if (identities.has(model.id)) assert.deepEqual(identities.get(model.id), model);
      identities.set(model.id, model);
    }
    for (const row of study.rows) {
      assert.match(row.id, slug);
      assert.ok(row.note && row.name && row.category && row.metric);
      const identity = [row.name, row.category, row.metric];
      if (metrics.has(row.id)) assert.deepEqual(metrics.get(row.id), identity);
      metrics.set(row.id, identity);
      assert.equal(row.values.length, study.models.length, row.id);
      for (const score of row.values) {
        assert.ok(score === null || (Number.isFinite(score) && score >= 0 && score <= 100), row.id);
      }
    }
  }
  assert.ok(reports.size >= 7);
  assert.ok([...identities.values()].filter((model) => model.weights === 'open').length >= 16);
});

function score(studyId: string, benchmarkId: string, modelId: string) {
  const study = studies.find((s) => s.id === studyId);
  assert.ok(study, studyId);
  const row = study.rows.find((r) => r.id === benchmarkId);
  assert.ok(row, benchmarkId);
  const column = study.models.findIndex((m) => m.id === modelId);
  assert.ok(column >= 0, modelId);
  return row.values[column];
}

test('matching models and tasks keep separate observations from each publisher', () => {
  assert.equal(score('anthropic-claude-5-6', 'terminal-bench-4-1', 'gemini-4-neon'), 65.2);
  assert.equal(score('openai-gpt-6-3-astra', 'terminal-bench-4-1', 'gemini-4-neon'), 61.2);
  assert.equal(score('inkling-2-small', 'terminal-bench-4-0', 'deepseek-v4-1-flash-1017'), 33.8);
  assert.equal(score('deepseek-v4-1-flash-1017', 'terminal-bench-4-0', 'deepseek-v4-1-flash-1017'), 42.3);
  assert.equal(score('deepseek-v4-flash-0731', 'terminal-bench-2-1', 'deepseek-v4-flash-0731'), 82.7);
});

test('unreported values stay empty when a different split has a score', () => {
  assert.equal(score('inkling-2-small', 'swe-bench-pro-v2-full', 'deepseek-v4-1-flash-1017'), null);
  assert.equal(score('inkling-2-small', 'swe-bench-pro-v2-hard', 'deepseek-v4-1-flash-1017'), 89.7);
  assert.equal(score('deepseek-v4-1-flash-1017', 'hle-no-tools', 'glm-5-3'), null);
  assert.equal(score('deepseek-v4-1-flash-1017', 'hle-text-no-tools', 'glm-5-3'), 42);
  assert.equal(score('qwen3-8-flash-next', 'deepswe-1-1', 'qwen3-7-plus'), 16.5);
  assert.equal(score('qwen3-8-flash-next', 'mathvision-ci', 'claude-opus-4-6'), null);
  assert.equal(score('qwen3-8-flash-next', 'mathvision-no-ci', 'claude-opus-4-6'), 65.5);
  assert.equal(score('qwen3-8-flash-next', 'deepswe-1-1', 'claude-opus-4-6'), null);
  assert.equal(score('qwen3-8-flash-next', 'swe-bench-pro-refined', 'claude-opus-4-6'), 53.4);
});

test('paired metrics have separate IDs and preserve the intended source column', () => {
  assert.equal(score('mistral-5-nano-preview', 'aa-omniscience-1-1-accuracy', 'mistral-5-nano-preview'), 19.7);
  assert.equal(score('mistral-5-nano-preview', 'aa-omniscience-1-1-non-hallucination', 'mistral-5-nano-preview'), 82.4);
  assert.equal(score('qwen3-8-flash-next', 'osworld-2-0-binary', 'qwen3-8-flash-next'), 19.4);
  assert.equal(score('qwen3-8-flash-next', 'osworld-2-0-partial', 'qwen3-8-flash-next'), 52.3);
  assert.equal(score('inkling-2-small', 'mcp-atlas-public', 'inkling-2-small'), 85);
});
