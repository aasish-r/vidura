// Clock time and zones, on Intl alone. Same answers as Temporal's disambiguation: 'compatible'.
// Instants are whole minutes since 1970 UTC. Swap for Temporal when every target has it (Hermes does not).
import type { Clock, Day, Rule, Wall, When } from './schema.ts';

const DAY = 1440;
/** A plan asks about the same few hundred days a million times, and a century has 36,525 of them: each is worked out once. */
const once = <K, V>(f: (k: K) => V): ((k: K) => V) => { const known = new Map<K, V>(); return (k) => { let v = known.get(k); if (v === undefined) { v = f(k); if (known.size > 50_000) known.clear(); known.set(k, v); } return v; }; };
export const dayNo = once((d: Day): number => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5);
export const dayAt = once((n: number): Day => new Date(n * 864e5).toISOString().slice(0, 10));
export const addDays = (d: Day, n: number): Day => dayAt(dayNo(d) + n);
export const dow = (d: Day) => (((dayNo(d) + 4) % 7) + 7) % 7;               // 0 = Sunday
export const mins = (c: Clock) => +c.slice(0, 2) * 60 + +c.slice(3, 5);
export const clock = (m: number): Clock => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const wall = (d: Day, c: Clock): Wall => `${d}T${c}`;
/** Minutes on an imaginary clock that never changes: for comparing two wall times, not two instants. */
export const wallMin = (w: Wall) => dayNo(w.slice(0, 10)) * DAY + mins(w.slice(11, 16));
export const minWall = (m: number): Wall => { const d = Math.floor(m / DAY); return wall(dayAt(d), clock(m - d * DAY)); };

const fmt = new Map<string, Intl.DateTimeFormat>();
/** Zone offset in minutes at an instant. Cached per zone and hour, because formatToParts costs microseconds each. */
const offs = new Map<string, number>();
export function offset(zone: string, t: number): number {
  const key = zone + '|' + Math.floor(t / 15);
  const hit = offs.get(key); if (hit !== undefined) return hit;
  let f = fmt.get(zone);
  if (!f) { f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); fmt.set(zone, f); }
  const p: Record<string, number> = {};
  for (const x of f.formatToParts(t * 6e4)) p[x.type] = +x.value;
  const o = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 6e4 - t;
  if (offs.size > 50_000) offs.clear();
  offs.set(key, o); return o;
}
/** Clock time to instant. A time the clocks skip moves forward by the gap; a time that comes twice is the first one. */
export function instant(w: Wall, zone: string): number {
  const m = wallMin(w), a = offset(zone, m - offset(zone, m - DAY)), before = offset(zone, m - DAY), after = offset(zone, m + DAY);
  const ok = [m - before, m - after, m - a].filter((t) => t + offset(zone, t) === m);
  return ok.length ? Math.min(...ok) : m - before;
}
export const wallAt = (t: number, zone: string): Wall => minWall(t + offset(zone, t));

/** The start and end of a happening as instants, or undefined if it has a day but no hour. */
export function span(w: When, here: string): [number, number] | undefined {
  if (!w.start) return undefined;
  const s = instant(w.start, w.zone ?? here);
  return [s, s + (w.minutes ?? 0)];                                          // minutes are elapsed time, so DST is right
}

/** Which day a moment belongs to: the day opened by the last long sleep to end before it; 04:00 if sleep is unknown. */
export function dayOf(t: number, zone: string, wakes: { t: number; day: Day }[] = []): Day {
  const w = wallAt(t, zone), cal = w.slice(0, 10), last = wakes.findLast((x) => x.t <= t);
  const guess = mins(w.slice(11)) < 240 ? addDays(cal, -1) : cal;
  if (!last || t - last.t > 30 * 60) return guess;                           // no sleep seen for 30 hours: do not stretch the day
  return last.day;
}

/** The days a rule gives, within [a, b]. A month without a 31st uses its last day, so rent is never lost. */
export function days(r: Rule, a: Day, b: Day): Day[] {
  const out: Day[] = [], f0 = dayNo(r.from), lo = Math.max(f0, dayNo(a)), hi = Math.min(r.until ? dayNo(r.until) : Infinity, dayNo(b)), n = r.every ?? 1;
  for (let d = lo; d <= hi; d++) {
    const D = dayAt(d);
    if (r.freq === 'day' && (d - f0) % n === 0) out.push(D);
    if (r.freq === 'week') {
      const wk = Math.floor((d + 3) / 7) - Math.floor((f0 + 3) / 7);          // weeks start on Monday
      if (wk % n === 0 && (r.on ?? [dow(r.from)]).includes(dow(D))) out.push(D);
    }
    if (r.freq === 'month') {
      const months = (+D.slice(0, 4) - +r.from.slice(0, 4)) * 12 + +D.slice(5, 7) - +r.from.slice(5, 7);
      const last = new Date(Date.UTC(+D.slice(0, 4), +D.slice(5, 7), 0)).getUTCDate();
      if (months % n === 0 && +D.slice(8) === Math.min(r.monthDay ?? +r.from.slice(8), last)) out.push(D);
    }
  }
  return out;
}
