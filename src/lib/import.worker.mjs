import { importSleep } from './import.mjs';

self.onmessage = async ({ data: file }) => {
  try {
    self.postMessage(await importSleep(file));
  } catch (error) {
    self.postMessage({ error: error.message || 'ファイルを読み込めませんでした。' });
  }
};
