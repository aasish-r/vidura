// The packed parts of a PDF carry a checksum (Adler-32, inside zlib) that readers of PDFs ignore. One damaged byte can move every date on a paper together and still add
// up, and only this shows it. Some programs write a wrong checksum on a good file, so damage is a reason to ask and not to refuse.
const MOST = { streams: 400, bytes: 30_000_000 };

/** True when a packed part does not match its own checksum. False when all do, when there is none to check, or when the file is locked and it cannot be seen. */
export async function isDamaged(file: Uint8Array): Promise<boolean> {
  const text = new TextDecoder('latin1').decode(file); if (/\/Encrypt\b/.test(text)) return false;                      // one letter for each byte
  let left = MOST.bytes, seen = 0;
  for (const m of text.matchAll(/>>\s*stream\r?\n/g)) {
    const from = m.index + m[0].length, dict = text.slice(Math.max(text.lastIndexOf(' obj', m.index), m.index - 4000, 0), m.index), end = text.indexOf('endstream', from); if (end < 0) break;
    if (!/\/Filter\s*\[?\s*\/FlateDecode\b/.test(dict) || /\/Subtype\s*\/Image\b|\/Length1\b/.test(dict)) continue;     // pictures and fonts hold no dates
    if (++seen > MOST.streams) return false;
    // The length may be written elsewhere in the file. Then the part ends before the line end that stands in front of "endstream".
    const told = /\/Length\s+(\d+)(?!\s+\d+\s+R)\b/.exec(dict)?.[1], ends = [...new Set([told && from + +told <= end ? from + +told : end, text.slice(from, end).replace(/\r?\n$/, '').length + from, end - (text[end - 1] === '\n' ? 1 : 0), end])];
    let good = false;
    for (const to of ends) { const n = await unpacks(file.slice(from, to), left); if (n === undefined) continue; good = true; left -= n; break; }
    if (!good) return true; if (left <= 0) return false;                                                                // too much to look at. The reader has limits of its own
  }
  return false;
}
/** How many bytes come out, up to `most`. Undefined when the browser's own unpacker finds the data or its checksum wrong. */
async function unpacks(data: Uint8Array<ArrayBuffer>, most: number): Promise<number | undefined> {
  const pipe = new DecompressionStream('deflate'), into = pipe.writable.getWriter(), out = pipe.readable.getReader(); let n = 0;
  into.write(data).catch(() => {}); into.close().catch(() => {});
  try { for (;;) { const { value, done } = await out.read(); if (done) return n; n += value.length; if (n > most) { void out.cancel().catch(() => {}); return n; } } } catch { return undefined; }
}
