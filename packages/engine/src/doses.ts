// The doses of today, with those of the night that belongs to it: a day goes on until four, and the one of 00:30 lies on the calendar's next day (#69).
import type { Deed, Rings } from '@vidura/assistant';
import { addDays, doseName, type Happening, isDose, sameDose, type Thing, type Wall, wall } from '@vidura/core';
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
    return { dose: t.name, ...(out && next !== d.when.day ? { next } : {}), ...(t.rule!.until && !d.when.untilDay ? { last: t.rule!.until } : {}) };
  }));
}
