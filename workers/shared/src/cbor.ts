// CBOR, only the part our messages use: whole numbers, byte strings, text, arrays, maps with text keys, true, false, null.
// Reading is strict. Anything else, a repeated key, a longer form than needed or bytes left over is refused, so one message
// has exactly one spelling and there is nothing to hide in it.
export type Value = number | boolean | null | string | Uint8Array | Value[] | { [k: string]: Value | undefined };

const utf8 = new TextEncoder(), text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

export function encode(v: Value): Uint8Array<ArrayBuffer> {
  const out: Uint8Array[] = [];
  const head = (major: number, n: number) => {
    const b = n < 24 ? new Uint8Array([major | n]) : new Uint8Array(n < 256 ? 2 : n < 65536 ? 3 : n < 2 ** 32 ? 5 : 9);
    const d = new DataView(b.buffer);
    if (b.length === 2) { b[0] = major | 24; b[1] = n; }
    else if (b.length === 3) { b[0] = major | 25; d.setUint16(1, n); }
    else if (b.length === 5) { b[0] = major | 26; d.setUint32(1, n); }
    else if (b.length === 9) { b[0] = major | 27; d.setBigUint64(1, BigInt(n)); }
    out.push(b);
  };
  const put = (x: Value) => {
    if (x === null) out.push(new Uint8Array([0xf6]));
    else if (typeof x === 'boolean') out.push(new Uint8Array([x ? 0xf5 : 0xf4]));
    else if (typeof x === 'number') {
      if (!Number.isSafeInteger(x)) throw new Error('cbor: whole numbers only');
      if (x >= 0) head(0x00, x); else head(0x20, -1 - x);
    }
    else if (typeof x === 'string') { const b = utf8.encode(x); head(0x60, b.length); out.push(b); }
    else if (x instanceof Uint8Array) { head(0x40, x.length); out.push(x); }
    else if (Array.isArray(x)) { head(0x80, x.length); x.forEach(put); }
    else {
      const e = Object.entries(x).filter(([, y]) => y !== undefined);
      head(0xa0, e.length);
      for (const [k, y] of e) { put(k); put(y as Value); }
    }
  };
  put(v);
  const all = new Uint8Array(out.reduce((n, b) => n + b.length, 0));
  let at = 0;
  for (const b of out) { all.set(b, at); at += b.length; }
  return all;
}

/** Byte strings in the answer are windows on `b`, not copies: a box of a megabyte costs nothing to read. */
export function decode(b: Uint8Array): Value {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let at = 0;
  const bad = (): never => { throw new Error('cbor'); };
  const take = (n: number) => { if (n > b.length - at) bad(); const s = b.subarray(at, at + n); at += n; return s; };
  const size = (info: number): number => {
    if (info < 24) return info;
    const width = info === 24 ? 1 : info === 25 ? 2 : info === 26 ? 4 : info === 27 ? 8 : bad();
    const from = at; take(width);
    const n = width === 1 ? d.getUint8(from) : width === 2 ? d.getUint16(from) : width === 4 ? d.getUint32(from) : Number(d.getBigUint64(from));
    if (n > Number.MAX_SAFE_INTEGER || n < (width === 1 ? 24 : width === 2 ? 256 : width === 4 ? 65536 : 2 ** 32)) bad();
    return n;
  };
  const get = (depth: number): Value => {
    if (depth > 8) bad();
    const first = take(1)[0], major = first >> 5;
    if (major === 7) return first === 0xf4 ? false : first === 0xf5 ? true : first === 0xf6 ? null : bad();
    const n = size(first & 31);
    if (major === 0) return n;
    if (major === 1) return -1 - n;
    if (major === 2) return take(n);
    if (major === 3) return text.decode(take(n));
    if (n > b.length - at) bad();   // every item takes a byte at least: a tiny message cannot claim a billion items
    if (major === 4) return Array.from({ length: n }, () => get(depth + 1));
    if (major === 5) {
      const o: Record<string, Value> = Object.create(null);
      for (let i = 0; i < n; i++) {
        const k = get(depth + 1);
        if (typeof k !== 'string' || k in o) return bad();
        o[k] = get(depth + 1);
      }
      return o;
    }
    return bad();
  };
  const v = get(0);
  if (at !== b.length) bad();
  return v;
}
