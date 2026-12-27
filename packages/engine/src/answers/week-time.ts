// Where a week went: every minute once, and what nobody saw as its own part, never as zero (#184).
// Time is followed without anybody setting it up, so it is worked out from what is on record already: a line that something is counted on, or else what the thing itself says. Nothing is written for it, and a word that no rule here knows is "Other".
// What is somebody else's is not this person's week. A length without an hour counts, but only as far as the day has minutes that nobody else claimed.
import { addDays, type Day, giveOf, goesBy, type Happening, instant, ledger, sideOf, span, type Thing, unanswered, wall } from '@vidura/core';
import type { Bar } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';
import { P } from '../further-lines.ts';
import { minutesIn } from '../apps.ts';
import { asleepFor } from './day.ts';
import { inCalendar } from './rows.ts';

const word = (x: string) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${x})(?![\\p{L}\\p{M}])`, 'iu');
// No native speaker has read these words.
const WORK = word('work(?:ed|ing)?|office|shift|meetings?|stand-?up|deep work|overtime|kaam|trabaj\\p{L}*|trabalh\\p{L}*|travaill?\\p{L}*|arbeit\\p{L}*|gearbeitet|lavor\\p{L}*'), DEEP = word('deep work|focus(?:ed)?(?: work| time)?'), MEET = word('meetings?|stand-?up|reuni[oóã]\\p{L}*|réunion|besprechung|riunione');
const MOVES = word('ran|run|running|jog(?:ged|ging)?|walk(?:ed|ing)?|gym|yoga|swam|swim(?:ming)?|cycl(?:ed|ing)|work-?out|exercis\\p{L}*|pilates|football|tennis|badminton|cricket|daud\\p{L}*|kasrat|corr[ií]\\p{L}*|caminh?[aeé]\\p{L}*|nat[aé]\\p{L}*|couru|marché|gelaufen|gejoggt|geschwommen|corso|camminato|nuotato'), SCREEN = word('screens?|screen time|instagram|youtube|netflix|tiktok|scroll(?:ed|ing)?|phone');
const WITH = /(?<![\p{L}\p{M}])(?:with|con|com|avec|mit|ke saath|ke sath)(?![\p{L}\p{M}])/iu;
type Kind = 'work' | 'people' | 'screens' | 'exercise' | 'other';
const ORDER: Kind[] = ['work', 'exercise', 'screens', 'people', 'other'];

export function weekTime(c: Ctx, from: Day, until: Day): { hours: number; bars: Bar[]; work: Bar[]; seen: boolean } {
  const all = [...c.s.things('line')], timed = all.filter((t) => t.line!.kind === 'time' && !t.parent && !t.serves).sort((a, b) => (goesBy(a.id, 'worktime') ? -1 : goesBy(b.id, 'worktime') ? 1 : a.id < b.id ? -1 : 1)), top = [...all.filter((t) => goesBy(t.id, 'sleep')), ...timed.filter((t) => t.line!.unit === 'min')];
  const people = c.s.things('person').filter((t) => t.id !== c.w.me && t.name.length > 1), mine = (x: { about?: string; holder?: string | null } | undefined) => (!x?.about || x.about === c.w.me) && (!x?.holder || x.holder === c.w.me);
  const holds = new Map<Day, [number, number][]>(), at = (d: Day) => { let x = holds.get(d); if (!x) { x = c.s.between(d, d).filter((h) => h.act === 'do' && h.state !== 'skipped' && giveOf(c.s, h) === 'hold').flatMap((h) => span(h.when, c.w.zone) ?? []) .reduce<[number, number][]>((o, n, i, xs) => (i % 2 ? o : [...o, [n, xs[i + 1]]]), []); holds.set(d, x); } return x; };
  /** An event of the calendar that is over took place, as far as anybody can see. One nobody has answered did not. */
  const over = (h: Happening) => inCalendar(h) && h.state === 'planned' && !unanswered(h) && !!h.when.start && !!h.when.minutes && (span(h.when, c.w.zone)?.[1] ?? Number.POSITIVE_INFINITY) <= instant(c.now, c.w.zone);
  const nameOf = (h: Happening): string => h.text ?? c.s.find(h.thing)?.name ?? '';
  const guess = (h: Happening): Kind | undefined => {
    const t = c.s.find(h.thing); if (!mine(h) || !mine(t) || giveOf(c.s, h) === 'hold' || !h.when.minutes || h.effects.some((e) => e.kind === 'reads' && c.s.find(e.thing)?.line?.unit === 'dose')) return undefined; const n = nameOf(h), x = span(h.when, c.w.zone);
    if (sideOf(c.s, t) === 'work' || WORK.test(n) || (inCalendar(h) && !!x && at(h.when.day).some(([a, b]) => x[0] >= a && x[1] <= b))) return 'work';
    return MOVES.test(n) ? 'exercise' : SCREEN.test(n) ? 'screens' : (h.with && h.with !== c.w.me) || WITH.test(n) || people.some((p) => word(p.name.split(' ')[0].replace(/[^\p{L}\p{M}]/gu, '.')).test(n)) ? 'people' : 'other';
  };
  /** The line of that name takes it, where there is one: two parts called "Work" would be one too many. */
  const NAMES: Record<Kind, string> = { work: c.s.find('worktime')?.name ?? P.parts.work, people: P.parts.people, screens: P.parts.screens, exercise: P.parts.exercise, other: P.parts.other }, there = (k: Kind) => top.find((t) => t.name === NAMES[k])?.id ?? k;
  const known = new Map<string, string | undefined>(), kindOf = (h: Happening): string | undefined => { if (!known.has(h.id)) { const own = mine(h) ? top.find((t) => h.effects.some((e) => e.thing === t.id && e.kind === 'reads'))?.id : undefined, k = own ?? guess(h); known.set(h.id, k && !own ? there(k as Kind) : k); } return known.get(h.id); };
  const order = [...new Set([...top.map((t) => t.id), ...ORDER.map(there)])], sum: Record<string, number> = {}; let unseen = 0, total = 0;
  for (let d = from; d <= until; d = addDays(d, 1)) {
    const day = ledger(c.s, d, d, c.w.zone, kindOf, order, over), loose = c.s.between(d, d).filter((h) => h.act === 'do' && h.state === 'done' && h.when.day === d && !h.when.start && (h.when.minutes ?? 0) > 0), placed = { ...day };
    // The apps of the phone (#185) have no hour of their own. What was open at night or at work is in the night and in the work already, where these are on record.
    const phone = minutesIn(c, d), screens = there('screens'), extra = phone.free + (order.some((k) => goesBy(k, 'sleep') && day[k]) ? 0 : phone.late) + (day[there('work')] ? 0 : phone.work);
    // "Worked 6 hours", and a meeting of that day stands in the calendar: the meeting is in the six.
    for (const k of order) { const said = loose.filter((h) => kindOf(h) === k).reduce((n, h) => n + (goesBy(k, 'sleep') ? asleepFor(h) : h.when.minutes!), 0) + (k === screens ? extra : 0), more = Math.min(day.unseen, Math.max(0, said - placed[k])); day[k] += more; day.unseen -= more; }
    // What is left of today has not been, so nobody can have missed it.
    const ahead = d === c.today ? Math.max(0, instant(wall(addDays(d, 1), '00:00'), c.w.zone) - instant(c.now, c.w.zone)) : 0, cut = Math.min(day.unseen, ahead);
    for (const k of order) sum[k] = (sum[k] ?? 0) + day[k]; unseen += day.unseen - cut; total += day.total - cut;
  }
  // Sleep first and the rest by size, as a person looks for it. What nobody saw is always last.
  const label = (k: string) => top.find((t) => t.id === k)?.name ?? NAMES[k as Kind], parts: { label: string; n: number; unseen?: true }[] = [...order.map((k) => ({ label: label(k), n: sum[k], first: goesBy(k, 'sleep') })).filter((x) => x.n).sort((a, b) => Number(b.first) - Number(a.first) || Math.round(b.n / 60) - Math.round(a.n / 60) || (a.label < b.label ? -1 : 1)).map((x) => ({ label: x.label, n: x.n })), ...(unseen ? [{ label: P.notSeen, n: unseen, unseen: true as const }] : [])];
  const shown = wholeHours(parts.map((p) => p.n)), most = Math.max(...parts.map((p) => p.n), 1);
  // What the hours of work were made of: a line of their own, or what they were called.
  const inside = all.filter((t) => t.line!.unit === 'min' && !timed.includes(t) && !goesBy(t.id, 'sleep') && !t.serves), sub = new Map<string, number>(), work = there('work'), add = (k: string, n: number) => sub.set(k, (sub.get(k) ?? 0) + n);
  for (const h of c.s.between(from, until)) if (h.act === 'do' && h.when.day >= from && h.when.day <= until && (h.state === 'done' || over(h)) && kindOf(h) === work) {
    const own = h.effects.flatMap((e) => { const t: Thing | undefined = inside.find((x) => x.id === e.thing); return t && e.unit === 'min' ? [[t.name, e.n!] as const] : []; });
    if (own.length) for (const [k, n] of own) add(k, n); else if (!h.effects.some((e) => goesBy(e.thing, 'worktime')) && h.when.minutes) { const n = nameOf(h); add(DEEP.test(n) ? P.parts.deep : inCalendar(h) || MEET.test(n) ? P.parts.meetings : P.parts.other, h.when.minutes); }
  }
  const w = [...sub].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => [sub.size === 1 && k === P.parts.other ? NAMES.work : k, n] as const), wh = wholeHours(w.map((x) => x[1])), whole = w.reduce((n, x) => n + x[1], 0);
  return { hours: Math.round(total / 60), seen: parts.some((p) => !p.unseen), bars: parts.map((p, i) => ({ label: p.label, share: p.n / most, text: hoursText(c, shown[i], p.n), ...(p.unseen ? { unseen: true as const } : {}) })), work: w.map(([k, n], i) => ({ label: k, share: n / whole, text: hoursText(c, wh[i], n) })) };
}
/** Something shorter than an hour was still seen, so it is given in minutes and never as 0h. */
const hoursText = (c: Ctx, hours: number, minutes: number): string => (hours ? `${hours}h` : c.f.minutes(minutes));
/** Hours that add up: round down, then give the hours left over to the largest remainders. */
export function wholeHours(minutes: number[]): number[] {
  const total = Math.round(minutes.reduce((a, b) => a + b, 0) / 60), out = minutes.map((m) => Math.floor(m / 60)); let left = total - out.reduce((a, b) => a + b, 0);
  for (const { i } of minutes.map((m, i) => ({ i, r: m % 60 })).sort((a, b) => b.r - a.r || a.i - b.i)) { if (left <= 0) break; if (minutes[i] % 60) { out[i]++; left--; } }
  return out;
}
