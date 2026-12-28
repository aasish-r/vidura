// A medicine whose hour is still open: "thyroid tablet at 6", and nobody has said of which half of the day. It must not be silence, so the question itself rings
// at each hour it could be, once, until somebody answers. Until then nothing is due, so nothing counts as taken or missed.
import { addDays, type Day, days, doseName, type Happening, isDose, isThing, ruleOf, sameDose, type Wall, wall } from '@vidura/core';
import type { Asks, Deed, Option, Pending } from '@vidura/assistant';
import { reminds } from '@vidura/assistant/remind';
import { L } from './lines.ts';
import { type Reply, replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

/** A question that nobody has answered in three weeks has rung, and stood on the day all that time. */
const DAYS = 21;
/** When it is brought up if no hour was said: as with anything that waits and has none. */
export const NO_HOUR = ['10:00', '18:00'];
type Dose = Extract<Pending, { need: 'time' }>;
interface Asking { about: string; at: Wall[]; exact: boolean; said: string }
/** `behind`: the other medicines of the same sentence. Their questions come after this one, and ring as well. */
export interface OpenHour extends Asking { h: Happening; r: Reply; behind: Asking[] }
const hourOf = (p: Pending | undefined): Dose | undefined => (p?.need === 'time' ? p : undefined);
export const aboutHour = (id: string): string => `hour@${id}`;

/** Nothing is filed yet: somebody asked to be reminded, and what is asked back is not the hour but the day, or how often: that question is brought up as well, or nothing would ever ring (079, #149).
 *  A question of the AI holds no deeds, only the answers that it reads itself, so it waits for the usual hour.
 *  Where an hour was said that comes before it would be, it is a quarter of an hour before that one, so that there is still time to answer. */
export function broughtUp(q: Asks, said: string, now: Wall): Asks {
  const all = q.options.flatMap((o) => (o as Option).deeds ?? []), p = (q as { pending?: Pending }).pending, own = p && 'deed' in p ? [p.deed] : [], some = [...all, ...own].filter((d) => (d.do === 'task' || d.do === 'event') && !d.dose); const ours = q.options.some((o) => (o as Option).says); if (q.rings || !(some.length || ours) || !reminds(said)) return q;
  const today = now.slice(0, 10) as Day, usual = NO_HOUR.map((at) => wall(today, at)).find((w) => w > now) ?? wall(addDays(today, 1), NO_HOUR[0]), first = all.flatMap((d) => (d.when.at && (d.when.day ?? today) === today ? [wall(today, d.when.at)] : [])).filter((w) => w > now).sort()[0]; if (!first || first > usual) return { ...q, rings: [] };
  const m = +first.slice(11, 13) * 60 + +first.slice(14, 16) - 15, before = m > 0 ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : first.slice(11, 16); return { ...q, rings: [wall(today, before) > now ? before : first.slice(11, 16)] };
}
export function openHours(c: Ctx): { open: OpenHour[]; over: string[] } {
  const open: OpenHour[] = [], over: string[] = [];
  for (const h of c.s.between(addDays(c.today, -DAYS), c.today)) {
    const r = h.act === 'said' ? replyOf(h) : undefined; if (!r || !h.when.start) continue;
    const about = aboutHour(h.id), left = r.state === 'asking' ? r.question?.next ?? [] : [], asked = r.state === 'asking' ? r.question?.rings : undefined; if (r.hour) over.push(...[1, 2, 3].filter((i) => i > left.length).map((i) => `${about}:${i}`)); if (!asked) { if (r.hour) over.push(about); continue; }
    // "In 10 minutes", and never what: the day after, no sentence is an answer to it any more.
    if (r.pending?.need === 'what' && h.when.day < addDays(c.today, -1)) { over.push(about); continue; }
    const p = hourOf(r.pending); if (p && !left.length && (saidSince(c, h, p) || (p.deed.when.day && !p.deed.repeat && p.deed.when.day < c.today))) { over.push(about); continue; }
    if (p?.filed && !left.length && !stillSilent(c, h, p)) { over.push(about); continue; }
    const one = (about: string, asked: string[], p: Dose | undefined): Asking => {
      const from = h.when.start!, first = p?.deed.when.day && p.deed.when.day > from.slice(0, 10) ? p.deed.when.day : from.slice(0, 10), next = (at: string): Wall => { const w = wall(first, at); return w > from ? w : wall(addDays(first, 1), at); };
      return { about, at: asked.length ? [...new Set(asked)].map(next).sort() : [NO_HOUR.map(next).sort()[0]], exact: asked.length > 0, said: words(c, asked, p) };
    };
    open.push({ h, r, ...one(about, asked, p), behind: left.flatMap((q, i) => (q.rings ? [one(`${about}:${i + 1}`, q.rings, hourOf(q.pending))] : [])) });
  }
  return { open, over };
}
/** The same medicine was given its hour in a later sentence, so this question is answered. */
const saidSince = (c: Ctx, h: Happening, p: Dose): boolean => c.s.things('rhythm').some((t) => !!t.rule?.at && t.state !== 'dropped' && isDose(c.s, t) && (t.made ?? '') >= h.when.start! && sameDose(doseName(c.s, t), p.deed.dose || p.deed.what));

/** What stands on the list and does not ring: is it still there, still to be done, and has it no hour yet? Moved, done or taken back, it needs no question any more. */
const stillSilent = (c: Ctx, h: Happening, p: Dose): boolean => c.s.witnessedBy(h.id).some((t) => isThing(t) && (t.role === 'task' || t.role === 'rhythm' || t.role === undefined) && !p.beside?.some((d) => d.what.toLowerCase() === t.name.toLowerCase()) && t.state !== 'done' && t.state !== 'dropped' && !t.rule?.at && !c.s.touching(t.id).some((x) => x.thing === t.id && (x.state === 'done' || (x.state === 'planned' && !!x.when.start)))) || c.s.witnessedBy(h.id).some((x) => !isThing(x) && x.state === 'planned' && !x.thing && !x.when.start);
/** What rings, with no name in it: "You asked me to remind you at 6. Morning or evening?" */
function words(c: Ctx, hours: string[], p: Dose | undefined): string {
  const twice = hours.length === 2 && Math.abs(+hours[0].slice(0, 2) - +hours[1].slice(0, 2)) === 12 && hours[0].slice(3) === hours[1].slice(3), sorted = [...hours].sort(), n = +sorted[0]?.slice(0, 2) || 12, m = sorted[0]?.slice(3), at = m === '00' ? `${n}` : `${n}:${m}`;
  if (p?.right && hours.length) return L.hour.right(c.f.clock(wall(c.today, sorted[0]))); if (!p || p.often || p.right) return L.hour.what(hours.length ? twice ? at : c.f.clock(wall(c.today, sorted[0])) : undefined); if (twice && !p.times) return L.hour.which(at, half(sorted[0]), half(sorted[1]));
  return p.times ? L.hour.times : L.hour.when(p.deed.when.part);
}
const half = (at: string): string => { const n = +at.slice(0, 2); return n === 0 ? 'midnight' : n < 12 ? 'morning' : n === 12 ? 'midday' : n < 17 ? 'afternoon' : 'evening'; };

/** On which of these days a dose falls, as it would be filed. */
export const fallsOn = (o: Pick<Deed, 'when' | 'repeat' | 'days'>, day: Day, said: Day): boolean => days(ruleOf(o, said), day, day).length > 0;
/** The phone rings for medicines, or a browser when there is no phone. */
export const rings = (c: Ctx): boolean => c.place.kind === 'phone' || !c.place.devices?.some((d) => !d.thisOne && !d.closed && d.phone);
