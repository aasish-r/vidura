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
/** What the zone says at an instant, asked anew each time. */
function asked(zone: string, t: number): number {
  let f = fmt.get(zone);
  if (!f) { f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); fmt.set(zone, f); }
  const p: Record<string, number> = {};
  for (const x of f.formatToParts(t * 6e4)) p[x.type] = +x.value;
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 6e4 - t;
}
/** What was asked before, for each zone by itself. A page asks thousands of times, so nothing is put together here to look it up: that alone was a tenth of all the time a test of the engine took. */
interface Zone { offs: Map<number, number>; walls: Map<Wall, number> }
const zones = new Map<string, Zone>(); let last: Zone | undefined, lastName = '';
const zoneOf = (zone: string): Zone => { if (last && zone === lastName) return last; const z = zones.get(zone) ?? { offs: new Map(), walls: new Map() }; zones.set(zone, z); last = z; lastName = zone; return z; };
const known = (zone: string, t: number): number => {
  const { offs } = zoneOf(zone), hit = offs.get(t); if (hit !== undefined) return hit;
  if (offs.size > 50_000) offs.clear(); const o = asked(zone, t); offs.set(t, o); return o;
};
/** Zone offset in minutes at an instant. Asking costs a good part of a millisecond on a slow phone, and a page looks at thousands of instants. Clocks change
 *  once or twice a year, so a day that begins and ends with one offset has it all day; only on a day when they change is each quarter of an hour asked for. */
export function offset(zone: string, t: number): number {
  const day = Math.floor(t / DAY) * DAY, a = known(zone, day);
  return a === known(zone, day + DAY) ? a : known(zone, Math.floor(t / 15) * 15);
}
/** Clock time to instant. A time the clocks skip moves forward by the gap; a time that comes twice is the first one. */
export function instant(w: Wall, zone: string): number {
  const { walls } = zoneOf(zone), hit = walls.get(w); if (hit !== undefined) return hit;
  if (walls.size > 50_000) walls.clear(); const t = reckoned(w, zone); walls.set(w, t); return t;
}
function reckoned(w: Wall, zone: string): number {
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

/** Which day a moment belongs to. A day begins at the waking recorded on it, or at 04:00 when none is. It never waits for a record, so nobody stays in yesterday. */
export function dayOf(t: number, zone: string, wakes: { t: number; day: Day }[] = []): Day {
  const w = wallAt(t, zone), cal = w.slice(0, 10);
  return mins(w.slice(11)) >= 240 || wakes.some((x) => x.t <= t && x.day === cal) ? cal : addDays(cal, -1);
}

/** The day whose night a clock time belongs to: half past midnight on Friday is Thursday's night. What is still to come is named by it, with or without a waking. */
export const nightOf = (at: Day | Wall): Day => at.length > 10 && mins(at.slice(11, 16)) < 240 ? addDays(at.slice(0, 10), -1) : at.slice(0, 10);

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
