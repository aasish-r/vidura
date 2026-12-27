// The packed parts of a PDF carry a checksum (Adler-32, inside zlib) that readers of PDFs ignore. One damaged byte can move every date on a paper together and still add
// up, and only this shows it. Some programs write a wrong checksum on a good file, so damage is a reason to ask and not to refuse.
const MOST = { streams: 400, bytes: 30_000_000 };

/** What stands before a part: at most this much of it is read. */
const BEFORE = 4000, PART = />>\s*stream\r?\n/g;

/** True when a packed part does not match its own checksum. False when all do, when there is none to check, or when the file is locked and it cannot be seen. */
export async function isDamaged(file: Uint8Array): Promise<boolean> {
  const text = new TextDecoder('latin1').decode(file); if (/\/Encrypt\b/.test(text)) return false;                      // one letter for each byte
  // Each part begins behind the end of the one before it, so nothing is gone through twice. A file can be made of beginnings that all share one far end.
  let left = MOST.bytes, seen = 0, behind = 0;
  for (const m of text.matchAll(PART)) {
    if (m.index < behind) continue; if (++seen > MOST.streams) return false;
    const from = m.index + m[0].length, end = text.indexOf('endstream', from); if (end < 0) break; behind = end;
    const near = text.slice(Math.max(m.index - BEFORE, 0), m.index), dict = near.slice(Math.max(near.lastIndexOf(' obj'), 0));
    if (!/\/Filter\s{0,20}(?:\[\s{0,20})?\/FlateDecode\b/.test(dict) || /\/Subtype\s*\/Image\b|\/Length1\b/.test(dict)) continue;     // pictures and fonts hold no dates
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

const WIDTHS = /\/Widths\s{0,20}\[([^\][]{0,20000})\]/g, GAP = /[\0\t\n\f\r ]+/, ONE = /^-?(?:\d+\.?\d*|\.\d+)$/;
// GAP: what a PDF calls a space. JavaScript's `\s` has more of them, and pdf.js then reads two widths as one.
/** True when a font's list of widths, which stands unpacked and has no checksum, is no list of numbers or not as long as it says. Letters then stand elsewhere: "< 100" is read as "< 10". For a lab's report alone, where no sum would notice it. */
export function badWidths(file: Uint8Array): boolean {
  const text = new TextDecoder('latin1').decode(file); if (/\/Widths\s{0,20}\[[^\]]{0,20000}(?:$|endobj)/.test(text)) return true;
  for (const m of text.matchAll(WIDTHS)) {
    const from = text.lastIndexOf(' obj', m.index), end = text.indexOf('endobj', m.index), font = text.slice(Math.max(from, m.index - 4000), end < 0 ? m.index + 4000 : end), of = (key: string) => new RegExp(`/${key}\\s{1,20}(\\d{1,5})(?!\\d)(?!\\s+\\d+\\s+R)`).exec(font)?.[1], [a, b] = [of('FirstChar'), of('LastChar')], all = m[1].split(GAP).filter(Boolean);
    if (all.some((w) => !ONE.test(w) || +w > 5000) || (a && b && all.length !== +b - +a + 1)) { if (!/\d\s+\d+\s+R\b/.test(m[1])) return true; }
  }
  return false;
}
