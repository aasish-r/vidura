// A medicine whose hour is still open: "thyroid tablet at 6", and nobody has said of which half of the day. It must not be silence, so the question itself rings
// at each hour it could be, once, until somebody answers. Until then nothing is due, so nothing counts as taken or missed.
import { addDays, type Day, days, type Happening, type Id, ruleOf, type Thing, type Wall, wall } from '@vidura/core';
import type { Asks, Deed, Option, } from '@vidura/assistant';
import { reminds } from '@vidura/assistant/remind';
import { L } from './lines.ts';
import { type Reply, replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

/** A question that nobody has answered in three weeks has rung, and stood on the day all that time. */
const DAYS = 21;
/** When it is brought up if no hour was said: as with anything that waits and has none. */
export const NO_HOUR = ['10:00', '18:00'];
/** `quiet`: it waits for an answer, and the hour is Vidura's own, also where a medicine has none yet. The question about a medicine stands for the tablet itself, at an hour that was said, so it rings as the tablet would. */
interface Asking { about: string; at: Wall[]; exact: boolean; quiet?: true; said: string }
/** `behind`: the other medicines of the same sentence. Their questions come after this one, and ring as well. */
export interface OpenHour extends Asking { h: Happening; r: Reply; behind: Asking[] }
/** The hour of a medicine is asked for: it has no answers to tap but "Leave it". A phone asks at the minute, and not when it finds the time. */
export const ofDose = (q: Asks): boolean => q.options.every((o) => (o as Option).stands);
export const aboutHour = (id: string): string => `hour@${id}`;

/** Nothing is filed yet: somebody asked to be reminded, and what is asked back is not the hour but the day, or how often: that question is brought up as well, or nothing would ever ring (079, #149).
 *  A question of the AI holds no deeds, only the answers that it reads itself, so it waits for the usual hour.
 *  Where an hour was said that comes before it would be, it is a quarter of an hour before that one, so that there is still time to answer. */
export function broughtUp(q: Asks, said: string, now: Wall): Asks {
  const all = q.options.flatMap((o) => (o as Option).deeds ?? []), some = all.filter((d) => (d.do === 'task' || d.do === 'event') && !d.dose); const ours = q.options.some((o) => (o as Option).says); if (q.rings || !(some.length || ours) || !reminds(said)) return q;
  const today = now.slice(0, 10) as Day, usual = NO_HOUR.map((at) => wall(today, at)).find((w) => w > now) ?? wall(addDays(today, 1), NO_HOUR[0]), first = all.flatMap((d) => (d.when.at && (d.when.day ?? today) === today ? [wall(today, d.when.at)] : [])).filter((w) => w > now).sort()[0]; if (!first || first > usual) return { ...q, rings: [] };
  const m = +first.slice(11, 13) * 60 + +first.slice(14, 16) - 15, before = m > 0 ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : first.slice(11, 16); return { ...q, rings: [wall(today, before) > now ? before : first.slice(11, 16)] };
}
/** Brought up before its time by `broughtUp`, and about no medicine. In doubt it is no such thing, and rings. */
const waitsOnly = (q: Asks): boolean => { const all = q.options.flatMap((o) => (o as Option).deeds ?? []); return all.some((d) => d.do === 'task' || d.do === 'event') && !all.some((d) => d.dose); };
export function openHours(c: Ctx): { open: OpenHour[]; over: string[] } {
  const open: OpenHour[] = [], over: string[] = [];
  for (const h of c.s.between(addDays(c.today, -DAYS), c.today)) {
    const r = h.act === 'said' ? replyOf(h) : undefined; if (!r || !h.when.start) continue;
    const about = aboutHour(h.id), left = r.state === 'asking' ? r.question?.next ?? [] : [], asked = r.state === 'asking' ? r.question?.rings : undefined; if (r.hour) over.push(...[1, 2, 3].filter((i) => i > left.length).map((i) => `${about}:${i}`)); if (!asked) { if (r.hour) over.push(about); continue; }
    // "In 10 minutes", and never what: the day after, no sentence is an answer to it any more.
    if (r.pending?.need === 'what' && h.when.day < addDays(c.today, -1)) { over.push(about); continue; }
    const one = (about: string, asked: string[], q: Asks): Asking => {
      const from = h.when.start!, first = from.slice(0, 10) as Day, next = (at: string): Wall => { const w = wall(first, at); return w > from ? w : wall(addDays(first, 1), at); };
      return { about, at: asked.length ? [...new Set(asked)].map(next).sort() : [NO_HOUR.map(next).sort()[0]], exact: asked.length > 0 || ofDose(q), ...(!asked.length || waitsOnly(q) ? { quiet: true as const } : {}), said: words(c, asked) };
    };
    open.push({ h, r, ...one(about, asked, r.question!), behind: left.flatMap((q, i) => (q.rings ? [one(`${about}:${i + 1}`, q.rings, q)] : [])) });
  }
  return { open, over };
}
/** What rings, with no name in it: "You asked me to remind you at 6. I have a question about it." */
function words(c: Ctx, hours: string[]): string {
  const [first] = [...hours].sort(), twice = hours.length === 2 && Math.abs(+hours[0].slice(0, 2) - +hours[1].slice(0, 2)) === 12 && hours[0].slice(3) === hours[1].slice(3), n = +first?.slice(0, 2) || 12, m = first?.slice(3);
  return L.hour.what(first ? twice ? m === '00' ? `${n}` : `${n}:${m}` : c.f.clock(wall(c.today, first)) : undefined);
}

/** On which of these days a dose falls, as it would be filed. */
export const fallsOn = (o: Pick<Deed, 'when' | 'repeat' | 'days'>, day: Day, said: Day): boolean => days(ruleOf(o, said), day, day).length > 0;
/** What a phone's app says that it rings for: this medicine at this hour. */
export const doseKey = (t: Thing): string => `${t.id}@${t.rule?.at ?? ''}`;
/** Does the app on a phone of theirs ring for this medicine? One tablet rings on one kind of device only: "Taken" on a closed phone reaches nobody before its app is opened, and a browser that rang half an hour later could make somebody take a second one.
 *  `later`: there is such an app, and it has not said yet that it knows of this one. Until it does, a browser rings. */
export function onPhone(c: Ctx, of: Id | undefined): 'yes' | 'later' | undefined {
  const all = c.place.kind === 'phone' ? [] : (c.place.devices ?? []).filter((d) => !d.closed && d.phone), t = c.s.find(of); if (!all.length) return undefined; return all.some((d) => d.phone === true || (t && (d.phone as string[]).includes(doseKey(t)))) ? 'yes' : 'later';
}
