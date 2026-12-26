// The part of CBOR (RFC 8949) we need: whole and floating numbers, text, bytes, lists, maps, true, false, null
// and undefined, which the core uses for "this field was taken away". In a map, an undefined value is left out.
// It is a published format, so anyone can read an export without our code. Tags and endless lists are refused.

const TEXT = new TextEncoder(), READ = new TextDecoder('utf-8', { fatal: true });

class Writer {
  #b = new Uint8Array(1024); #v = new DataView(this.#b.buffer); #at = 0;
  #room(n: number) {
    if (this.#at + n <= this.#b.length) return;
    const b = new Uint8Array(Math.max(this.#b.length * 2, this.#at + n)); b.set(this.#b.subarray(0, this.#at));
    this.#b = b; this.#v = new DataView(b.buffer);
  }
  #head(kind: number, n: number) {
    this.#room(9); const k = kind << 5;
    if (n < 24) this.#b[this.#at++] = k | n;
    else if (n < 0x100) { this.#b[this.#at++] = k | 24; this.#b[this.#at++] = n; }
    else if (n < 0x10000) { this.#b[this.#at++] = k | 25; this.#v.setUint16(this.#at, n); this.#at += 2; }
    else if (n < 0x100000000) { this.#b[this.#at++] = k | 26; this.#v.setUint32(this.#at, n); this.#at += 4; }
    else { this.#b[this.#at++] = k | 27; this.#v.setBigUint64(this.#at, BigInt(n)); this.#at += 8; }
  }
  #text(s: string) {
    // Short plain text, which is most of it, is written byte by byte: calling the encoder costs more than the work.
    if (s.length < 24) {
      this.#room(s.length + 1); const from = this.#at++;
      let i = 0;
      for (; i < s.length; i++) { const c = s.charCodeAt(i); if (c > 127) break; this.#b[this.#at++] = c; }
      if (i === s.length) { this.#b[from] = 0x60 | i; return; }
      this.#at = from;
    }
    this.#raw(3, TEXT.encode(s));
  }
  #raw(kind: number, b: Uint8Array) { this.#head(kind, b.length); this.#room(b.length); this.#b.set(b, this.#at); this.#at += b.length; }
  put(v: unknown): void {
    if (typeof v === 'string') this.#text(v);
    else if (typeof v === 'number') {
      if (Number.isSafeInteger(v) && !Object.is(v, -0)) { if (v >= 0) this.#head(0, v); else this.#head(1, -1 - v); }
      else { this.#room(9); this.#b[this.#at++] = 0xfb; this.#v.setFloat64(this.#at, v); this.#at += 8; }
    }
    else if (v === null || v === undefined || typeof v === 'boolean') { this.#room(1); this.#b[this.#at++] = v === false ? 0xf4 : v === true ? 0xf5 : v === null ? 0xf6 : 0xf7; }
    else if (Array.isArray(v)) { this.#head(4, v.length); for (const x of v) this.put(x); }
    else if (v instanceof Uint8Array) this.#raw(2, v);
    else if (typeof v === 'object' && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null)) {
      const keys = Object.keys(v).filter((k) => (v as Record<string, unknown>)[k] !== undefined);
      this.#head(5, keys.length); for (const k of keys) { this.#text(k); this.put((v as Record<string, unknown>)[k]); }
    }
    else throw new TypeError('cannot be written');   // a sealed value, a date, a function: never quietly turned into something else
  }
  done(): Uint8Array { return this.#b.slice(0, this.#at); }
}
export function encode(v: unknown): Uint8Array { const w = new Writer(); w.put(v); return w.done(); }

const DEEP = 64;
class Reader {
  #b: Uint8Array; #v: DataView; at = 0;
  /** How many more values may be made. */
  left: number;
  constructor(b: Uint8Array, most: number) { this.left = most; this.#b = b; this.#v = new DataView(b.buffer, b.byteOffset, b.byteLength); }
  #take(n: number): Uint8Array {
    if (n > this.#b.length - this.at) throw new Error('cbor: cut short');
    const s = this.#b.subarray(this.at, this.at + n); this.at += n; return s;
  }
  #count(low: number): number {
    if (low < 24) return low;
    const from = this.at, size = low === 24 ? 1 : low === 25 ? 2 : low === 26 ? 4 : low === 27 ? 8 : 0;
    if (!size) throw new Error('cbor: not supported');
    this.#take(size);
    const n = size === 1 ? this.#v.getUint8(from) : size === 2 ? this.#v.getUint16(from) : size === 4 ? this.#v.getUint32(from) : Number(this.#v.getBigUint64(from));
    if (!Number.isSafeInteger(n)) throw new Error('cbor: number too large');
    return n;
  }
  #text(n: number): string {
    const b = this.#take(n);
    if (n < 24) { let s = ''; for (let i = 0; i < n; i++) { if (b[i] > 127) return READ.decode(b); s += String.fromCharCode(b[i]); } return s; }
    return READ.decode(b);
  }
  get(deep = 0): unknown {
    if (deep > DEEP) throw new Error('cbor: too deep'); if (--this.left < 0) throw new Error('cbor: too many');
    const first = this.#take(1)[0], kind = first >> 5, low = first & 31;
    if (kind === 7) {
      if (first === 0xf4) return false; if (first === 0xf5) return true; if (first === 0xf6) return null; if (first === 0xf7) return undefined;
      if (first === 0xfb) { const at = this.at; this.#take(8); return this.#v.getFloat64(at); }
      throw new Error('cbor: not supported');
    }
    const n = this.#count(low);
    switch (kind) {
      case 0: return n;
      case 1: return -1 - n;
      case 2: return this.#take(n).slice();
      case 3: return this.#text(n);
      case 4: { if (n > this.left) throw new Error('cbor: too many'); const a: unknown[] = []; for (let i = 0; i < n; i++) a.push(this.get(deep + 1)); return a; }
      case 5: {
        const o: Record<string, unknown> = {};
        for (let i = 0; i < n; i++) {
          const k = this.get(deep + 1);
          // `__proto__` would change what the object is. Every other name, `constructor` too, becomes a field of this one new object and of nothing else,
          // and the server then takes only the names it knows (`obj` in protocol.ts).
          if (typeof k !== 'string' || k === '__proto__' || Object.hasOwn(o, k)) throw new Error('cbor: bad key');
          o[k] = this.get(deep + 1);
        }
        return o;
      }
      default: throw new Error('cbor: not supported');
    }
  }
  end() { if (this.at !== this.#b.length) throw new Error('cbor: something left over'); }
}
/** `most`: so many values and no more. A list says how long it is before it is made, so one that is too long costs nothing. */
export function decode(b: Uint8Array, most = Infinity): unknown { const r = new Reader(b, most), v = r.get(); r.end(); return v; }
