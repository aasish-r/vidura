// What a guest wrote (docs/decisions/140). It never touches the person's own records: it lies on them as a second layer, one newest value for each field, and what is shown is worked out from both.
// Taking it back ends the second layer, and what lay below is there as it was. What counts depends on the changes alone and not on when a device read them, so all devices end with the same.
import { isWords, type Id, type Rec } from './schema.ts';
import type { Change, Op, Reg, Stamp } from './store.ts';

/** The newest that a guest wrote in this field. `got`: when it came to a device of the person's, in milliseconds; not the hour that it gives itself. No `v` when it has ended long ago. */
export interface Laid { at: Stamp; v?: unknown; over?: Stamp[]; got: number; /** Laid there again by her own Undo: under a stamp of hers, and a guest's all the same. */ again?: true }
/** `shut`: up to the first stamp the person has answered, by writing there or by taking back, and under the second one she did. `open`: her own Undo has opened again what she had shut before this. */
export interface Lay { g?: Laid; shut?: [upto: Stamp, at: Stamp][]; open?: Stamp }
export type Layer = Map<string, Lay>;

const done = (l: Lay): Stamp => (l.shut ?? []).reduce((m, [upto]) => (upto > m ? upto : m), '');
/** Does it stand now? Words stand beside newer ones until somebody answers them. Everything else is there only while it is the newest. */
export const stands = (f: string, l: Lay | undefined, reg: Reg | undefined): Laid | undefined => (l?.g && l.g.at > done(l) && (isWords(f) || l.g.at >= (reg?.at ?? '')) ? l.g : undefined);
/** Is it what is shown in this field? With the same stamp as hers it is laid there again by her own Undo, on top. */
export const onTop = (f: string, l: Lay | undefined, reg: Reg | undefined): Laid | undefined => { const g = stands(f, l, reg); return g && g.at >= (reg?.at ?? '') ? g : undefined; };

/** The record as it is shown. Nothing: there is none. `words`: the stamps of the person's own words on it, which only a taking-out that knew of them hides. */
export function shown(base: Rec | undefined, id: Id, layer: Layer, regs: Record<string, Reg> | undefined, words: Stamp[]): Rec | undefined {
  const out = { ...(base ?? {}), id } as Record<string, unknown>;
  for (const [f, l] of layer) { const g = f === 'gone' ? undefined : onTop(f, l, regs?.[f]); if (g) { if (g.v === undefined || (g.v === null && f !== 'holder')) delete out[f]; else out[f] = g.v; } }
  const gone = onTop('gone', layer.get('gone'), regs?.gone); if (gone) { if (gone.v && words.every((at) => gone.over?.includes(at))) out.gone = true; else delete out.gone; }
  return Object.keys(out).length > 1 ? out as unknown as Rec : undefined;
}
/** Of two layers of one field, what both together say. */
export const joined = (a: Lay | undefined, b: Lay): Lay => { const g = !a?.g || (b.g && (b.g.at > a.g.at || (b.g.at === a.g.at && a.g.v === undefined))) ? b.g ?? a?.g : a.g, open = (a?.open ?? '') > (b.open ?? '') ? a?.open : b.open, all = [...a?.shut ?? [], ...b.shut ?? []].filter(([, at]) => at > (open ?? ''));
  // One that reaches less far and is older says nothing more than the other.
  const shut = all.filter(([upto, at], i) => !all.some(([u, t], k) => k !== i && u >= upto && t >= at && (u !== upto || t !== at || k < i))).sort(([x], [y]) => (x < y ? -1 : 1));
  return { ...(g ? { g } : {}), ...(shut.length ? { shut } : {}), ...(open ? { open } : {}) };
};

// ---- the one door for a guest's bytes ----

const STAMP = /^[0-9a-z]{15}$/, FIELD = /^[a-z][A-Za-z0-9_]{0,40}$/, OPS_MOST = 40_000, ID_MOST = 300, OVER_MOST = 200, VALUE_MOST = 300_000;
/** A guest writes at most so many fields on one record. Ours have far fewer. */
export const FIELDS_MOST = 200;
const str = (v: unknown): v is string => typeof v === 'string', obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v), stamps = (v: unknown): v is Stamp[] => Array.isArray(v) && v.length <= OVER_MOST && v.every((x) => str(x) && STAMP.test(x));
/** The fields that the index reads as soon as they come. Every other one is looked at with its whole record, and a record that cannot be read is set aside (`sound`). */
const INDEX: Record<string, (v: unknown) => boolean> = {
  role: str, act: str, thing: str, gone: (v) => v === true, format: (v) => typeof v === 'number', when: (v) => obj(v) && str(v.day),
  from: (v) => Array.isArray(v) && v.every((x) => obj(x) && str(x.id)), effects: (v) => Array.isArray(v) && v.every((x) => obj(x) && str(x.thing)),
};
function fits(o: unknown): o is Op {
  if (!obj(o) || !str(o.id) || !o.id || o.id.length > ID_MOST || !str(o.f) || !FIELD.test(o.f) || o.f === 'id' || o.f in {}) return false;
  return o.v === undefined || o.v === null || ((!Object.hasOwn(INDEX, o.f) || INDEX[o.f](o.v)) && JSON.stringify(o.v).length <= VALUE_MOST);
}
/** What is left of a guest's change: when, by whom, after which sentence, and which fields. What does not fit is left out, by the bytes alone: every device leaves out the same. */
export function fromGuest(c: unknown, tag: string): Change | undefined {
  if (!obj(c) || !str(c.at) || !STAMP.test(c.at) || c.at.slice(11) !== tag || !str(c.by) || c.by.length > ID_MOST || !Array.isArray(c.ops) || c.ops.length > OPS_MOST) return undefined;
  const once = new Map<string, Op>();
  for (const o of c.ops) if (fits(o) && !once.has(`${o.id} ${o.f}`)) once.set(`${o.id} ${o.f}`, { id: o.id, f: o.f, ...(o.v === undefined ? {} : { v: o.v }), ...(stamps(o.over) ? { over: o.over } : {}) });
  return once.size ? { at: c.at, by: c.by, guest: true, ...(str(c.from) && c.from.length <= ID_MOST ? { from: c.from } : {}), ops: [...once.values()] } : undefined;
}
/** In the note that a guest's device makes of itself, only its name is its own. */
const NAME = new Set(['role', 'name', 'by', 'via', 'made']);
export const ownName = (guests: ReadonlySet<Id>) => (id: Id, f: string, rec: Rec | undefined): boolean => guests.has(id) && NAME.has(f) && !!rec && 'role' in rec && rec.role === 'service' && str(rec.name) && rec.name.length <= 80;
