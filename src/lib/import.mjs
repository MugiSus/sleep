import { Unzip, UnzipInflate } from 'fflate';
import { convertHuawei, validateData } from './sleep.mjs';

function parseJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('JSONファイルを読み込めませんでした。');
  }
}

// UnzipInflate runs synchronously. Yield each batch before decoding the rest
// of the archive so we never retain the complete set of Health export files.
function* huaweiRecords(bytes) {
  const records = [];
  const archive = new Unzip(entry => {
    if (
      entry.name.startsWith('__MACOSX/') ||
      !entry.name.includes('Health detail data & description/') ||
      !entry.name.endsWith('.json')
    ) return;
    if (entry.compression === 99) throw new Error('暗号化を解除したZIPを選択してください。');

    const decoder = new TextDecoder();
    let json = '';
    entry.ondata = (error, chunk, final) => {
      if (error) throw new Error('ZIPファイルを展開できませんでした。');
      json += decoder.decode(chunk, { stream: !final });
      if (!final) return;
      const list = parseJSON(json);
      if (Array.isArray(list)) {
        for (const record of list) if (record?.type === 9) records.push(record);
      }
    };
    entry.start();
  });
  archive.register(UnzipInflate);

  const chunkSize = 64 * 1024;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const end = offset + chunkSize;
    archive.push(bytes.subarray(offset, end), end >= bytes.length);
    yield* records;
    records.length = 0;
  }
}

export async function importSleep(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.json')) {
    return { data: validateData(parseJSON(await file.text())), unsupported: 0 };
  }
  if (!name.endsWith('.zip')) {
    throw new Error('Huawei HealthのZIPまたは変換済みJSONを選択してください。');
  }
  return convertHuawei(huaweiRecords(new Uint8Array(await file.arrayBuffer())));
}
