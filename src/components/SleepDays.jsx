import { For } from 'solid-js';
import { clock, dateFor, MINUTES_PER_DAY, STAGES } from '../lib/sleep.mjs';
import SleepRhythm from './SleepRhythm.jsx';

export const STAGE_CLASSES = {
  deep: 'bg-deep',
  light: 'bg-light',
  rem: 'bg-rem',
  awake: 'outline-1 outline-dashed -outline-offset-1 outline-awake',
  nap: 'bg-nap',
};

function SleepDay({ date, segments }) {
  return (
    <div class="col-span-full grid h-[12px] grid-cols-subgrid items-center" role="listitem">
      <time class="whitespace-nowrap" dateTime={date} title={date}>
        {date.slice(5).replace('-', '/')}
      </time>
      <div class="time-track" role="group" aria-label={segments.length ? undefined : '記録なし'}>
        <For each={segments}>
          {([start, end, stage]) => (
            <span
              role="img"
              title={`${clock(start)}–${clock(end)} ${STAGES[stage].label}`}
              class={STAGE_CLASSES[STAGES[stage].name]}
              style={{ '--start': start, '--duration': end - start }}
            />
          )}
        </For>
      </div>
    </div>
  );
}

export default function SleepDays({ data }) {
  return (
    <div
      id="records"
      class="relative isolate col-span-full mb-px grid grid-cols-subgrid leading-[12px]"
      role="list"
      aria-label="日別の睡眠記録、新しい日付順"
      style={{ '--minute': `calc(100% / ${MINUTES_PER_DAY})` }}
    >
      <SleepRhythm rows={data.rows} />
      <For each={data.rows}>
        {(segments, index) => <SleepDay date={dateFor(data.latest, index())} segments={segments} />}
      </For>
    </div>
  );
}
