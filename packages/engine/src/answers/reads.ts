// What Vidura may read beside what is said: the calendar, health, mail, the screen and files. Apart from the page You (you.ts), because the phone asks for it at every opening.
import { type Happening, isThing, type Thing } from '@vidura/core';
import { L } from '../lines.ts';
import { spokenAt } from '../format.ts';
import { inCalendar } from './rows.ts';
import type { Ctx, Impl } from '../views/types.ts';
import type { CalendarLine } from '../views/day.ts';
import type { YouViews } from '../views/you.ts';

export const READS = ['calendar', 'health', 'mail', 'screen'] as const;
export const reads = (c: Ctx, k: string): boolean => { const t = c.s.find(`reads:${k}`); return !!t && t.state !== 'dropped'; };
/** Has anything ever come from it? That it was switched on is the person's wish and says nothing about it. */
const CAME: Record<(typeof READS)[number], (h: Happening) => boolean> = {
  calendar: (h) => h.via === 'read' && (h.id.startsWith('cal:') || (h.act === 'do' && !h.effects.length)), mail: (h) => !!h.from?.some((s) => s.id.startsWith('mail:')),
  health: (h) => h.via === 'measured' && (/^(slept|steps|weight|cycle|moved):/.test(h.id) || h.effects.some((e) => ['sleep', 'steps', 'weight', 'cycle', 'exercise'].includes(e.thing))),
  screen: (h) => h.via === 'measured' && (/^(screen|apps|sites):/.test(h.id) || h.effects.some((e) => e.thing === 'screen')),
};
/** The stamp of the newest record that came from each, in one walk through all of them. Kept until something is written. */
const newest = (c: Ctx): Partial<Record<(typeof READS)[number], string>> => c.s.once('came from', () => {
  const out: Partial<Record<(typeof READS)[number], string>> = {};
  for (const r of c.s.recs.values()) { if ((r.via !== 'read' && r.via !== 'measured') || r.gone || isThing(r)) continue; for (const k of READS) if (CAME[k](r)) { const at = c.s.wrote(r.id, 'act') ?? ''; if (at >= (out[k] ?? '')) out[k] = at; } }
  return out;
});
export const came = (c: Ctx, k: (typeof READS)[number]): boolean => reads(c, k) && newest(c)[k] !== undefined;
/** When the phone last brought something new from it, for a device that cannot read it itself. */
export const lastNew = (c: Ctx, k: (typeof READS)[number]): string | undefined => { const last = newest(c)[k]; return last ? c.wrote?.(last).when : undefined; };
/** What can be read at all. Mail is offered only where it can be read; one that is on is shown everywhere, so that it can be turned off. */
export const readable = (c: Ctx) => READS.filter((k) => k !== 'mail' || !!c.mail || reads(c, k));
export const handed = (c: Ctx): Thing[] => c.s.things('file').filter((t) => !t.with && !t.parent);

/** When a browser last read the calendar at Google, where no phone brings it. */
export const atGoogle = (c: Ctx): string | undefined => { const t = c.s.find('reads:calendar'); return t && t.state !== 'dropped' && t.text && ![...c.s.haps()].some((h) => inCalendar(h) && !h.id.startsWith('cal:g:')) ? t.text : undefined; };
/** One line where the week stands (the owner, 27 December 2026: "the calender connection should not be hidden inside the settings page"). It goes for good once somebody said no, or ever had it on; the row under "What Vidura reads" stays. */
export function calendarLine(c: Ctx): { calendar?: CalendarLine } {
  const at = c.place.kind === 'phone' ? undefined : atGoogle(c); if (at) return { calendar: { read: L.calendarRead(spokenAt(c.f, at, c.now), c.f.clock(at)) } };
  return c.s.find('reads:calendar') || c.s.find('offer:calendar')?.state === 'done' || c.telling?.bad(c) ? {} : { calendar: { offer: true } };
}
export const readsViews: Pick<Impl<YouViews>, 'reads'> = {
  reads(c, { sites }) {
    const n = handed(c).length, kind = c.place.kind, phone = kind === 'phone', can = readable(c), at = c.address ? `, ${c.address}` : '';
    const row = (k: (typeof READS)[number]) => { const on = reads(c, k), read = k === 'calendar' ? atGoogle(c) : undefined, has = came(c, k), here = k === 'screen' && !phone && !!sites, able = k === 'mail' ? !!c.mail : phone || here, mail = k === 'mail' ? c.mail?.(on) : undefined; if (read && !phone) return { source: k, name: L.reads[k].name, note: L.readAt(spokenAt(c.f, read, c.now), c.f.clock(read)), on, came: true, can: false, google: true as const }; return { source: k, name: L.reads[k].name, ...mail, ...(mail && !on && !c.s.find('reads:mail') && c.s.find('offer:mail')?.state !== 'done' ? { fresh: true as const } : {}), note: k === 'mail' ? mail?.note ?? L.mailElsewhere : here ? L.sitesHere : able ? L.reads[k].note : has ? L.byPhone(lastNew(c, k)) : k === 'calendar' ? L.notHere : L.onlyOnPhone, on, came: has, can: able, ...(on && (able || !has) ? { right: has ? L.on : L.notYet } : {}) }; };
    return {
      line: L.readsLine(kind, can.length + 1, at, came(c, 'calendar') && !atGoogle(c), sites, !!c.mail), foot: L.readsFoot, leaves: { id: 'leaves', name: L.whatLeaves(kind), go: { to: 'leaves' } },
      rows: [...can.map(row), { source: 'files' as const, name: L.reads.files.name, note: L.reads.files.note, on: n > 0, came: n > 0, can: true, ...(n ? { right: c.f.count(n, 'file', 'files') } : {}) }],
    };
  },
};
