// Writes small PDF files for tests: words at places, locks of every kind banks use, and files that are broken or hostile on purpose.
// Our own, because a library would not write a broken file, and because it needs no font: the reader wants words and places, not shapes.
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { deflateSync } from 'node:zlib';

export interface Word { x: number; y: number; s: string; size?: number; to?: 'left' | 'right' | 'middle'; mono?: true }    // y from the top. `to`: which edge x is
export interface Page { words: Word[]; w?: number; h?: number; sideways?: true; raw?: string }
export type Lock = { with: 'rc4-128' | 'aes-128' | 'aes-256'; password: string };
export interface Doc { pages: Page[]; lock?: Lock; plain?: true; catalog?: string; extra?: string[] }                   // plain: streams not compressed

const WIDE: Record<string, number> = { ' ': 278, ',': 278, '.': 278, ':': 278, ';': 278, '/': 278, '-': 333, '(': 333, ')': 333, i: 222, j: 222, l: 222, f: 278, t: 278, r: 333, I: 278, m: 833, w: 722, M: 833, W: 944, '@': 1015, '*': 389 };
const width = (c: string) => WIDE[c] ?? (/[A-Z]/.test(c) ? 667 : /[\x20-\x7e]/.test(c) ? 556 : 600);
export const widthOf = (s: string, size: number) => [...s].reduce((n, c) => n + width(c), 0) * size / 1000;

export function writePdf(d: Doc): Uint8Array {
  const glyphs = new Map<string, number>(), glyph = (c: string) => { if (!glyphs.has(c)) glyphs.set(c, glyphs.size + 1); return glyphs.get(c)!; };
  // Typewriter text keeps every letter at its own place, so a line in two scripts is cut where the script changes.
  const runs = (w: Word): Word[] => (w.mono ? [...w.s.matchAll(/[\x20-\x7e]+|[^\x20-\x7e]+/g)].map((m) => ({ ...w, s: m[0], x: w.x + m.index * 0.6 * (w.size ?? 9) })) : [w]);
  const contents = d.pages.map((p) => {
    if (p.raw !== undefined) return p.raw;                                              // for hostile files: page instructions as they are
    const h = p.h ?? 842;
    return p.words.flatMap(runs).map(({ x, y, s, size = 9, to = 'left', mono }) => {
      const at = to === 'right' ? x - widthOf(s, size) : to === 'middle' ? x - widthOf(s, size) / 2 : x, latin = /^[\x20-\x7e]*$/.test(s);
      const text = latin ? `(${s.replace(/[\\()]/g, '\\$&')})` : `<${[...s].map((c) => glyph(c).toString(16).padStart(4, '0')).join('')}>`;
      // A page stored sideways and turned by its /Rotate: what is right for the reader is up in the file.
      const place = p.sideways ? `0 1 -1 0 ${y.toFixed(2)} ${at.toFixed(2)}` : `1 0 0 1 ${at.toFixed(2)} ${(h - y).toFixed(2)}`;
      return `BT /${latin ? (mono ? 'F3' : 'F1') : 'F2'} ${size} Tf ${place} Tm ${text} Tj ET`;
    }).join('\n');
  });
  const map = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /X def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n${[...glyphs].map(([c, i]) => `1 beginbfchar <${i.toString(16).padStart(4, '0')}> <${Buffer.from(c, 'utf16le').swap16().toString('hex')}> endbfchar`).join('\n')}\nendcmap end end`;
  const objects: (string | { dict: string; data: Buffer })[] = [];
  const add = (o: (typeof objects)[number]) => objects.push(o);
  const stream = (s: string): { dict: string; data: Buffer } => (d.plain ? { dict: '', data: Buffer.from(s, 'latin1') } : { dict: '/Filter /FlateDecode', data: deflateSync(Buffer.from(s, 'latin1')) });
  const first = 9;
  add(`<< /Type /Catalog /Pages 2 0 R ${d.catalog ?? ''} >>`);
  add(`<< /Type /Pages /Count ${d.pages.length} /Kids [${d.pages.map((_, i) => `${first + i * 2} 0 R`).join(' ')}] >>`);
  add(`<< /Type /Font /Subtype /Type1 /BaseFont /Test /FirstChar 32 /LastChar 126 /Widths [${Array.from({ length: 95 }, (_, i) => width(String.fromCharCode(32 + i))).join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor 4 0 R >>`);
  add('<< /Type /FontDescriptor /FontName /Test /Flags 32 /FontBBox [0 -200 1000 900] /ItalicAngle 0 /Ascent 900 /Descent -200 /CapHeight 700 /StemV 80 >>');
  add('<< /Type /Font /Subtype /Type0 /BaseFont /Test2 /Encoding /Identity-H /DescendantFonts [6 0 R] /ToUnicode 7 0 R >>');
  add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Test2 /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 600${glyphs.has(' ') ? ` /W [${glyphs.get(' ')} [278]]` : ''} /FontDescriptor 4 0 R >>`);
  add(stream(map));
  add(`<< /Type /Font /Subtype /Type1 /BaseFont /Test3 /FirstChar 32 /LastChar 126 /Widths [${Array(95).fill(600).join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor 4 0 R >>`);
  d.pages.forEach((p, i) => { const [w, h] = [p.w ?? 595, p.h ?? 842]; add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.sideways ? `${h} ${w}` : `${w} ${h}`}]${p.sideways ? ' /Rotate 90' : ''} /Resources << /Font << /F1 3 0 R /F2 5 0 R /F3 8 0 R >> >> /Contents ${first + 1 + i * 2} 0 R >>`); add(stream(contents[i])); });
  for (const x of d.extra ?? []) add(x);

  const id = createHash('md5').update(contents.join('')).digest(), lock = d.lock && locker(d.lock, id);
  if (lock) add(lock.dict);
  const out: Buffer[] = [Buffer.from('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n', 'latin1')], at: number[] = []; let size = out[0].length;
  const push = (b: Buffer) => { out.push(b); size += b.length; };
  objects.forEach((o, i) => {
    at.push(size); push(Buffer.from(`${i + 1} 0 obj\n`));
    if (typeof o === 'string') push(Buffer.from(o, 'latin1')); else { const data = lock ? lock.close(o.data, i + 1) : o.data; push(Buffer.from(`<< ${o.dict} /Length ${data.length} >>\nstream\n`)); push(data); push(Buffer.from('\nendstream')); }
    push(Buffer.from('\nendobj\n'));
  });
  const xref = size;
  push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /ID [<${id.toString('hex')}> <${id.toString('hex')}>]${lock ? ` /Encrypt ${objects.length} 0 R` : ''} >>\nstartxref\n${xref}\n%%EOF\n`));
  return new Uint8Array(Buffer.concat(out));
}

// ---- locks, as the PDF standard describes them (ISO 32000, "Encryption")
const PAD = Buffer.from('28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A', 'hex');
const md5 = (...b: Buffer[]) => createHash('md5').update(Buffer.concat(b)).digest();
function rc4(key: Buffer, data: Buffer): Buffer {
  const s = Uint8Array.from({ length: 256 }, (_, i) => i), out = Buffer.alloc(data.length); let j = 0;
  for (let i = 0; i < 256; i++) { j = (j + s[i] + key[i % key.length]) & 255; [s[i], s[j]] = [s[j], s[i]]; }
  for (let k = 0, i = 0, q = 0; k < data.length; k++) { i = (i + 1) & 255; q = (q + s[i]) & 255; [s[i], s[q]] = [s[q], s[i]]; out[k] = data[k] ^ s[(s[i] + s[q]) & 255]; }
  return out;
}
const aes = (bits: 128 | 256, key: Buffer, iv: Buffer, data: Buffer, pad: boolean) => { const c = createCipheriv(`aes-${bits}-cbc`, key, iv); c.setAutoPadding(pad); return Buffer.concat([c.update(data), c.final()]); };
const hex = (b: Buffer) => `<${b.toString('hex')}>`;

function locker(l: Lock, id: Buffer): { dict: string; close: (data: Buffer, n: number) => Buffer } {
  const user = Buffer.from(l.password, 'latin1'), owner = Buffer.from('owner-for-tests'), P = -4, perms = Buffer.alloc(4); perms.writeInt32LE(P);
  if (l.with === 'aes-256') {
    const key = randomBytes(32), salt = () => randomBytes(8), hash = (pw: Buffer, s: Buffer, u = Buffer.alloc(0)) => {
      let K = createHash('sha256').update(Buffer.concat([pw, s, u])).digest();
      for (let i = 0; ; i++) {
        const E = aes(128, K.subarray(0, 16), K.subarray(16, 32), Buffer.concat(Array.from({ length: 64 }, () => Buffer.concat([pw, K, u]))), false), mod = E.subarray(0, 16).reduce((a, b) => a + b, 0) % 3;
        K = createHash(['sha256', 'sha384', 'sha512'][mod]).update(E).digest(); if (i >= 63 && E.at(-1)! <= i - 31) break;
      }
      return K.subarray(0, 32);
    };
    const zero = Buffer.alloc(16), [uv, uk, ov, ok] = [salt(), salt(), salt(), salt()], U = Buffer.concat([hash(user, uv), uv, uk]), UE = aes(256, hash(user, uk), zero, key, false);
    const O = Buffer.concat([hash(owner, ov, U), ov, ok]), OE = aes(256, hash(owner, ok, U), zero, key, false);
    const c = createCipheriv('aes-256-ecb', key, null); c.setAutoPadding(false); const Perms = Buffer.concat([c.update(Buffer.concat([perms, Buffer.from([255, 255, 255, 255, 84, 97, 100, 98]), randomBytes(4)])), c.final()]);
    return { dict: `<< /Filter /Standard /V 5 /R 6 /Length 256 /P ${P} /U ${hex(U)} /UE ${hex(UE)} /O ${hex(O)} /OE ${hex(OE)} /Perms ${hex(Perms)} /CF << /StdCF << /CFM /AESV3 /AuthEvent /DocOpen /Length 32 >> >> /StmF /StdCF /StrF /StdCF >>`,
      close: (data) => { const iv = randomBytes(16); return Buffer.concat([iv, aes(256, key, iv, data, true)]); } };
  }
  const many = (k: Buffer, start: Buffer) => { let x = start; for (let i = 0; i < 20; i++) x = rc4(Buffer.from(k.map((b) => b ^ i)), x); return x; };
  const pad = (b: Buffer) => Buffer.concat([b, PAD]).subarray(0, 32); let ok = md5(pad(owner)); for (let i = 0; i < 50; i++) ok = md5(ok);
  const O = many(ok, pad(user)); let key = md5(pad(user), O, perms, id); for (let i = 0; i < 50; i++) key = md5(key);
  const U = Buffer.concat([many(key, md5(PAD, id)), Buffer.alloc(16)]), salted = l.with === 'aes-128';
  const own = (n: number) => md5(key, Buffer.from([n & 255, (n >> 8) & 255, (n >> 16) & 255, 0, 0]), ...(salted ? [Buffer.from('sAlT')] : []));
  return { dict: salted ? `<< /Filter /Standard /V 4 /R 4 /Length 128 /P ${P} /O ${hex(O)} /U ${hex(U)} /CF << /StdCF << /CFM /AESV2 /AuthEvent /DocOpen /Length 16 >> >> /StmF /StdCF /StrF /StdCF >>` : `<< /Filter /Standard /V 2 /R 3 /Length 128 /P ${P} /O ${hex(O)} /U ${hex(U)} >>`,
    close: (data, n) => { if (!salted) return rc4(own(n), data); const iv = randomBytes(16); return Buffer.concat([iv, aes(128, own(n), iv, data, true)]); } };
}
