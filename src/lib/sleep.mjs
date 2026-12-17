export const MINUTES_PER_DAY = 24 * 60;
const MINUTE = 60_000;
const DAY = MINUTES_PER_DAY * MINUTE;
const JST = 9 * 60 * MINUTE;
const MAX_DAYS = 20_000;

// The order is part of the normalized file format.
export const STAGES = [
  { name: 'deep', label: 'deep sleep', key: 'PROFESSIONAL_SLEEP_DEEP' },
  { name: 'light', label: 'light sleep', key: 'PROFESSIONAL_SLEEP_SHALLOW' },
  { name: 'rem', label: 'REM sleep', key: 'PROFESSIONAL_SLEEP_DREAM' },
  { name: 'awake', label: 'awake', key: 'PROFESSIONAL_SLEEP_WAKE' },
  { name: 'nap', label: 'nap', key: 'PROFESSIONAL_SLEEP_NOON' },
];
const CODES = new Map(STAGES.map(({ key }, index) => [key, index]));

export function clock(offset) {
  const minutes = Math.floor(offset + MINUTES_PER_DAY / 2) % MINUTES_PER_DAY;
  return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':');
}

export function dateFor(latest, index) {
  return new Date(Date.parse(latest) - index * DAY).toISOString().slice(0, 10);
}

export function validateData(data) {
  const { latest, rows } = data ?? {};
  if (
    typeof latest !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(latest) ||
    !Number.isFinite(Date.parse(latest)) || dateFor(latest, 0) !== latest ||
    !Array.isArray(rows) || !rows.length || rows.length > MAX_DAYS
  ) {
    throw new Error('データの形式が正しくありません。');
  }
  for (const row of rows) {
    if (!Array.isArray(row)) throw new Error('日別のデータが正しくありません。');
    let previousEnd = 0;
    for (const segment of row) {
      if (!Array.isArray(segment) || segment.length !== 3) {
        throw new Error('睡眠区間の形式が正しくありません。');
      }
      const [start, end, stage] = segment;
      if (
        !Number.isFinite(start) || !Number.isFinite(end) ||
        start < previousEnd || end <= start || end > MINUTES_PER_DAY ||
        !Number.isInteger(stage) || stage < 0 || stage >= STAGES.length
      ) {
        throw new Error('睡眠区間の値が正しくありません。');
      }
      previousEnd = end;
    }
  }
  return { latest, rows };
}

// A row is named for the date on which its noon-to-noon interval ends.
const rowDay = ms => Math.floor((ms + JST + DAY / 2) / DAY);

export function convertHuawei(records) {
  const points = [];
  let unsupported = 0;
  for (const record of records) {
    if (record?.type !== 9 || !Array.isArray(record.samplePoints)) continue;
    for (const { key, startTime, endTime } of record.samplePoints) {
      const stage = CODES.get(key);
      if (stage === undefined) {
        unsupported++;
        continue;
      }
      if (!Number.isSafeInteger(startTime) || !Number.isSafeInteger(endTime) || endTime <= startTime) {
        throw new Error('睡眠データに無効な時刻があります。');
      }
      points.push([startTime, endTime, stage]);
    }
  }
  if (!points.length) throw new Error('対応する睡眠記録がありません。');
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const first = rowDay(points[0][0]);
  const last = rowDay(points.at(-1)[1] - 1);
  if (last - first >= MAX_DAYS) throw new Error('データの期間が長すぎます。');
  const rows = Array.from({ length: last - first + 1 }, () => []);

  for (let i = 0; i < points.length; i++) {
    const [start, end, stage] = points[i];
    if (end > points[i + 1]?.[0]) throw new Error('重複する睡眠区間があります。');

    let cursor = start;
    while (cursor < end) {
      const day = rowDay(cursor);
      const noon = day * DAY - JST - DAY / 2;
      const stop = Math.min(end, noon + DAY);
      const from = (cursor - noon) / MINUTE;
      const to = (stop - noon) / MINUTE;
      const row = rows[last - day];
      const previous = row.at(-1);
      if (previous && previous[1] === from && previous[2] === stage) {
        previous[1] = to;
      } else {
        row.push([from, to, stage]);
      }
      cursor = stop;
    }
  }
  const latest = new Date(last * DAY).toISOString().slice(0, 10);
  return { data: validateData({ latest, rows }), unsupported };
}

export function demoData() {
  // Keep the synthetic timeline deterministic across the server and browser.
  let seed = 48271;
  const random = () => {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  };
  const rows = Array.from({ length: 730 }, (_, i) => {
    if (i % 47 === 32) return [];
    const start = Math.round(620 + 120 * Math.sin(i / 35) + 180 * (random() - 0.5));
    const end = Math.min(1400, start + 380 + Math.round(random() * 190));
    const row = [];
    let cursor = start;
    while (cursor < end) {
      const j = row.length;
      const stage = j % 7 === 2 ? 0 : j % 7 === 5 ? 2 : j % 11 === 6 ? 3 : 1;
      const next = Math.min(end, cursor + Math.round(9 + random() * 42));
      row.push([cursor, next, stage]);
      cursor = next;
    }
    return row;
  });
  return { latest: '2026-01-01', rows };
}
