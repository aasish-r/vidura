// The doses of today, with those of the night that belongs to it: a day goes on until four, and the one of 00:30 lies on the calendar's next day (#69).
import type { Deed, Rings } from '@vidura/assistant';
import { addDays, type Clock, type Day, doseName, type Happening, isDose, sameDose, type Thing, type Wall, wall } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** The hour a dose is due at, also when it was taken at another one. */
export const hourOf = (t: Thing | undefined, h: Happening): Wall | undefined => { const at = t?.rule?.at; return h.state === 'done' && h.slot && !h.moves?.length ? at && wall(h.slot, at) : h.slot || h.state !== 'done' ? h.when.start : undefined; };
/** Every dose of these hours that is planned or taken, the earliest first. `at`: its hour, also when it was taken at another one. */
export function dosesNow(c: Ctx, of: Thing[]): { of: string; id: string; at: Wall; took?: Wall }[] {
  const ids = new Map(of.map((t) => [t.id, t])), next = addDays(c.today, 1), night = c.now.slice(0, 10) === next, hour = (h: Happening): Wall | undefined => hourOf(ids.get(h.thing!), h) ?? h.when.start;
  return c.s.between(c.today, night ? next : c.today).filter((h) => h.act === 'do' && !!h.slot && ids.has(h.thing!) && (h.state === 'planned' || h.state === 'done')).flatMap((h) => { const at = hour(h); return at && (h.when.day === c.today || at <= c.now) ? [{ of: h.thing!, id: h.id, at, ...(h.state === 'done' ? { took: h.when.start ?? at } : {}) }] : []; }).sort((a, b) => (a.at < b.at ? -1 : 1));
}
/** What a line that names an hour of a medicine has to say as well: when it rings first, if days before that are left out, and an end that stands and that nobody said now. */
export function ringsNow(c: Ctx, deeds: Deed[]): Rings[] {
  return deeds.filter((d) => d.dose && (d.resumes || ((d.do === 'task' || d.do === 'event') && !!d.repeat) || ((d.do === 'move' || d.do === 'correct') && !!d.when.at && !d.when.day))).flatMap((d) => c.s.things('rhythm').filter((t) => t.state !== 'dropped' && !!t.rule && t.rule.until !== t.rule.from && isDose(c.s, t) && (sameDose(doseName(c.s, t), d.dose!) || sameDose(t.name, d.dose!)) && (d.resumes || t.rule.at === d.when.at)).map((t): Rings => {
    const hs = c.s.between(c.today, addDays(c.today, 200)).filter((h) => h.thing === t.id && h.act === 'do' && !!h.slot), next = hs.filter((h) => h.state === 'planned' && (h.when.start ?? h.when.day) > c.now).map((h) => h.when.day).sort()[0], out = !!next && hs.some((h) => h.state === 'skipped' && h.when.day < next);
    const other = otherNow(c, t), hours = c.s.things('rhythm').filter((x) => x.state !== 'dropped' && !!x.rule?.at && x.rule.until !== x.rule.from && !(x.rule.until && x.rule.until < c.today) && isDose(c.s, x) && sameDose(x.name, t.name)); return { dose: t.name, ...(hours.length > 1 && t.rule!.at ? { of: t.rule!.at } : {}), ...(out && next !== d.when.day ? { next } : {}), ...(other && !d.when.day && !d.stays ? { other } : {}), ...(t.rule!.until && !d.when.untilDay ? { last: hs.filter((h) => h.state === 'planned').map((h) => h.when.day).sort().at(-1) ?? t.rule!.until } : {}) };
  }));
}
/** The next days on which this one was left out, and the day it rings again. Nothing where none is left out. */
export function offNow(c: Ctx, t: Thing): { first: Day; last: Day; next?: Day } | undefined {
  const out = c.s.touching(t.id).filter((h) => h.thing === t.id && h.act === 'do' && !!h.slot && h.state === 'skipped' && (h.when.start ?? h.when.day) > c.now).map((h) => h.when.day).sort(), [first] = out; if (!first) return undefined;
  const next = c.s.between(first, addDays(first, 400)).filter((h) => h.thing === t.id && h.act === 'do' && !!h.slot && h.state === 'planned').map((h) => h.when.day).sort()[0]; return { first, last: out.filter((d) => !next || d < next).at(-1)!, ...(next ? { next } : {}) };
}
/** The next ring, where it is another one than the hour alone would say: moved for that day, left as it was for today, or only from tomorrow, because today's is due already. */
export function otherNow(c: Ctx, t: Thing): { day: Day; at: Clock } | undefined {
  const hs = c.s.between(c.today, addDays(c.today, 40)).filter((h) => h.thing === t.id && h.act === 'do' && !!h.slot), next = hs.filter((h) => h.state === 'planned' && (h.when.start ?? '') > c.now).sort((a, b) => (a.when.start! < b.when.start! ? -1 : 1))[0], at = next?.when.start!.slice(11) as Clock | undefined; if (!at) return undefined;
  const day = next.when.start!.slice(0, 10) as Day, open = t.rule?.freq === 'day' && (t.rule.every ?? 1) === 1 && !!t.rule.at && wall(c.today, t.rule.at) > c.now && day > c.today && hs.some((h) => h.slot === c.today && h.state === 'planned'); return at !== t.rule?.at || open ? { day, at } : undefined;
}
