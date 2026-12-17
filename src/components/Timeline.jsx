import { For } from 'solid-js';
import { demoData, STAGES } from '../lib/sleep.mjs';
import SleepDays from './SleepDays.jsx';

const TICKS = ['12:00', '18:00', '00:00', '06:00', '12:00'];

export default function Timeline({ published }) {
  return (
    <main>
      <header class="header">
        <div class="legend" aria-label="睡眠段階">
          <For each={STAGES}>
            {({ name, label }) => <span lang="en"><i class={name} />{label}</span>}
          </For>
          <span lang="en"><i class="rhythm" />estimated sleep rhythm</span>
        </div>
        <div class="axis" aria-label="前日の正午から当日の正午まで">
          <span />
          <div class="ticks" aria-hidden="true">
            <For each={TICKS}>
              {(time, index) => <span style={{ left: `${index() * 25}%` }}>{time}</span>}
            </For>
          </div>
        </div>
      </header>
      <SleepDays data={published ?? demoData()} />
    </main>
  );
}
