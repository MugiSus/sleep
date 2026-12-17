import { createSignal, For, onCleanup, Show } from 'solid-js';
import { demoData, STAGES } from '../lib/sleep.mjs';
import SleepDays from './SleepDays.jsx';

const TICKS = ['12:00', '18:00', '00:00', '06:00', '12:00'];

export default function Timeline(props) {
  const [data, setData] = createSignal(props.published ?? demoData());
  const [sample, setSample] = createSignal(!props.published);
  const [status, setStatus] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  let input;
  let worker;

  onCleanup(() => worker?.terminate());

  async function loadFile() {
    const file = input.files[0];
    if (!file) return;

    setBusy(true);
    setStatus('');
    try {
      worker = new Worker(new URL('../lib/import.worker.mjs', import.meta.url), { type: 'module' });
      const result = await new Promise((resolve, reject) => {
        worker.onmessage = (event) => resolve(event.data);
        worker.onerror = reject;
        worker.postMessage(file);
      });
      if (result.error) {
        setStatus(result.error);
        return;
      }
      window.scrollTo(0, 0);
      setData(result.data);
      setSample(false);
      if (result.unsupported) {
        setStatus(`未対応の記録 ${result.unsupported} 件は表示していません。`);
      }
    } catch {
      setStatus('ファイルを読み込めませんでした。');
    } finally {
      worker?.terminate();
      input.value = '';
      setBusy(false);
    }
  }

  return (
    <main>
      <header class="header">
        <div class="heading">
          <h1>睡眠</h1>
          <div class="actions">
            <span class="sample">{sample() ? 'サンプル' : '実測データ'}</span>
            <button type="button" onClick={() => input.click()} disabled={busy()}>
              {busy() ? '読み込み中…' : 'データを開く'}
            </button>
            <input ref={input} type="file" accept=".zip,.json" hidden onChange={loadFile} />
          </div>
        </div>
        <Show when={status()}>
          <p class="import-status" role="status">{status()}</p>
        </Show>
        <div class="legend" aria-label="睡眠段階">
          <For each={STAGES}>
            {({ name, label, short }) => <span><i class={name} />{short ?? label}</span>}
          </For>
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
      <Show when={data()} keyed>{(timeline) => <SleepDays data={timeline} />}</Show>
    </main>
  );
}
