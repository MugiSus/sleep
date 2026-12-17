import { blur, range } from 'd3-array';
import { area, curveBasis } from 'd3-shape';
import { For } from 'solid-js';
import { MINUTES_PER_DAY } from '../lib/sleep.mjs';

const RADIANS = 2 * Math.PI / MINUTES_PER_DAY;
const SMOOTHING_RADIUS = 3;

export default function SleepRhythm({ rows }) {
  const x = new Float64Array(rows.length);
  const y = new Float64Array(rows.length);
  const minutes = new Float64Array(rows.length);
  const observed = new Float64Array(rows.length);

  // Integrate the clock's unit vector over each interval. Splitting one
  // interval into several sleep stages leaves its contribution unchanged.
  rows.forEach((row, i) => {
    for (const [start, end, stage] of row) {
      if (stage >= 3) continue; // awake and nap
      x[i] += Math.sin(end * RADIANS) - Math.sin(start * RADIANS);
      y[i] += Math.cos(start * RADIANS) - Math.cos(end * RADIANS);
      minutes[i] += end - start;
      observed[i] = 1;
    }
  });

  // Smooth across dates, giving missing days no weight in the mean duration.
  for (const values of [x, y, minutes, observed]) blur(values, SMOOTHING_RADIUS);

  let previous = 0;
  let left = Infinity;
  let right = -Infinity;
  const bounds = rows.map((_, i) => {
    if (observed[i] <= 0 || !Math.hypot(x[i], y[i])) return null;
    const phase = Math.atan2(y[i], x[i]) / RADIANS;
    // Unwrap before fitting so a crossing at noon follows the short arc.
    const center = phase + Math.round((previous - phase) / MINUTES_PER_DAY) * MINUTES_PER_DAY;
    previous = center;
    const half = minutes[i] / observed[i] / 2;
    left = Math.min(left, center - half);
    right = Math.max(right, center + half);
    return [center - half, center + half];
  });

  const path = area()
    .defined(d => d !== null)
    .x0(d => d[0])
    .x1(d => d[1])
    .y((_, i) => i - 0.5)
    .curve(curveBasis)([bounds[0], ...bounds, bounds.at(-1)]);
  if (!path) return null;

  // Clip the same continuous ribbon into the 24-hour clock on each turn.
  const turns = range(Math.floor(left / MINUTES_PER_DAY), Math.ceil(right / MINUTES_PER_DAY));
  return (
    <div class="rhythm-band rhythm" aria-hidden="true">
      <svg width="0" height="0">
        <defs>
          <path id="rhythm-path" d={path} />
          <clipPath id="rhythm-clip" clipPathUnits="objectBoundingBox">
            <For each={turns}>
              {turn => (
                <use
                  href="#rhythm-path"
                  transform={`translate(${-turn} 0) scale(${1 / MINUTES_PER_DAY} ${1 / rows.length})`}
                />
              )}
            </For>
          </clipPath>
        </defs>
      </svg>
    </div>
  );
}
