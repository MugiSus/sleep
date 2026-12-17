import { For } from 'solid-js';
import { demoData, STAGES } from '../lib/sleep.mjs';
import SleepDays, { STAGE_CLASSES } from './SleepDays.jsx';

const TICKS = ['12:00', '18:00', '00:00', '06:00', '12:00'];
const LEGEND_ITEM = 'inline-flex items-center gap-[5px] whitespace-nowrap [&>i]:h-[8px] [&>i]:w-[13px]';

export default function Timeline({ published }) {
  return (
    <main class="mx-auto grid max-w-[1120px] grid-cols-[max-content_minmax(0,1fr)] gap-x-[8px] px-2.5 pb-4.5 text-[10px] text-muted xs:px-3.5 sm:px-6 sm:pb-6 sm:text-[11px]">
      <header class="sticky top-0 z-2 col-span-full grid grid-cols-subgrid bg-background pt-4 sm:pt-5">
        <div
          class="col-span-full mb-3 flex flex-wrap items-center gap-x-2 gap-y-[4px] leading-4 text-legend xs:gap-x-2.5 xs:text-[11px] sm:gap-x-[15px]"
          aria-label="睡眠段階"
        >
          <For each={STAGES}>
            {({ name, label }) => (
              <span class={LEGEND_ITEM} lang="en">
                <i class={STAGE_CLASSES[name]} />{label[0].toUpperCase() + label.slice(1)}
              </span>
            )}
          </For>
          <div class="flex flex-auto flex-wrap gap-[inherit]">
            <span class={LEGEND_ITEM} lang="en">
              <i class="bg-rhythm-stripes outline-1 outline-dashed -outline-offset-1 outline-white" />Estimated sleep rhythm
            </span>
            <a class="ml-auto underline-offset-2 hover:underline" href={import.meta.env.SITE}>sleep.mugisus.me</a>
          </div>
        </div>
        <div class="col-start-2 grid h-[26px] items-center pb-2" aria-label="前日の正午から当日の正午まで">
          <div class="relative h-[14px] leading-[14px]" aria-hidden="true">
            <For each={TICKS}>
              {(time, index) => (
                <span
                  class="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full"
                  style={{ left: `${index() * 25}%` }}
                >{time}</span>
              )}
            </For>
          </div>
        </div>
      </header>
      <SleepDays data={published ?? demoData()} />
    </main>
  );
}
