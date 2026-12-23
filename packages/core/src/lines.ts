// A line is a thing you measure and the effects that landed on it. Missing is null and stays null.
import type { Day, Happening, Id, Thing } from './schema.ts';
import type { Store } from './store.ts';
import { addDays, dayNo, dow } from './time.ts';

export type Per = 'day' | 'week' | 'month';
export const bucketOf = (d: Day, per: Per): Day => per === 'day' ? d : per === 'month' ? d.slice(0, 8) + '01' : addDays(d, -((dow(d) + 6) % 7));
export const nextBucket = (d: Day, per: Per): Day => per === 'day' ? addDays(d, 1) : per === 'week' ? addDays(d, 7) : +d.slice(5, 7) === 12 ? `${+d.slice(0, 4) + 1}-01-01` : `${d.slice(0, 5)}${String(+d.slice(5, 7) + 1).padStart(2, '0')}-01`;

export interface Point { day: Day; v: number | null; seen: number }   // seen: how many days had data
/** What one happening did to a line, in the line's own unit. Another currency is another unit, and is never added in. */
const amount = (h: Happening, line: Thing): number | undefined => {
  let n: number | undefined;
  for (const e of h.effects) if (e.thing === line.id && e.kind !== 'uses' && e.n !== undefined && (!e.unit || e.unit === line.line!.unit)) n = (n ?? 0) + e.n;
  return n;
};

/** Everything that landed on a line, oldest first, as figures only. One page asks for the same line dozens of times, and an account of some years has thousands of entries. */
interface Landed { day: Day; n: number; said?: number }
const landed = (s: Store, line: Thing): Landed[] => s.once(`landed ${line.id} ${line.line!.unit}`, () => {
  const all: (Landed & { at: string; h: Happening; place: number })[] = [], held = ['account', 'loan', 'fund'].includes(line.line!.kind ?? ''), given = new Map<Day, Happening[]>();
  for (const h of s.touching(line.id)) { if (h.state !== 'done') continue; const n = amount(h, line), said = h.effects.find((e) => e.thing === line.id && e.kind === 'reads')?.n; if (n !== undefined) all.push({ day: h.when.day, at: h.when.start ?? h.when.day, n, ...(said === undefined ? {} : { said }), h, place: 0 }); }
  if (held) {   // what was paid on the day of a balance stands before it or after it
    for (const x of all) if (x.said !== undefined) given.set(x.day, [...given.get(x.day) ?? [], x.h]);
    for (const hs of given.values()) hs.sort((a, b) => ((a.when.start ?? '') < (b.when.start ?? '') ? -1 : (a.when.start ?? '') > (b.when.start ?? '') ? 1 : 0));
    for (const x of all) { const hs = given.get(x.day); if (hs) x.place = x.said !== undefined ? 2 * hs.indexOf(x.h) + 1 : 2 * (hs.findLastIndex((r) => after(s, x.h, r)) + 1); }
    all.sort((x, y) => (x.day !== y.day ? (x.day < y.day ? -1 : 1) : x.place - y.place || (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)));
  } else all.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
  if (line.about && line.line!.kind === 'loan') paidBack(all, line.id);
  return all.map(({ day, n, said }) => ({ day, n, ...(said === undefined ? {} : { said }) }));
});
/** What somebody pays back ends a debt and never turns it round. So when the loan is taken back and the 2,000 that came for it stay, nobody owes them. An entry that pays back says so: it `uses` the line of the debt.
 *  Each side is counted for itself, what they owe and what is owed to them, and the entry's part in the difference is what it moves. */
function paidBack(all: { n: number; h: Happening }[], line: Id): void {
  if (!all.some((x) => x.h.effects.some((e) => e.kind === 'uses' && e.thing === line))) return;
  let lent = 0, theirs = 0, borrowed = 0, mine = 0, was = 0;
  for (const x of all) {
    const back = x.h.effects.some((e) => e.kind === 'uses' && e.thing === line); if (x.n > 0) { if (back) mine += x.n; else lent += x.n; } else if (back) theirs -= x.n; else borrowed -= x.n;
    const now = Math.max(0, lent - theirs) - Math.max(0, borrowed - mine); x.n = now - was; was = now;
  }
}
/** Was this paid after that balance of the same day was given? By their hours. What was told without an hour was paid after it when it was told after it, and a balance of the end of a day holds all of that day.
 *  A paper without an hour tells nothing about the order, and is held to be in the balance (docs/decisions/148). */
function after(s: Store, h: Happening, r: Happening): boolean {
  const at = h.when.start, of = r.when.start, told = (s.wrote(h.id, 'state') ?? '') > (s.wrote(r.id, 'state') ?? ''); if (!of) return !!at;
  if (at && at !== of) return at > of; return h.via !== 'read' && of !== `${r.when.day}T23:59` && told;
}

/** What happened, in buckets. sum adds; mean is per day WITH data; max is the best; level is a balance or the last reading. */
export function history(s: Store, line: Thing, per: Per, a: Day, b: Day): Point[] {
  const L = line.line!, byDay = new Map<Day, number>(); let run = L.start ?? null;
  const fund = ['account', 'loan', 'fund'].includes(L.kind ?? '');
  const before = addDays(a, -1);
  for (const { day, n, said } of landed(s, line)) { if (day > b) continue;
    if (fund) { if (said !== undefined) run = said; else if (run !== null) run += n; if (run !== null) byDay.set(day >= a ? day : before, run); }
    else if (day >= a) byDay.set(day, L.shape === 'level' ? n : L.shape === 'max' ? Math.max(n, byDay.get(day) ?? 0) : (byDay.get(day) ?? 0) + n); }
  const out: Point[] = []; let held = fund ? byDay.get(before) ?? L.start ?? null : null;
  for (let q = bucketOf(a, per); q <= b; q = nextBucket(q, per)) {
    const end = nextBucket(q, per), vs: number[] = [];
    for (let d = q; d < end; d = addDays(d, 1)) { const v = byDay.get(d); if (v !== undefined) vs.push(v); }
    if (fund) { if (vs.length) held = vs.at(-1)!; out.push({ day: q, v: held, seen: vs.length }); continue; }   // a balance holds until it moves
    const v = !vs.length ? null : L.shape === 'sum' ? vs.reduce((x, y) => x + y, 0) : L.shape === 'max' ? Math.max(...vs) : L.shape === 'level' ? vs.at(-1)! : Math.round(vs.reduce((x, y) => x + y, 0) / vs.length);
    out.push({ day: q, v, seen: vs.length });
  }
  return out;
}
/** Where a line stands today, as one figure. Every screen that names it asks here, so no two can disagree. `n` is how many readings stand behind it, `day` the last day anything landed on it.
 *  `read`: for a balance, the day it was last read from a paper or said. What moved since is counted on from there, and an entry never makes an old reading new. Absent: nobody has given a figure since it was made. */
export interface Standing { v: number; is: 'balance' | 'last' | 'best' | 'mean' | 'total'; n: number; day: Day; read?: Day }
export function standing(s: Store, line: Thing, now: Day): Standing | undefined {
  const L = line.line!, all = history(s, line, 'day', addDays(now, -400), now).filter((p) => p.v !== null && p.seen), last = all.at(-1);
  if (['account', 'loan', 'fund'].includes(L.kind ?? '')) { const v = balance(s, line, now); const read = landed(s, line).findLast((x) => x.said !== undefined && x.day <= now)?.day; return v === null ? undefined : { v, is: 'balance', n: all.length, day: last?.day ?? read ?? now, ...(read ? { read } : {}) }; }
  if (!last) return undefined;
  if (L.shape === 'level') return { v: last.v!, is: 'last', n: all.length, day: last.day };
  if (L.shape === 'max') return { v: Math.max(...all.map((p) => p.v!)), is: 'best', n: all.length, day: last.day };
  if (L.shape === 'sum') { const from = now.slice(0, 8) + '01', month = all.filter((p) => p.day >= from); return { v: month.reduce((n, p) => n + p.v!, 0), is: 'total', n: month.length, day: last.day }; }
  // An average is over days with data. A line with a target looks at its last ten, as its path does; one that is only watched looks at four weeks.
  const recent = (line.target ? all.filter((p) => p.day >= addDays(now, -27)).slice(-10) : all.filter((p) => p.day >= addDays(now, -27))).map((p) => p.v!);
  return recent.length ? { v: Math.round(recent.reduce((a, b) => a + b, 0) / recent.length), is: 'mean', n: all.length, day: last.day } : undefined;
}
/**
 * An amount held is a reading and its date, plus what moved since. A statement's figure always wins over a sum across a gap.
 * An account nobody has given a figure for has no balance: null, never zero.
 */
export const balance = (s: Store, a: Thing, until: Day): number | null => history(s, a, 'day', until, until)[0].v;
/** For how many days a balance that was read still says what is there. */
export const FRESH = 7;
/** Where an account stands, if somebody read its balance in the last days. What is free, and the day the money is there, are only ever worked out from this. */
export function fresh(s: Store, a: Thing, now: Day): (Standing & { read: Day }) | undefined { if (s.aside().some((r) => JSON.stringify(r).includes(JSON.stringify(a.id)))) return undefined; const at = standing(s, a, now); return at?.read && dayNo(now) - dayNo(at.read) <= FRESH ? { ...at, read: at.read } : undefined; }
/** Unbroken stretches to draw. A gap ends one path and starts another; nothing is joined across it. */
export const strokes = (ps: Point[]): Point[][] => ps.reduce<Point[][]>((o, p) => { if (p.v === null) o.push([]); else (o.at(-1) ?? o[o.push([]) - 1]).push(p); return o; }, [[]]).filter((x) => x.length);

export interface Path { points: { day: Day; v: number; hap?: Id }[]; ends: number; short: number; room: number; shape: 'steps' | 'slope' }
/** Where a target is measured from: what was said when it was set, or else the last reading before that day or the first one after it. Unknown until there is one, and never zero. */
export function startOf(s: Store, line: Thing, now: Day): { day: Day; v: number } | undefined {
  const T = line.target; if (!T) return undefined; if (T.start !== undefined) return { day: T.since, v: T.start };
  const all = history(s, line, 'day', addDays(T.since, -60), now).filter((p) => p.v !== null && p.seen), first = all.findLast((p) => p.day <= T.since) ?? all[0]; return first && { day: first.day > T.since ? first.day : T.since, v: first.v! };
}
/**
 * Below now. A fund climbs by the deposits already decided (steps). A habit has one honest line: from here to the target (slope).
 * `short` is what the plan misses by. `room` is days in hand: how long before the date it gets there, or how far ahead of its slope it stands.
 * No target, no path: undefined.
 */
export function path(s: Store, line: Thing, now: Day, plan?: Happening[]): Path | undefined {
  const T = line.target; if (!T || !line.line) return undefined;
  if (line.line.kind === 'fund') {
    const cur = history(s, line, 'day', now, now)[0].v; if (cur === null) return undefined; let v = cur, got = v >= T.value ? now : undefined;
    const points: Path['points'] = [{ day: now, v }];
    for (const h of plan ?? s.between(addDays(now, 0), T.by)) { if (h.state !== 'planned' || h.when.day > T.by) continue; const n = amount(h, line); if (!n) continue;
      v += n; points.push({ day: h.when.day, v, hap: h.id }); if (v >= T.value) got ??= h.when.day; }
    return { points, ends: v, short: Math.max(0, T.value - v), room: got ? dayNo(T.by) - dayNo(got) : -1, shape: 'steps' };
  }
  const at = standing(s, line, now); if (!at) return undefined;            // the same figure its card shows
  const cur = at.v, from = startOf(s, line, now); if (!from) return undefined;
  const rate = (T.value - from.v) / Math.max(1, dayNo(T.by) - dayNo(from.day)), due = from.v + rate * (dayNo(now) - dayNo(from.day));
  const room = rate ? Math.round((cur - due) / rate) : dayNo(T.by) - dayNo(now);
  return { points: [{ day: now, v: cur }, { day: T.by, v: T.value }], ends: T.value, short: room < 0 ? Math.round(due - cur) : 0, room, shape: 'slope' };
}

/** A lane on the phone: time runs down, the value runs right. Whole pixels of height per day decide how much history fits. */
export function lane(o: { x: number; w: number; top: number; pxPerDay: number; from: Day; lo: number; hi: number }) {
  return (day: Day, v: number): [number, number] => [Math.round((o.x + 8 + (o.w - 24) * (o.hi === o.lo ? 0.5 : (v - o.lo) / (o.hi - o.lo))) * 10) / 10, Math.round((o.top + (dayNo(day) - dayNo(o.from)) * o.pxPerDay) * 10) / 10];
}
