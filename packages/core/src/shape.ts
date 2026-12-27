// What another device may hand us. Whoever is in is believed about the life, and not about the bytes: an app that is broken, or was changed, must never be able to stop the others.
// Only the outline is looked at, and never whether a value makes sense: that says `sound` in schema.ts, afterwards and of a whole record. **Every version has to come to the same
// answer about the same bytes, or two devices would hold different records for good. So nothing here may ever be made stricter or looser.** What a later version adds is a new
// name, and a name that is well made passes, known or not.
import type { Op, Snapshot } from './store.ts';
import type { Id } from './schema.ts';

type Obj = Record<string, unknown>;
type Check = (v: unknown) => boolean;
/** The name of a field: letters and figures, and lines as in `sent_…`, which ends in the tag of a device. No comma and no space, because lists of names are kept as text. */
const NAME = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
/** What a record is found by, and what every object has without anybody having written it. */
const TAKEN = new Set(['id', 'constructor', 'hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable', 'toLocaleString', 'toString', 'valueOf']);
export const goodName: Check = (f) => typeof f === 'string' && NAME.test(f) && !TAKEN.has(f);
const DEEP = 40, LONG_ID = 500;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const text: Check = (v) => typeof v === 'string';
/** It goes into a table as a name, where half a letter or the sign for the end would come back as something else. */
const id: Check = (v) => typeof v === 'string' && v.length > 0 && v.length <= LONG_ID && v.isWellFormed() && !v.includes('\0');
/** Eleven figures that are a time, and the tag of a device. Text that is none would stand above every time there is. */
const stamp: Check = (v) => typeof v === 'string' && /^[0-9a-z]{11}[0-9a-z-]{1,24}$/.test(v) && Number.isSafeInteger(parseInt(v.slice(0, 11), 36));
/** Where a value came from or what it replaces. It is only ever compared, and is empty or '0' where nobody knows. */
const mark: Check = (v) => typeof v === 'string' && /^[0-9a-z-]{0,35}$/.test(v), empty: Check = (v) => v === '' || stamp(v), flag: Check = (v) => v === true;
const some = (one: Check): Check => (v) => Array.isArray(v) && v.every(one);
const whole: Check = (v) => Number.isSafeInteger(v) && (v as number) >= 0;
/** Something that comes out of the disk as it went in, and that no walk through it falls over. */
export function plain(v: unknown, deep = 0): boolean {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v !== 'object' || deep > DEEP) return false;
  if (Array.isArray(v)) { for (const x of v) if (!plain(x, deep + 1)) return false; return true; }
  for (const k of Object.keys(v)) if (k === '__proto__' || !plain((v as Obj)[k], deep + 1)) return false;
  return true;
}
/** `must` are there and right, `may` are right if they are there. What else there is only has to be plain. */
function like(v: unknown, must: [string, Check][], may: [string, Check][]): v is Obj {
  if (!isObj(v)) return false;
  for (const [k, c] of must) if (!Object.hasOwn(v, k) || !c(v[k])) return false;
  for (const [k, c] of may) if (Object.hasOwn(v, k) && v[k] !== undefined && !c(v[k])) return false;
  return true;
}
/** What the person ended of a guest's: one stamp for each guest whose value stood there. Eight come in by one account, so this is far more than anybody has. */
const few: Check = (v) => Array.isArray(v) && v.length <= 1000 && v.every(stamp);
const WRITE: [string, Check][] = [['src', mark], ['wasSrc', mark], ['over', some(mark)], ['under', mark], ['ends', few], ['back', few], ['laid', stamp]];
const write: Check = (w) => (Array.isArray(w) ? w.length === 2 && goodName(w[0]) && plain(w[1]) : like(w, [['f', goodName]], WRITE) && !Object.hasOwn(w, 'id') && plain(w));      // whose field it is stands beside it, and only there
const CHANGE: [string, Check][] = [['from', text], ['undoes', mark], ['say', text], ['part', id], ['forget', some(id)], ['old', flag], ['guest', flag], ['vouch', flag]];
/** The most writes for one record in one change. A record of ours has at most some forty fields, and no change that was ever seen wrote more than eleven of one. What is longer than this is no change, here and on every other device, so nothing longer may be written here either (`tooLarge`). */
export const WRITES = 500;
export function crowded(ops: readonly Op[]): boolean { const n = new Map<Id, number>(); for (const { id: x } of ops) { const m = (n.get(x) ?? 0) + 1; if (m > WRITES) return true; n.set(x, m); } return false; }
/** One change as it travels: see `packChange`. */
export function fitsChange(v: unknown): boolean {
  if (!like(v, [['at', stamp], ['by', text], ['ops', Array.isArray]], CHANGE)) return false;
  for (const k of Object.keys(v)) if (k !== 'ops' && (k === '__proto__' || !plain(v[k]))) return false;
  // One field twice under one stamp: which of the two stands would depend on the way they came. Not where one of them is about the layer above (`laid`, `back`): an Undo puts hers back, and a guest's on top of it.
  const seen = new Set<string>(), many = new Map<unknown, number>();
  for (const o of v.ops as unknown[]) {
    if (!Array.isArray(o) || o.length !== 2 || !id(o[0]) || !Array.isArray(o[1])) return false; const n = (many.get(o[0]) ?? 0) + o[1].length; if (n > WRITES) return false; many.set(o[0], n);
    for (const w of o[1]) { if (!write(w)) return false; const key = `${Array.isArray(w) ? w[0] : (w as Op).f}${!Array.isArray(w) && ('laid' in w || 'back' in w) ? '^' : ''} ${o[0]}`; if (seen.has(key)) return false; seen.add(key); }
  }
  return true;
}
const version: Check = (v) => like(v, [['at', stamp], ['src', mark]], [['under', mark]]) && plain(v);
const REG: [string, Check][] = [['more', some(version)], ['dead', some(mark)], ['hides', some(mark)], ['under', mark]];
const named = (v: Obj, but?: string): boolean => Object.keys(v).every((f) => f === but || goodName(f));
const pair = (a: Check, b: Check): Check => (v) => Array.isArray(v) && v.length === 2 && a(v[0]) && b(v[1]);
const regs: Check = (v) => isObj(v) && named(v) && Object.values(v).every((r) => like(r, [['at', empty], ['src', mark]], REG) && plain(r));
const record: Check = (v) => isObj(v) && id(v.id) && named(v, 'id') && plain(v), tag: Check = (v) => typeof v === 'string' && /^[0-9a-z-]{1,24}$/.test(v);
const gap: Check = (v) => like(v, [['id', text], ['d', tag], ['from', empty]], [['to', stamp], ['over', some(text)]]) && plain(v);
/** The second layer: for each guest, by the tag of its stamps, the newest that it wrote in this field, and what was answered of it (guest.ts). */
const twice = some(pair(stamp, stamp)), laid: Check = (v) => like(v, [['at', stamp], ['got', whole]], [['over', some(mark)], ['again', flag]]);
const lay: Check = (v) => like(v, [], [['g', (g) => isObj(g) && Object.entries(g).every(([k, x]) => laid(x) && (x as { at: string }).at.slice(11) === k)], ['shut', twice], ['open', twice]]) && plain(v);
const layer: Check = some((x) => Array.isArray(x) && x.length === 3 && id(x[0]) && goodName(x[1]) && lay(x[2]));
/** One part of a whole state: see `parts`. */
export function fitsPart(v: unknown): v is Snapshot & { v: 1; id: string; i: number; of: number } {
  return like(v, [['id', text], ['i', whole], ['of', whole], ['recs', some(record)], ['regs', some(pair(id, regs))], ['forgotten', some(id)], ['seen', some(pair(tag, stamp))]], [['gaps', some(gap)], ['layer', layer]])
    && (v.i as number) < (v.of as number) && new Set((v.regs as [Id, unknown][]).map(([x]) => x)).size === (v.regs as unknown[]).length;
}
