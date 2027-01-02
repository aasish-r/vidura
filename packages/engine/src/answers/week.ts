import { roomOf, addDays, unanswered, type Change, day as dayOf, dayNo, type Day, giveOf, type Happening, isDose, isNight, isPast, noDay, opens, planWeek, isWork, type Thing, wall, wallAt, whatNow, instant, goesBy, livedOn } from '@vidura/core';
import type { FutureCard, Row } from '../api.ts';
import { inWords, spoken, upper, weekday } from '../format.ts';
import { P } from '../further-lines.ts';
import { L, to } from '../lines.ts';
import type { DayViews } from '../views/day.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { asleepFor, isShort, nightBefore, sleepAfter, weekOf } from './day.ts';
import { futureCard, moment } from './futures.ts';
import { dayRow, goTo, inCalendar, inSentence, nameOf, nextDay, planned as length, strip } from './rows.ts';
import { calendarLine } from './reads.ts';
import { ownWords, saidOn } from './said.ts';

type Block = DayViews['week']['out']['days'][number]['blocks'][number];
const minuteOf = (w: string, d: Day) => (dayNo(w.slice(0, 10)) - dayNo(d)) * 1440 + +w.slice(11, 13) * 60 + +w.slice(14, 16);
/** The blocks of one column, in minutes of the clock on that day. What lies inside work hours and is work is not drawn twice. */
function blocksOf(c: Ctx, d: Day): (Block & { end: number })[] {
  const hs = c.s.between(addDays(d, -1), addDays(d, 1)).filter((h) => h.act === 'do' && h.state !== 'skipped' && h.when.start && (roomOf(h, c.w.zone)?.[1] ?? 0) > (roomOf(h, c.w.zone)?.[0] ?? 0)), asleep = (h: Happening) => isNight(c.s, h) || h.effects.some((e) => goesBy(e.thing, 'sleep'));
  const one = (h: Happening) => { const at = minuteOf(wallAt(roomOf(h, c.w.zone)![0], c.w.zone), d), end = minuteOf(wallAt(roomOf(h, c.w.zone)![1], c.w.zone), d); return { h, at, end, hold: giveOf(c.s, h) === 'hold' }; };
  const all = hs.map(one).filter((x) => x.end > 0 && x.at < 1440 && (asleep(x.h) || x.h.when.day === d)), holds = all.filter((x) => x.hold);
  // A measured night and the plan for the same night are one night, and the measured one is what happened.
  const nights = all.filter((x) => asleep(x.h)), seen = nights.filter((x) => x.h.state === 'done');
  // A routine nobody marked on a day that is over is left out. A week of dashed boxes would say failure, and nobody said that.
  const quiet = (h: Happening) => h.state === 'planned' && h.when.day < c.today && c.s.find(h.thing)?.role === 'rhythm' && !asleep(h) && giveOf(c.s, h) !== 'hold';
  return all.filter((x) => !quiet(x.h) && (asleep(x.h) ? x.h.state === 'done' || (roomOf(x.h, c.w.zone)![1] > c.w.now && !seen.some((y) => y.at < x.end && x.at < y.end))
      : x.hold || !(holds.some((y) => y.at <= x.at && y.end >= x.end && (!x.h.thing || isWork(c.s.find(x.h.thing)))) || x.h.effects.some((e) => goesBy(e.thing, 'screen') || c.s.find(e.thing)?.serves))))
    .map(({ h, at, end, hold }) => ({ id: h.id, name: asleep(h) ? h.state === 'done' && end <= 1440 && h.when.minutes ? c.f.minutes(asleepFor(h)) : 'Sleep' : nameOf(c.s, h), at: Math.max(0, at), minutes: Math.min(1440, end) - Math.max(0, at), end: Math.min(1440, end),
      kind: asleep(h) ? h.state === 'done' ? 'sleep' as const : 'sleepAhead' as const : h.state === 'done' || (hold && roomOf(h, c.w.zone)![0] <= c.w.now) ? 'done' as const : hold || giveOf(c.s, h) === 'fixed' ? 'fixed' as const : isPast(c.w, h) ? 'unmarked' as const : 'planned' as const,
      time: h.when.minutes ? `${c.f.clock(h.when.start!)} – ${c.f.clock(wallAt(roomOf(h, c.w.zone)![1], c.w.zone))}` : c.f.clock(h.when.start!), ...(isDose(c.s, h) ? { dose: true as const } : {}), ...(inCalendar(h) ? { theirs: true as const } : {}), ...(unanswered(h) ? { open: true as const } : {}), ...(goTo(c, h) ? { go: goTo(c, h)! } : {}) })).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
}

/** What takes a day and has no hour. A task with a day alone is on the list of tasks, and money that was spent is on Track, and neither is here. */
const wholeOf = (c: Ctx, d: Day): NonNullable<DayViews['week']['out']['days'][number]['whole']> => c.s.between(d, d).filter((h) => h.act === 'do' && h.state !== 'skipped' && !h.when.start && !h.thing && !!h.text && !h.effects.some((e) => e.kind === 'reads' || (e.kind === 'moves' && h.state === 'done'))).map((h) => ({ id: h.id, name: nameOf(c.s, h), ...(goTo(c, h) ? { go: goTo(c, h)! } : {}) })).sort((a, b) => (a.id < b.id ? -1 : 1));

/** What is there on every day of the week, by name, with the hour it has on most of them. Worked out each time and kept nowhere. It counts by the day a routine was meant for,
 *  so one that was moved, left out or not marked is still a daily one. Two routines of one name, such as an early and a late dinner, are one thing to whoever looks. */
function dailyHours(c: Ctx, mon: Day, sun: Day): Map<string, string> {
  const seen = new Map<string, Map<Day, string>>();
  for (const h of c.s.between(addDays(mon, -7), addDays(sun, 7))) { const t = c.s.find(h.thing), d = h.slot ?? h.when.day; if (h.act !== 'do' || t?.role !== 'rhythm' || !h.when.start || d < mon || d > sun || giveOf(c.s, h) === 'hold' || isNight(c.s, h)) continue;
    const key = nameOf(c.s, h).trim().toLowerCase(); (seen.get(key) ?? seen.set(key, new Map()).get(key)!).set(d, h.when.day === d ? h.when.start.slice(11) : ''); }
  return new Map([...seen].flatMap(([name, days]) => {
    if (days.size < 7) return [];
    const times = Map.groupBy(days.values(), (x) => x), [hour, on] = [...times].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1))[0]; return hour && on.length >= 4 ? [[name, hour] as const] : [];
  }));
}

/** The day a change is mostly about: the first day ahead that it put something on or took something from. */
const touchedBy = (c: Ctx, x: Change | undefined): Happening[] => [...new Set((x?.ops ?? []).filter((o) => ['when', 'lasts', 'state', 'act', 'effects'].includes(o.f)).map((o) => o.id))].map((id) => c.s.get(id)).filter((r): r is Happening => !!r && !('role' in r) && r.act === 'do');
const isNew = (x: Change, h: Happening) => x.ops.some((o) => o.id === h.id && o.f === 'act') && !h.slot;

/** The figure a day moved most: one with a target, best first when it is the best of the month. */
function movedLine(c: Ctx, d: Day): string | undefined {
  const all = c.s.things('line').filter((t) => t.target && t.line!.kind !== 'fund').flatMap((t) => {
    const read = (x: Day) => { const hs = c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day === x), n = hs.flatMap((h) => h.effects).filter((e) => e.thing === t.id && e.kind === 'reads').map((e) => e.n!); return n.length ? t.line!.shape === 'max' ? Math.max(...n) : n.reduce((a, b) => a + b, 0) : undefined; };
    const v = read(d); if (v === undefined) return []; let best = true; for (let x = `${d.slice(0, 8)}01`; x < d; x = addDays(x, 1)) if ((read(x) ?? 0) >= v) best = false;
    return [{ t, v, best: best && +d.slice(8) > 7 }];
  }).sort((a, b) => Number(b.best) - Number(a.best) || (a.t.id < b.t.id ? -1 : 1));
  return all[0] && P.movedLine(all[0].t.name, c.f.amount(all[0].v, all[0].t.line!.unit), all[0].best);
}

/** With one way there is nothing to choose, so the second is to leave it, with what that costs. Where nothing fits at all there is no choice to draw. */
const twoOf = (ways: FutureCard[], leave: FutureCard): FutureCard[] => ways.length === 1 ? [...ways, leave] : ways;
/** Left without a day until the week after `end`. */
const leaveIt = (c: Ctx, t: Thing, end: Day): FutureCard => {
  const late = !!t.due && t.due.day <= end;
  return { key: `leave:${addDays(end, 1)}`, label: P.leaveNow, button: P.leaveNow, fits: !late, day: [], lines: [], costs: [late ? { kind: 'late', text: L.cost.late(t.name, moment(c, { day: t.due!.day })) } : { kind: 'unplaced', text: P.stillNoDay(t.due && dayNo(t.due.day) - dayNo(end)) }] };
};

export const weekViews: Pick<Impl<DayViews>, 'week' | 'night' | 'changed' | 'planned' | 'whatNow'> = {
  week(c, { day }) {
    const [mon, sun] = weekOf(day), days: Day[] = []; for (let d = mon; d <= sun; d = addDays(d, 1)) days.push(d);
    const cols = days.map((d) => ({ d, blocks: blocksOf(c, d) })), awake = cols.flatMap((x) => x.blocks).filter((b) => !b.kind.startsWith('sleep'));
    const top = Math.floor(Math.min(300, ...awake.map((b) => b.at)) / 60) * 60, bottom = Math.max(1440, ...awake.map((b) => b.end)), clock = (m: number) => c.f.clock(`${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    const daily = dailyHours(c, mon, sun), sleeps = (b: Block) => b.kind.startsWith('sleep'), quiet = (b: Block, all: Block[]) => { const at = daily.get(b.name.trim().toLowerCase()); return !!at && !sleeps(b) && b.at === +at.slice(0, 2) * 60 + +at.slice(3) && !all.some((o) => o !== b && !sleeps(o) && o.at < b.at + b.minutes && b.at < o.at + o.minutes); };
    const hours = []; for (let m = Math.ceil(top / 180) * 180; m < bottom; m += 180) hours.push({ at: m - top, label: clock(m).slice(0, 2) });
    const shorts = days.filter((d) => d <= c.today).flatMap((d) => { const h = nightBefore(c, d); return h && isShort(c, h) ? [d] : []; }), loose = sun < c.today ? [] : noDay(c.s, c.w.me, c.today);   // a week that is over has no room for them
    const now = minuteOf(c.now, c.today) - top;
    return {
      title: `Week of ${c.f.day(mon, { long: true }).replace(/^\S+ /, '')}`, ...(shorts.length ? { line: P.weekShort(shorts.map((d) => weekday(addDays(d, -1)))) } : {}),
      ...calendarLine(c), from: clock(top), to: clock(bottom), minutes: bottom - top, hours, ...(days.includes(c.today) && now >= 0 && now <= bottom - top ? { now: { day: c.today, at: now } } : {}),
      days: cols.map(({ d, blocks }) => { const h = nightBefore(c, d), whole = wholeOf(c, d); return {
        ...(whole.length ? { whole } : {}),
        day: d, label: `${weekday(d).charAt(0)} ${+d.slice(8)}`, name: c.f.day(d, { long: true }), isToday: d === c.today, past: d < c.today, go: { to: 'day' as const, day: d }, strip: strip(c, d),
        ...(h && shorts.includes(d) ? { shortNight: c.f.minutes(asleepFor(h)) } : {}),
        blocks: blocks.flatMap((x) => { const { end, ...b } = x, at = Math.max(0, b.at - top); return end - top > at ? [{ ...b, ...(quiet(x, blocks) ? { daily: true as const } : {}), at, minutes: end - top - at }] : []; }) }; }),
      noDay: { count: loose.length, text: loose.length ? P.notPlaced(loose.map((t) => t.name)) : '' },
    };
  },

  night(c, { day: d }) {
    const next = addDays(d, 1), base = { title: `${weekday(d)}, closed`, parts: [], next }; if (d >= c.today) return { ...base, title: c.f.day(d, { long: true }) };
    const done = dayOf(c.w, d).above.filter((h) => !h.effects.some((e) => goesBy(e.thing, 'sleep') || c.s.find(e.thing)?.serves)), last = done.filter((h) => h.when.start).at(-1);
    const moved = [...c.s.haps()].filter((h) => h.moves?.some((m) => m.from.day === d && livedOn(c.w, m.at) === d) && h.when.day > d).map((h) => nameOf(c.s, h)).sort();
    const fresh = done.filter((h) => !h.slot && !h.thing && h.via === 'said' && h.from?.length).map((h) => nameOf(c.s, h));
    const ahead = c.s.between(next, next).filter((h) => h.act === 'do' && h.when.start && c.s.find(h.thing)?.role === 'task'), one = ahead.find((h) => h.moves?.length) ?? ahead[0], line = movedLine(c, d);
    const words = saidOn(c, d).filter((h) => ownWords(c, h)).at(-1);
    return { ...base, ...(last ? { last: dayRow(c, last) } : {}),
      parts: [...(moved.length || fresh.length ? [{ key: 'changed' as const, label: 'What changed', text: P.whatChanged(fresh, moved.map((n) => inSentence(n, 'the'))) }] : []), ...(line ? [{ key: 'line' as const, label: 'The line it moved', text: line }] : []),
        ...(one ? [{ key: 'tomorrow' as const, label: next === c.today ? 'One thing for today' : 'One thing for tomorrow', text: P.tomorrow(nameOf(c.s, one), c.f.clock(one.when.start!), one.moves?.length ?? 0) }] : [])],
      ...(words ? { words: { text: words.text!, go: { to: 'words' as const, day: d } } } : {}) };
  },

  changed(c, { change }) {
    const x = c.s.history.get(change), hs = touchedBy(c, x); if (!x || !hs.length) return { rows: [] };
    const left = (h: Happening) => h.moves?.at(-1)?.from.day, day = hs.map((h) => isNew(x, h) ? h.when.day : left(h) ?? h.when.day).sort()[0], ids = new Set(hs.map((h) => h.id));
    const off = hs.filter((h) => h.when.day !== day && left(h) === day), today = day === c.today, p = dayOf(c.w, day);
    const rows: Row[] = [...p.noHour, ...p.below].filter((h) => !isNight(c.s, h) && giveOf(c.s, h) !== 'hold').map((h) => { const r = dayRow(c, h), was = h.moves?.at(-1)?.from; return !ids.has(h.id) ? r : { ...r, tone: 'plan' as const, ...(isNew(x, h) ? { right: P.isNew } : was?.start && was.day === day && was.start !== h.when.start ? { note: `was ${c.f.clock(was.start)}` } : {}) }; });
    return { ...(today ? { now: c.f.clock(c.now) } : {}), rows, ...(sleepAfter(c, day) ? { sleepAfter: sleepAfter(c, day)! } : {}),
      ...(off.length ? { moved: { title: P.movedOff(today ? 'today' : weekday(day)), rows: off.map((h) => ({ ...dayRow(c, h), right: moment(c, h.when), tone: 'plan' as const })) } } : {}) };
  },

  planned(c, { change }) {
    const x = c.s.history.get(change), hs = touchedBy(c, x).filter((h) => h.when.start && c.s.find(h.thing)?.role === 'task').sort((a, b) => (a.when.start! < b.when.start! ? -1 : 1)), first = hs[0]?.when.day ?? c.today, [mon, sun] = weekOf(first);
    const end = sun > first ? sun : addDays(first, 6), still = planWeek(c.w, first, end).out, a = to(c.address);
    return {
      title: `Week of ${c.f.day(mon, { long: true }).replace(/^\S+ /, '')}${x ? `, ${P.newSince(c.now.slice(11))}` : ''}`, line: P.placed(hs.length, still.length, a),
      placed: hs.map((h) => { const { tick: _, ...r } = dayRow(c, h); return { ...r, tone: 'plan' as const, note: c.f.day(h.when.day, { from: c.today }), right: c.f.clock(h.when.start!) }; }),
      out: still.map(({ t, ways }) => ({ row: { id: t.id, name: t.name, ...(goTo(c, t) ? { go: goTo(c, t)! } : {}), note: P.noGap(t.minutes!, length(c, t.minutes!)), ...(t.due ? { right: `due ${c.f.day(t.due.day, { from: c.today })}` } : {}) },
        futures: twoOf(ways.map((f) => { const at = f.does.find((h) => !c.s.get(h.id) && h.when.start)!; return futureCard(c, f, `at:${at.when.start}`, { label: upper(moment(c, at.when)), button: upper(moment(c, { day: at.when.day })) }); }), leaveIt(c, t, end)) })),
      undo: hs.length > 1 ? `Undo all ${inWords(hs.length)}` : 'Undo',
    };
  },

  whatNow(c) {
    const { can, shut, left, unknown } = whatNow(c.w), a = to(c.address), first = can[0], next = dayOf(c.w, c.today).below.filter((h) => giveOf(c.s, h) !== 'hold' && !unanswered(h) && roomOf(h, c.w.zone)![0] > c.w.now)[0];
    const row = (t: Thing): Row => ({ id: t.id, name: t.name, go: { to: 'task', id: t.id }, tick: 'open', note: [length(c, t.minutes!), ...(t.due && t.due.day !== c.today ? [`due ${spoken(c.f, t.due.day, c.today)}`] : [])].join(', '), ...(nextDay(c, t)?.when.day === c.today ? { tone: 'attention' as const } : {}) });
    const opening = (t: Thing) => { const [o] = opens(c.w, t, c.w.now, instant(wall(addDays(c.today, 14), '23:59'), c.w.zone)); return o ? P.opens(moment(c, { day: wallAt(o[0], c.w.zone).slice(0, 10), start: wallAt(o[0], c.w.zone) })) : P.shut; };
    return {
      line: first ? P.doNow(first.name, `${inWords(first.minutes!)} ${first.minutes === 1 ? 'minute' : 'minutes'}`, first.due?.day === c.today, a) : unknown ? P.doUnknown(unknown, a) : P.doNothing(a), can: can.map(row),
      shut: shut.slice(0, 3).map((t) => ({ id: t.id, name: t.name, go: { to: 'task' as const, id: t.id }, tone: 'unknown' as const, note: opening(t) })),
      left: next && Number.isFinite(left) ? P.stillLeaves(c.f.minutes(left), nameOf(c.s, next), c.f.clock(next.when.start!), !!can.length) : L.nothingAhead,
    };
  },
};
