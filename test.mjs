import assert from 'node:assert/strict';
import test from 'node:test';
import { readData, reviewEvents } from './reader.mjs';
const bytes = s => new TextEncoder().encode(s);
async function collect(events) { const rows = []; for await (const e of events) rows.push(e); return rows; }

test('arbitrary byte splits preserve UTF-8 and CRLF', async () => {
  const body = bytes(': comment\r\n\r\ndata: {"content":"₹50","done":true}\r\n\r\n');
  const expected = [{ type: 'text', text: '₹50' }, { type: 'complete' }];
  for (let i = 0; i <= body.length; i++) {
    assert.deepEqual(await collect(reviewEvents([body.slice(0, i), body.slice(i)])), expected);
  }
});
test('data lines join and unknown fields are ignored', async () => {
  assert.deepEqual(await collect(readData([bytes('event: log\rdata: a\rdata:b\r\r')])), ['a\nb']);
});
test('dropped connections stay distinguishable from success', async () => {
  await assert.rejects(collect(reviewEvents([bytes('data: {"content":"part"}\n\n')])), /terminal/);
  await assert.rejects(collect(reviewEvents([bytes('data: {"done":true}\n')])), /terminal/);
});
test('server error is terminal', async () => {
  assert.deepEqual(await collect(reviewEvents([bytes('data: {"error":"sample failure"}\n\n')])),
                   [{ type: 'error', message: 'sample failure' }]);
});
test('malformed UTF-8 and invalid JSON fail', async () => {
  await assert.rejects(collect(readData([Uint8Array.of(255)])));
  await assert.rejects(collect(reviewEvents([bytes('data: ?\n\n')])), SyntaxError);
});
test('line and event limits apply across chunks', async () => {
  await assert.rejects(collect(readData([bytes('data: 12'), bytes('34')], 8)), /line/);
  await assert.rejects(collect(readData([bytes('data:abc\ndata:def\ndata:ghi\n\n')], 10)), /event/);
});
