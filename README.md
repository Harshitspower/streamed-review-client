# Streamed Review Client

An HTTP request can succeed and start sending a report, then disconnect halfway through. A client that treats the end of the connection as success can present an incomplete financial review as final. This Node.js reference client exposes progress, text, completion and service errors as separate events.

## Replay a review

```sh
node replay.mjs
node --test test.mjs
```

The included fictional stream is replayed in seven-byte chunks. It produces one progress event, two text fragments and one completion. Try deleting the final event from a copy of `review.sse` and run `node replay.mjs your-copy.sse`. The process reports the interruption and exits with status 1. It never resubmits the document.

## Use the reader

```js
import { reviewEvents } from './reader.mjs';

export async function displayReview(response, render) {
  if (!response.ok || !response.body) throw new Error('Review stream unavailable');
  for await (const event of reviewEvents(response.body)) render(event);
}
```

The decoder preserves partial UTF-8 sequences, accepts CR, LF and CRLF line endings, joins multiline data fields, and ignores heartbeat comments. It limits each line and assembled data event to 1,048,576 UTF-16 code units by default. The consumer can render each text fragment immediately and mark the report final on the completion event.

This project implements the JSON-over-SSE subset used by the example, including a terminal error event. Reconnection, event IDs and deciding whether an interrupted review can be resumed belong to the API contract. The included tests exercise byte splits, invalid data, bounds and premature closure.

Node.js 22+ and the standard library. [Harshit's engineering portfolio](https://github.com/Harshitspower)

[View the verified CLI example and its output](docs/example-output.md).
