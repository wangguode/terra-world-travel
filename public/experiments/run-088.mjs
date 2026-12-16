// Node 20+, no packages. Keep run-087.mjs alongside this file.
// node run-088.mjs > 088.json
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { clocks, learn, makeWorld, observe, rollout, run as run087 } from './run-087.mjs';

const bootstrap = { draws: 10000, seed: 153971, unit: 'world', method: 'paired nearest rank, LCG32 high 6 bits' };
const selectionSeed = 880000, noiseSeed = 881000;
const policies = ['fixed', 'random', 'conflict'];
const prefix = clocks.spaced.slice(0, -1);
const sum = xs => xs.reduce((a, b) => a + b, 0);
const pct = (n, total) => Number((100 * n / total).toFixed(2));
const exact = (path, truth) => path.every((v, i) => v === truth[i]);

// Mulberry32, as in 087. Separate, world-indexed streams for choice and sensor.
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32;
  };
}

// Policy boundary: no simulator, condition, held-out query, or slot 127.
// known contains nulls, not destinations, for the twelve eligible routes.
export function choose(known, history, recent, u) {
  const eligible = known.flatMap((v, k) => v === null ? [k] : []);
  const old = learn(known, history, []);
  const alternatives = known.map(() => new Map());
  const scores = known.map(() => 0);
  for (const [k, label] of recent) {
    if (known[k] !== null || old[k] === null || old[k] === label) continue;
    const count = (alternatives[k].get(label) ?? 0) + 1;
    alternatives[k].set(label, count);
    scores[k] = Math.max(scores[k], count);
  }
  const best = Math.max(...scores);
  const pick = keys => keys[Math.floor(u * keys.length)];
  return { random: pick(eligible), conflict: pick(eligible.filter(k => scores[k] === best)) };
}

// Fit once before the two futures split. Only the fixed arm gets the last slot.
function fit(known, history, stream, u) {
  const recent = prefix.map(t => stream[t]);
  const keys = choose(known, history, recent, u);
  return { keys, before: learn(known, history, recent),
    fixed: learn(known, history, [...recent, stream[clocks.spaced.at(-1)]]) };
}

// The same single noisy reply is used by all 32 rollouts. There is no retry.
export function update(before, [key, label]) {
  assert.notEqual(label, undefined);
  const model = [...before];
  model[key] = label;
  return model;
}

function score(model, queries, truth) {
  const paths = queries.map(q => rollout(model, q));
  return { paths, exact: paths.filter((p, i) => exact(p, truth[i])).length,
    covered: paths.filter(p => !p.includes(null)).length };
}

// Simulator and scorer only. A common noise offset couples arms and futures;
// neither the offset nor any correctness/hit flags go back into the policy.
function evaluate(fitted, target, queries, offset, switched) {
  const { before, keys, fixed } = fitted;
  const truth = queries.map(q => rollout(target, q));
  const models = { fixed };
  const probes = {};
  for (const [arm, key] of Object.entries(keys)) {
    const label = (target[key] + offset) % (target.length / 2);
    models[arm] = update(before, [key, label]);
    probes[arm] = { state: key >> 1, action: key & 1, label,
      hit: switched === null ? null : switched.includes(key) };
  }
  const results = {};
  for (const arm of policies) {
    const model = models[arm];
    results[arm] = { ...score(model, queries, truth), probe: probes[arm],
      falseUpdate: before.some((v, k) => v === target[k] && model[k] !== null && model[k] !== v) };
  }
  return { truth, results };
}

function demo(seed, queryIndex, query, step, before, outcomes) {
  const previous = rollout(before, query);
  const example = { seed, query_index: queryIndex, ...query, first_different_step: step, before: previous };
  for (const name of ['halfway', 'temporary']) {
    const { truth, results } = outcomes[name];
    const answer = truth[queryIndex], conflict = results.conflict.paths[queryIndex];
    const wasCorrect = exact(previous, answer), isCorrect = exact(conflict, answer);
    const probe = results.conflict.probe;
    example[name] = { truth: answer, fixed: results.fixed.paths[queryIndex], conflict,
      probe: { ...probe, previous_label: before[2 * probe.state + probe.action],
        helped: !wasCorrect && isCorrect, hurt: wasCorrect && !isCorrect } };
  }
  return example;
}

function simulate(seed, { noise, places, conditions }) {
  const { known, history, recent, base, changed, queries } = makeWorld(seed);
  const old = observe(history, base);
  const u = random(selectionSeed + seed)();
  const sensor = random(noiseSeed + seed);
  const offset = sensor() < noise ? 1 + Math.floor(sensor() * (places - 1)) : 0;
  const stream = observe(recent, base, changed, conditions.halfway.changeAfter);
  const paired = fit(known, old, stream, u);
  const stable = fit(known, old, observe(recent, base), u);
  const switched = base.flatMap((v, k) => v === changed[k] ? [] : [k]);
  const outcomes = {
    halfway: evaluate(paired, changed, queries, offset, switched),
    temporary: evaluate(paired, base, queries, offset, switched),
    stable: evaluate(stable, base, queries, offset, null),
  };
  const steps = outcomes.halfway.truth.map((path, i) =>
    1 + path.findIndex((v, j) => v !== outcomes.temporary.truth[i][j]));
  const historyOnly = learn(known, old, []);
  const row = { steps, history: {}, example: null };
  for (const [name, { results, truth }] of Object.entries(outcomes)) {
    row[name] = results;
    if (name !== 'stable') row.history[name] = score(historyOnly, queries, truth).exact;
  }
  // The first conflicting query in the first 087 world, not the best probe.
  if (seed === 8700) {
    const i = steps.findIndex(Boolean);
    row.example = demo(seed, i, queries[i], steps[i], paired.before, outcomes);
  }
  return row;
}

// Reproduce the 087 mixture audit's resampling stream. Each entry already
// contains all queries in a world, including BOTH futures where pooled.
function compare(a, b, denominator) {
  const diffs = a.exact_by_world.map((n, i) => n - b.exact_by_world[i]);
  assert.equal(diffs.length, 64);
  let state = bootstrap.seed;
  const samples = Array.from({ length: bootstrap.draws }, () => {
    let total = 0;
    for (let i = 0; i < diffs.length; i++) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      total += diffs[state >>> 26];
    }
    return total;
  }).sort((x, y) => x - y);
  return { delta_pp: pct(sum(diffs), denominator),
    bootstrap95_pp: [0.025, 0.975].map(p => pct(samples[Math.ceil(p * bootstrap.draws) - 1], denominator)),
    wins: diffs.filter(x => x > 0).length, ties: diffs.filter(x => x === 0).length,
    losses: diffs.filter(x => x < 0).length };
}

function totals(counts, denominator) {
  return { exact: sum(counts), exact_pct: pct(sum(counts), denominator), exact_by_world: counts };
}

function blindAudit(rows, reference) {
  const n = rows.length * reference.tests;
  const conflicts = rows.map(row => row.steps.filter(Boolean).length);
  const different = sum(conflicts), same = n - different;
  const models = {}, pooled = {}, pooled_pct = {};
  for (const name of ['halfway', 'temporary']) {
    const source = reference.conditions[name];
    models[name] = { history: totals(rows.map(r => r.history[name]), n), ...source.models };
  }
  const { halfway: h, temporary: t } = models;
  const mixture = [0, 0.25, 0.5, 0.75, 1].map(p => ({ p }));
  for (const arm of Object.keys(h)) {
    const counts = h[arm].exact_by_world.map((x, i) => x + t[arm].exact_by_world[i]);
    pooled[arm] = totals(counts, 2 * n);
    pooled_pct[arm] = pooled[arm].exact_pct;
    for (const point of mixture) point[arm] = pct(point.p * h[arm].exact + (1 - point.p) * t[arm].exact, n);
  }
  const dh = h.late.exact - h.early.exact, dt = t.late.exact - t.early.exact;
  return { same, different, different_pct: pct(different, n), exact_ceiling_pct: pct(2 * same + different, 2 * n),
    scope: 'Equal mixture only. One prediction per identical input, no condition or probe. History-only costs zero recent slots.',
    conflicts_by_world: conflicts, first_different_step_by_world: rows.map(r => r.steps),
    halfway: { ...reference.conditions.halfway, models: h }, temporary: { ...reference.conditions.temporary, models: t },
    clock_bootstrap: reference.bootstrap, pooled_pct, mixture, late_vs_early_crossover_pct: pct(-dt, dh - dt),
    late_vs_early: compare(pooled.late, pooled.early, 2 * n) };
}

function summarize(rows, name, tests) {
  const names = name === 'pooled' ? ['halfway', 'temporary'] : [name];
  const denominator = rows.length * tests * names.length;
  const models = {};
  for (const arm of policies) {
    const counts = field => rows.map(row => sum(names.map(id => row[id][arm][field])));
    const covered = counts('covered');
    const probes = arm === 'fixed' ? null : rows.map(row => row[names[0]][arm].probe);
    const hits = !probes || name === 'stable' ? null : probes.filter(p => p.hit).length;
    const errors = name === 'stable' ? rows.map(row => Number(row.stable[arm].falseUpdate)) : null;
    models[arm] = { ...totals(counts('exact'), denominator), coverage_pct: pct(sum(covered), denominator),
      covered_by_world: covered, hits, hit_pct: hits === null ? null : pct(hits, rows.length),
      false_update_pct: errors ? pct(sum(errors), rows.length) : null, false_updates_by_world: errors,
      probes_by_world: name === 'pooled' ? null : probes };
  }
  return { denominator, models, random_vs_fixed: compare(models.random, models.fixed, denominator),
    conflict_vs_fixed: compare(models.conflict, models.fixed, denominator),
    conflict_vs_random: compare(models.conflict, models.random, denominator) };
}

export function run() {
  const ref = run087(); // Regenerate, never load saved scores or policies from JSON.
  const { seeds_inclusive, worlds, places, routes, hidden, horizon, tests, noise, budget } = ref;
  assert.equal(prefix.length + 1, budget);
  assert.equal(ref.conditions.halfway.changeAfter, ref.conditions.temporary.changeAfter);
  const rows = Array.from({ length: worlds }, (_, i) => simulate(seeds_inclusive[0] + i, ref));
  const conditions = {};
  for (const name of ['halfway', 'temporary', 'pooled', 'stable']) {
    conditions[name] = summarize(rows, name, tests);
    if (name !== 'pooled') assert.deepEqual(conditions[name].models.fixed.exact_by_world,
      ref.conditions[name].models.spaced.exact_by_world);
  }
  return {
    experiment: 'TERRA 088 / exploratory paired replay of 087 worlds; not held out',
    seeds_inclusive, worlds, places, routes, hidden, horizon, tests, noise, budget, bootstrap,
    protocol: {
      slots_zero_based: { fixed: clocks.spaced, shared_prefix: prefix },
      fixed: '087 spaced vote, 64+0. Both active arms use the first 63 spaced observations and one paid graph query.',
      random: 'Uniform over masked routes (ascending state, then action).',
      conflict: 'Max count for any one recent label contradicting a resolved historical vote. Uniform ties; all zero falls back to random.',
      probe: 'After persistence or reversion is settled, before all tests. Replace only the selected vote, even on a miss. No feedback or retries.',
      rng: { generator: 'Mulberry32, add world seed to each base', selection_base: selectionSeed, noise_base: noiseSeed,
        coupling: 'Shared uniform choice quantile and independent shared label offset per world; noise adds uniform 1..23 mod 24.' },
      order: 'Ascending seed, then 087 query order. First different step is 1-based, 0 means identical.',
      pooled: 'Halfway plus temporary counts per world. Stable excluded. See individual conditions for probe labels.',
      exact: 'All 16 steps correct out of all queries; null propagates and counts as failure. Coverage is the fraction with no null.',
      hit: 'Worlds probing either rerouted key, including subsequently restored keys; counted once in pooled.',
      false_update: 'Stable worlds where a correct 63-slot vote becomes a wrong non-null vote after the last operation, divided by all stable worlds.',
      example: 'First conflicting pair. Helped/hurt is whole-path incorrect-to-correct/correct-to-incorrect vs before (63 slots), not vs fixed.',
    },
    blind: blindAudit(rows, ref), conditions, example: rows[0].example,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(run(), null, 2).replace(/\[\s+([\d,\s]+)\]/g, (_, xs) => `[${xs.replace(/\s/g, '')}]`));
}
