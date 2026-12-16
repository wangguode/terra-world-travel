// node --test scripts/verify-rollouts-087.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { clocks, learn, makeWorld, observe, rollout } from '../public/experiments/run-087.mjs';

const raw = readFileSync(new URL('../public/experiments/087.json', import.meta.url));
const { conditions, slots_zero_based } = JSON.parse(raw);
const sum = values => values.reduce((a, b) => a + b, 0);
const percent = count => Number((count * 100 / 2048).toFixed(2));

test('standalone CLI reproduces every byte, including paired intervals', () => {
  const script = fileURLToPath(new URL('../public/experiments/run-087.mjs', import.meta.url));
  assert.deepEqual(execFileSync(process.execPath, [script]), raw);
});

test('fixed clocks spend exactly 64 of 128 slots without any observations', () => {
  const times = Array.from({ length: 128 }, (_, i) => i);
  assert.deepEqual(clocks, {
    early: times.slice(0, 64), spaced: times.filter(i => i % 2), late: times.slice(64),
  });
  assert.deepEqual(clocks, slots_zero_based);
});

test('recent majority, pooled fallback, ties and open-loop errors', () => {
  const vote = (old, fresh) => learn([null], old.map(v => [0, v]), fresh.map(v => [0, v]))[0];
  assert.equal(vote([1, 1, 1, 1], [0, 0, 2]), 0);
  assert.equal(vote([1, 1], [0]), 1);
  assert.equal(vote([], [1]), null);
  assert.equal(vote([0, 0], [1, 2]), null);
  assert.deepEqual(rollout([1, 0, null, 1], { start: 0, actions: [0, 0, 1] }), [1, null, null]);
});

test('recount all paths and target edges from the selected evidence only', () => {
  for (const row of Object.values(conditions)) {
    const targets = { early: 0, spaced: 0, late: 0 };
    for (let i = 0; i < 64; i++) {
      const { base, changed, known, history, recent, queries } = makeWorld(8700 + i);
      assert.equal(base.length, 48);
      assert.equal(known.filter(x => x === null).length, 12);
      const edges = base.flatMap((v, k) => v !== changed[k] ? [k] : []);
      assert.equal(edges.length, 2);
      assert(edges.every(k => known[k] === null));
      const old = observe(history, base);
      const stream = observe(recent, base, changed, row.changeAfter);
      assert.equal(old.length, 256);
      assert.equal(stream.length, 128);
      const cutoff = row.changeAfter ?? 128;
      assert.deepEqual(stream.slice(0, cutoff), observe(recent, base).slice(0, cutoff));
      const truth = row.changeAfter === null || row.revert ? base : changed;
      for (const [name, times] of Object.entries(clocks)) {
        const model = learn(known, old, times.map(t => stream[t]));
        targets[name] += edges.filter(k => model[k] === truth[k]).length;
        // Independent exact-path check: stop at the first different transition.
        const hits = queries.filter(({ start, actions }) => {
          let state = start;
          for (const action of actions) {
            const k = 2 * state + action;
            if (model[k] !== truth[k]) return false;
            state = truth[k];
          }
          return true;
        });
        assert.equal(hits.length, row.models[name].exact_by_world[i]);
      }
    }
    for (const [name, model] of Object.entries(row.models)) {
      assert.equal(model.target_edges_correct, targets[name]);
      assert.equal(model.exact, sum(model.exact_by_world));
      assert.equal(model.exact_pct, percent(model.exact));
      if (name === 'spaced') continue;
      const diff = model.exact_by_world.map((x, i) => x - row.models.spaced.exact_by_world[i]);
      const stats = row[`${name}_vs_spaced`];
      assert.equal(stats.delta_pp, percent(sum(diff)));
      assert.deepEqual([stats.wins, stats.ties, stats.losses], [1, 0, -1].map(sign =>
        diff.filter(x => Math.sign(x) === sign).length));
    }
  }
});

test('future detours cannot influence early samples; reversion reverses the late gain', () => {
  const { before, halfway, finalPath, unseen, temporary, stable } = conditions;
  assert.deepEqual(halfway.models.early, unseen.models.early);
  assert.deepEqual(halfway.models.late, before.models.late);
  assert.deepEqual(temporary.models.early, stable.models.early);
  assert(halfway.late_vs_spaced.bootstrap95_pp[0] > 0);
  assert(temporary.late_vs_spaced.bootstrap95_pp[1] < 0);
  assert.equal(finalPath.models.late.target_edges_correct, 0);
  assert(finalPath.models.late.exact > 0);
});
