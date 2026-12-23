// What a guest wrote (docs/decisions/140). It never touches the person's own records: it lies on them as a second layer, one newest value for each field, and what is shown is worked out from both.
// Taking it back ends the second layer, and what lay below is there as it was. What counts depends on the changes alone and not on when a device read them, so all devices end with the same.
import { isWords, type Id, type Rec } from './schema.ts';
import type { Change, Op, Reg, Stamp } from './store.ts';

/** The newest that one guest's device wrote in this field. `got`: when it came to a device of the person's, in milliseconds; not the hour that it gives itself. No `v` when it has ended long ago.
 *  `again`: laid there again by her own Undo: under a stamp of hers, and a guest's all the same. */
export interface Laid { at: Stamp; v?: unknown; over?: Stamp[]; got: number; again?: true }
/** Up to the first stamp, and under the second one, which is hers. */
export type Upto = [upto: Stamp, at: Stamp];
/** Each guest's device has a place of its own, by the tag of its stamps, so that none can keep another from writing. `shut`: what the person has answered, by writing there or by taking back.
 *  `open`: what her own Undo has opened again of what she had shut before. */
export interface Lay { g?: Record<string, Laid>; shut?: Upto[]; open?: Upto[] }
export type Layer = Map<string, Lay>;

const tagOf = (at: Stamp): string => at.slice(11), ended = (l: Lay, g: Laid): boolean => (l.shut ?? []).some(([upto]) => tagOf(upto) === tagOf(g.at) && upto >= g.at);
/** What stands now, the newest first. Words stand beside newer ones until somebody answers them. Everything else is there only while it is the newest. With the same stamp as hers it is laid there again by her own Undo, on top. */
export const stands = (f: string, l: Lay | undefined, reg: Reg | undefined): Laid[] => (l?.g ? Object.values(l.g).filter((g) => !ended(l, g) && (isWords(f) || g.at >= (reg?.at ?? ''))).sort((a, b) => (a.at < b.at ? 1 : -1)) : []);
/** What is shown in this field, if it is a guest's. */
export const onTop = (f: string, l: Lay | undefined, reg: Reg | undefined): Laid | undefined => stands(f, l, reg).find((g) => g.at >= (reg?.at ?? ''));

/** The record as it is shown. Nothing: there is none. `words`: the stamps of the person's own words on it, which only a taking-out that knew of them hides. */
export function shown(base: Rec | undefined, id: Id, layer: Layer, regs: Record<string, Reg> | undefined, words: Stamp[]): Rec | undefined {
  const out = { ...(base ?? {}), id } as Record<string, unknown>;
  for (const [f, l] of layer) { const g = f === 'gone' ? undefined : onTop(f, l, regs?.[f]); if (g) { if (g.v === undefined || (g.v === null && f !== 'holder')) delete out[f]; else out[f] = g.v; } }
  const gone = onTop('gone', layer.get('gone'), regs?.gone); if (gone) { if (gone.v && words.every((at) => gone.over?.includes(at))) out.gone = true; else delete out.gone; }
  return Object.keys(out).length > 1 ? out as unknown as Rec : undefined;
}
/** One that reaches less far and is older, for the same guest's device, says nothing more than another. */
const least = (all: Upto[]): Upto[] => all.filter(([u, t], i) => !all.some(([v, w], k) => k !== i && tagOf(v) === tagOf(u) && v >= u && w >= t && (v !== u || w !== t || k < i))).sort(([a, b], [c, d]) => (a + b < c + d ? -1 : 1));
/** Of two layers of one field, what both together say. In any order, and any number of times. */
export function joined(a: Lay | undefined, b: Lay): Lay {
  const g: Record<string, Laid> = { ...a?.g }; for (const [tag, x] of Object.entries(b.g ?? {})) { const y = g[tag]; if (!y || x.at > y.at || (x.at === y.at && y.v === undefined && x.v !== undefined)) g[tag] = x; }
  // An Undo opens what it had shut, and not what reaches further: she took that back as well.
  const open = least([...a?.open ?? [], ...b.open ?? []]), shut = least([...a?.shut ?? [], ...b.shut ?? []].filter(([u, t]) => !open.some(([o, at]) => tagOf(o) === tagOf(u) && u <= o && at > t)));
  return { ...(Object.keys(g).length ? { g } : {}), ...(shut.length ? { shut } : {}), ...(open.length ? { open } : {}) };
}

// ---- the one door for a guest's bytes ----

const STAMP = /^[0-9a-z]{15}$/, FIELD = /^[a-z][A-Za-z0-9_]{0,40}$/, OPS_MOST = 40_000, ID_MOST = 300, OVER_MOST = 200;
/** The longest value of a guest's, as text. */
export const VALUE_MOST = 300_000;
export const tooLong = (v: unknown): boolean => v !== undefined && JSON.stringify(v).length > VALUE_MOST;
const str = (v: unknown): v is string => typeof v === 'string', obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v), stamps = (v: unknown): v is Stamp[] => Array.isArray(v) && v.length <= OVER_MOST && v.every((x) => str(x) && STAMP.test(x));
/** The fields that the index reads as soon as they come. Every other one is looked at with its whole record, and a record that cannot be read is set aside (`sound`). */
const INDEX: Record<string, (v: unknown) => boolean> = {
  role: str, act: str, thing: str, gone: (v) => v === true, format: (v) => typeof v === 'number', when: (v) => obj(v) && str(v.day),
  from: (v) => Array.isArray(v) && v.every((x) => obj(x) && str(x.id)), effects: (v) => Array.isArray(v) && v.every((x) => obj(x) && str(x.thing)),
};
function fits(o: unknown): o is Op {
  if (!obj(o) || !str(o.id) || !o.id || o.id.length > ID_MOST || !str(o.f) || !FIELD.test(o.f) || o.f === 'id' || o.f in {}) return false;
  return o.v === undefined || o.v === null || !Object.hasOwn(INDEX, o.f) || INDEX[o.f](o.v);
}
/** What is left of a guest's change: when, by whom, after which sentence, and which fields. What does not fit is left out, by the bytes alone: every device leaves out the same. */
export function fromGuest(c: unknown, tag: string): Change | undefined {
  if (!obj(c) || !str(c.at) || !STAMP.test(c.at) || c.at.slice(11) !== tag || !str(c.by) || c.by.length > ID_MOST || !Array.isArray(c.ops) || c.ops.length > OPS_MOST) return undefined;
  // Too long in one place: then none of it, or there would be a title here without its text. The device that wrote it says so. (What a device brings along has been cut apart before: `begins`.)
  if (c.ops.some((o) => obj(o) && tooLong(o.v))) return undefined;
  const once = new Map<string, Op>();
  for (const o of c.ops) if (fits(o) && !once.has(`${o.id} ${o.f}`)) once.set(`${o.id} ${o.f}`, { id: o.id, f: o.f, ...(o.v === undefined ? {} : { v: o.v }), ...(stamps(o.over) ? { over: o.over } : {}) });
  return once.size ? { at: c.at, by: c.by, guest: true, ...(str(c.from) && c.from.length <= ID_MOST ? { from: c.from } : {}), ops: [...once.values()] } : undefined;
}
/** A change is this deep at the most, its own brackets included. Ours are not half of it. */
const DEEP = 30;
/** One look over the bytes before anything is read: how many pieces there are, and how deep they lie in one another. What stands in quotes is text, and counts as its bytes alone. */
export function pieces(b: Uint8Array): { count: number; deep: number } {
  let count = 0, deep = 0, most = 0, quoted = false;
  for (let i = 0; i < b.length; i++) {
    const x = b[i]; if (quoted) { if (x === 92) i++; else if (x === 34) quoted = false; continue; }
    if (x === 34) quoted = true; else if (x === 44) count++; else if (x === 123 || x === 91) { count++; if (++deep > most) most = deep; } else if (x === 125 || x === 93) deep--;
  }
  return { count, deep: most };
}
/** Is it worth reading at all? */
export const flat = (b: Uint8Array): boolean => pieces(b).deep <= DEEP;
/** What a guest's change weighs in the room it has. Not only its bytes: whatever is made of very many small pieces, records or anything else, is more than a phone opens in a moment. */
export function weight(b: Uint8Array, c: unknown): number { const ops = obj(c) && Array.isArray(c.ops) ? c.ops : []; return b.length + 40 * pieces(b).count + 300 * new Set(ops.map((o) => (obj(o) ? o.id : ''))).size; }
/** In the note that a guest's device makes of itself, only its name is its own. */
const NAME = new Set(['role', 'name', 'by', 'via', 'made']);
export const ownName = (guests: ReadonlySet<Id>) => (id: Id, f: string, rec: Rec | undefined): boolean => guests.has(id) && NAME.has(f) && !!rec && 'role' in rec && rec.role === 'service' && str(rec.name) && rec.name.length <= 80;
