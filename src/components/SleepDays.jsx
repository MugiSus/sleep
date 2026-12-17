import { createWindowVirtualizer } from '@tanstack/solid-virtual';
import { createSignal, For, onMount } from 'solid-js';
import { clock, dateFor, MINUTES_PER_DAY, STAGES } from '../lib/sleep.mjs';
import SleepRhythm from './SleepRhythm.jsx';

const ROW_HEIGHT = 12;

export const STAGE_CLASSES = {
  deep: 'bg-deep',
  light: 'bg-light',
  rem: 'bg-rem',
  awake: 'outline-1 outline-dashed -outline-offset-1 outline-awake',
  nap: 'bg-nap',
};

function SleepDay({ date, segments, index, count }) {
  const intervals = segments.map(([start, end, stage]) => ({
    name: STAGES[stage].name,
    label: `${clock(start)}–${clock(end)} ${STAGES[stage].label}`,
    left: `${start / MINUTES_PER_DAY * 100}%`,
    width: `${(end - start) / MINUTES_PER_DAY * 100}%`,
  }));

  return (
    <div
      class="col-span-full grid h-(--row-height) grid-cols-subgrid items-center"
      role="listitem" aria-posinset={index + 1} aria-setsize={count}
    >
      <time class="leading-(--row-height) whitespace-nowrap" dateTime={date} title={date}>
        {date.slice(5).replace('-', '/')}
      </time>
      <div
        class="relative h-[10px] min-w-0 bg-time-ticks before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-line"
        role="img" aria-label={intervals.map(({ label }) => label).join('、') || '記録なし'}
      >
        <For each={intervals}>
          {({ name, label, left, width }) => (
            <span class={`absolute top-0 h-full ${STAGE_CLASSES[name]}`} style={{ left, width }} title={label} aria-hidden="true" />
          )}
        </For>
      </div>
    </div>
  );
}

export default function SleepDays({ data }) {
  // Start with the same rows during prerendering and hydration, then measure the window.
  const [mounted, setMounted] = createSignal(false);
  onMount(() => setMounted(true));
  const days = createWindowVirtualizer({
    count: data.rows.length,
    getScrollElement: () => mounted() ? window : null,
    estimateSize: () => ROW_HEIGHT,
    initialRect: { width: 0, height: 720 },
    overscan: 12,
  });

  return (
    <div
      id="records"
      class="relative col-span-full mb-px grid grid-cols-subgrid content-start [overflow-anchor:none]"
      role="list"
      aria-label="日別の睡眠記録、新しい日付順"
      style={{
        '--row-height': `${ROW_HEIGHT}px`,
        height: `${days.getTotalSize()}px`,
        'padding-top': `${days.getVirtualItems()[0]?.start ?? 0}px`,
      }}
    >
      <SleepRhythm rows={data.rows} />
      <For each={days.getVirtualItems()}>
        {({ index }) => (
          <SleepDay
            index={index}
            count={data.rows.length}
            date={dateFor(data.latest, index)}
            segments={data.rows[index]}
          />
        )}
      </For>
    </div>
  );
}
