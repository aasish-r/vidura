// The last seven days, each as a strip of its hours (#185), with the gaps left as gaps. What was seen, what was told, what is only usual, and what nobody knows are four different things, and the sentence never counts the usual as known.
import { addDays, type Day, goesBy, giveOf, type Happening, instant, isNight, span, wall } from '@vidura/core';
import type { DayStrip, Gap, HourKind, WeekDays, WeekKind } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';
import { isApp, READING, SITES_READ, wordOf } from '../apps.ts';
import { T } from '../time-lines.ts';
import { weekday } from '../format.ts';
import { asleepFor } from './day.ts';
import { kindsOf, wholeHours } from './week-time.ts';

/** Who comes first where two claim a minute: what was seen before what was told, and that before what is only usual. */
const ORDER: WeekKind[] = ['takes', 'useful', 'sleep', 'exercise', 'told', 'usual'];
export const SEVEN = 7;
interface Strip { day: Day; from: number; /** One number for each minute of the day: 0 nobody knows, else the place in ORDER + 1. */ is: Uint8Array; /** Minutes that were told without an hour, and that no hour of the day shows. */ loose: number; /** The same of sleep. */ slept: number; /** Of today, how many minutes are over. */ over: number }

function strips(c: Ctx, from: Day, until: Day): Strip[] {
  const { kindOf, over, top } = kindsOf(c), now = instant(c.now, c.w.zone), out: Strip[] = [];
  const kind = (h: Happening): WeekKind | undefined => {
    if (h.act !== 'do' || (h.state !== 'done' && !over(h))) return undefined; const k = kindOf(h); if (!k) return undefined;
    if (goesBy(k, 'sleep')) return 'sleep'; if (h.via === 'measured') return goesBy(k, 'exercise') || k === 'exercise' ? 'exercise' : goesBy(k, 'screen') ? undefined : 'told'; return 'told';
  };
  const near = c.s.between(addDays(from, -7), addDays(until, 2)).map((h) => ({ h, kind: kind(h) })), usual = near.filter(({ h }) => h.act === 'do' && h.state !== 'skipped' && h.state !== 'done' && giveOf(c.s, h) === 'hold');
  for (let d = from; d <= until; d = addDays(d, 1)) {
    const a = instant(wall(d, '00:00'), c.w.zone), b = instant(wall(addDays(d, 1), '00:00'), c.w.zone), is = new Uint8Array(b - a), paint = (k: WeekKind, x: [number, number] | undefined) => { const n = ORDER.indexOf(k) + 1; if (x) for (let t = Math.max(x[0], a); t < Math.min(x[1], b); t++) if (!is[t - a] || is[t - a] > n) is[t - a] = n; };
    for (const { h, kind: k } of near) if (k && h.when.start) paint(k, span(h.when, c.w.zone) as [number, number] | undefined); for (const { h } of usual) if (h.when.start) paint('usual', span(h.when, c.w.zone) as [number, number] | undefined);
    for (const h of c.s.between(d, d)) if (h.act === 'reading' && (h.id.startsWith(READING) || h.id.startsWith(SITES_READ))) for (const s of h.spells ?? []) { const t = c.s.find(s.thing), w = isApp(t) ? wordOf(t) : 'none'; if (w === 'none') continue; const x = instant(wall(d, s.at), c.w.zone); paint(w, [x, x + s.minutes]); }
    const ends = Math.max(0, Math.min(b, now) - a); is.fill(0, ends);   // what is still to come has not been, also where it is usual
    // "Worked 6 hours": it stands in no hour. It takes the place of the usual ones, and is never more than the day has left.
    const TOLD = ORDER.indexOf('told') + 1, USUAL = ORDER.indexOf('usual') + 1, SLEEP = ORDER.indexOf('sleep') + 1; let loose = 0, slept = 0;
    for (const h of c.s.between(d, d)) { const k = h.state === 'done' && !h.when.start ? kind(h) : undefined, n = k === 'sleep' ? asleepFor(h) : h.when.minutes ?? 0; if (!k || h.when.day !== d || n <= 0) continue;
      const of = k === 'sleep' ? SLEEP : ORDER.indexOf(k) + 1, work = kindOf(h) === top.work; let left = Math.max(0, n - (work ? is.reduce((s, x) => s + (x === TOLD ? 1 : 0), 0) : 0));
      if (work) for (let i = 0; i < ends && left > 0; i++) if (is[i] === USUAL) { is[i] = of; left--; } if (k === 'sleep') slept += left; else loose += left; }
    let free = 0; for (let i = 0; i < ends; i++) if (!is[i]) free++;
    out.push({ day: d, from: a, is, loose: Math.min(loose, free), slept: Math.min(slept, free - Math.min(loose, free)), over: ends });
  }
  return out;
}
const runs = (x: Strip): { from: number; to: number; n: number }[] => { const out: { from: number; to: number; n: number }[] = []; for (let i = 0; i < x.over; i++) { const l = out.at(-1); if (l && l.n === x.is[i]) l.to = i + 1; else out.push({ from: i, to: i + 1, n: x.is[i] }); } return out; };

/** Each kind of a day in words. `bare`: the time asleep has no figure, as on Time (docs/decisions/235). */
const drawn = (c: Ctx, all: Strip[], bare = false): DayStrip[] => all.map((x) => ({ day: x.day, name: weekday(x.day).slice(0, 3), parts: runs(x).filter((r) => r.n).map((r) => ({ from: r.from / x.is.length, to: r.to / x.is.length, is: ORDER[r.n - 1] })), said: `${weekday(x.day)}: ${[...ORDER].flatMap((k, i) => { const n = x.is.reduce((s, y) => s + (y === i + 1 ? 1 : 0), 0) + (k === 'told' ? x.loose : k === 'sleep' ? x.slept : 0); return !n ? [] : bare && k === 'sleep' ? [T.week.asleep.toLowerCase()] : [`${T.week.kinds[k].toLowerCase()} ${c.f.minutes(n)}`]; }).join(', ') || T.week.nothing}.` }));
/** The days of a week that is over, as the page of the week draws them (different.ts). */
export const daysFrom = (c: Ctx, mon: Day): DayStrip[] => drawn(c, strips(c, mon, addDays(mon, 6)));

/** The seven days up to yesterday: a day that is still going on would look like one with much missing. */
export function weekDays(c: Ctx): WeekDays {
  const all = strips(c, addDays(c.today, -SEVEN), addDays(c.today, -1)), sum = new Map<WeekKind, number>(); let total = 0;
  for (const x of all) { total += x.over; for (const n of x.is) if (n) sum.set(ORDER[n - 1], (sum.get(ORDER[n - 1]) ?? 0) + 1); sum.set('told', (sum.get('told') ?? 0) + x.loose); sum.set('sleep', (sum.get('sleep') ?? 0) + x.slept); }
  const kinds = (['sleep', 'exercise', 'takes', 'useful', 'told', 'usual'] as const).filter((k) => sum.get(k)), known = kinds.reduce((n, k) => n + sum.get(k)!, 0), hours = wholeHours([...kinds.map((k) => sum.get(k)!), total - known]), text = (h: number, m: number) => (h || !m ? `${h}h` : c.f.minutes(m));
  const seen = hours.slice(0, -1).reduce((n, h, i) => n + (kinds[i] === 'sleep' || kinds[i] === 'usual' ? 0 : h), 0), usual = kinds.includes('usual') ? hours[kinds.indexOf('usual')] : 0;
  return {
    // The hours asleep have a place in each day and no figure anywhere here: they are counted on Body (docs/decisions/235).
    line: !known ? T.week.none : T.week.line(seen, usual, total > known, kinds.includes('sleep')),
    days: drawn(c, all, true).map((d) => ({ ...d, parts: d.parts.map((x) => ({ ...x, is: hour(x.is) })) })),
    kinds: [...kinds.map((k, i) => (k === 'sleep' ? { is: hour(k), label: T.week.asleep } : { is: hour(k), label: T.week.kinds[k], text: text(hours[i], sum.get(k)!) })), ...(total > known ? [{ is: 'unknown' as const, label: T.week.unknown, text: text(hours.at(-1)!, total - known) }] : [])],
  };
}
const hour = (k: WeekKind): HourKind => (k === 'sleep' ? 'asleep' : k);

export const GAPS = 'gaps', LEAVES = 3;
/** Which day it was last asked about, and how often in a row it was left. */
export const gapsAsked = (c: Ctx): { day: string; left: number } => { const [day = '', left = '0'] = (c.s.find(GAPS)?.text ?? '').split(' '); return { day, left: +left || 0 }; };
const LEAST = 120, clock = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
/** One gap of two hours or more in the last two days, the newest first, and one question a day at most. Hours that are usually work are asked about before any other. The night is left alone. */
export function gapNow(c: Ctx): Gap | undefined {
  const { day, left } = gapsAsked(c); if (day === c.today || left >= LEAVES) return undefined;
  const all = strips(c, addDays(c.today, -2), addDays(c.today, -1)).reverse(); if (!all.some((x) => x.is.some((n) => n))) return undefined;   // where nothing is known, every hour is a gap, and that is no question
  const nights = c.s.between(addDays(c.today, -3), c.today).filter((h) => h.act === 'do' && isNight(c.s, h)).flatMap((h) => { const x = span(h.when, c.w.zone); return x ? [x] : []; });
  for (const usual of [true, false]) for (const x of all) {
    if (x.is.length !== 1440) continue;   // on the day the clocks change nobody is asked: the hours would be named wrongly
    const wait = Uint8Array.from(x.is, (n, i) => (n === (usual ? ORDER.indexOf('usual') + 1 : 0) && i >= 7 * 60 && i < 22 * 60 && !nights.some(([a, b]) => x.from + i >= a && x.from + i < b) ? 1 : 0));
    let best: [number, number] | undefined, at = -1; for (let i = 0; i <= 1440; i++) { if (wait[i]) { if (at < 0) at = i; } else if (at >= 0) { if (i - at >= LEAST && (!best || i - at > best[1] - best[0])) best = [at, i]; at = -1; } }
    if (!best) continue; if (!usual && x.loose >= best[1] - best[0]) continue;
    const [a, b] = best.map((n) => c.f.clock(clock(n))) as [string, string], name = weekday(x.day);
    return { day: x.day, from: clock(best[0]), to: clock(best[1]), usual, text: usual ? T.week.asUsual(name, a, b) : T.week.whatWas(name, a, b), start: T.week.start(name, a, b) };
  }
  return undefined;
}
