// The one door for what a guest wrote (docs/decisions/140). Whoever is behind it may have an app of their own making, so its bytes are read against a strict shape.
// What does not fit is left out, and by the bytes alone: every device leaves out the same.
import type { Id } from './schema.ts';
import type { Change, Op, Stamp } from './store.ts';

const STAMP = /^[0-9a-z]{11}[0-9a-z]{4}$/, FIELD = /^[a-z][A-Za-z0-9_]{0,40}$/, FIELDS_MOST = 40_000, ID_MOST = 300;
const str = (v: unknown): v is string => typeof v === 'string', obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v), stamps = (v: unknown): v is Stamp[] => Array.isArray(v) && v.length <= 1000 && v.every((x) => str(x) && STAMP.test(x));
/** The fields that the index reads as soon as they come. Every other one is looked at with its whole record, and a record that cannot be read is set aside (`sound`). */
const INDEX: Record<string, (v: unknown) => boolean> = {
  role: str, act: str, thing: str, gone: (v) => v === true, format: (v) => typeof v === 'number', when: (v) => obj(v) && str(v.day),
  from: (v) => Array.isArray(v) && v.every((x) => obj(x) && str(x.id)), effects: (v) => Array.isArray(v) && v.every((x) => obj(x) && str(x.thing)),
};
function fits(o: unknown): o is Op {
  if (!obj(o) || !str(o.id) || !o.id || o.id.length > ID_MOST || !str(o.f) || !FIELD.test(o.f) || o.f === 'id' || o.f in {}) return false;
  return o.v === undefined || o.v === null || !Object.hasOwn(INDEX, o.f) || INDEX[o.f](o.v);
}
/** What is left of a change: when, by whom, and which fields. Not what it says it undoes, forgets or came from, nor what it says stood there before. Nothing: it is no change of this guest's. */
export function fromGuest(c: unknown, tag: string): Change | undefined {
  if (!obj(c) || !str(c.at) || !STAMP.test(c.at) || c.at.slice(11) !== tag || !str(c.by) || c.by.length > ID_MOST || !Array.isArray(c.ops) || c.ops.length > FIELDS_MOST) return undefined;
  if (!Number.isSafeInteger(parseInt(c.at.slice(0, 11), 36))) return undefined;
  const once = new Map<string, Op>();
  for (const o of c.ops) if (fits(o)) once.set(`${o.id} ${o.f}`, { id: o.id, f: o.f, ...(o.v === undefined ? {} : { v: o.v }), ...(str(o.src) && STAMP.test(o.src) ? { src: o.src } : {}), ...(stamps(o.over) ? { over: o.over } : {}), ...(str(o.under) && STAMP.test(o.under) ? { under: o.under } : {}) });
  return once.size ? { at: c.at, by: c.by, ops: [...once.values()] } : undefined;
}
/** In the note that a guest's device makes of itself, only its name is its own. */
const NAME = new Set(['role', 'name', 'by', 'via', 'made']);
export const ownName = (guests: ReadonlySet<Id>) => (id: Id, f: string, rec: Record<string, unknown> | undefined): boolean => guests.has(id) && NAME.has(f) && rec?.role === 'service' && str(rec.name) && rec.name.length <= 80;
