// node --test scripts/verify-rollouts-088.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { clocks, learn, makeWorld, observe, rollout, run } from '../public/experiments/run-087.mjs';
import { choose, update } from '../public/experiments/run-088.mjs';

const file = name => fileURLToPath(new URL(`../public/experiments/${name}`, import.meta.url));
const raw = readFileSync(file('088.json'));
const data = JSON.parse(raw);
const ref = JSON.parse(readFileSync(file('087.json')));
const { blind, conditions, protocol, example } = data;
const worlds = Array.from({ length: 64 }, (_, i) => makeWorld(8700 + i));
const sum = xs => xs.reduce((a, b) => a + b, 0);
const pct = (x, n) => +(100 * x / n).toFixed(2);
const arms = ['fixed', 'random', 'conflict'];

test('offline CLI reproduces every byte; source 087 and original paired clocks reproduce too', () => {
  assert.deepEqual(execFileSync(process.execPath, [file('run-088.mjs')]), raw);
  assert.deepEqual(run(), ref);
  for (const key of ['worlds', 'seeds_inclusive', 'places', 'routes', 'hidden', 'tests', 'horizon', 'noise', 'budget']) {
    assert.deepEqual(data[key], ref[key]);
  }
  for (const name of ['halfway', 'temporary']) {
    const { history, ...models } = blind[name].models;
    assert.deepEqual({ ...blind[name], models }, ref.conditions[name]);
    assert.equal(history.exact, name === 'halfway' ? 849 : 1664);
  }
  assert.deepEqual(blind.clock_bootstrap, ref.bootstrap);
});

test('blind: identical streams and inputs, all pair conflicts, exact counts, ceiling and mixture', () => {
  let different = 0;
  for (const [i, { history, recent, base, changed, queries, known }] of worlds.entries()) {
    const old = observe(history, base);
    const [a, b] = [blind.halfway, blind.temporary].map(c => observe(recent, base, changed, c.changeAfter));
    assert.deepEqual(a, b);
    const truths = [changed, base].map(map => queries.map(q => rollout(map, q)));
    const steps = truths[0].map((path, j) => 1 + path.findIndex((v, t) => truths[1][j][t] !== v));
    assert.deepEqual(steps, blind.first_different_step_by_world[i]);
    const conflicts = steps.filter(Boolean).length;
    assert.equal(conflicts, blind.conflicts_by_world[i]);
    different += conflicts;
    for (const [arm, slots] of Object.entries({ history: [], ...clocks })) {
      const model = learn(known, old, slots.map(t => a[t]));
      const predicted = queries.map(q => rollout(model, q).join());
      const hits = truths.map(paths => paths.filter((p, j) => p.join() === predicted[j]).length);
      assert.equal(hits[0], blind.halfway.models[arm].exact_by_world[i]);
      assert.equal(hits[1], blind.temporary.models[arm].exact_by_world[i]);
      assert(sum(hits) <= 64 - conflicts);
    }
  }
  assert.deepEqual([different, blind.different, blind.same], [1037, 1037, 1011]);
  assert.equal(blind.different_pct, pct(different, 2048));
  assert.equal(blind.exact_ceiling_pct, pct(4096 - different, 4096));
  assert.deepEqual(blind.mixture.map(row => row.p), [0, .25, .5, .75, 1]);
  for (const arm of ['history', ...Object.keys(clocks)]) {
    const h = blind.halfway.models[arm].exact, t = blind.temporary.models[arm].exact;
    assert.equal(blind.pooled_pct[arm], pct(h + t, 4096));
    for (const row of blind.mixture) assert.equal(row[arm], pct(row.p * h + (1 - row.p) * t, 2048));
  }
  assert.equal(blind.late_vs_early_crossover_pct, 57.33);
  assert.deepEqual(blind.late_vs_early.bootstrap95_pp, [-5, 0.66]);
});

test('policy: unresolved history and known edges excluded from conflict, tied draws, no retry', () => {
  const known = [0, null, null, null];
  const old = [[1, 1], [1, 1], [2, 2], [2, 2], [3, 1]];
  const recent = [[0, 1], [0, 1], [3, 0], [3, 0], [1, 0], [1, 2], [2, 1], [2, 1]];
  assert.deepEqual(choose(known, old, recent, 0), { random: 1, conflict: 2 });
  assert.deepEqual(choose(known, old, [], .99), { random: 3, conflict: 3 });
  const tied = [...recent, [1, 2]];
  assert.equal(choose(known, old, tied, .49).conflict, 1);
  assert.equal(choose(known, old, tied, .50).conflict, 2);
  assert.deepEqual(update(known, [1, 0]), [0, 0, null, null]);
  assert.deepEqual(known, [0, null, null, null]);
});

// Independent reference: direct counts by eligible key, no access to the maps.
function expectedKeys(known, old, fresh, u) {
  const keys = known.flatMap((v, k) => v === null ? [k] : []);
  const votes = learn(known, old, []);
  const scores = keys.map(k => {
    if (votes[k] === null) return 0;
    const labels = fresh.filter(([key, v]) => key === k && v !== votes[k]).map(pair => pair[1]);
    return Math.max(0, ...labels.map(v => labels.filter(x => v === x).length));
  });
  const best = keys.filter((_, i) => scores[i] === Math.max(...scores));
  return { random: keys[Math.floor(u * keys.length)], conflict: best[Math.floor(u * best.length)] };
}

function uniform(seed, draw = 1) {
  const z = (seed + draw * 0x6d2b79f5) | 0;
  let v = Math.imul(z ^ (z >>> 15), z | 1);
  v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

test('replay every arm with 63 common slots, one billed reply even on misses, and no truth feedback', t => {
  const { fixed, shared_prefix: prefix } = protocol.slots_zero_based;
  assert.deepEqual(fixed, clocks.spaced);
  assert.deepEqual(prefix, fixed.slice(0, 63));
  assert.equal(prefix.length + 1, data.budget);
  const noisy = [];
  for (const [i, world] of worlds.entries()) {
    const { base, changed, known, queries, history, recent } = world;
    const seed = 8700 + i, old = observe(history, base);
    const u = uniform(seed + protocol.rng.selection_base);
    const sensor = seed + protocol.rng.noise_base;
    const error = uniform(sensor) < .1 ? 1 + Math.floor(23 * uniform(sensor, 2)) : 0;
    if (error) noisy.push(seed);
    for (const name of ['halfway', 'temporary', 'stable']) {
      const stable = name === 'stable', target = name === 'halfway' ? changed : base;
      const stream = observe(recent, base, changed, stable ? null : 64);
      const fresh = prefix.map(slot => stream[slot]);
      const before = learn(known, old, fresh);
      const keys = expectedKeys(known, old, fresh, u);
      assert.deepEqual(choose(known, [...old].reverse(), [...fresh].reverse(), u), keys);
      for (const arm of arms) {
        const report = conditions[name].models[arm];
        let model;
        if (arm === 'fixed') {
          assert.equal(report.probes_by_world, null);
          model = learn(known, old, [...fresh, stream[127]]);
        } else {
          assert.equal(report.probes_by_world.length, 64);
          const key = keys[arm], label = (target[key] + error) % 24;
          assert.equal(known[key], null);
          assert.deepEqual(report.probes_by_world[i], { state: Math.floor(key / 2), action: key % 2,
            label, hit: stable ? null : base[key] !== changed[key] });
          model = before.map((v, k) => k === key ? label : v);
        }
        let covered = 0, correct = 0;
        for (const { start, actions } of queries) {
          let prediction = start, truth = start, ok = true;
          for (const action of actions) {
            if (prediction === null) break;
            prediction = model[2 * prediction + action];
            truth = target[2 * truth + action];
            if (prediction !== truth) ok = false;
          }
          if (prediction !== null) covered++;
          if (ok) correct++;
        }
        assert.equal(report.exact_by_world[i], correct);
        assert.equal(report.covered_by_world[i], covered);
        if (stable) assert.equal(report.false_updates_by_world[i], Number(base.some((v, k) =>
          before[k] === v && model[k] !== null && model[k] !== v)));
      }
    }
  }
  t.diagnostic(`Shared probe label errors: ${noisy.length}/64 worlds (seeds ${noisy.join(', ')}), nominal 10%`);
});

// Same paired draws for all contrasts, generated with ordinary integer arithmetic.
const draws = Array.from({ length: 10000 }, () => new Uint8Array(64));
let state = 153971;
for (const draw of draws) for (let i = 0; i < 64; i++) {
  state = (state * 1664525 + 1013904223) % 2 ** 32;
  draw[i] = Math.floor(state / 2 ** 26);
}
function checkInterval(report, diffs, n) {
  const samples = draws.map(draw => draw.reduce((acc, i) => acc + diffs[i], 0)).sort((a, b) => a - b);
  assert.equal(report.delta_pp, pct(sum(diffs), n));
  assert.deepEqual(report.bootstrap95_pp, [pct(samples[249], n), pct(samples[9749], n)]);
  assert.deepEqual([report.wins, report.ties, report.losses], [1, 0, -1].map(sign =>
    diffs.filter(x => Math.sign(x) === sign).length));
}

test('all totals and paired intervals preserve both futures inside each world; stable excluded', () => {
  assert.equal(data.bootstrap.draws, 10000);
  assert.equal(data.bootstrap.seed, 153971);
  const both = (arm, key) => worlds.map((_, i) =>
    conditions.halfway.models[arm][key][i] + conditions.temporary.models[arm][key][i]);
  for (const name of ['halfway', 'temporary', 'pooled', 'stable']) {
    const row = conditions[name], pooled = name === 'pooled', n = pooled ? 4096 : 2048;
    assert.equal(row.denominator, n);
    for (const arm of arms) {
      const m = row.models[arm];
      if (pooled) {
        for (const key of ['exact_by_world', 'covered_by_world']) assert.deepEqual(m[key], both(arm, key));
        assert.equal(m.probes_by_world, null);
      }
      assert.equal(m.exact, sum(m.exact_by_world));
      assert.equal(m.exact_pct, pct(m.exact, n));
      assert.equal(m.coverage_pct, pct(sum(m.covered_by_world), n));
      const hits = name === 'stable' || arm === 'fixed' ? null :
        conditions.halfway.models[arm].probes_by_world.filter(p => p.hit).length;
      assert.equal(m.hits, hits);
      assert.equal(m.hit_pct, hits === null ? null : pct(hits, 64));
      assert.equal(m.false_update_pct, name === 'stable' ? pct(sum(m.false_updates_by_world), 64) : null);
    }
    for (const pair of ['random_vs_fixed', 'conflict_vs_fixed', 'conflict_vs_random']) {
      const [a, b] = pair.split('_vs_').map(arm => row.models[arm].exact_by_world);
      checkInterval(row[pair], a.map((v, i) => v - b[i]), n);
    }
  }
  const diff = worlds.map((_, i) => sum([blind.halfway, blind.temporary].map(({ models }) =>
    models.late.exact_by_world[i] - models.early.exact_by_world[i])));
  checkInterval(blind.late_vs_early, diff, 4096);
});

test('first conflicting query: probing 16/1 hits the other reroute, not 0/1 at step nine', () => {
  const { history, recent, known, base, changed, queries } = worlds[0];
  const i = blind.first_different_step_by_world[0].findIndex(Boolean);
  assert.deepEqual([example.seed, example.query_index, example.start, example.first_different_step], [8700, i, 6, 9]);
  const q = queries[i];
  assert.deepEqual(example.actions, q.actions);
  const stream = observe(recent, base, changed, 64);
  const model = slots => learn(known, observe(history, base), slots.map(t => stream[t]));
  const before = model(clocks.spaced.slice(0, 63));
  assert.deepEqual(example.before, rollout(before, q));
  for (const name of ['halfway', 'temporary']) {
    const { truth, fixed, conflict, probe } = example[name];
    const reply = conditions[name].models.conflict.probes_by_world[0];
    assert.deepEqual([reply.state, reply.action, reply.hit], [16, 1, true]);
    assert.deepEqual(probe, { ...reply, previous_label: before[33], helped: false, hurt: false });
    assert.deepEqual(truth, rollout(name === 'halfway' ? changed : base, q));
    assert.deepEqual([truth[7], q.actions[8], truth[8]], [0, 1, name === 'halfway' ? 9 : 21]);
    assert.deepEqual(fixed, rollout(model(clocks.spaced), q));
    assert.deepEqual(conflict, rollout(before.map((v, k) => k === 33 ? reply.label : v), q));
    assert.deepEqual(conflict, example.before);
  }
});
