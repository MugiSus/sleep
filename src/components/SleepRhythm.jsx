import { blur, range } from 'd3-array';
import { area, curveBasis } from 'd3-shape';
import { For } from 'solid-js';
import { MINUTES_PER_DAY } from '../lib/sleep.mjs';

const RADIANS = 2 * Math.PI / MINUTES_PER_DAY;
const LOCAL_RADIUS = 1;
const TREND_RADIUS = 2;
const DURATION_RADIUS = 3;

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

  // Follow the local direction before averaging over a longer window.
  // A wide circular mean can pull opposite sides of a turn together.
  blur(x, LOCAL_RADIUS);
  blur(y, LOCAL_RADIUS);
  const weight = new Float64Array(rows.length);
  const position = new Float64Array(rows.length);
  let previous = 0;
  for (let i = 0; i < rows.length; i++) {
    const strength = Math.hypot(x[i], y[i]);
    if (strength <= Number.EPSILON * rows.length) continue;
    const phase = Math.atan2(y[i], x[i]) / RADIANS;
    previous = phase + Math.round((previous - phase) / MINUTES_PER_DAY) * MINUTES_PER_DAY;
    weight[i] = strength;
    position[i] = previous * strength;
  }

  // Average on the unwrapped time axis. Scattered phases get less weight.
  blur(position, TREND_RADIUS);
  blur(weight, TREND_RADIUS);
  blur(minutes, DURATION_RADIUS);
  blur(observed, DURATION_RADIUS);

  let left = Infinity;
  let right = -Infinity;
  const bounds = rows.map((_, i) => {
    if (observed[i] <= 0 || weight[i] <= Number.EPSILON * rows.length) return null;
    const center = position[i] / weight[i];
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
    <div class="pointer-events-none absolute inset-0 col-start-2" aria-hidden="true">
      <div class="absolute inset-0 bg-rhythm-stripes [clip-path:url(#rhythm-clip)]" />
      <svg
        class="absolute inset-0 z-1 size-full overflow-hidden"
        viewBox={`0 0 ${MINUTES_PER_DAY} ${rows.length}`}
        preserveAspectRatio="none"
      >
        <defs>
          <path id="rhythm-path" d={path} vector-effect="non-scaling-stroke" />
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
        <g class="fill-none stroke-1 stroke-white" stroke-dasharray="3 3">
          <For each={turns}>
            {turn => <use href="#rhythm-path" x={-turn * MINUTES_PER_DAY} />}
          </For>
        </g>
      </svg>
    </div>
  );
}
