// The store as `sync` sees it: sealed parcels in, sealed parcels out (the lead's ruling: one merge, and it lives here).
// `sync` never learns what a change or a part holds. Their insides are plain JSON, and can grow: an unknown field is kept and passed on.
import { canon, deviceOf, type Change, type Op, type Reg, type Snapshot, type Stamp, type Store } from './store.ts';
import { flat, fromGuest, stands, weight, type Lay } from './guest.ts';
import { isThing, type Id, type Rec } from './schema.ts';
import { addDays } from './time.ts';

type Bytes = Uint8Array;
export interface Merge {
  /** Any order, any number of times. */
  receive(changes: Bytes[]): void;
  /** What a guest wrote, `tag`. It is read against a strict shape, and goes into the second layer. */
  guest(tag: string, changes: Bytes[]): void;
  /** What these changes of a guest's weigh in the room it has. */
  weigh(changes: Bytes[]): number;
  /** The whole state. Part 0 is enough to draw today. */
  parts(today?: string): Bytes[];
  /** Each part can be joined alone, in any order, and again. */
  join(part: Bytes): void;
  /** A checksum of the state: the same on every device that has the same changes. */
  face(): string;
  trim(before: number): void;
  /** The next changes of these devices never arrive: a box that does not open, `id`. Words in it are not taken for words that were read and replaced. */
  lack(id: string, tags: string[]): void;
  /** Only these are still lacking. */
  lacking(ids: string[]): void;
  /** This device goes on under another tag. Takes its changes that were never sent, and gives them back as they must be sent now. */
  renumber(tag: string, unsent: Bytes[]): Bytes[];
}
/** Parts that have not all arrived. Kept with the records, so that a stop half-way loses nothing. */
export interface Joining { id: string; have: number[]; of: number; before: [string, Stamp][]; seen: [string, Stamp][]; over: string[] }
interface Part extends Snapshot { v: 1; id: string; i: number; of: number }

const text = new TextEncoder(), read = new TextDecoder();
/**
 * How a change travels. A record's id is written once and not beside each of its fields, which is what makes a year of payments one change:
 * `ops` is a list of [id, writes], and a write is [field, value], or the whole op when there is more to say. The order of the ops is kept.
 */
type Write = [f: string, v: unknown] | Omit<Op, 'id'>;
type Packed = Omit<Change, 'ops'> & { ops: [Id, Write[]][] };
/** The most one change may hold when packed, in bytes. Sync refuses more (its CHANGE_MAX), so nothing larger may be written here, also by someone who has no second device yet. */
export const LARGEST = 1_000_000;
export function packChange(c: Change): Bytes {
  const ops: Packed['ops'] = [];
  for (const { id, ...op } of c.ops) { if (ops.at(-1)?.[0] !== id) ops.push([id, []]); const plain = op.v !== undefined && Object.entries(op).every(([k, v]) => k === 'f' || k === 'v' || v === undefined); ops.at(-1)![1].push(plain ? [op.f, op.v] : op); }
  return text.encode(JSON.stringify({ ...c, ops } satisfies Packed));
}
export function openChange(b: Bytes): Change {
  const c = JSON.parse(read.decode(b)) as Packed; return { ...c, ops: c.ops.flatMap(([id, writes]) => writes.map((w): Op => (Array.isArray(w) ? { id, f: w[0], v: w[1] } : { id, ...w }))) };
}
/** What the others take in of a guest's change. */
const taken = (b: Bytes, tag: string): Change | undefined => { if (!flat(b)) return undefined; try { return fromGuest(openChange(b), tag); } catch { return undefined; } };
/** Do they take in all of it? The device that wrote it asks, so that it never says "copied" of something that is left out. */
export const takenWhole = (c: Change): boolean => taken(packChange(c), deviceOf(c.at))?.ops.length === c.ops.length;
/** Characters in a part, well under the largest box. A long life gets larger parts and not more of them: the server keeps 200 at most. */
const SIZE = 400_000, MOST = 190;

/** Two 32-bit sums over the text, in the manner of FNV. It finds a difference; it does not resist an attacker, and the boxes are signed for that. */
export function digest(s: string): string {
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < s.length; i++) { const x = s.charCodeAt(i); a = Math.imul(a ^ x, 0x01000193); b = Math.imul(b ^ x, 0x85ebca6b) ^ (b >>> 13); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

export function mergeOf(s: Store, held: { joining?: Joining; size?: number } = {}): Merge & { joining(): Joining | undefined } {
  let joining = held.joining;
  if (joining) s.halfway = new Set(joining.over);
  return {
    joining: () => joining && { ...joining, over: [...s.halfway ?? []] },
    receive(changes) { for (const b of changes) s.receive(openChange(b)); },
    guest(tag, changes) { s.lay(changes.flatMap((b) => taken(b, tag) ?? [])); },
    weigh: (changes) => changes.reduce((n, b) => { let c: unknown; if (flat(b)) try { c = openChange(b); } catch { /* it weighs its bytes */ } return n + weight(b, c); }, 0),
    parts(today = new Date(0).toISOString().slice(0, 10)) {
      const snap = s.snapshot(), regs = new Map(snap.regs), recs = new Map(snap.recs.map((r) => [r.id, r])), from = addDays(today, -14);
      // What today's screen needs goes first: everything that lasts, except finished tasks, and the last fourteen days.
      const soon = (r: Rec | undefined) => !!r && (isThing(r) ? r.state !== 'done' && r.state !== 'dropped' : (r.when?.day ?? '9') >= from);
      const ids = [...regs.keys()].sort((a, b) => Number(soon(recs.get(b))) - Number(soon(recs.get(a))) || (a < b ? -1 : 1));
      const packs: { recs: Rec[]; regs: [Id, Record<string, Reg>][]; layer?: [Id, string, Lay][] }[] = [{ recs: [], regs: [] }]; let size = 0;
      const long = new Map(ids.map((id) => [id, JSON.stringify([recs.get(id), regs.get(id)]).length])), laid = (snap.layer ?? []).map((x) => [x, JSON.stringify(x).length] as const), all = [...long.values(), ...laid.map(([, n]) => n)].reduce((n, x) => n + x, 0);
      // Two parts side by side hold more than one part's size between them, so this many characters never give more than MOST parts.
      const most = held.size ?? Math.max(SIZE, Math.ceil((2 * all) / MOST));
      for (const id of ids) { const r = recs.get(id), g = regs.get(id)!, n = long.get(id)!; if (size && size + n > most) { packs.push({ recs: [], regs: [] }); size = 0; } const p = packs.at(-1)!; if (r) p.recs.push(r); p.regs.push([id, g]); size += n; }
      // The second layer goes field by field, so that no guest makes a record too large for a part.
      for (const [x, n] of laid) { if (size && size + n > most) { packs.push({ recs: [], regs: [] }); size = 0; } const p = packs.at(-1)!; p.layer ??= []; p.layer.push(x); size += n; }
      const id = digest(canon(snap.seen)) + packs.length;
      return packs.map((p, i) => text.encode(JSON.stringify({ v: 1, id, i, of: packs.length, ...p, forgotten: i ? [] : snap.forgotten, seen: snap.seen, ...(snap.gaps ? { gaps: snap.gaps } : {}) } satisfies Part)));
    },
    join(part) {
      const p = JSON.parse(read.decode(part)) as Part;
      if (joining?.id !== p.id) joining = { id: p.id, have: [], of: p.of, before: [...s.seen], seen: p.seen, over: [] };
      s.halfway ??= new Set();
      s.join(p, new Map(joining.before)); if (!joining.have.includes(p.i)) joining = { ...joining, have: [...joining.have, p.i] };
      if (joining.have.length === joining.of) { s.saw(joining.seen, p.gaps); joining = undefined; s.halfway = undefined; }
    },
    /** Everything two devices must agree on: each field, who wrote it, every version of a person's words, and what is forgotten. */
    face() {
      const recs = [...s.regs].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, g]) => { const r = (s.layer.has(id) ? s.below.get(id) : s.recs.get(id)) as unknown as Record<string, unknown> | undefined;
        return [id, ...Object.keys(g).sort().filter((f) => g[f].at).map((f) => [f, g[f].at, r?.[f], g[f].more ?? []])]; }).filter((x) => x.length > 1);
      const laid = [...s.layer].flatMap(([id, l]) => [...l].map(([f, x]) => [id, f, stands(f, x, s.regs.get(id)?.[f]).map((g) => [g.at, g.v ?? null]), x.shut ?? [], x.open ?? []]).filter(([, , ...all]) => all.some((x) => x.length))).sort((a, b) => (`${a[0]} ${a[1]}` < `${b[0]} ${b[1]}` ? -1 : 1));
      return digest(canon([recs, [...s.forgotten].sort(), ...(laid.length ? [laid] : [])]));
    },
    trim(before) { s.trim(before); },
    lack(id, tags) { s.lack(id, tags); }, lacking(ids) { s.lacking(ids); },
    renumber(tag, unsent) {
      const old = s.device, out = s.renumber(tag, unsent.map(openChange)), had = s.seen.get(old) ?? '';
      if (joining) joining = { ...joining, before: joining.before.map(([d, at]) => [d, d === old && at > had ? had : at]) };
      return out.map(packChange);
    },
  };
}
