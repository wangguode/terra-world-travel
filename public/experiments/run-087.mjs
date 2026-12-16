// node run-087.mjs > 087.json  (Node 20+, no packages or input files)
// New generator using the published 085 task design, not the original worlds.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const places = 24, horizon = 16, historyPaths = 16, recentPaths = 8, tests = 32;
const windowSize = recentPaths * horizon, budget = windowSize / 2;
const noise = 0.1, worlds = 64, firstSeed = 8700;
const draws = 2000, bootstrapSeed = 870087;
const range = n => Array.from({ length: n }, (_, i) => i);

// Zero-based clocks only. No world, route, label, change point or query input.
export const clocks = {
  early: range(budget),
  spaced: range(budget).map(i => 2 * i + 1),
  late: range(budget).map(i => i + budget),
};
const conditions = {
  stable: { changeAfter: null, revert: false },
  before: { changeAfter: 0, revert: false },
  halfway: { changeAfter: 64, revert: false },
  finalPath: { changeAfter: 112, revert: false },
  unseen: { changeAfter: 128, revert: false },
  temporary: { changeAfter: 64, revert: true },
};

// Mulberry32. Draw queries and error offsets once, independently of policies.
function random(seed) {
  return n => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return Math.floor(((x ^ (x >>> 14)) >>> 0) / 2 ** 32 * n);
  };
}

export function makeWorld(seed) {
  const rand = random(seed);
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  // Action 0 follows a ring. Action 1 is a permutation (no loops or duplicates).
  const nodes = range(places);
  const valid = (v, i) => v !== i && v !== (i + 1) % places;
  let second;
  do second = shuffle([...nodes]); while (!second.every(valid));
  const base = nodes.flatMap(i => [(i + 1) % places, second[i]]);
  const order = shuffle(range(base.length));
  // Swap two hidden action-1 destinations, preserving in-degree and connectivity.
  const pairs = nodes.flatMap(i => nodes.filter(j => i < j && valid(second[i], j) && valid(second[j], i))
    .map(j => [2 * i + 1, 2 * j + 1]));
  const [a, b] = pairs[rand(pairs.length)];
  // Place the pair in the mask, then hide ten other routes without replacement.
  const mask = [a, b, ...order.filter(k => k !== a && k !== b).slice(0, 10)];
  const changed = [...base];
  [changed[a], changed[b]] = [base[b], base[a]];
  const known = base.map((v, k) => mask.includes(k) ? null : v);

  const seen = new Set();
  function query() {
    let key;
    do key = rand(places * 2 ** horizon); while (seen.has(key));
    seen.add(key);
    return { start: key >>> horizon, actions: range(horizon).map(i => (key >>> i) & 1) };
  }
  const explore = n => range(n).map(() => ({
    ...query(),
    offsets: range(horizon).map(() => rand(1e6) < noise * 1e6 ? 1 + rand(places - 1) : 0),
  }));
  return {
    base, changed, known,
    history: explore(historyPaths), recent: explore(recentPaths), queries: range(tests).map(query),
  };
}

// Only the simulator walks true positions. Noise corrupts the destination label,
// not the physical walk. A skipped slot contributes neither its key nor its label.
export function observe(paths, base, changed = base, changeAfter = null) {
  const stream = [];
  for (const { start, actions, offsets } of paths) {
    let state = start;
    for (const [i, action] of actions.entries()) {
      const key = 2 * state + action;
      const map = changeAfter !== null && stream.length >= changeAfter ? changed : base;
      state = map[key];
      stream.push([key, (state + offsets[i]) % places]);
    }
  }
  return stream;
}

function majority(labels) {
  const counts = new Map();
  for (const label of labels) {
    const count = (counts.get(label) ?? 0) + 1;
    if (count >= 2 && 2 * count > labels.length) return label;
    counts.set(label, count);
  }
  return null;
}

export function learn(known, history, selected) {
  const group = samples => {
    const bins = known.map(() => []);
    for (const [key, label] of samples) bins[key].push(label);
    return bins;
  };
  const old = group(history), fresh = group(selected);
  return known.map((v, k) => v ?? majority(fresh[k]) ?? majority(old[k].concat(fresh[k])));
}

export function rollout(map, { start, actions }) {
  let state = start;
  return actions.map(action => {
    if (state !== null) state = map[2 * state + action];
    return state;
  });
}

function evaluate(world, condition) {
  const { base, changed, known, history, recent, queries } = world;
  const old = observe(history, base);
  const stream = observe(recent, base, changed, condition.changeAfter);
  const models = {};
  for (const [name, slots] of Object.entries(clocks)) {
    models[name] = learn(known, old, slots.map(t => stream[t]));
  }

  // Only the scorer sees the final map. Halfway and temporary fit identical models.
  const target = condition.changeAfter === null || condition.revert ? base : changed;
  const truth = queries.map(q => rollout(target, q));
  const scores = {};
  for (const [name, model] of Object.entries(models)) {
    const exact = queries.filter((q, i) => rollout(model, q).every((v, j) => v === truth[i][j])).length;
    const recovered = model.filter((v, k) => base[k] !== changed[k] && v === target[k]).length;
    scores[name] = { exact, recovered };
  }
  return scores;
}

const sum = xs => xs.reduce((a, b) => a + b, 0);
const pct = n => Number((100 * n / (worlds * tests)).toFixed(2));
function paired(scores, name) {
  const diffs = scores.map(s => s[name].exact - s.spaced.exact);
  const rand = random(bootstrapSeed);
  const samples = range(draws).map(() => sum(diffs.map(() => diffs[rand(worlds)]))).sort((a, b) => a - b);
  // Nearest-rank percentiles of paired, whole-world resamples.
  return {
    delta_pp: pct(sum(diffs)),
    bootstrap95_pp: [0.025, 0.975].map(p => pct(samples[Math.ceil(p * draws) - 1])),
    wins: diffs.filter(x => x > 0).length,
    ties: diffs.filter(x => x === 0).length,
    losses: diffs.filter(x => x < 0).length,
  };
}

export function run() {
  for (const slots of Object.values(clocks)) {
    assert.equal(slots.length, budget);
    assert(slots.every((t, i) => Number.isInteger(t) && t >= 0 && t < windowSize && (!i || t > slots[i - 1])));
  }
  const scenes = range(worlds).map(i => makeWorld(firstSeed + i));
  const results = {};
  for (const [id, condition] of Object.entries(conditions)) {
    const scores = scenes.map(world => evaluate(world, condition));
    const models = {};
    for (const name of Object.keys(clocks)) {
      const exact_by_world = scores.map(s => s[name].exact);
      const exact = sum(exact_by_world);
      models[name] = { exact, exact_pct: pct(exact),
        target_edges_correct: sum(scores.map(s => s[name].recovered)), exact_by_world };
    }
    results[id] = { ...condition, models,
      early_vs_spaced: paired(scores, 'early'), late_vs_spaced: paired(scores, 'late') };
  }
  return {
    experiment: 'TERRA 087 / fixed-clock synthetic open-loop; new generator, not the 085 worlds',
    seeds_inclusive: [firstSeed, firstSeed + worlds - 1], worlds, places, routes: places * 2,
    hidden: 12, horizon, historyPaths, recentPaths, tests, noise, budget,
    slots_zero_based: clocks, bootstrap: { draws, seed: bootstrapSeed, unit: 'world', method: 'nearest rank' },
    metric: 'All steps correct. Counts by ascending seed. Differences in pp before rounding.',
    target_edges: 'Two designated hidden routes per world scored against the test map, including controls.',
    conditions: results,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(run(), null, 2).replace(/\[\s+([\d,\s]+)\]/g, (_, xs) => `[${xs.replace(/\s/g, '')}]`));
}
