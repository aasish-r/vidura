// The store as `sync` sees it: sealed parcels in, sealed parcels out (the lead's ruling: one merge, and it lives here).
// `sync` never learns what a change or a part holds. Their insides are plain JSON, and can grow: an unknown field is kept and passed on.
import { canon, deviceOf, type Change, type Op, type Reg, type Snapshot, type Stamp, type Store } from './store.ts';
import { isThing, type Id, type Rec } from './schema.ts';
import { crowded, fitsChange, fitsPart } from './shape.ts';
import { addDays } from './time.ts';

type Bytes = Uint8Array;
export interface Merge {
  /** Any order, any number of times. Gives back which of them were no changes, by their place in the list: those count as empty, here and on every other device.
   *  `from`: the tag of the device whose box each came in. It writes under its own stamps only: under another's it could make that one's next words look as if everybody had read them. */
  receive(changes: Bytes[], from?: string[]): number[];
  /** The whole state. Part 0 is enough to draw today. */
  parts(today?: string): Bytes[];
  /** Each part can be joined alone, in any order, and again. false: it is no part, and nothing was taken from it. */
  join(part: Bytes): boolean;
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
/** Would the others take this for no change? Then it must not be written here. */
export const tooLarge = (c: Change): boolean => crowded(c.ops) || packChange(c).length > LARGEST;
const parsed = (b: Bytes): unknown => { try { return JSON.parse(read.decode(b)); } catch { return undefined; } };
/** What another device sent, or undefined when it is no change. */
export function readChange(b: Bytes): Change | undefined { if (b.length > LARGEST) return undefined; const c = parsed(b); return fitsChange(c) ? opened(c as Packed) : undefined; }
/** What I wrote myself. */
export const openChange = (b: Bytes): Change => opened(JSON.parse(read.decode(b)) as Packed);
function opened(c: Packed): Change {
  return { ...c, ops: c.ops.flatMap(([id, writes]) => writes.map((w): Op => (Array.isArray(w) ? { id, f: w[0], v: w[1] } : { ...w, id }))) };
}
/** Characters in a part, well under the largest box. A long life gets larger parts and not more of them: the server keeps 200 at most. */
const SIZE = 400_000, MOST = 190;

/** Two 32-bit sums over the text, in the manner of FNV. It finds a difference; it does not resist an attacker, and the boxes are signed for that. */
export function digest(s: string): string {
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < s.length; i++) { const x = s.charCodeAt(i); a = Math.imul(a ^ x, 0x01000193); b = Math.imul(b ^ x, 0x85ebca6b) ^ (b >>> 13); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

/** What was replaced before it came is nobody's business but this device's: whoever joins takes no part of it. */
const bare = (g: Record<string, Reg>): Record<string, Reg> => (Object.values(g).some((r) => r.dead) ? Object.fromEntries(Object.entries(g).map(([f, { dead: _, ...r }]) => [f, r])) : g);

export function mergeOf(s: Store, held: { joining?: Joining; /** For tests. 1: each record in a part of its own. 0: each field. */ size?: number } = {}): Merge & { joining(): Joining | undefined } {
  let joining = held.joining;
  if (joining) s.halfway = new Set(joining.over);
  return {
    joining: () => joining && { ...joining, over: [...s.halfway ?? []] },
    receive(changes, from) { const odd: number[] = [], all: Change[] = []; for (const [i, b] of changes.entries()) { const c = readChange(b); if (c && (!from || deviceOf(c.at) === from[i])) all.push(c); else odd.push(i); } s.receiveAll(all); return odd; },
    parts(today = new Date(0).toISOString().slice(0, 10)) {
      const snap = s.snapshot(), regs = new Map(snap.regs), recs = new Map(snap.recs.map((r) => [r.id, r])), from = addDays(today, -14);
      // What today's screen needs goes first: everything that lasts, except finished tasks, and the last fourteen days.
      const soon = (r: Rec | undefined) => !!r && (isThing(r) ? r.state !== 'done' && r.state !== 'dropped' : (r.when?.day ?? '9') >= from);
      const ids = [...regs.keys()].sort((a, b) => Number(soon(recs.get(b))) - Number(soon(recs.get(a))) || (a < b ? -1 : 1));
      const packs: { recs: Rec[]; regs: [Id, Record<string, Reg>][] }[] = [{ recs: [], regs: [] }]; let size = 0;
      const long = new Map(ids.map((id) => [id, JSON.stringify([recs.get(id), regs.get(id)]).length])), all = [...long.values()].reduce((n, x) => n + x, 0);
      // Two parts side by side hold more than one part's size between them, so this many characters never give more than MOST parts.
      const most = held.size ?? Math.max(SIZE, Math.ceil((2 * all) / MOST));
      const one = held.size === 0 ? 0 : Math.max(most, SIZE);
      const put = (id: Id, r: Rec | undefined, g: Record<string, Reg>, n: number) => { if (size && size + n > most) { packs.push({ recs: [], regs: [] }); size = 0; } const p = packs.at(-1)!; if (r) p.recs.push(r); p.regs.push([id, g]); size += n; };
      for (const id of ids) {
        const r = recs.get(id), all = Object.entries(regs.get(id)!), n = long.get(id)!; if (n <= one || all.length < 2) { put(id, r, bare(regs.get(id)!), n); continue; }
        // A record that is larger than a part goes in pieces, some of its fields in each. One field always fits: see KEPT in store.ts.
        const rec = r as unknown as Record<string, unknown> | undefined; let some: typeof all = [], sum = 0;
        const done = () => { const got = some.filter(([f]) => rec && f in rec); if (packs.at(-1)!.regs.length) packs.push({ recs: [], regs: [] }); const p = packs.at(-1)!; if (got.length) p.recs.push({ id, ...Object.fromEntries(got.map(([f]) => [f, rec![f]])) } as unknown as Rec); p.regs.push([id, bare(Object.fromEntries(some))]); some = []; sum = 0; };
        for (const [f, g] of all) { const m = JSON.stringify([f, rec?.[f], g]).length; if (sum && sum + m > one) done(); some.push([f, g]); sum += m; } done(); size = Math.max(most, 1);
      }
      // The names of what was forgotten are few, unless a device sends lists of them. Then they are spread as well.
      const more: Id[][] = [[]]; { let sum = 0; for (const x of snap.forgotten) { if (sum && sum + x.length > SIZE) { more.push([]); sum = 0; } more.at(-1)!.push(x); sum += x.length + 3; } } while (packs.length < more.length) packs.push({ recs: [], regs: [] });
      const id = digest(canon(snap.seen)) + packs.length;
      return packs.map((p, i) => text.encode(JSON.stringify({ v: 1, id, i, of: packs.length, ...p, forgotten: more[i] ?? [], seen: snap.seen, ...(snap.gaps ? { gaps: snap.gaps } : {}) } satisfies Part)));
    },
    join(part) {
      const p = parsed(part); if (!fitsPart(p)) return false;
      if (joining?.id !== p.id) joining = { id: p.id, have: [], of: p.of, before: [...s.seen], seen: p.seen, over: [] };
      s.halfway ??= new Set();
      s.join(p, new Map(joining.before)); if (!joining.have.includes(p.i)) joining = { ...joining, have: [...joining.have, p.i] };
      if (joining.have.length === joining.of) { s.saw(joining.seen, p.gaps); joining = undefined; s.halfway = undefined; }
      return true;
    },
    /** Everything two devices must agree on: each field, who wrote it, every version of a person's words, and what is forgotten. */
    face() {
      const recs = [...s.regs].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, g]) => { const r = s.asWritten(id) as unknown as Record<string, unknown> | undefined;
        return [id, ...Object.keys(g).sort().filter((f) => g[f].at).map((f) => [f, g[f].at, f === 'gone' ? s.isOff(id) || undefined : r?.[f], g[f].more ?? []])]; }).filter((x) => x.length > 1);
      return digest(canon([recs, [...s.forgotten].sort()]));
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
