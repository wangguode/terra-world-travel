// TERRA 089 · inputs: [observed XYZ, commanded XYZ] in mm, indexed at 30 Hz.
export const horizons = [1, 6, 15, 30];
export const gain = 0.35;

/** @param {number[]} a @param {number[]} b */
function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Fit one gain on whole recordings, never on windows from the test clip.
 * @param {Record<string, number[][]>} episodes @param {string} heldOut */
export function fitGain(episodes, heldOut) {
  if (!Object.hasOwn(episodes, heldOut)) throw new RangeError('Unknown test clip');
  let xy = 0, xx = 0;
  for (const [name, frames] of Object.entries(episodes)) {
    if (name === heldOut) continue;
    for (let i = 0; i + 1 < frames.length; i++) {
      for (let axis = 0; axis < 3; axis++) {
        const gap = frames[i][axis + 3] - frames[i][axis];
        xy += gap * (frames[i + 1][axis] - frames[i][axis]);
        xx += gap * gap;
      }
    }
  }
  if (!(xx > 0) || !Number.isFinite(xy / xx)) throw new RangeError('Invalid training data');
  return Math.max(0, Math.min(1, xy / xx));
}

/** @param {number[][]} frames @param {number} h @param {number} [coefficient] */
export function evaluate(frames, h, coefficient = gain) {
  if (!Number.isFinite(coefficient) || coefficient < 0 || coefficient > 1) throw new RangeError('Invalid gain');
  if (!Number.isInteger(h) || h < 1 || h >= frames.length) throw new RangeError('Invalid horizon');
  // Open-loop within each window: no intermediate observations or action at t+h.
  const windows = frames.slice(h).map((row, start) => {
    const end = start + h;
    const hold = frames[start].slice(0, 3);
    const prediction = [...hold];
    for (let i = start; i < end; i++) {
      for (let axis = 0; axis < 3; axis++) {
        prediction[axis] += coefficient * (frames[i][axis + 3] - prediction[axis]);
      }
    }
    const actual = row.slice(0, 3);
    return { start, end, hold, prediction, actual,
      error: distance(prediction, actual), holdError: distance(hold, actual) };
  });
  return {
    windows,
    mean: windows.reduce((sum, w) => sum + w.error, 0) / windows.length,
    holdMean: windows.reduce((sum, w) => sum + w.holdError, 0) / windows.length,
    worst: windows.reduce((a, b) => a.error >= b.error ? a : b),
  };
}

/** @param {ReturnType<typeof evaluate>} result @param {string} scene */
export function toCSV(result, scene) {
  return [
    'pbench_real_scene,episode,start,end,hold_x_mm,hold_y_mm,hold_z_mm,pred_x_mm,pred_y_mm,pred_z_mm,obs_x_mm,obs_y_mm,obs_z_mm,error_mm,hold_error_mm',
    ...result.windows.map(w => [scene, 0, w.start, w.end, ...w.hold, ...w.prediction,
      ...w.actual, w.error, w.holdError].join(',')),
  ].join('\r\n');
}

/** One fit per recording, shared across all prediction horizons.
 * @param {Record<string, number[][]>} episodes */
export function crossValidate(episodes) {
  return Object.entries(episodes).flatMap(([id, frames]) => {
    const coefficient = fitGain(episodes, id);
    return horizons.map(h => {
      const fitted = evaluate(frames, h, coefficient);
      const fixed = evaluate(frames, h);
      return { id, coefficient, h, count: fitted.windows.length, fitted: fitted.mean,
        fixed: fixed.mean, hold: fixed.holdMean, worstEnd: fitted.worst.end };
    });
  });
}

/** @param {ReturnType<typeof crossValidate>} rows */
export function transferCSV(rows) {
  return [
    'held_out_scene,episode,fit_gain,fixed_gain,horizon_frames,windows,fit_mm,fixed_mm,hold_mm,worst_fit_end_frame',
    ...rows.map(r => [r.id, 0, r.coefficient, gain, r.h, r.count, r.fitted, r.fixed, r.hold, r.worstEnd].join(',')),
  ].join('\r\n');
}
