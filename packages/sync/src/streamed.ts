/** Bytes as a stream, piece by piece, so that what unpacks to far too much is stopped early. Not through a Blob: in Safari's engine a page that had come back from Google could not read one of its own (`NotReadableError`), and copying stopped right after signing in (1 January 2027). */
export function streamed(b: Uint8Array): ReadableStream<Uint8Array<ArrayBuffer>> {
  let at = 0;
  return new ReadableStream({ pull(c) { if (at < b.length) { c.enqueue(new Uint8Array(b.subarray(at, at + PIECE))); at += PIECE; } else c.close(); } });
}
const PIECE = 65_536;
