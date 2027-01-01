// One tablet of one person: one notice, and one "Taken" that marks it and nothing beside it. What makes two doses the same tablet, by which names a ring
// of it goes, and what it may say.
import { doseName, type Happening, type Id, sameDose, type Thing } from '@vidura/core';
import { L } from './lines.ts';
import type { Again, Entry } from './phone.ts';
import type { Ctx } from './views/types.ts';

/** `who`: somebody else, whose it is. `key`: tells two people of one name apart. */
export interface Tablet { name: string; who?: string; key?: Id }
const TABLET = /\b(tablets?|pills?|capsules?|goli)\b/i;

export function tabletOf(c: Ctx, r: Happening | Thing): Tablet {
  const t = 'role' in r ? r : c.s.find(r.thing), whose = t?.about ?? c.s.find(t?.serves)?.about, name = doseName(c.s, r); if (!whose || whose === c.w.me) return { name };
  return { name, who: c.s.find(whose)?.name ?? '', key: whose };
}
/** One medicine that two devices wrote down before they met is one tablet to take. The same medicine of two people is two. */
export const same = (a: Tablet, b: Tablet): boolean => a.key === b.key && sameDose(a.name, b.name);
export const different = (all: Tablet[]): Tablet[] => all.filter((x, i) => all.findIndex((y) => same(x, y)) === i);

/** Every name under which a ring of this dose may lie on a phone for the hour `x`: its own, and that of the sentence that asked for it, because a phone rings for an answer before it is filed. */
export const namesAt = (c: Ctx, x: string, r: Happening | Thing): string[] => { const t = 'role' in r ? r : c.s.find(r.thing); return [t?.id ?? r.id, ...[...t?.from ?? [], ...r.from ?? []].map((f) => f.id)].map((id) => `${x}#${id}`).filter((n, i, all) => all.indexOf(n) === i); };

/** What the notice says: no more than is needed to tell one from another. `beside`: every tablet that rings at the same minute, this one among them. `late`: it rings for an answer that is not filed yet. `again`: it may be put off, and how far. */
export function wordsOf(t: Tablet, beside: Tablet[], clock: string, late = false, again?: Again): Pick<Entry, 'title' | 'locked' | 'buttons'> & { body?: string } {
  const all = different(beside), alike = all.filter((x) => (x.who === undefined) === (t.who === undefined)), mine = all.filter((x) => x.key === t.key), tablet = TABLET.test(t.name);
  const whose = t.who === undefined ? undefined : t.who || L.somebody, name = mine.length > 1 ? t.name : undefined, line = late && alike.length > 1 ? L.anotherTablet(clock, tablet) : t.who === undefined ? L.tablets(1, clock, tablet) : L.othersTablet(clock, tablet);
  const which = name ? whose && !name.toLowerCase().includes(whose.toLowerCase()) ? `${whose}: ${name}` : name : whose, owner = whose ?? (all.length > 1 ? L.yours : undefined), body = name && which ? which : !owner || (whose && t.name.toLowerCase().includes(whose.toLowerCase())) ? t.name : `${owner}: ${t.name}`;      // open, it always says which one. Where two could be meant, the button does too
  // A locked phone names nobody and no medicine. So "Taken" is there only where its line is the only one of its kind: nobody marks one of two that look alike.
  return { title: line, locked: line, ...(body ? { body } : {}), buttons: [{ key: 'taken', label: L.tookIt(), ...(which ? { open: L.tookIt(which) } : {}), ...(alike.length === 1 ? { whileLocked: true as const } : {}) }, again ? { key: 'hour', label: L.snooze.hour, whileLocked: true, again } : { key: 'later', label: 'Later', whileLocked: true, closes: true }] };
}
