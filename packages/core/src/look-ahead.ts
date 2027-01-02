// Your plan before and after a new yes (#143). Something is asked for, and before anybody answers it is worked out what it does to the rest. Nothing is saved until they keep it.
// The rules are the lead's, 25 December 2026 (docs/decisions/196): an older promise goes before the new one; work stays in work hours; the new work takes the earliest free hours, and if that is enough
// nothing moves; only then something moves that nobody waits for, whole; "in time" is done by the end of that day; and how long it takes is never made up.
import { isDose } from './dose.ts';
import { giveOf, roomOf as roomFor, unanswered, type World } from './futures.ts';
import { isWork, WORK } from './tags.ts';
import { limitsOf } from './limits.ts';
import { goesBy, type Store } from './store.ts';
import { type Day, type Happening, type Id, isThing, type Rec, type Thing, type Wall, type When } from './schema.ts';
import { addDays, dayNo, dow, instant, span, wall, wallAt } from './time.ts';

/** What somebody asks for. `minutes` with a last day: work that is put into free hours. `at`: hours of its own, a call or a journey. Neither: how long it takes has to be asked. */
export interface Wanted { id: Id; name: string; minutes?: number; due?: Day; at?: { start: Wall; minutes: number }[]; home?: true; about?: Id; /** Nothing to be done: a day off. It stands on its days and in no list of things to do. */ off?: true; /** With `off`: they are somewhere else, so nothing of their own can be done there either. One piece of `at` from midnight to midnight for each of these days, and it is written down as a whole day. */ away?: true; /** It stands on the list already, and only its hours are looked for. */ mine?: true }
/** What was said to a look ahead that is already there: this one stays where it is, that older promise may wait, these days are offered beside the hours of work. */
export interface Said { keep?: Id[]; waits?: Id[]; offers?: Day[]; /** Days on which nothing new is put. What stands there stays. */ free?: Day[]; /** Nothing at all moves for it: it goes into what is free. */ still?: true; /** A fixed thing that gives way, by the person's own word. */ drop?: Id[]; /** A fixed thing that they join on the way: it stays, and is in nobody's way. */ join?: Id[]; /** Things of their own that cannot be done while they are away, by their own word. `keep` says the other thing. */ here?: Id[]; /** So much longer on each day of work until then, and with it nothing moves. The usual hours stay what they are. */ more?: More }
export interface More { minutes: number; until: Day; /** It was reckoned so that nothing has to move. */ still?: true; /** Only to find out how long a day would have to be: no limit is kept. */ any?: true }
/** One stretch of a day's hours, and what stands there. No `id`: it is free. */
export interface Part { a: number; b: number; id?: Id; name?: string; /** No plan yet: room that is kept for an older promise. */ room?: true; /** After the usual hours of that day. */ more?: true }
export interface Piece { start: Wall; minutes: number }
/** `promised`: the day somebody waits for it. `late`: how many days of the calendar after that. */
/** `also`: it goes in two parts, and this is the second. */
export interface Gone { id: Id; name: string; from: When; to?: When; also?: When; promised?: Day; late?: number; about?: Id; /** Promised work that stood on days that fall away and comes before them. `to` is when the last of it is done, `pieces` where all of it goes, `minutes` how much that is. */ forward?: { pieces: Piece[]; minutes: number }; /** So many minutes of it find no room until its day. */ short?: number; /** A thing of their own, and no work, that cannot be done while they are away. */ own?: true; thing?: Id }
/** `thing`: what it is a turn of, or itself. */
/** Something of their own that stands on a day on which they are away. `can`: they have said that it goes there too. Otherwise nobody knows, it stays, and `to` is where it could go. */
export interface Own { id: Id; thing: Id; name: string; from: When; to?: When; can?: true }
export interface Fresh { id: Id; name: string; pieces: Piece[]; ready?: Wall; late?: number; /** It is done on the last day and not before. */ onLast?: true; /** Nobody said how long it takes, so nothing is worked out for it. */ unknown?: true; /** No room was found as far as this looks. */ none?: true }
export interface Ahead {
  fresh: Fresh[]; moved: Gone[];
  own: Own[];
  joined: { id: Id; name: string; at: When }[];          // fixed, and they take part on the way
  clash: { id: Id; name: string; at: When }[];       // fixed things at the same hour. Which one gives way is the person's to say, so none of them is moved
  free: { until: Day; before: number; after: number };   // minutes of work that are free until that day
  dropped: { id: Id; name: string; day: Day; at: When }[];         // fixed things that give way, because the person said so
  held: { id: Id; name: string; home?: true; /** It was in time, and is not any more, because a day falls away: when it is done now, and how many days after its own. */ ready?: Day; late?: number }[];        // older promises that have no hours yet. Room was left for them
  uncounted: string[];                     // in the plan without a length: taken for nothing by nobody
  /** Nobody has told their hours of work, so these were taken: never more than eight hours in a day, and whoever draws it says so. */
  assumed?: { on: number[]; at: string; minutes: number };
  /** Minutes of work that no day before their last one has room for: of the new thing, and of older promises. */
  open: number;
  /** The longest usual day, and the last day on which the longer hours are needed. */
  longest: number; moreUntil?: Day;
  recs: Rec[];                             // what a yes writes, in one change
  /** Day by day, the hours of work as they are and as they would be. A day off work stands there only when something of this stands on it. */
  days: { day: Day; before: Part[]; after: Part[] }[];
}
interface Slot { a: number; b: number }
interface Placed { h: Happening; a: number; b: number; t?: Thing; due?: Day; home: boolean; give: NonNullable<Thing['give']> }

/** Taken only while nobody has told theirs, and said beside every picture that stands on it. */
export const ASSUMED = { on: [1, 2, 3, 4, 5], at: '09:00', minutes: 480 };
const HOUR = 60, FAR = 60, FROM = '09:00', TO = '21:00';
const cut = (all: Slot[], x: Slot): Slot[] => all.flatMap((s) => (x.b <= s.a || x.a >= s.b ? [s] : [{ a: s.a, b: x.a }, { a: x.b, b: s.b }].filter((q) => q.b > q.a)));
/** Two parts of an hour or more, done as early as possible after `from` where that goes, or else at all. */
function inTwo(n: number, room: Slot[], from: number): Slot[] | undefined {
  const pair = (all: Slot[]): Slot[] | undefined => { let best: Slot[] | undefined; const q = all.filter((x) => x.b - x.a >= HOUR); for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) { const k = Math.min(q[i].b - q[i].a, n - HOUR), rest = n - k; if (q[j].b - q[j].a < rest) continue; if (!best || q[j].a + rest < best[1].b) best = [{ a: q[i].a, b: q[i].a + k }, { a: q[j].a, b: q[j].a + rest }]; } return best; };
  return pair(room.map((q) => ({ a: Math.max(q.a, from), b: q.b }))) ?? pair(room);
}
const sum = (all: Slot[]): number => all.reduce((n, s) => n + s.b - s.a, 0);

/** What is left of a promise: its length without the pieces that are done, and without what still stands ahead. What was ticked before its hour has no hour any more, and is done all the same. An hour that went by unmarked is still to be done, until somebody says otherwise (the lead, 26 December). */
export function leftToDo(s: Store, t: Thing, now: number, zone: string): number {
  const own = s.touching(t.id).filter((h) => h.act === 'do' && h.thing === t.id), ahead = own.filter((h) => h.state === 'planned' && !!h.when.start && (roomFor(h, zone)?.[1] ?? 0) > now), all = t.minutes ?? 1; if (!own.some((h) => /:\d+$/.test(h.id))) return ahead.length ? 0 : all;
  return Math.max(0, all - [...ahead, ...own.filter((h) => h.state === 'done')].reduce((n, h) => n + (h.when.minutes ?? 0), 0));
}

export function lookAhead(w: World, asks: Wanted[], said: Said = {}, until?: Day): Ahead {
  const { s, zone, now } = w, at = (t: number): Wall => wallAt(t, zone), dayOf = (t: number): Day => at(t).slice(0, 10), today = dayOf(now), endOf = (d: Day): number => instant(wall(addDays(d, 1), '00:00'), zone);
  const last = [...asks.flatMap((x) => [x.due, ...(x.at ?? []).map((p) => p.start.slice(0, 10))]), until].filter((d): d is Day => !!d).sort().at(-1) ?? today, edge = until ?? [...asks.flatMap((x) => (x.due ? [x.due] : []))].sort().at(-1) ?? last, far = addDays(last, FAR);
  const thing = (h: Happening): Thing | undefined => s.find(h.thing), nameOf = (h: Happening): string => h.text ?? thing(h)?.name ?? '', planned = s.between(addDays(today, -1), far).filter((h) => h.act === 'do' && h.state === 'planned' && !isDose(s, h) && !unanswered(h));
  // The hours of work are a stretch that holds, and not a thing at an hour: nothing clashes with them.
  const holds: Slot[] = [], all: Placed[] = []; let told = false; for (const h of planned) { const x = roomFor(h, zone), t = thing(h); if (!x || x[1] <= x[0] || x[1] <= now || said.drop?.includes(h.id) || asks.some((y) => y.mine && y.id === h.thing)) continue; if (giveOf(s, h) === 'hold') { holds.push({ a: x[0], b: x[1] }); told ||= !t?.forDays; } else all.push({ h, a: x[0], b: x[1], ...(t ? { t, ...(t.due ? { due: t.due.day } : {}) } : {}), home: !isWork(t), give: goesBy(t?.serves, 'sleep') ? 'fixed' : giveOf(s, h) }); }
  const mineIds = new Set(asks.filter((x) => x.mine).map((x) => x.id));
  const from = Math.ceil(now / 15) * 15, days = Array.from({ length: dayNo(far) - dayNo(today) + 1 }, (_, i) => addDays(today, i)), evening = (d: Day): Slot => { const of = holds.filter((x) => dayOf(x.a) === d), a = instant(wall(d, FROM), zone); return { a: of.length ? Math.max(a, ...of.map((x) => x.b)) : a, b: instant(wall(d, TO), zone) }; };
  // Hours for some days only say nothing about the other days.
  const only = s.hoursOnly(today, far); if (!told) for (const d of days) if (ASSUMED.on.includes(dow(d)) && !only.has(d)) { const a = instant(wall(d, ASSUMED.at), zone); if (a + ASSUMED.minutes > now) holds.push({ a, b: a + ASSUMED.minutes }); }
  const later = (x: Slot): Slot[] => (x.b <= from ? [] : [{ a: Math.max(x.a, from), b: x.b }].filter((q) => q.b > q.a)), offered = (said.offers ?? []).map((d) => ({ a: instant(wall(d, FROM), zone), b: instant(wall(d, TO), zone) }));
  const usual: Slot[] = [...holds, ...offered.filter((o) => !holds.some((x) => x.a < o.b && x.b > o.a))].sort((x, y) => x.a - y.a).flatMap(later), home: Slot[] = days.map(evening).flatMap(later);

  // 1. What has hours of its own. It is what can break an older promise, and nothing else is.
  const put: Slot[] = asks.flatMap((x) => (x.at ?? []).map((p) => { const a = instant(p.start, zone); return { a, b: a + p.minutes }; })), hit = (x: Slot): boolean => put.some((p) => p.a < x.b && p.b > x.a), stays = new Set(said.keep ?? []);
  // From a day off only work gives way, and it goes to hours of work: what needs their whole mind and stands there is work, with or without that word on it. An errand can be done on a free day as well.
  const free: Slot[] = asks.flatMap((x) => (x.off ? (x.at ?? []).map((p) => { const a = instant(p.start, zone); return { a, b: a + p.minutes }; }) : [])), onFree = (x: Slot): boolean => free.some((p) => p.a < x.b && p.b > x.a); for (const x of all) if (free.length && x.t?.concentrate && (onFree(x) || holds.some((w) => w.a <= x.a && w.b >= x.b))) x.home = false;   /* on the other days as well, where it stands in the hours of work: or it would make no room for what comes before the days off */
  const of = (x: Placed): Id => x.t?.id ?? x.h.id, mayGo = (x: Placed): boolean => !said.still && !said.more?.still && (x.give === 'move' || x.give === 'skip') && !stays.has(of(x)) && !stays.has(x.h.id), joins = all.filter((x) => hit(x) && said.join?.includes(x.h.id)),
    // Away: what is their own there can go along or cannot, and only they know. Sleep and meals are wherever they are.
    awayDays = new Set(asks.flatMap((x) => (x.away ? (x.at ?? []).map((p) => p.start.slice(0, 10)) : []))), ofOwn = (h: Happening, give: string): boolean => awayDays.has(h.when.day) && !isWork(thing(h)) && !thing(h)?.concentrate && !thing(h)?.sameDay && !goesBy(thing(h)?.serves, 'sleep') && (give === 'move' || give === 'skip'), along = (x: Placed): boolean => !!awayDays.size && (ofOwn(x.h, x.give) || goesBy(x.t?.serves, 'sleep') || (!!x.t?.sameDay && awayDays.has(x.h.when.day))),
    keyOf = (h: Happening): Id => h.thing ?? h.id, cannot = (h: Happening): boolean => { const k = keyOf(h), t = thing(h); return !stays.has(k) && (!!said.here?.includes(k) || t?.afar === false || (t?.afar === undefined && !!t?.needs?.place)); },
    clash = all.filter((x) => hit(x) && !mayGo(x) && !joins.includes(x) && !along(x)), pushed = all.filter((x) => hit(x) && mayGo(x) && !joins.includes(x) && !along(x) && !(x.home && onFree(x))), leaves = all.filter((x) => along(x) && ofOwn(x.h, x.give) && cannot(x.h));
  // Longer days: so many minutes that are free after the last hour of work, and never a day that is longer than they want.
  const spent = (d: Day): number => sum(holds.filter((x) => dayOf(x.a) === d)), longest = Math.max(0, ...days.map(spent)), extra: (Slot & { d: Day })[] = !said.more ? [] : days.filter((d) => d <= said.more!.until && spent(d) > 0).flatMap((d) => {
    const end = Math.max(...holds.filter((x) => dayOf(x.a) === d).map((x) => x.b)); const lim = limitsOf(s), n = said.more!.any ? said.more!.minutes : Math.min(said.more!.minutes, lim.extra); let left = Math.min(n, (said.more!.any ? 1440 : lim.day) - spent(d));
    // Right after the work, however late that is. Where something else stands there, the rest is not laid into the night.
    return left <= 0 ? [] : [...all, ...put, ...holds].reduce(cut, [{ a: end, b: Math.max(end + n, Math.min(end + n + 360, instant(wall(d, TO), zone))) }]).flatMap((q) => { const k = Math.min(left, q.b - q.a); left -= k; return k > 0 ? later({ a: q.a, b: q.a + k }).map((x) => ({ ...x, d })) : []; });
  });
  const work: Slot[] = [...usual, ...extra].sort((x, y) => x.a - y.a).reduce<Slot[]>((out, x) => { const last = out.at(-1); if (last && last.b === x.a) last.b = x.b; else out.push({ a: x.a, b: x.b }); return out; }, []);
  let standing = all.filter((x) => !pushed.includes(x) && !leaves.includes(x)); const moved: { x: Placed; to: Slot[] }[] = [], fill: Slot[] = [];
  const shut: Slot[] = (said.free ?? []).map((d) => ({ a: instant(wall(d, '00:00'), zone), b: endOf(d) })), open = (isHome: boolean, still = standing, more: Slot[] = [], kept = shut, frame = isHome ? home : work): Slot[] => [...kept, ...put, ...still, ...moved.flatMap((m) => m.to), ...fill, ...more].reduce(cut, frame);
  const spans = (h: Happening): Slot[] => { const x = roomFor(h, zone); return x && x[1] > x[0] ? [{ a: x[0], b: x[1] }] : []; }, gives = planned.filter((h) => said.drop?.includes(h.id));
  /** Whole: the next place after where it stood, in time if there is one, or else a place before it. A promise that would be late whole goes in two parts of an hour or more, where these fit before its day (the lead, 25 December). Only when there is none of that it is late. */
  const place = (x: Placed, still = standing, more: Slot[] = []): Slot[] => {
    const n = x.b - x.a, room = open(x.home, still, more).filter((q) => q.b - q.a >= n), after = room.map((q) => ({ a: Math.max(q.a, x.a), b: q.b })).filter((q) => q.b - q.a >= n), good = after.find((q) => !x.due || q.a + n <= endOf(x.due)); if (good) return [{ a: good.a, b: good.a + n }];
    const ahead = room.filter((q) => q.a + n <= x.a && (!x.due || q.a + n <= endOf(x.due))).at(-1); if (ahead) { const a = Math.min(ahead.b, x.a) - n; return [{ a, b: a + n }]; }
    if (x.due && n >= 2 * HOUR) { const parts = inTwo(n, open(x.home, still, more).map((q) => ({ a: q.a, b: Math.min(q.b, endOf(x.due!)) })), x.a); if (parts) return parts; } return after[0] ? [{ a: after[0].a, b: after[0].a + n }] : [];
  };
  const byDay = (a: { due?: Day; a: number }, b: { due?: Day; a: number }): number => ((a.due ?? '9') < (b.due ?? '9') ? -1 : (a.due ?? '9') > (b.due ?? '9') ? 1 : a.a - b.a);

  // Work that has only a day and no hour stands on a day off as well. It goes to the next day of work, or to one before it where that keeps a promise; a turn of something that comes again is left out.
  const offDays = new Set(asks.flatMap((x) => (x.off ? (x.at ?? []).map((p) => p.start.slice(0, 10)) : []))), workDays = [...new Set(holds.map((x) => dayOf(x.a)))].filter((d) => d >= today && !offDays.has(d) && !said.free?.includes(d)).sort();
  const loose = (offDays.size ? planned : []).flatMap((h) => {
    const t = thing(h), give = giveOf(s, h), d = h.when.day; if (h.when.start || !offDays.has(d) || !t || !(isWork(t) || t.concentrate) || (give !== 'move' && give !== 'skip') || stays.has(t.id) || stays.has(h.id) || said.drop?.includes(h.id)) return [];
    const due = t.due?.day, after = workDays.find((x) => x > d), in_ = (x: Day | undefined): boolean => !!x && (!due || x <= due), day = give === 'skip' ? undefined : in_(after) ? after : workDays.filter((x) => x < d).at(-1) ?? after;
    return [{ h, ...(day ? { to: { ...h.when, day } as When } : {}), ...(t.about ? { about: t.about } : {}), ...(due ? { promised: due, ...(day && day > due ? { late: dayNo(day) - dayNo(due) } : {}) } : {}) }];
  }), looseIds = new Set(loose.map((x) => x.h.id));

  // 2. Work with a last day goes into the free hours, the earliest first, in pieces of an hour or more.
  const pour = (n: number, room: Slot[]): Slot[] => { const out: Slot[] = []; let left = n; for (const q of room) { if (left <= 0) break; const k = Math.min(left, q.b - q.a); if (k < Math.min(HOUR, left)) continue; out.push({ a: q.a, b: q.a + k }); left -= k; } return left > 0 ? [] : out; };
  const whole = (n: number, room: Slot[], due?: Day): Slot[] => { const q = room.find((x) => x.b - x.a >= n && (!due || x.a + n <= endOf(due))); return q ? [{ a: q.a, b: q.a + n }] : pour(n, room); };   // a thing for home is done in one go where a day has room for it
  const lateBy = (all: Slot[], due?: Day): number => { const e = all.at(-1); return !e || !due ? 0 : Math.max(0, dayNo(dayOf(e.b - 1)) - dayNo(due)); };
  const leftOf = (t: Thing): number => leftToDo(s, t, now, zone);
  const open0 = s.things('task').filter((t) => !mineIds.has(t.id) && t.state !== 'done' && t.state !== 'dropped' && !t.gone && !t.with && !!t.due && t.due.day >= today && t.due.day <= last && leftOf(t) > 0), older = open0.filter((t) => t.minutes);
  interface Job { id: Id; name: string; n: number; due?: Day; home: boolean; old: boolean }
  const jobs: Job[] = [...older.map((t) => ({ id: t.id, name: t.name, n: leftOf(t), due: t.due!.day, home: !isWork(t), old: true })), ...asks.flatMap((x) => (x.minutes && !x.at ? [{ id: x.id, name: x.name, n: x.minutes, ...(x.due ? { due: x.due } : {}), home: !!x.home, old: false }] : []))];
  /** All of it in this order. What is not enough makes room: first what nobody waits for, then a promise that is kept all the same. */
  const run = (order: Job[]): Map<Id, Slot[]> => {
    const got = new Map<Id, Slot[]>(); for (const j of order) {
      const lay = (still: Placed[]): Slot[] => (j.home ? whole : pour)(j.n, open(j.home, still), j.due), bad = (x: Slot[]): number => (x.length ? lateBy(x, j.due) : Infinity), ends = (x: Slot[]): number => x.at(-1)?.b ?? Infinity; let best = lay(standing);
      if (bad(best) && (!j.old || lost(j))) {
        const near = standing.filter((x) => mayGo(x) && x.give === 'move' && x.home === j.home && (!j.due || x.a < endOf(j.due)) && x.b > from), loose = near.filter((x) => !x.due || said.waits?.includes(of(x))).sort((a, b) => b.b - b.a - (a.b - a.a) || a.a - b.a), tied = near.filter((x) => !loose.includes(x)).sort((a, b) => ((a.due ?? '') > (b.due ?? '') ? -1 : 1));
        // Nothing moves for nothing: the new thing has to be ready earlier for it.
        // One that is enough by itself goes alone, and the smallest of these.
        const settle = (go: Placed[]): { laid: Slot[]; to: Slot[][] } => { const still = standing.filter((x) => !go.includes(x)), laid = lay(still), mark = fill.length; fill.push(...laid); const to: Slot[][] = []; for (const x of [...go].sort(byDay)) { const p = place(x, still, to.flat()); to.push(p); } fill.length = mark; return { laid, to }; };
        const take = (go: Placed[]): void => { const { laid, to } = settle(go); standing = standing.filter((x) => !go.includes(x)); for (const [i, x] of [...go].sort(byDay).entries()) moved.push({ x, to: to[i] }); best = laid; };
        const alone = [...loose].reverse().find((x) => !bad(settle([x]).laid)); let go: Placed[] = alone ? [alone] : [];
        if (!alone) for (const x of loose) { if (go.length && !bad(settle(go).laid)) break; if (ends(settle([...go, x]).laid) < ends(settle(go).laid)) go = [...go, x]; }
        for (const x of tied) { const was = settle(go), next = settle([...go, x]); if (!bad(was.laid)) break; const kept = [...go, x].sort(byDay).every((y, i) => !y.due || said.waits?.includes(of(y)) || (next.to[i].length > 0 && next.to[i].at(-1)!.b <= endOf(y.due))); if (kept && bad(next.laid) < bad(was.laid)) go = [...go, x]; }
        if (go.length) take(go);
      }
      got.set(j.id, best); fill.push(...best);
    } return got;
  };
  // What was promised without hours and would have been in time, had no day fallen away: for that, room is made as for anything new.
  const then = new Map<Id, number>(), lost = (j: Job): boolean => { if (!offDays.size || !j.due) return false; if (!then.size) { const held: Slot[] = []; for (const o of jobs.filter((x) => x.old).sort((a, b) => (a.due! < b.due! ? -1 : a.due! > b.due! ? 1 : 0))) { const q = (o.home ? whole : pour)(o.n, [...shut, ...all, ...held].reduce(cut, o.home ? home : usual), o.due); held.push(...q); then.set(o.id, q.length ? lateBy(q, o.due) : Infinity); } } return then.get(j.id) === 0; };

  // What stood on hours that are taken now. Something that comes again has its next turn anyway: this one goes to another place on its day, or it is left out.
  // A promise that would be late there, or has no place, comes before the days that fall away: all its pieces together, and what nobody waits for makes room. Only where that does not make it earlier it is late, and by how much is said.
  const ahead = new Map<Id, { xs: Placed[]; to: Slot[] }>(), short = new Map<Id, number>(), queue = [...pushed].sort(byDay);
  while (queue.length) {
    const x = queue.shift()!, xs = [x, ...(x.due && x.t && x.give === 'move' ? queue.filter((y) => y.t?.id === x.t!.id && y.give === 'move') : [])]; for (const y of xs.slice(1)) queue.splice(queue.indexOf(y), 1);
    const mark = moved.length; for (const y of xs) { const to = place(y); moved.push({ x: y, to: y.give !== 'skip' || (to[0] && dayOf(to[0].a) === dayOf(y.a)) ? to : [] }); }
    if (!offDays.size || !x.due || x.give !== 'move') continue; const due = x.due, usualWay = moved.slice(mark), n = usualWay.reduce((m, y) => m + y.x.b - y.x.a, 0), rest = (q: Slot[]): number => (q.length ? q.reduce((m, y) => m + Math.max(0, y.b - Math.max(y.a, endOf(due))), 0) : Infinity), was = usualWay.some((m) => !m.to.length) ? [] : usualWay.flatMap((m) => m.to).sort((p, q) => p.a - q.a); if (!rest(was)) continue;
    const stood = standing, filled = fill.length; moved.splice(mark); let to = run([{ id: of(x), name: nameOf(x.h), n, due, home: x.home, old: false }]).get(of(x))!; fill.length = filled;
    if (rest(to) >= rest(was)) { to = was; standing = stood; moved.splice(mark); }
    if (to.length) { ahead.set(x.h.id, { xs, to }); if (rest(to)) short.set(x.h.id, rest(to)); moved.push({ x, to }); } else moved.push(...usualWay);
  }
  const early = [...jobs].sort((a, b) => ((a.due ?? '9') < (b.due ?? '9') ? -1 : (a.due ?? '9') > (b.due ?? '9') ? 1 : Number(b.old) - Number(a.old))), keep = { standing, moved: [...moved] }; let laid = run(early);
  // An older promise without hours is never late for the new one: then it goes first.
  if (jobs.some((j) => j.old && (lateBy(laid.get(j.id)!, j.due) || !laid.get(j.id)!.length))) { standing = keep.standing; moved.splice(0, moved.length, ...keep.moved); fill.length = 0; laid = run([...jobs].sort((a, b) => Number(b.old) - Number(a.old) || ((a.due ?? '9') < (b.due ?? '9') ? -1 : 1))); }

  const whenOf = (h: Happening, q: Slot): When => { const start = at(q.a), { zone: _, ...rest } = h.when; return { ...rest, day: start.slice(0, 10), start, ...(h.when.minutes === undefined ? {} : { minutes: q.b - q.a }) }; };
  // Their own things that cannot be done while they are away: the nearest day at the same hour that is free and has no turn of it already, the day before rather than the one after. Nothing else moves for it.
  const taken = new Map<Id, Set<Day>>(), another = (h: Happening, hour?: Slot): When | undefined => {
    const t = thing(h), has = taken.get(keyOf(h)) ?? new Set<Day>(), d0 = h.when.day; for (let k = 1; k <= 7; k++) for (const d of [addDays(d0, -k), addDays(d0, k)]) {
      if (d < today || awayDays.has(d) || has.has(d) || (t?.due && d > t.due.day) || planned.some((y) => !!y.thing && y.thing === h.thing && y.id !== h.id && y.when.day === d)) continue; if (!hour) return { ...h.when, day: d };
      const a = instant(wall(d, h.when.start!.slice(11)), zone), q = { a, b: a + hour.b - hour.a }; if (q.a < from || [...put, ...standing, ...moved.flatMap((m) => m.to), ...fill, ...(isWork(t) ? [] : holds.filter((x) => !(x.a < hour.b && x.b > hour.a)))].some((y) => y.a < q.b && y.b > q.a)) continue; return whenOf(h, q);
    } return undefined;
  }, settled = (k: Id, w: When | undefined): When | undefined => { if (w) taken.set(k, new Set([...taken.get(k) ?? [], w.day])); return w; };
  const own: Own[] = [], looseOwn: { h: Happening; to?: When }[] = []; for (const h of awayDays.size ? [...planned].sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? -1 : 1)) : []) {
    const x = all.find((y) => y.h === h); if (!ofOwn(h, x?.give ?? giveOf(s, h)) || (h.when.start && !x)) continue; if (cannot(h)) { const to = settled(keyOf(h), another(h, x)); if (x) { const a = to ? instant(to.start!, zone) : 0; moved.push({ x, to: to ? [{ a, b: a + x.b - x.a }] : x.give === 'move' ? place(x) : [] }); } else looseOwn.push({ h, ...(to ? { to } : {}) }); continue; }
    const to = another(h, x); own.push({ id: h.id, thing: keyOf(h), name: nameOf(h), from: h.when, ...(to ? { to } : {}), ...(stays.has(keyOf(h)) || thing(h)?.afar ? { can: true as const } : {}) });
  }

  // What was promised before was promised without the new thing too: its room stands on both sides, and what is gone from the free hours is what the new thing takes (the lead, 25 December).
  const had = new Map<Id, Slot[]>(), stood = [...all, ...gives.flatMap(spans)], roomThen = (isHome: boolean): Slot[] => [...stood, ...[...had.values()].flat()].reduce(cut, isHome ? home : usual);
  for (const j of early) if (j.old) had.set(j.id, (j.home ? whole : pour)(j.n, shut.reduce(cut, roomThen(j.home)), j.due));
  const before = roomThen(false);

  // 3. What it comes to.
  const upTo = (room: Slot[]): number => sum(room.map((q) => ({ a: q.a, b: Math.min(q.b, endOf(edge)) })).filter((q) => q.b > q.a));
  const gone: Gone[] = [...looseOwn.map(({ h, to }): Gone => ({ id: h.id, name: nameOf(h), from: h.when, ...(to ? { to } : {}), own: true, thing: keyOf(h) })), ...loose.map(({ h, ...x }): Gone => ({ id: h.id, name: nameOf(h), from: h.when, ...x })), ...moved.map(({ x, to }): Gone => { const f = ahead.get(x.h.id), lack = short.get(x.h.id); if (f) { const end = f.to.at(-1)!, late = lateBy(f.to, x.due), last = f.xs.reduce((m, y) => (y.b > m.b ? y : m)); return { id: x.h.id, name: nameOf(x.h), from: last.h.when, to: { ...whenOf(last.h, end), minutes: end.b - end.a }, promised: x.due!, ...(late ? { late } : {}), ...(lack ? { short: lack } : {}), ...(x.t?.about ? { about: x.t.about } : {}), forward: { pieces: f.to.map((q) => ({ start: at(q.a), minutes: q.b - q.a })), minutes: sum(f.to) } }; } const late = to.length && x.due ? Math.max(0, dayNo(dayOf(to.at(-1)!.b - 1)) - dayNo(x.due)) : 0; return { id: x.h.id, name: nameOf(x.h), from: x.h.when, ...(to[0] ? { to: whenOf(x.h, to[0]) } : {}), ...(to[1] ? { also: whenOf(x.h, to[1]) } : {}), ...(x.due ? { promised: x.due } : {}), ...(late ? { late } : {}), ...(lack ? { short: lack } : {}), ...(x.t?.about ? { about: x.t.about } : {}), ...(leaves.includes(x) ? { own: true as const, thing: keyOf(x.h) } : {}) }; })].sort((a, b) => Number(!!b.late || !b.to && !!b.promised) - Number(!!a.late || !a.to && !!a.promised) || (a.promised ?? '9').localeCompare(b.promised ?? '9') || (a.from.start ?? '').localeCompare(b.from.start ?? ''));
  const fresh: Fresh[] = asks.map((x) => {
    const own = x.at?.map((p) => ({ start: p.start, minutes: p.minutes })); if (own) return { id: x.id, name: x.name, pieces: own }; if (!x.minutes) return { id: x.id, name: x.name, pieces: [], unknown: true }; const q = laid.get(x.id)!; if (!q.length) return { id: x.id, name: x.name, pieces: [], none: true };
    const late = lateBy(q, x.due), ready = at(q.at(-1)!.b); return { id: x.id, name: x.name, pieces: q.map((p) => ({ start: at(p.a), minutes: p.b - p.a })), ready, ...(late ? { late } : x.due === dayOf(q.at(-1)!.b - 1) ? { onLast: true as const } : {}) };
  });
  /** The second part is a record of its own. One of an earlier time that still stands keeps its place. */
  const spent2 = new Set<Id>(), spareId = (id: Id): Id => { for (let k = 2; ; k++) { const y = `${id}:${k}`; if (!s.get(y) && !spent2.has(y)) { spent2.add(y); return y; } } };
  // The pieces that come forward take the records that stood on the days off, one each. A record with no piece left for it is gone, and what is too many gets a record of its own.
  const laidOut = moved.flatMap(({ x, to }): { x: Placed; to: Slot[]; cut?: true }[] => { const f = ahead.get(x.h.id); return f ? f.xs.map((y, i) => ({ x: y, to: i === f.xs.length - 1 ? f.to.slice(i) : f.to.slice(i, i + 1), cut: true as const })) : [{ x, to }]; });
  // A day off takes its hours of work off the calendar, or the week would go on showing them.
  const rests = [...offDays].flatMap((d) => s.hoursOf(d));
  const recs: Rec[] = [...rests.map((h): Happening => ({ ...h, state: 'skipped' })), ...gives.map((h): Happening => ({ ...h, state: 'skipped' })), ...[...loose, ...looseOwn].map(({ h, to }): Happening => (to ? { ...h, when: to, moves: [...(h.moves ?? []), { from: h.when, at: at(now), by: 'vidura' }] } : { ...h, state: 'skipped' })), ...laidOut.flatMap(({ x, to, cut: anew }): Happening[] => (to.length ? to.map((q, i): Happening => ({ ...x.h, ...(i ? { id: spareId(x.h.id) } : {}), when: whenOf(x.h, q), ...(anew || to.length > 1 ? { effects: x.h.effects.map((f) => ('n' in f && f.kind === 'serves' && f.unit === 'min' ? { ...f, n: q.b - q.a } : f)) } : {}), ...(i ? {} : { moves: [...(x.h.moves ?? []), { from: x.h.when, at: at(now), by: 'vidura' }] }) })) : [{ ...x.h, state: 'skipped' }])), ...asks.flatMap((x, i): Rec[] => {
    const f = fresh[i]; if (!f.pieces.length) return []; if (x.off) return f.pieces.map((p, k): Happening => ({ by: w.me, via: 'said', id: `${x.id}:${k + 1}`, act: 'do', text: x.name, state: 'planned', give: 'fixed', effects: [], when: { day: p.start.slice(0, 10), ...(x.away ? {} : { start: p.start, minutes: p.minutes }) } })); const base = { by: w.me, via: 'said' as const, made: at(now) }, had = x.mine ? s.find(x.id) : undefined, t: Thing = had ? { ...had, minutes: x.minutes ?? had.minutes } : { ...base, id: x.id, role: 'task', name: x.name, ...(x.home ? {} : { tagWords: [WORK] }), state: 'open', minutes: x.minutes ?? f.pieces.reduce((n, p) => n + p.minutes, 0), ...(x.due ? { due: { day: x.due } } : {}), ...(x.about ? { about: x.about } : {}), ...(x.at ? { give: 'fixed' as const } : {}) };
    // A tick on one piece is that piece, and its minutes count as time spent on the thing (the lead, 25 December).
    const old = had ? planned.filter((h) => h.thing === x.id).map((h): Happening => ({ ...h, state: 'skipped' })) : [];
    // A piece that is done keeps its name: the new ones are counted on from there, or they would write over hours that were worked (proposal 083).
    const past = had ? Math.max(0, ...s.touching(x.id).filter((h) => h.act === 'do' && h.thing === x.id && h.state === 'done').map((h) => +(/:(\d+)$/.exec(h.id)?.[1] ?? 0))) : 0;
    return [t, ...old, ...f.pieces.map((p, k): Happening => ({ by: w.me, via: 'worked', id: `plan:${x.id}:${past + k + 1}`, act: 'do', thing: x.id, state: 'planned', when: { day: p.start.slice(0, 10), start: p.start, minutes: p.minutes }, effects: [{ thing: x.id, kind: 'serves', n: p.minutes, unit: 'min' }] }))];
  })];
  const roomOf = (in_: Map<Id, Slot[]>): Part[] => jobs.flatMap((j) => (j.old && !j.home ? (in_.get(j.id) ?? []).map((q): Part => ({ ...q, id: j.id, name: j.name, room: true })) : []));
  // The days, as far as something of it reaches, and at least as far as it was asked about.
  const nowAt = (x: { a: number; b: number; h: Happening; t?: Thing }): Part => ({ a: x.a, b: x.b, id: of(x as Placed), name: nameOf(x.h) }), was: Part[] = [...all.map(nowAt), ...gives.flatMap((h) => spans(h).map((x) => ({ ...x, id: h.thing ?? h.id, name: nameOf(h) }))), ...roomOf(had)];
  const will: Part[] = [...standing.map(nowAt), ...moved.flatMap(({ x, to }) => to.map((q) => ({ ...q, id: of(x), name: nameOf(x.h) }))), ...fresh.flatMap((f) => f.pieces.map((p) => { const a = instant(p.start, zone); return { a, b: a + p.minutes, id: f.id, name: f.name }; }))], ends = [...will.filter((p) => fresh.some((f) => f.id === p.id) || moved.some((m) => of(m.x) === p.id)).map((p) => dayOf(p.b - 1)), edge].sort().at(-1)!;
  const hours = holds.filter((x) => dayOf(x.a) <= ends);
  const lay = (frame: Slot[], put: Part[], more?: true): Part[] => frame.flatMap((s0) => { const out: Part[] = []; let a = s0.a; for (const p of put.filter((x) => x.a < s0.b && x.b > s0.a).sort((x, y) => x.a - y.a)) { const from0 = Math.max(p.a, a), to0 = Math.min(p.b, s0.b); if (to0 <= from0) continue; if (from0 > a) out.push({ a, b: from0 }); out.push({ ...p, a: from0, b: to0 }); a = to0; } if (a < s0.b) out.push({ a, b: s0.b }); return more ? out.filter((q) => q.id).map((q) => ({ ...q, more })) : out; });
  // Hours of work, those that are offered too, and nothing else is counted as free. What goes to or comes from another time of the day stands beside them, and says so by its name.
  const mine = new Set([...fresh.map((f) => f.id), ...moved.map((m) => of(m.x)), ...gives.map((h) => h.thing ?? h.id)]), aside = (put: Part[], own: Slot[], day: Day): Part[] => put.filter((p) => mine.has(p.id!) && dayOf(p.a) === day).flatMap((p) => own.reduce(cut, [{ a: p.a, b: p.b }]).map((q) => ({ ...p, ...q })));
  // Where two things stand at one hour, the picture shows the new one: that is what a yes would do there.
  const anew = will.filter((p) => fresh.some((f) => f.id === p.id)), shown = [...anew, ...will.filter((p) => !anew.includes(p)).flatMap((p) => anew.reduce(cut, [{ a: p.a, b: p.b }]).map((q) => ({ ...p, ...q })))];
  shown.push(...roomOf(laid));
  const list = days.filter((d) => d <= ends).flatMap((day) => { const own = [...hours, ...offered].flatMap(later).filter((x) => dayOf(x.a) === day).sort((x, y) => x.a - y.a).filter((x, i, all) => !all.some((y, k) => k < i && y.a < x.b && y.b > x.a)), ext = extra.filter((x) => x.d === day), side = (put: Part[], long: Slot[] = []) => [...lay(own, put), ...lay(long, put, true), ...aside(put, [...hours, ...own, ...extra], day)].sort((x, y) => x.a - y.a), before = side(was), after = side(shown, ext); return before.length + after.length ? [{ day, before, after }] : []; });
  // What stands after its last day, of all that has no hours yet. Something for which no room was found at all is open as a whole.
  const undone = jobs.reduce((n, j) => { const q = laid.get(j.id) ?? []; return n + (j.due ? (q.length ? q.reduce((m, x) => m + Math.max(0, x.b - Math.max(x.a, endOf(j.due!))), 0) : j.n) : 0); }, 0), filled = [...laid.values(), ...moved.map((m) => m.to)].flat(), moreUntil = extra.filter((x) => filled.some((q) => q.a < x.b && q.b > x.a)).map((x) => x.d).sort().at(-1);
  const bare = (t: Thing): boolean => !t.minutes;
  return { open: undone, longest, ...(moreUntil ? { moreUntil } : {}), fresh, moved: gone, own, joined: joins.map((x) => ({ id: x.h.id, name: nameOf(x.h), at: x.h.when })), clash: clash.map((x) => ({ id: x.h.id, name: nameOf(x.h), at: x.h.when })), dropped: gives.map((h) => ({ id: h.id, name: nameOf(h), day: h.when.day, at: h.when })), ...(told ? {} : { assumed: ASSUMED }), free: { until: edge, before: upTo(before), after: upTo(open(false, standing, [], [], usual)) }, held: older.map((t) => ({ id: t.id, name: t.name, ...(!isWork(t) ? { home: true as const } : {}), ...((q) => (q.length && lateBy(q, t.due!.day) && lost({ id: t.id, name: t.name, n: 0, due: t.due!.day, home: false, old: true }) ? { ready: dayOf(q.at(-1)!.b - 1), late: lateBy(q, t.due!.day) } : {}))(laid.get(t.id) ?? []) })), uncounted: [...new Set([...open0.filter((t) => bare(t) && !loose.some((x) => x.h.thing === t.id)).map((t) => t.name), ...planned.filter((h) => !h.when.start && !looseIds.has(h.id) && !own.some((o) => o.id === h.id) && !looseOwn.some((o) => o.h.id === h.id) && h.when.day >= today && h.when.day <= edge && (!thing(h) || bare(thing(h)!))).map(nameOf)])].filter(Boolean), recs: recs.filter((r) => isThing(r) || !!r.when), days: list };
}
/** Kept: one change, and so one Undo. */
export const keepAhead = (s: Store, by: Id, a: Ahead, from?: Id) => s.commit(by, a.recs, from ? { from } : undefined);

export interface Longer { minutes: number; until: Day }
/** Within the limits it is not enough: so much would be open with the most that they want, and with this it would be done. No `need`: no day is long enough. */
export interface TooLong { most: number; open: number; need?: { minutes: number; day: number }; limits: { day: number; extra: number } }
/** The way in which nothing has to give: the smallest number of half hours more on each day of work with which all that was promised, and the new work, is done in its days and nothing moves, and until when it takes them. Nothing where there is nothing to mend, or where it is no matter of hours. */
export function longerDays(w: World, asks: Wanted[], said: Said = {}, until?: Day): Longer | TooLong | undefined {
  const { more: _, ...own } = said, usual = lookAhead(w, asks, own, until);
  // Days that fall away: what may wait moves all the same, and the longer days are for the promise that would be late.
  if (asks.some((x) => x.off)) {
    const late = (a: Ahead): boolean => a.moved.some((m) => !!m.promised && (!!m.late || !m.to)), to = usual.moved.flatMap((m) => (m.late && m.promised ? [m.promised] : [])).sort().at(-1), room = limitsOf(w.s); if (!to || !usual.longest) return undefined;
    for (let n = 30; n <= Math.min(room.extra, room.day - usual.longest); n += 30) { const a = lookAhead(w, asks, { ...own, more: { minutes: n, until: to } }, until); if (!late(a)) return { minutes: n, until: a.moreUntil ?? to }; } return undefined;
  }
  if (usual.clash.length || !asks.some((x) => x.minutes && !x.at && !x.home) || asks.some((x) => !x.minutes && !x.at)) return undefined;
  if ((!usual.moved.length && !usual.open) || !usual.longest) return undefined; const edge = usual.free.until, limits = limitsOf(w.s), half = (n: number): number => Math.max(0, Math.floor(n / 30) * 30), most = half(Math.min(limits.extra, limits.day - usual.longest));
  const look = (minutes: number, any?: true, to = edge): Ahead => lookAhead(w, asks, { ...own, more: { minutes, until: to, still: true, ...(any ? { any } : {}) } }, until), enough = (a: Ahead): boolean => !a.open && !a.moved.length && !a.clash.length;
  // More hours are never worse, so the smallest that is enough is found by halves.
  const least = (to: number, any?: true): { n: number; a: Ahead } | undefined => { let hi = Math.floor(to / 30), lo = 0; if (hi < 1) return undefined; let best = look(hi * 30, any); if (!enough(best)) return undefined; while (hi - lo > 1) { const k = Math.floor((hi + lo) / 2), a = look(k * 30, any); if (enough(a)) { hi = k; best = a; } else lo = k; } return { n: hi * 30, a: best }; };
  const way = least(most);
  // And no day longer than it has to be: the first day on which they may stop.
  if (way) { const today = wallAt(w.now, w.zone).slice(0, 10) as Day; let hi = way.a.moreUntil ?? edge, lo = addDays(today, -1); while (dayNo(hi) - dayNo(lo) > 1) { const k = addDays(lo, Math.floor((dayNo(hi) - dayNo(lo)) / 2)), a = look(way.n, undefined, k); if (enough(a)) hi = a.moreUntil && a.moreUntil < k ? a.moreUntil : k; else lo = k; } return { minutes: way.n, until: hi }; }
  const open = most ? look(most).open : lookAhead(w, asks, { ...own, still: true }, until).open, far = least(1440 - usual.longest, true); return open || far ? { most, open, limits, ...(far ? { need: { minutes: far.n, day: usual.longest + far.n } } : {}) } : undefined;
}
