// A line is a thing you measure and the effects that landed on it. Missing is null and stays null.
import type { Day, Happening, Id, Thing } from './schema.ts';
import type { Store } from './store.ts';
import { addDays, dayNo, dow } from './time.ts';

export type Per = 'day' | 'week' | 'month';
export const bucketOf = (d: Day, per: Per): Day => per === 'day' ? d : per === 'month' ? d.slice(0, 8) + '01' : addDays(d, -((dow(d) + 6) % 7));
export const nextBucket = (d: Day, per: Per): Day => per === 'day' ? addDays(d, 1) : per === 'week' ? addDays(d, 7) : +d.slice(5, 7) === 12 ? `${+d.slice(0, 4) + 1}-01-01` : `${d.slice(0, 5)}${String(+d.slice(5, 7) + 1).padStart(2, '0')}-01`;

export interface Point { day: Day; v: number | null; seen: number }   // seen: how many days had data
const amount = (h: Happening, line: Id) => { let n: number | undefined; for (const e of h.effects) if (e.thing === line && e.kind !== 'uses' && e.n !== undefined) n = (n ?? 0) + e.n; return n; };

/** What happened, in buckets. sum adds; mean is per day WITH data; max is the best; level is a balance or the last reading. */
export function history(s: Store, line: Thing, per: Per, a: Day, b: Day): Point[] {
  const L = line.line!, byDay = new Map<Day, number>(); let run = L.start ?? 0;
  const fund = ['account', 'loan', 'fund'].includes(L.kind ?? '');
  const hs = [...s.haps()].filter((h) => h.state === 'done' && h.when.day <= b).sort((x, y) => (x.when.start ?? x.when.day).localeCompare(y.when.start ?? y.when.day));
  for (const h of hs) { const n = amount(h, line.id); if (n === undefined) continue;
    if (fund) { const seen = h.effects.findLast((e) => e.thing === line.id && e.kind === 'reads'); run = seen ? seen.n! : run + n;   // a balance on a statement replaces the sum, as in balance()
      if (h.when.day >= a) byDay.set(h.when.day, run); else byDay.set(addDays(a, -1), run); }
    else if (h.when.day >= a) byDay.set(h.when.day, L.shape === 'level' ? n : L.shape === 'max' ? Math.max(n, byDay.get(h.when.day) ?? 0) : (byDay.get(h.when.day) ?? 0) + n); }
  const out: Point[] = []; let held = fund ? byDay.get(addDays(a, -1)) ?? L.start ?? 0 : null;
  for (let q = bucketOf(a, per); q <= b; q = nextBucket(q, per)) {
    const end = nextBucket(q, per), vs: number[] = [];
    for (let d = q; d < end; d = addDays(d, 1)) { const v = byDay.get(d); if (v !== undefined) vs.push(v); }
    if (fund) { if (vs.length) held = vs.at(-1)!; out.push({ day: q, v: held, seen: vs.length }); continue; }   // a balance holds until it moves
    const v = !vs.length ? null : L.shape === 'sum' ? vs.reduce((x, y) => x + y, 0) : L.shape === 'max' ? Math.max(...vs) : L.shape === 'level' ? vs.at(-1)! : Math.round(vs.reduce((x, y) => x + y, 0) / vs.length);
    out.push({ day: q, v, seen: vs.length });
  }
  return out;
}
/** Unbroken stretches to draw. A gap ends one path and starts another; nothing is joined across it. */
export const strokes = (ps: Point[]): Point[][] => ps.reduce<Point[][]>((o, p) => { if (p.v === null) o.push([]); else (o.at(-1) ?? o[o.push([]) - 1]).push(p); return o; }, [[]]).filter((x) => x.length);

export interface Path { points: { day: Day; v: number; hap?: Id }[]; ends: number; short: number; room: number; shape: 'steps' | 'slope' }
/**
 * Below now. A fund climbs by the deposits already decided (steps). A habit has one honest line: from here to the target (slope).
 * `short` is what the plan misses by. `room` is days in hand: how long before the date it gets there, or how far ahead of its slope it stands.
 * No target, no path: undefined.
 */
export function path(s: Store, line: Thing, now: Day, plan?: Happening[]): Path | undefined {
  const T = line.target; if (!T || !line.line) return undefined;
  if (line.line.kind === 'fund') {
    const cur = history(s, line, 'day', now, now)[0].v!; let v = cur, got = v >= T.value ? now : undefined;
    const points: Path['points'] = [{ day: now, v }];
    for (const h of plan ?? s.between(addDays(now, 0), T.by)) { if (h.state !== 'planned' || h.when.day > T.by) continue; const n = amount(h, line.id); if (!n) continue;
      v += n; points.push({ day: h.when.day, v, hap: h.id }); if (v >= T.value) got ??= h.when.day; }
    return { points, ends: v, short: Math.max(0, T.value - v), room: got ? dayNo(T.by) - dayNo(got) : -1, shape: 'steps' };
  }
  const recent = history(s, line, 'day', addDays(now, -27), now).filter((p) => p.v !== null).map((p) => p.v!); if (!recent.length) return undefined;
  const cur = line.line.shape === 'max' ? Math.max(...recent) : Math.round(recent.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, recent.length));
  const rate = (T.value - T.start) / Math.max(1, dayNo(T.by) - dayNo(T.since)), due = T.start + rate * (dayNo(now) - dayNo(T.since));
  const room = Math.round((cur - due) / rate);
  return { points: [{ day: now, v: cur }, { day: T.by, v: T.value }], ends: T.value, short: room < 0 ? Math.round(due - cur) : 0, room, shape: 'slope' };
}

/** A lane on the phone: time runs down, the value runs right. Whole pixels of height per day decide how much history fits. */
export function lane(o: { x: number; w: number; top: number; pxPerDay: number; from: Day; lo: number; hi: number }) {
  return (day: Day, v: number): [number, number] => [Math.round((o.x + 8 + (o.w - 24) * (o.hi === o.lo ? 0.5 : (v - o.lo) / (o.hi - o.lo))) * 10) / 10, Math.round((o.top + (dayNo(day) - dayNo(o.from)) * o.pxPerDay) * 10) / 10];
}
