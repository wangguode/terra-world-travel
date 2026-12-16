// Run with Node.js next to 085.json. Reanalysis of aggregates, not a world generator.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const raw = readFileSync(new URL('./085.json', import.meta.url));
const data = JSON.parse(raw);
const [first, last] = data.seeds_inclusive;
const worlds = last - first + 1;
const paths = worlds * data.paths_per_scene.test;
const steps = paths * data.horizon;
assert.equal(paths, data.test_paths_per_condition);
assert.equal(steps, data.test_steps_per_condition);
assert.equal(worlds, 64);
assert.equal(paths, 2048);
assert.equal(steps, 32768);

function counts(...values) {
  for (const value of values) assert(Number.isSafeInteger(value) && value >= 0);
}

// Two-sided exact sign test on non-tied world pairs under independent fair signs.
function signTest(wins, losses) {
  const n = wins + losses;
  if (!n) return null;
  let term = 2 ** -n;
  let tail = term;
  for (let k = 1; k <= Math.min(wins, losses); k++) {
    term *= (n - k + 1) / k;
    tail += term;
  }
  return Math.min(1, 2 * tail);
}

const conditions = {};
for (const id of ['clean', 'noisy', 'noisy_shift', 'noisy_late_shift']) {
  const { models, recent_first_vs: vs } = data.conditions[id];
  const rates = {};
  for (const key of ['recent_first', 'pooled', 'last', 'frozen', 'recent']) {
    const { exact, open_loop: { correct, wrong, unknown } } = models[key];
    counts(exact, correct, wrong, unknown);
    assert.equal(correct + wrong + unknown, steps, `${id}/${key}: step count`);
    assert(exact * data.horizon <= correct && paths - exact <= wrong + unknown);
    rates[key] = 100 * exact / paths;
  }
  for (const key of ['pooled', 'last']) {
    const { wins, ties, losses } = vs[key].by_scene;
    counts(wins, ties, losses);
    assert.equal(wins + ties + losses, worlds);
    assert.equal(Number((rates.recent_first - rates[key]).toFixed(2)), vs[key].delta_pp);
  }
  const { wins, losses } = vs.pooled.by_scene;
  const p = signTest(wins, losses);
  const a = models.recent_first.open_loop;
  const b = models.pooled.open_loop;
  conditions[id] = {
    exact_pct: rates,
    recent_minus_pooled_pp: rates.recent_first - rates.pooled,
    extra_correct_steps: a.correct - b.correct,
    fewer_wrong_steps: b.wrong - a.wrong,
    fewer_unknown_steps: b.unknown - a.unknown,
    non_tied_worlds: wins + losses,
    sign_p: p,
    bonferroni_four_p: p === null ? null : Math.min(1, 4 * p),
  };
}
const contrast_pp = conditions.noisy_shift.recent_minus_pooled_pp - conditions.noisy_late_shift.recent_minus_pooled_pp;
console.log(JSON.stringify({ sha256: createHash('sha256').update(raw).digest('hex'), worlds, paths, steps, conditions, contrast_pp }, null, 2));
