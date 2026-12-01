/** Decode the data fields used by a review stream. Limits are UTF-16 code units. */
export async function* readData(chunks, limit = 1024 * 1024) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('invalid event limit');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let line = [], lineLength = 0, data = [], eventSize = 0, skipLF = false;

  function* consume(text) {
    for (const segment of text.split(/(\r|\n)/)) {
      if (!segment) continue;
      if (skipLF && segment === '\n') { skipLF = false; continue; }
      skipLF = segment === '\r';
      if (segment !== '\r' && segment !== '\n') {
        lineLength += segment.length;
        if (lineLength > limit) throw new Error('line exceeds limit');
        line.push(segment);
        continue;
      }
      const value = line.join('');
      line = [];
      lineLength = 0;
      if (!value) {
        if (data.length) yield data.join('\n');
        data = [];
        eventSize = 0;
      } else if (value === 'data' || value.startsWith('data:')) {
        const payload = value.slice(5).replace(/^ /, '');
        eventSize += payload.length + (data.length ? 1 : 0);
        if (eventSize > limit) throw new Error('event exceeds limit');
        data.push(payload);
      }
    }
  }
  for await (const bytes of chunks) yield* consume(decoder.decode(bytes, { stream: true }));
  yield* consume(decoder.decode());
}

export async function* reviewEvents(chunks) {
  for await (const data of readData(chunks)) {
    const e = JSON.parse(data);
    if (!e || Array.isArray(e) || typeof e !== 'object') throw new Error('invalid review event');
    if (typeof e.error === 'string') {
      yield { type: 'error', message: e.error };
      return;
    }
    if (typeof e.status === 'string') yield { type: 'progress', text: e.status };
    if (typeof e.content === 'string') yield { type: 'text', text: e.content };
    if (e.done === true) {
      yield { type: 'complete' };
      return;
    }
  }
  throw new Error('connection ended before a terminal review event');
}
