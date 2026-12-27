// The code that another phone reads with its camera, at level L. The link for a second device is under 100 bytes and always fits version 5. The link of a group carries two names, in any script,
// and takes the smallest of the versions up to 9 that holds it.
// Written out here because the libraries for it are many times larger than the few cases we need. Its test reads it back with someone else's reader.
interface Version { size: number; blocks: number; data: number; mends: number; /** The middles of the small targets. */ at: number[]; /** From version 7 on the code says which it is, twice. */ says?: number }
const VERSIONS: Version[] = [
  { size: 37, blocks: 1, data: 108, mends: 26, at: [6, 30] }, { size: 41, blocks: 2, data: 68, mends: 18, at: [6, 34] },
  { size: 45, blocks: 2, data: 78, mends: 20, at: [6, 22, 38], says: 0x07c94 }, { size: 49, blocks: 2, data: 97, mends: 24, at: [6, 24, 42], says: 0x085bc }, { size: 53, blocks: 2, data: 116, mends: 30, at: [6, 26, 46], says: 0x09a99 },
];
/** As many bytes as fit into the largest. A longer link has no code, and is only sent. */
export const MOST = 230;

const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const times = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** The bytes that let a reader mend a smudge. */
function checked(data: Uint8Array, DATA: number, CHECK: number): Uint8Array {
  let by = [1];
  for (let i = 0; i < CHECK; i++) by = [...by, 0].map((c, j) => c ^ times(by[j - 1] ?? 0, EXP[i]));
  const rest = new Uint8Array(DATA + CHECK);
  rest.set(data);
  for (let i = 0; i < DATA; i++) { const lead = rest[i]; if (lead) by.forEach((c, j) => { rest[i + j] ^= times(c, lead); }); }
  return rest.slice(DATA);
}

/** The dark squares, row by row. Throws when the words are too long. */
export function squares(words: string): boolean[][] {
  const bytes = new TextEncoder().encode(words);
  const v = VERSIONS.find((x) => bytes.length <= x.blocks * x.data - 2); if (!v) throw new Error('too long for this code');
  const { size: SIZE, blocks, data } = v, DATA = blocks * data;
  const bits: number[] = [], put = (value: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((value >> i) & 1); };
  put(4, 4); put(bytes.length, 8); for (const b of bytes) put(b, 8);
  put(0, Math.min(4, DATA * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  for (let i = 0; bits.length < DATA * 8; i++) put(i % 2 ? 0x11 : 0xec, 8);
  const words8 = Uint8Array.from({ length: DATA }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));
  // Where there are two blocks they lie in each other: the first byte of each, then the second of each.
  const parts = Array.from({ length: blocks }, (_, b) => words8.slice(b * data, (b + 1) * data)), ends = parts.map((p) => checked(p, data, v.mends));
  const all = [parts, ends].flatMap((ps) => Array.from({ length: ps[0].length }, (_, i) => ps.map((p) => p[i])).flat());

  const dark = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false)), fixed = dark.map((r) => r.slice());
  const set = (x: number, y: number, on: boolean) => { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) { dark[y][x] = on; fixed[y][x] = true; } };
  for (let i = 0; i < SIZE; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const target = (cx: number, cy: number, r: number) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4 && !(r === 2 && d === 1) || (r === 2 && d === 2)); } };
  target(3, 3, 4); target(SIZE - 4, 3, 4); target(3, SIZE - 4, 4);
  const far = SIZE - 7; for (const y of v.at) for (const x of v.at) if (!((x === 6 && (y === 6 || y === far)) || (x === far && y === 6))) target(x, y, 2);        // the three corners have large ones
  if (v.says) for (let i = 0; i < 18; i++) { const on = ((v.says >> i) & 1) === 1, a = Math.floor(i / 3), b = SIZE - 11 + (i % 3); set(a, b, on); set(b, a, on); }
  // Level L and mask 0, with their own ten check bits, twice.
  let rest = 1 << 3; for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
  const how = ((1 << 13) | rest) ^ 0x5412, bit = (i: number) => ((how >> i) & 1) === 1;
  for (let i = 0; i < 15; i++) {
    set(...(i < 6 ? [8, i] : i < 8 ? [8, i + 1] : i === 8 ? [7, 8] : [14 - i, 8]) as [number, number], bit(i));
    set(...(i < 8 ? [SIZE - 1 - i, 8] : [8, SIZE - 15 + i]) as [number, number], bit(i));
  }
  set(8, SIZE - 8, true);

  let n = 0;
  for (let right = SIZE - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let v = 0; v < SIZE; v++) for (const x of [right, right - 1]) {
      const y = up ? SIZE - 1 - v : v;
      if (fixed[y][x]) continue;
      dark[y][x] = (((all[n >> 3] ?? 0) >> (7 - (n & 7))) & 1) === 1 !== ((x + y) % 2 === 0);
      n++;
    }
  }
  return dark;
}
/** One path for an SVG with a view box of `size` squares, the quiet edge included. */
export function qr(words: string): { size: number; path: string } {
  const all = squares(words); return { size: all.length + 8, path: all.flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('') };
}
