import test from 'node:test';
import assert from 'node:assert/strict';
import { labelsFromRow, parseJsonl, summarize } from '../src/stats.ts';
import { renderCard } from '../src/card.ts';

test('parses jsonl and skips bad lines', () => {
  const text = [
    '{"text":"a","label":"pos"}',
    '',
    '{"text":"b","labels":["pos","short"]}',
    '{"text":"c"}',
    '{"broken":',
    '["array"]',
  ].join('\n');
  const parsed = parseJsonl(text);
  assert.equal(parsed.rows.length, 3);
  assert.equal(parsed.badLines, 2);
  assert.deepEqual(labelsFromRow(parsed.rows[1]), ['pos', 'short']);
});

test('summarizes fields and labels', () => {
  const rows = [
    { text: 'a', label: 'pos', score: 1 },
    { text: 'b', labels: ['pos', 'neg'], score: null },
    { text: 'c', label: 'neg' },
  ];
  const stats = summarize(rows, 1);
  assert.equal(stats.rows, 3);
  assert.equal(stats.badLines, 1);
  assert.equal(stats.rowsWithoutLabels, 0);
  assert.deepEqual(stats.labels, [
    { label: 'neg', count: 2 },
    { label: 'pos', count: 2 },
  ]);
  const score = stats.fields.find((field) => field.field === 'score');
  assert.deepEqual(score, { field: 'score', present: 2, missing: 1, types: ['null', 'number'] });
});

test('renders markdown card with top limit', () => {
  const stats = summarize([
    { text: 'a', label: 'alpha' },
    { text: 'b', label: 'beta' },
    { text: 'c', label: 'alpha' },
  ]);
  const card = renderCard(stats, { name: 'demo', source: 'data.jsonl', top: 1 });
  assert.ok(card.includes('# Dataset Card: demo'));
  assert.ok(card.includes('| alpha | 2 | 66.7% |'));
  assert.ok(card.includes('1 more labels omitted by --top'));
  assert.ok(card.includes('Rows without labels: 0'));
});
