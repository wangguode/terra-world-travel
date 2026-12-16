import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, horizons, toCSV } from '../public/experiments/089/score.mjs';

const { episodes, fps } = JSON.parse(readFileSync('public/experiments/089/trajectories.json', 'utf8'));
const expected = { desk01: 565, tic_tac_toe: 439, microwave: 387, toaster: 316 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('fixed sample and time base', () => {
  assert.equal(fps, 30);
  assert.deepEqual(Object.keys(episodes).sort(), Object.keys(expected).sort());
  assert.deepEqual(horizons, [1, 6, 15, 30]);
});

for (const [id, count] of Object.entries(expected)) {
  test(`${id}: all overlapping windows vs independent geometric sum`, () => {
    const rows = episodes[id];
    assert.equal(rows.length, count);
    assert.ok(rows.every(row => row.length === 6 && row.every(Number.isFinite)));
    for (const h of horizons) {
      const result = evaluate(rows, h);
      const csv = toCSV(result, id).split('\r\n');
      assert.equal(csv.length, count - h + 1);
      assert.equal(result.windows.length, count - h);
      const errors = [];
      const holds = [];
      for (let t = 0; t < count - h; t++) {
        const observed = rows[t + h].slice(0, 3);
        const start = rows[t].slice(0, 3);
        const predicted = start.map((v, j) => v * .65 ** h + rows.slice(t, t + h)
          .reduce((sum, row, i) => sum + .35 * .65 ** (h - 1 - i) * row[j + 3], 0));
        const norm = vector => Math.sqrt(vector.reduce((sum, v, j) => sum + (v - observed[j]) ** 2, 0));
        errors.push(norm(predicted));
        holds.push(norm(start));
        const values = csv[t + 1].split(',');
        assert.equal(values.shift(), id);
        assert.equal(values.length, 14);
        [0, t, t + h, ...start, ...predicted, ...observed, errors[t], holds[t]]
          .forEach((v, i) => near(Number(values[i]), v));
      }
      near(result.mean, errors.reduce((a, b) => a + b) / errors.length);
      near(result.holdMean, holds.reduce((a, b) => a + b) / holds.length);
      near(result.worst.error, Math.max(...errors));
      if (h === 1) assert.ok(result.mean > result.holdMean);
      if (h === 15) assert.ok(result.mean < result.holdMean);
      console.log(id, h, errors.length, result.mean.toFixed(4), result.holdMean.toFixed(4));
    }
  });
}

test('no intermediate observation or endpoint command leakage', () => {
  const original = episodes.desk01.slice(0, 16);
  const edited = original.map((row, i) => row.map((v, j) =>
    (j < 3 && i > 0 && i < 15) || (j >= 3 && i === 15) ? 999 : v));
  assert.deepEqual(evaluate(original, 15), evaluate(edited, 15));
  for (const h of [0, -1, 1.5, 16]) assert.throws(() => evaluate(original, h), RangeError);
});
