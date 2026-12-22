// What is a medicine. The record says it and nothing else does: no list of names, no word in a title.
import { fold } from './search.ts';
import type { Happening, Id, Thing } from './schema.ts';
import type { Store } from './store.ts';

/** A line that counts doses, something that repeats and serves such a line, or one time of it. What repeats also says so itself, in what each time does,
 *  so that it goes on ringing when the line it serves was forgotten, or was taken back on another device. */
export function isDose(s: Store, r: Thing | Happening | undefined): boolean {
  if (!r) return false; if (!('role' in r)) return r.effects.some((e) => e.unit === 'dose') || (!!r.thing && isDose(s, s.get(r.thing) as Thing | undefined));
  if (r.line) return r.line.unit === 'dose'; const line = r.serves ? s.get(r.serves) as Thing | undefined : undefined; return line?.line?.unit === 'dose' || (r.role === 'rhythm' && !!r.does?.some((e) => e.unit === 'dose'));
}
/** The same for an id, also of a day that nobody has touched yet and that exists only as its rule. */
export const isDoseId = (s: Store, id: Id): boolean => isDose(s, s.get(id) ?? s.get(id.replace(/@\d{4}-\d\d-\d\d$/, '')) as Thing | undefined);
/** What a medicine is called: by its line, or by itself when the line is gone. Two records with one name are one medicine, whichever device wrote them. */
export const doseName = (s: Store, r: Thing | Happening): string => { const t = 'role' in r ? r : r.thing ? s.get(r.thing) as Thing | undefined : undefined, id = t?.serves ?? (t ? undefined : (r as Happening).effects?.find((e) => e.unit === 'dose')?.thing), line = id ? s.get(id) as Thing | undefined : undefined; return line?.name ?? t?.name ?? ('text' in r ? r.text : undefined) ?? ''; };
export const sameDose = (a: string, b: string): boolean => fold(a.trim()) === fold(b.trim());
