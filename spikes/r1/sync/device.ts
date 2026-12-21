import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib';
import { apply, canon, Clock, empty, join, pack, stamp, unpack, type Change, type Op, type Stamp, type State } from './core.ts';
import { OldKey, Vault, type Item } from './server.ts';

// Stand-in for team R2's envelope. What matters here is what is bound in `aad`.
const KEY = Buffer.alloc(32, 7);
/** Pad so that a size says little: at least 512 bytes, then Padme (at most 12% extra). */
export function padded(n: number) {
  if (n <= 512) return 512;
  const e = Math.floor(Math.log2(n)), s = Math.floor(Math.log2(e)) + 1, m = 2 ** (e - s);
  return Math.ceil(n / m) * m;
}
export function seal(text: string, aad: string): Uint8Array {
  const z = brotliCompressSync(text, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } });
  const body = Buffer.alloc(padded(z.length + 4)); body.writeUInt32LE(z.length); z.copy(body, 4);
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', KEY, iv).setAAD(Buffer.from(aad));
  return Buffer.concat([iv, c.update(body), c.final(), c.getAuthTag()]);
}
export function open(box: Uint8Array, aad: string): string {
  const b = Buffer.from(box), d = createDecipheriv('aes-256-gcm', KEY, b.subarray(0, 12)).setAAD(Buffer.from(aad)).setAuthTag(b.subarray(-16));
  const p = Buffer.concat([d.update(b.subarray(12, -16)), d.final()]);
  return brotliDecompressSync(p.subarray(4, 4 + p.readUInt32LE())).toString();
}
const sum = (b: Uint8Array) => createHash('sha256').update(b).digest().subarray(0, 16);
export class Withheld extends Error {}

export class Device {
  st: State = empty();
  cursor = 0;                          // newest server row taken in
  n = 0;                               // my batch counter
  pending: Change[] = [];              // done here, not yet boxed
  outbox: (Item & { text: string })[] = []; // boxed, not yet acknowledged. The same bytes are resent after a lost reply.
  epoch = 1;
  read = new Map<string, number>();    // device -> last batch number read, to notice a hole
  clock: Clock;
  tag: string;
  vault: Vault;
  constructor(tag: string, vault: Vault, skewMs: () => number, now: () => number) {
    this.tag = tag; this.vault = vault;
    this.clock = new Clock(() => now() + skewMs());
  }
  do(ops: Op[]): Change {
    const c = { s: stamp(this.clock.tick(), this.tag), ops };
    apply(this.st, c); this.pending.push(c);
    return c;
  }
  box() {
    if (!this.pending.length) return;
    const n = ++this.n, text = JSON.stringify(this.pending), box = seal(text, `log|${this.tag}|${n}`);
    this.outbox.push({ n, box, sum: sum(box), text });
    this.pending = [];
  }
  push(loseReply = false) {
    this.box();
    if (!this.outbox.length) return;
    try { this.vault.push(this.tag, this.outbox, this.epoch); }
    catch (e) {
      if (!(e instanceof OldKey)) throw e;
      this.epoch = e.epoch; // a real device fetches the keyring here
      this.outbox = this.outbox.filter(i => i.n > e.lastN).map(i => { const box = seal(i.text, `log|${this.tag}|${i.n}`); return { ...i, box, sum: sum(box) }; });
      this.vault.push(this.tag, this.outbox, this.epoch);
    }
    if (!loseReply) this.outbox = [];
  }
  pull(max = Infinity) {
    const p = this.vault.pull(this.cursor);
    if (p.snap) {
      const s = JSON.parse(p.snap.parts.map((b, i) => open(b, `snap|${p.snap!.upto}|${i}|${p.snap!.parts.length}`)).join(''));
      const other = unpack(s.state);
      for (const v of other.seen.values()) this.clock.saw(v);
      join(this.st, other);
      for (const [d, n] of s.read) this.read.set(d, Math.max(n, this.read.get(d) ?? 0));
      this.cursor = p.snap.upto;
    }
    for (const row of p.rows.slice(0, max)) {
      if (row.n !== (this.read.get(row.dev) ?? 0) + 1) throw new Withheld(`${row.dev}: ${row.n}`);
      for (const c of JSON.parse(open(row.box, `log|${row.dev}|${row.n}`)) as Change[]) { this.clock.saw(c.s); apply(this.st, c); }
      this.read.set(row.dev, row.n); this.cursor = row.seq;
    }
  }
  /** Fold the log. Only when nothing of mine is waiting, so the snapshot equals the log up to my cursor. */
  compact(stopAfterParts = Infinity): boolean {
    if (this.pending.length || this.outbox.length || !this.cursor) return false;
    const text = JSON.stringify({ state: pack(this.st), read: [...this.read] }), size = 200, parts: string[] = [];
    for (let i = 0; i < text.length; i += size) parts.push(text.slice(i, i + size));
    const id = this.vault.snapBegin(this.cursor, parts.length);
    for (let i = 0; i < parts.length; i++) {
      if (i >= stopAfterParts) return false; // the app was closed half-way
      this.vault.snapPart(id, i, seal(parts[i], `snap|${this.cursor}|${i}|${parts.length}`));
    }
    return this.vault.snapCommit(id);
  }
  canon() { return canon(this.st); }
}
/** Undo is a new change. It puts back only what the first change still owns. */
export function undoOps(st: State, c: Change, before: Map<string, unknown>): Op[] {
  return c.ops.flatMap((o): Op[] => o.k === 'set' && st.rec.get(o.r)?.reg[o.f]?.[0] === c.s ? [{ k: 'set', r: o.r, f: o.f, v: before.get(o.r + o.f) ?? null }] : []);
}
export type { Stamp };
