import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, horizons, toCSV, crossValidate, fitGain, transferCSV } from '../public/experiments/089/score.mjs';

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

test('whole clips held out: independent least squares and open-loop forecasts', () => {
  const results = crossValidate(episodes);
  const csv = transferCSV(results).split('\r\n');
  assert.equal(csv.length, 17);
  let total = 0;
  for (const [id, frames] of Object.entries(episodes)) {
    const fit = fitGain(episodes, id);
    assert.equal(fit, fitGain({...episodes, [id]: []}, id));
    // The derivative of the one-step squared loss must vanish on training clips.
    let derivative = 0;
    for (const [other, rows] of Object.entries(episodes)) {
      if (other === id) continue;
      for (let t = 1; t < rows.length; t++) {
        for (const j of [0,1,2]) {
          const x = rows[t-1][j], u = rows[t-1][j+3];
          derivative += (u-x) * ((1-fit)*x + fit*u - rows[t][j]);
        }
      }
    }
    assert.ok(Math.abs(derivative) < 1e-6);
    for (const h of horizons) {
      const errors = frames.slice(h).map((end, t) => Math.hypot(...end.slice(0,3).map((value,j) => {
        let prediction = frames[t][j]*(1-fit)**h;
        for (let k=0; k<h; k++) prediction += fit*(1-fit)**k*frames[t+h-1-k][j+3];
        return value - prediction;
      })));
      const base = evaluate(frames,h);
      const mean = errors.reduce((a,b) => a+b)/errors.length;
      const worst = h + errors.indexOf(Math.max(...errors));
      const line = csv.find(line => line.startsWith(`${id},`) && +line.split(',')[4] === h);
      const values = line.split(',').slice(1).map(Number);
      assert.equal(values.length, 9);
      [0,fit,.35,h,errors.length,mean,base.mean,base.holdMean,worst].forEach((v,i) => near(values[i],v));
      assert.equal(mean < base.mean, h <= 6);
      assert.ok(mean < base.holdMean);
      total += errors.length;
      console.log(id,h,fit.toFixed(5),'fit / fixed / hold', mean.toFixed(2),base.mean.toFixed(2),base.holdMean.toFixed(2));
    }
  }
  assert.equal(total, 6620);
});

test('reject invalid fits and exclude intermediate measurements and endpoint targets', () => {
  assert.throws(() => fitGain(episodes, 'missing'), RangeError);
  assert.throws(() => fitGain({a:[], b:[[0,0,0,0,0,0],[1,1,1,1,1,1]]}, 'a'), RangeError);
  for (const g of [NaN, -1, 2, Infinity]) assert.throws(() => evaluate(episodes.desk01,1,g), RangeError);
  const fit = fitGain(episodes, 'desk01');
  const rows = episodes.desk01.slice(0, 7);
  const changed = rows.map((row,i) => row.map((v,j) => (j < 3 ? i>0 && i<6 : i===6) ? -999 : v));
  assert.deepEqual(evaluate(rows,6,fit), evaluate(changed,6,fit));
});
