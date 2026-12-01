import { createReadStream } from 'node:fs';
import { reviewEvents } from './reader.mjs';

try {
  const args = process.argv.slice(2);
  const summary = args.includes('--summary');
  const files = args.filter(arg => arg !== '--summary');
  if (files.length > 1) throw new Error('Usage: node replay.mjs [--summary] [file]');
  const file = files[0] ?? new URL('./review.sse', import.meta.url);
  const counts = { progress: 0, text: 0, complete: 0, error: 0 };
  for await (const event of reviewEvents(createReadStream(file, { highWaterMark: 7 }))) {
    counts[event.type]++;
    if (!summary) console.log(JSON.stringify(event));
    if (event.type === 'error') process.exitCode = 1;
  }
  if (summary) console.log(JSON.stringify(counts));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
