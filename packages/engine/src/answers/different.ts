// What was different in a week that is over (#187): each line beside what is usual for it. Worked out by code on the device, kept nowhere, and no model reads or words any of it.
// It says what fell into one week and never why. Missing means unknown: a day nobody measured is no zero, and a "usual" with fewer than four weeks behind it is left empty.
import { addDays, type Day, goesBy, type Happening, history, spending, type Thing } from '@vidura/core';
import { appTime } from '../apps.ts';
import { weekday } from '../format.ts';
import { D } from '../different-lines.ts';
import type { DayViews } from '../views/day.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { weekOf } from './day.ts';
import { isLabLine } from './lab-records.ts';
import { spent } from './rows.ts';
import { daysFrom } from './week-days.ts';
import { onlyWords, saidOn } from './said.ts';

type Out = DayViews['different']['out'];
/** How many weeks before make the usual, and how many of them must have records. */
const BEFORE = 8, LEAST = 4;
/** A day says little about a week: from so many days on an average stands for it. */
const DAYS = 3, ROWS = 5, QUOTES = 2, LONGEST = 160;
/** One line, week by week. `v`: what the page shows. `own`: what it is judged by, where that is less than what is shown. undefined: nobody knows. */
interface Kind { id: string; name: string; text: (n: number) => string; words: (more: boolean) => string; week: (mon: Day) => { v: number; own?: number } | undefined }

const middle = (ns: number[]): number => { const s = [...ns].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
/** How far from the usual, in steps of how much this line moves anyway. Under a tenth of the usual, or within what is common for it, it hardly moved: 0. */
export function far(v: number, before: number[]): number {
  const m = middle(before); if (!m) return 0; const by = Math.abs(v - m); if (by < Math.abs(m) * 0.1) return 0;
  const n = by / Math.max(1.4826 * middle(before.map((x) => Math.abs(x - m))), Math.abs(m) * 0.05); return n < 2 ? 0 : n;
}

function kinds(c: Ctx): Kind[] {
  const out: Kind[] = [], all = c.s.things('line').filter((t) => !t.with && t.state !== 'dropped');
  const nights = all.find((t) => goesBy(t.id, 'sleep')), mean = (t: Thing) => (mon: Day) => { const p = history(c.s, t, 'week', mon, addDays(mon, 6))[0]; return p && p.v !== null && p.seen >= DAYS ? { v: p.v } : undefined; };
  if (nights) out.push({ id: nights.id, name: nights.name, text: (n) => c.f.amount(n, nights.line!.unit), words: D.nights, week: mean(nights) });
  // What is paid every month falls into one of its weeks. It is in the sum, as on the page of money, and it makes no week a special one.
  const unit = spending(c.s, c.today, c.today).unit;
  out.push({ id: 'spending', name: D.spending, text: (n) => c.f.money(n, unit, { paise: false }), words: D.spent, week(mon) {
    const v = spending(c.s, mon, addDays(mon, 6)).total; if (v === null) return undefined;
    const again = c.s.between(mon, addDays(mon, 6)).filter((h) => h.state === 'done' && c.s.find(h.thing)?.role === 'rhythm').map(spent).reduce((n, x) => n + (x?.unit === unit ? x.n : 0), 0); return { v, own: v - again };
  } });
  // The time in apps is a sum, so it is set beside other weeks only where every day of it was read.
  out.push({ id: 'apps', name: D.took, text: (n) => c.f.minutes(n), words: D.inApps, week(mon) { const a = appTime(c, mon, addDays(mon, 6)); return a.read.length === 7 ? { v: a.takes.minutes } : undefined; } });
  // Other lines they keep, those that are an average or a count. A balance, a weight or a best only goes on from where it was. The one total for the screen is no figure any more (#185). A count about the body, a dose, a cycle and a lab's value are not compared here.
  for (const t of all) {
    const { shape, unit: u } = t.line!; if (t === nights || !t.page || t.page === 'money' || goesBy(t.id, 'screen') || isLabLine(t) || u === 'dose' || u === 'cycle' || (shape !== 'mean' && !(shape === 'sum' && t.page !== 'body'))) continue;
    out.push({ id: t.id, name: t.name, text: (n) => (shape === 'mean' ? D.aDay(c.f.amount(n, u, { decimals: t.decimals })) : c.f.amount(n, u, { decimals: t.decimals })), words: (more) => D.other(t.name, more, u === 'count'),
      week: shape === 'mean' ? mean(t) : (mon) => { const p = history(c.s, t, 'week', mon, addDays(mon, 6))[0]; return p && p.v !== null && p.seen ? { v: p.v } : undefined; } });
  }
  return out;
}

interface Found { k: Kind; v?: number; usual?: number; far: number; more: boolean }
/** Every line of that week, the most unusual first. */
function weigh(c: Ctx, mon: Day): Found[] {
  const own = (x: { v: number; own?: number }) => x.own ?? x.v;
  return kinds(c).flatMap((k): Found[] => {
    const is = k.week(mon), before = Array.from({ length: BEFORE }, (_, i) => k.week(addDays(mon, -7 * (i + 1)))).filter((x) => !!x), known = before.length >= LEAST; if (!is && !known) return [];
    const usual = known ? middle(before.map((x) => x.v)) : undefined; if (!is || usual === undefined) return [{ k, ...(is ? { v: is.v } : {}), ...(usual === undefined ? {} : { usual }), far: 0, more: false }];
    const mid = middle(before.map(own)), a = far(is.v, before.map((x) => x.v)), b = far(own(is), before.map(own)), one = (is.v > usual) === (own(is) > mid);
    return [{ k, v: is.v, usual, far: one ? Math.min(a, b) : 0, more: is.v > usual }];
  }).sort((a, b) => b.far - a.far);
}
/** For a question about some weeks: the one that stands out most. none: nothing did. few: there is too little before them to say. empty: nothing is on record of them. */
export function mostDifferent(c: Ctx, mondays: Day[]): { day: Day } | { why: 'none' | 'few' | 'empty' } {
  const all = mondays.filter((m) => addDays(m, 6) < c.today).map((day) => ({ day, found: weigh(c, day) })), sum = (f: Found[]) => f.slice(0, ROWS).reduce((n, x) => n + Math.min(x.far, 10), 0);
  const best = all.map((x) => ({ day: x.day, n: sum(x.found) })).sort((a, b) => b.n - a.n || (a.day < b.day ? -1 : 1))[0]; if (best?.n) return { day: best.day };
  const seen = all.flatMap((x) => x.found).filter((f) => f.v !== undefined); return { why: !seen.length ? 'empty' : seen.some((f) => f.usual !== undefined) ? 'none' : 'few' };
}

/** Up to two of their own sentences from that week. Only what was words and nothing else, never of a bad day, and never one about danger, a secret or a medicine. */
function wordsOf(c: Ctx, mon: Day): Out['words'] {
  const t = c.telling; if (!t) return []; const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i)); if (days.some((d) => t.bad(c, d))) return [];
  const may = (h: Happening) => { const x = h.text ?? ''; return h.by === c.w.me && !h.with && x.length <= LONGEST && !/[?？\n]/.test(x) && x.trim().includes(' ') && !t.wants(c, x) && t.again(c, h) && !t.never(x) && onlyWords(c, h); };
  const last = days.flatMap((d) => { const h = saidOn(c, d).filter(may).at(-1); return h ? [h] : []; });
  return last.slice(-QUOTES).map((h) => ({ id: h.id, intro: D.wrote(weekday(h.when.day)), text: h.text!, go: { to: 'said' as const, id: h.id } }));
}

const title = (c: Ctx, mon: Day): string => `${c.f.day(mon, { long: true }).replace(/^\S+ /, '').replace(/,? \d{4}$/, '')}${mon.slice(0, 4) === c.today.slice(0, 4) ? '' : ` ${mon.slice(0, 4)}`}`;
export const standsOut = (c: Ctx, mon: Day): string => D.standsOut(title(c, mon));

export const differentViews: Pick<Impl<DayViews>, 'different'> = {
  different(c, { day }) {
    const [mon, sun] = weekOf(day), none: Out = { rows: [], words: [] }; if (sun >= c.today) return none;
    none.days = daysFrom(c, mon).map((d) => ({ ...d, name: `${d.name} ${+d.day.slice(8)}`, go: { to: 'day' as const, day: d.day } }));
    const found = weigh(c, mon), out = found.filter((x) => x.far > 0).slice(0, ROWS); if (!out.length) return none;
    // Until the rules about a person's words are here, nobody knows whether something heavy stands on these days.
    if (!c.telling) return { ...none, waits: true };
    const hard = Array.from({ length: 7 }, (_, i) => addDays(mon, i)).some((d) => c.telling!.bad(c, d));
    // Beside what stood out: a line with too few weeks before it, and one that has nothing of this week.
    const rest = found.filter((x) => !x.far && (x.usual === undefined || x.v === undefined)).sort((a, b) => Number(b.v !== undefined) - Number(a.v !== undefined));
    return {
      ...none, rows: [...out, ...rest].slice(0, ROWS).map((x) => ({ id: x.k.id, name: x.k.name, value: x.v === undefined ? D.noData : x.k.text(x.v), ...(x.usual === undefined ? {} : { usual: D.usually(x.k.text(Math.round(x.usual))) }) })), words: wordsOf(c, mon),
      ...(hard ? {} : { line: D.fell(out.slice(0, 3).map((x) => x.k.words(x.more))), ...(out.length > 1 ? { foot: D.together } : {}) }),
    };
  },
};
