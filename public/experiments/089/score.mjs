// TERRA 089 · inputs: [observed XYZ, commanded XYZ] in mm, indexed at 30 Hz.
export const horizons = [1, 6, 15, 30];
export const gain = 0.35;

/** @param {number[]} a @param {number[]} b */
function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** @param {number[][]} frames @param {number} h */
export function evaluate(frames, h) {
  if (!Number.isInteger(h) || h < 1 || h >= frames.length) throw new RangeError('Invalid horizon');
  // Open-loop within each window: no intermediate observations or action at t+h.
  const windows = frames.slice(h).map((row, start) => {
    const end = start + h;
    const hold = frames[start].slice(0, 3);
    const prediction = [...hold];
    for (let i = start; i < end; i++) {
      for (let axis = 0; axis < 3; axis++) {
        prediction[axis] += gain * (frames[i][axis + 3] - prediction[axis]);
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
