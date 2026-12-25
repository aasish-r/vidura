// A future as a card: how the stretch of day would look, and what it costs in words. The arithmetic is core's; nothing is worked out here.
import { type Cost as Price, currencyOf, dayNo, type Future, type Happening, isMoney, type Thing, weighty } from '@vidura/core';
import type { Cost, FutureCard, Row } from '../api.ts';
import { upper, weekday, tonight } from '../format.ts';
import { L } from '../lines.ts';
import type { Ctx } from '../views/types.ts';
import { long } from './drawing.ts';
import { dayRow, inSentence, nameOf } from './rows.ts';

/** Friday 21:00, today 18:00, Mon 4 Jan. Within a week the name of the day is enough. */
export const moment = (c: Ctx, w: { day: string; start?: string }): string => {
  const ahead = dayNo(w.day) - dayNo(c.today), day = tonight(w.start, c.today) ? 'tonight' : !ahead ? 'today' : ahead > 0 && ahead < 7 ? weekday(w.day) : c.f.day(w.day, { from: c.today });
  return w.start ? `${day} ${c.f.clock(w.start)}` : day;
};

const unitOf = (c: Ctx, id: string) => currencyOf(c.s)(id);
export function price(c: Ctx, x: Price): Cost {
  switch (x.k) {
    case 'moved': return { kind: 'moved', text: L.cost.moved(x.name, moment(c, x.to)) };
    case 'skipped': return { kind: 'skipped', text: L.cost.skipped(x.name) };
    case 'unplaced': return { kind: 'unplaced', text: L.cost.unplaced(x.name) };
    case 'shorter': return { kind: 'shorter', text: x.to ? L.cost.shorter(x.name, c.f.minutes(x.to)) : L.cost.skipped(x.name) };
    case 'less': return { kind: 'money', text: L.cost.less(c.f.money(x.n, unitOf(c, x.id)), x.name) };
    case 'fund': return { kind: 'money', text: L.cost.fund(c.f.money(x.n, x.unit ?? unitOf(c, x.id)), x.due ? c.f.month(x.due, { long: true }) : undefined, x.due ? x.name : inSentence(x.name).replace(/^Account$/, 'account')) };
    case 'sleep': return { kind: 'sleep', text: L.cost.sleep(c.f.minutes(x.minutes)) };
    case 'below': return { kind: 'money', text: L.cost.below(c.s.find(x.account)?.name ?? '', c.f.money(x.n, unitOf(c, x.account)), moment(c, { day: x.day })) };
    case 'clash': return { kind: 'clash', text: L.cost.clash(x.name) };
    case 'late': return { kind: 'late', text: L.cost.late(x.name, moment(c, { day: x.due })) };
    case 'without': return { kind: 'without', text: x.name };
  }
}
/** "Tonight" for what begins in the evening of this day; else the day itself. */
export const stretch = (c: Ctx, h: Happening | undefined): string | undefined => !h ? undefined : h.when.day !== c.today ? upper(moment(c, { day: h.when.day })) : (h.when.start?.slice(11) ?? '') >= '17:00' ? 'Tonight' : 'Today';

/** Whether the money is there is said only from a balance that was read of late. Otherwise what is not known is said, and from which day the last one is. */
const notKnown = (c: Ctx, x: NonNullable<Future['unknown']>): string => (x.read ? L.balanceOld(long(c, x.read)) : L.balanceNone);
/** `costs`: in the order that matters most for this choice. */
export interface CardOptions { costs?: Price[]; label?: string; button?: string; next?: string; other?: Future }
/** One line at the usual size of text, on the narrowest phone we draw for. */
const ON_ONE_LINE = 32;
/** "Go, and move the review". A name that would be too long, or that is itself something to do ("calling Amma"), is one thing. */
function doing(c: Ctx, yes: string, f: Future): string {
  const names = f.costs.flatMap((x) => (x.k === 'moved' ? [x.name] : [])); if (!names.length || /^Move/.test(yes)) return yes;
  if (names.length > 1) return L.andMove(yes, names);
  const n = names[0], s = inSentence(n), own = c.s.things().some((t) => (t.role === 'person' || t.role === 'place') && t.name && n.startsWith(t.name)), said = s === n && !own && /^\p{Lu}\p{Ll}/u.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : s, whole = L.andMove(yes, [said]);
  return whole.length > ON_ONE_LINE || /^\p{L}+ing\b/u.test(said) ? L.andMoveOne(yes) : whole;
}
/** `other`: for the way that changes nothing, the way it stands against. Its rows are what would stay. */
export function futureCard(c: Ctx, f: Future, key: string, o: CardOptions = {}): FutureCard {
  const isNew = (h: Happening) => !c.s.get(h.id) && !h.slot, fresh = f.does.filter((h) => isNew(h) && h.when.start), anchor = fresh[0] ?? o.other?.does.find((h) => isNew(h) && h.when.start);
  const kept = !f.does.length && anchor ? c.s.between(anchor.when.day, anchor.when.day).filter((h) => h.state === 'planned' && h.when.start && o.other!.does.some((d) => d.id === h.id)) : [];
  const day: Row[] = [...fresh, ...kept].sort((a, b) => (a.when.start! < b.when.start! ? -1 : 1)).map((h) => ({ ...dayRow(c, h), name: nameOf(c.s, h), tone: 'plan' as const }));
  const label = o.label ?? f.label, when = stretch(c, anchor);
  return {
    key, label, fits: f.fits, ...(when ? { when } : {}), day, costs: (o.costs ?? weighty(f.costs)).map((x) => price(c, x)),
    lines: f.lines.flatMap((l) => { const t = c.s.find(l.id); return t?.line ? [{ id: l.id, name: l.name, before: ends(c, t, l.before.ends), after: ends(c, t, l.after.ends) }] : []; }),
    ...(o.next ?? f.unknown ? { next: o.next ?? notKnown(c, f.unknown!) } : {}), button: key === 'yes' && o.button ? doing(c, o.button, f) : o.button ?? label,
  };
}
/** Where a line would stand on its date. */
const ends = (c: Ctx, t: Thing, v: number): string => { const u = t.line!.unit; return `${isMoney(u) ? c.f.money(v, u) : c.f.amount(v, u, { decimals: t.decimals })}${t.target ? ` by ${c.f.day(t.target.by, { long: true }).replace(/^\S+ /, '')}` : ''}`; };
