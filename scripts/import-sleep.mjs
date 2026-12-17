import { openAsBlob } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { importSleep } from '../src/lib/import.mjs';

const source = process.argv[2];
if (!source) throw new Error('Usage: npm run import -- <export.zip|timeline.json>');

const file = new File([await openAsBlob(source)], basename(source));
const { data, unsupported } = await importSleep(file);

await mkdir('private', { recursive: true });
await writeFile('private/timeline.json', JSON.stringify(data), { mode: 0o600 });
console.log(`Imported ${data.rows.length} days. Skipped ${unsupported} unsupported samples.`);
