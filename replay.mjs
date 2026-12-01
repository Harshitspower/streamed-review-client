import { createReadStream } from 'node:fs';
import { reviewEvents } from './reader.mjs';

try {
  const file = process.argv[2] ?? new URL('./review.sse', import.meta.url);
  for await (const event of reviewEvents(createReadStream(file, { highWaterMark: 7 }))) {
    console.log(JSON.stringify(event));
    if (event.type === 'error') process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
