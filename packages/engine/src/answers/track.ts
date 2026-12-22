import { addDays, bucketOf, committed, dayNo, haveOwe, history, isMoney, ledger, nextBucket, path, spending, standing, type Day, type Happening, type Thing } from '@vidura/core';
import type { Line, Row } from '../api.ts';
import type { Card, Page, TrackViews } from '../views/track.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { spoken, weekday } from '../format.ts';
import { EXAMPLES, L, to } from '../lines.ts';
import { weekOf } from './day.ts';
import { draw, sixMonths } from './drawing.ts';
import { goTo, nextDay, spent, taskRow } from './rows.ts';

const mineAlone = (t: Thing) => !t.with;
const linesOn = (c: Ctx, page: Page) => [...c.s.things()].filter((t) => t.role === 'line' && t.page === page && mineAlone(t) && t.line!.unit !== 'dose');
const under = (c: Ctx, id: string, t: Thing): boolean => t.parent === id || (!!t.parent && !!c.s.find(t.parent) && under(c, id, c.s.thing(t.parent)));
export const monthStart = (d: Day): Day => `${d.slice(0, 8)}01`;

/** Where a line stands, in words. The one place that says it, so Track, the goal and the line's own page agree. */
export function standingText(c: Ctx, t: Thing): string | undefined {
  const at = standing(c.s, t, c.today), u = t.line!.unit; if (!at) return undefined;
  if (at.is === 'balance') return t.line!.kind === 'loan' && at.v < 0 ? `${c.f.money(-at.v, u, { short: true })} left` : c.f.amount(at.v, u);
  if (at.is === 'best') return `${c.f.amount(at.v, u)} so far`;
  if (at.is === 'mean') { const step = u === 'min' ? 5 : at.v >= 1000 ? 100 : 1; return `${c.f.amount(Math.round(at.v / step) * step, u)}${u === 'min' && t.id === 'sleep' ? '' : ' a day'}`; }
  if (at.is === 'total') return isMoney(u) ? `${c.f.money(at.v, u)} in ${c.f.month(c.today)}` : at.n ? `${c.f.number(at.v)} this month` : 'none noted this month';
  return c.f.amount(at.v, u);
}

export function lineCard(c: Ctx, t: Thing): Card | undefined {
  if (t.line!.unit === 'cycle') return cycleCard(c, t);
  if (t.line!.unit === 'count' && t.line!.shape === 'sum') return countCard(c, t);
  const at = standing(c.s, t, c.today), value = standingText(c, t); if (!at || !value) return undefined;
  const base: Card = { id: t.id, name: t.name, value, go: { to: 'line', id: t.id } }, held = at.is === 'balance';
  if (held) { const monthly = [...c.s.things()].find((r) => r.role === 'rhythm' && r.state !== 'dropped' && r.rule?.freq === 'month' && r.does?.some((e) => e.thing === t.id && e.n! > 0)); if (monthly) base.note = `${c.f.money(monthly.does!.find((e) => e.thing === t.id)!.n!, t.line!.unit)} a month`; }
  if (!held && at.n < 3) return { ...base, tooFew: L.tooFew(at.n) };
  const drawing = held && at.n < 2 && !t.target ? undefined : draw(c, t, sixMonths(c.today));
  return { ...base, ...(drawing ? { drawing } : {}) };
}
/** Something counted when it is mentioned. A month with nothing noted says so; it is never drawn as a zero. */
function countCard(c: Ctx, t: Thing): Card | undefined {
  const all = c.s.touching(t.id).filter((h) => h.state === 'done').sort((a, b) => (a.when.start ?? a.when.day).localeCompare(b.when.start ?? b.when.day)), last = all.at(-1); if (!last) return undefined;
  const months = history(c.s, t, 'month', all[0].when.day > addDays(c.today, -80) ? all[0].when.day : addDays(monthStart(c.today), -35), c.today).slice(-3), most = Math.max(...months.map((m) => m.v ?? 0));
  return { id: t.id, name: t.name, value: standingText(c, t)!, go: { to: 'line', id: t.id },
    note: `Last one: ${spoken(c.f, last.when.day, c.today)}${last.when.minutes ? `, about ${c.f.minutes(last.when.minutes)}` : ''}.`,
    bars: months.map((m) => ({ label: c.f.month(m.day, { long: true }), share: m.v === null ? 0 : m.v / most, text: m.v === null ? 'none noted' : String(m.v) })) };
}
/** An answer that was kept as a card, worked out again now. It counts by the same rules as the line itself. */
function pinnedCard(c: Ctx, t: Thing): Card | undefined {
  const a = t.ask!, line = c.s.find(a.thing); if (!line?.line) return undefined; const go = line.id === 'spending' || line.line.kind === 'spend' ? { to: 'entries' as const, ...(line.id === 'spending' ? {} : { line: line.id }) } : { to: 'line' as const, id: line.id };
  if (a.of === 'level') return { id: t.id, name: t.name, value: standingText(c, line) ?? L.noneYet, go };
  const now = history(c.s, line, a.per, bucketOf(c.today, a.per), c.today)[0]?.v ?? null, during = a.per === 'month' ? `in ${c.f.month(c.today)}` : a.per === 'week' ? 'this week' : 'today';
  return { id: t.id, name: t.name, value: now === null ? L.noneNoted(during) : `${c.f.amount(now, line.line.unit)} ${during}`, go };
}
export const pinned = (c: Ctx, page: Page): Card[] => [...c.s.things()].filter((t) => t.role === 'card' && t.page === page && t.ask && t.state !== 'dropped').sort((a, b) => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1)).map((t) => pinnedCard(c, t)).filter((x) => !!x);
/** Expected days are drawn only as "your usual", and only when the past ones were regular (the lead's ruling on R7). */
function cycleCard(c: Ctx, t: Thing): Card | undefined { const x = cycleAt(c, t); return x && { id: t.id, name: t.name, value: x.day, go: { to: 'line', id: t.id }, ...(x.usual ? { note: x.usual } : {}) }; }
export const cycleText = (c: Ctx, t: Thing): string | undefined => { const x = cycleAt(c, t); return x && `${x.day}${x.usual ? `, ${x.usual}` : ''}.`; };
function cycleAt(c: Ctx, t: Thing): { day: string; usual?: string } | undefined {
  const starts = c.s.touching(t.id).filter((h) => h.state === 'done').map((h) => h.when.day).sort(), last = starts.at(-1); if (!last) return undefined;
  const gaps = starts.slice(1).map((d, i) => dayNo(d) - dayNo(starts[i])), usual = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
  const regular = gaps.length >= 3 && gaps.every((g) => Math.abs(g - usual) <= 3), next = regular ? addDays(last, usual) : '';
  return { day: `day ${dayNo(c.today) - dayNo(last) + 1}`, ...(next > c.today ? { usual: `your usual: near ${c.f.day(next, { from: c.today })}` } : {}) };
}

/** Goals: each with the lines that serve it. */
export const goalsWithLines = (c: Ctx) => [...c.s.things()].filter((t) => t.role === 'goal' && t.state !== 'dropped' && mineAlone(t)).sort((a, b) => ((a.made ?? '9') + a.id < (b.made ?? '9') + b.id ? -1 : 1))
  .map((g) => ({ g, lines: [...c.s.things()].filter((t) => t.role === 'line' && mineAlone(t) && under(c, g.id, t)) })).filter((x) => x.lines.length);
/** On course, and which has the least room; or the one that is behind, and by how much. */
export function courseLine(c: Ctx, lines: Thing[], alone = false): Line | undefined {
  const on = lines.flatMap((t) => { const p = path(c.s, t, c.today), at = standing(c.s, t, c.today); return p && at && (at.is === 'balance' || at.n >= 3) ? [{ t, p }] : []; }).sort((a, b) => a.p.room - b.p.room);
  if (!on.length) return undefined;
  const late = on.find((x) => x.p.short > 0); if (late) return L.behind(late.t.name, c.f.amount(late.p.short, late.t.line!.unit));
  return L.onCourse(on.length, alone ? undefined : on[0].t.name, to(c.address));
}

/** December beside other months up to the same day of the month: a part of a month is never set against a whole one. */
export function monthLine(c: Ctx): Line | undefined {
  const start = monthStart(c.today), now = spending(c.s, start, c.today); if (now.total === null) return undefined;
  const same: ReturnType<typeof spending>[] = []; let m = start;
  for (let i = 0; i < 6; i++) { m = monthStart(addDays(m, -1)); const end = addDays(m, +c.today.slice(8) - 1), x = spending(c.s, m, end < nextBucket(m, 'month') ? end : addDays(nextBucket(m, 'month'), -1)); if (x.total !== null) same.push(x); }
  if (same.length < 2) { const entries = now.by.flatMap((k) => c.s.touching(k.t.id).filter((h) => h.state === 'done' && h.when.day >= start)); if (same.length || entries.length !== 1) return undefined;
    const e = spent(entries[0])!; return L.firstMoney(`${c.f.money(e.n, e.unit)}, ${c.s.thing(e.into).name.toLowerCase()}, ${spoken(c.f, entries[0].when.day, c.today)}`); }
  const mean = (f: (x: (typeof same)[number]) => number) => same.reduce((n, x) => n + f(x), 0) / same.length, usual = mean((x) => x.total!), by = now.total - usual;
  if (Math.abs(by) < usual * 0.1) return undefined;
  const why = now.by.map((k) => ({ name: k.t.name, d: k.v - mean((x) => x.by.find((q) => q.t.id === k.t.id)?.v ?? 0) })).sort((a, b) => (b.d - a.d) * Math.sign(by))[0];
  return L.overUsual(c.f.month(c.today, { long: true }), c.f.money(Math.round(Math.abs(by)), now.unit, { paise: false }), by > 0, why && why.d / by >= 0.75 ? why.name : undefined, to(c.address));
}
/** Where a month went, largest first. One function, so that the money page, the fund and the entries show the same bars. */
export function whereItWent(c: Ctx, from: Day, until: Day): NonNullable<Card['bars']> {
  const { by } = spending(c.s, from, until), most = Math.max(...by.map((k) => k.v), 1);
  return by.map((k) => ({ label: k.t.name, share: Math.max(0, k.v / most), text: c.f.money(k.v, k.t.line!.unit) }));
}
export const spendingText = (c: Ctx): string | undefined => { const { total, unit } = spending(c.s, monthStart(c.today), c.today); return total === null ? undefined : `${c.f.money(total, unit)} in ${c.f.month(c.today)}`; };

/** What is already committed to leave or arrive, soonest first. Nothing is forecast. */
export function comingMoney(c: Ctx, days = 45): Row[] {
  const accounts = [...c.s.things()].filter((t) => t.line?.kind === 'account' && mineAlone(t));
  return accounts.flatMap((a) => committed(c.s, a.id, c.today, addDays(c.today, days)).filter((x) => x.n < 0).map((x, i) => ({ id: `${a.id}:${x.day}:${i}`, name: x.name, right: c.f.money(-x.n, a.line!.unit), note: c.f.day(x.day, { from: c.today }), tone: 'plan' as const, day: x.day })))
    .sort((x, y) => (x.day < y.day ? -1 : 1)).map(({ day: _, ...row }) => row);
}

/** Medicines for today, from their rhythms. "Not marked" is never "not taken". */
export function medicinesToday(c: Ctx): Row[] {
  return c.s.between(c.today, c.today).filter((h) => c.s.find(c.s.find(h.thing)?.serves)?.line?.unit === 'dose').map((h) => medicineRow(c, h));
}
export function medicineRow(c: Ctx, h: Happening): Row {
  const name = c.s.thing(c.s.thing(h.thing!).serves!).name, from = c.s.find(h.thing)?.rule?.at ?? h.when.start?.slice(11), base = { id: h.id, name, ...(from ? { time: { from } } : {}) };
  if (h.state === 'done') return { ...base, tone: 'done', tick: 'done', right: h.when.start ? `taken ${c.f.clock(h.when.start)}` : 'taken' };
  if (h.state === 'skipped') return { ...base, tone: 'done', right: 'left out' };
  const due = !h.when.start || h.when.start <= c.now;
  return { ...base, tick: 'open', tone: due ? 'attention' : 'plan', ...(due ? { right: 'not marked' } : {}) };
}

function bodyLine(c: Ctx, lines: Thing[]): Line | undefined {
  const counted = lines.find((t) => t.line!.shape === 'sum' && t.line!.unit === 'count' && standing(c.s, t, c.today)?.n);
  if (counted) { const n = standing(c.s, counted, c.today)!.v, name = counted.name.toLowerCase(); return L.countThisMonth(n, name, name.endsWith('s') ? name : `${name}s`); }
  const w = lines.find((t) => t.line!.shape === 'level' && t.line!.unit !== 'cycle' && (standing(c.s, t, c.today)?.n ?? 0) >= 3); if (!w) return undefined;
  const ps = history(c.s, w, 'day', addDays(c.today, -75), c.today).filter((p) => p.v !== null), first = ps[0], last = ps.at(-1)!;
  if (!first || first.day.slice(0, 7) === last.day.slice(0, 7)) return undefined;
  return L.bodyThen(c.f.amount(last.v!, w.line!.unit), dayNo(c.today) - dayNo(last.day) < 7 ? weekday(last.day) : c.f.day(last.day, { from: c.today }), c.f.amount(first.v!, w.line!.unit).replace(/ .*/, ''), c.f.month(first.day, { long: true }));
}
/** Appointments and checks: health tasks, and health things that repeat rarely. */
export function comingBody(c: Ctx): Row[] {
  const tasks = [...c.s.things()].filter((t) => t.role === 'task' && t.page === 'body' && t.state !== 'done' && t.state !== 'dropped').map((t) => ({ key: nextDay(c, t)?.when.day ?? '9', row: { ...taskRow(c, t), ...(nextDay(c, t) ? {} : { right: 'no day yet' }) } }));
  const checks = [...c.s.things()].filter((t) => t.role === 'rhythm' && t.page === 'body').flatMap((t) => { const h = c.s.between(c.today, addDays(c.today, 400)).find((x) => x.thing === t.id && x.state === 'planned'); return h ? [{ key: h.when.day, row: { id: h.id, name: t.name, right: `due in ${c.f.month(h.when.day, { long: true })}`, tone: 'plan' as const } }] : []; });
  return [...tasks, ...checks].sort((a, b) => (a.key + a.row.id < b.key + b.row.id ? -1 : 1)).map((x) => x.row);
}

/** Where a week went: every minute once, and what nobody saw as its own part. The hours shown add up to the hours of the week. */
export function weekTime(c: Ctx, from: Day, until: Day): { hours: number; bars: NonNullable<Card['bars']>; work: NonNullable<Card['bars']>; seen: boolean } {
  const kinds = [...c.s.things()].filter((t) => t.role === 'line' && t.line!.kind === 'time' && !t.parent && !t.serves).sort((a, b) => (a.id === 'worktime' ? -1 : b.id === 'worktime' ? 1 : a.id < b.id ? -1 : 1)), top = [...(c.s.find('sleep') ? [c.s.thing('sleep')] : []), ...kinds];
  const all = ledger(c.s, from, until, c.w.zone, (h) => top.find((t) => h.effects.some((e) => e.thing === t.id && e.kind === 'reads'))?.id, top.map((t) => t.id));
  const parts = [...top.map((t) => ({ label: t.name, n: all[t.id] })).filter((x) => x.n), { label: 'Not seen', n: all.unseen }];
  const shown = wholeHours(parts.map((p) => p.n)), most = Math.max(...parts.map((p) => p.n), 1);
  const inside = [...c.s.things()].filter((t) => t.role === 'line' && t.line!.unit === 'min' && !kinds.includes(t) && t.id !== 'sleep' && !t.serves), sub = new Map<Thing, number>();
  for (const h of c.s.between(from, until)) if (h.state === 'done' && h.effects.some((e) => e.thing === 'worktime')) for (const e of h.effects) { const t = inside.find((x) => x.id === e.thing); if (t && e.unit === 'min') sub.set(t, (sub.get(t) ?? 0) + e.n!); }
  const w = [...sub].sort((a, b) => b[1] - a[1] || (a[0].id < b[0].id ? -1 : 1)), wh = wholeHours(w.map((x) => x[1]));
  return { hours: all.total / 60, seen: parts.length > 1, bars: parts.map((p, i) => ({ label: p.label, share: p.n / most, text: hoursText(c, shown[i], p.n) })), work: w.map(([t, n], i) => ({ label: t.name, share: n / Math.max(...w.map((x) => x[1])), text: hoursText(c, wh[i], n) })) };
}
/** Something shorter than an hour was still seen, so it is given in minutes and never as 0h. */
const hoursText = (c: Ctx, hours: number, minutes: number): string => (hours ? `${hours}h` : c.f.minutes(minutes));
/** Hours that add up: round down, then give the hours left over to the largest remainders. */
export function wholeHours(minutes: number[]): number[] {
  const total = Math.round(minutes.reduce((a, b) => a + b, 0) / 60), out = minutes.map((m) => Math.floor(m / 60)); let left = total - out.reduce((a, b) => a + b, 0);
  for (const { i } of minutes.map((m, i) => ({ i, r: m % 60 })).sort((a, b) => b.r - a.r || a.i - b.i)) { if (left <= 0) break; if (minutes[i] % 60) { out[i]++; left--; } }
  return out;
}

type Track = TrackViews['track']['out'];
export const trackViews: Pick<Impl<TrackViews>, 'track'> = {
  track(c, { page }) { const t = trackPage(c, page), mine = pinned(c, page); return mine.length ? { ...t, groups: [...t.groups, { name: L.keptCards, cards: mine }], examples: [] } : t; },
};
function trackPage(c: Ctx, page: Page): Track {
  const cards = (ts: Thing[]) => ts.map((t) => lineCard(c, t)).filter((x): x is Card => !!x), empty = { groups: [], rows: [], coming: [], examples: EXAMPLES[page] };
  if (page === 'goals') {
    const groups = goalsWithLines(c).map(({ g, lines }) => ({ name: g.name, go: goTo(c, g)!, cards: cards(lines) })).filter((g) => g.cards.length);
    const line = groups.length ? courseLine(c, goalsWithLines(c).flatMap((x) => x.lines)) : L.noLines;
    return { ...empty, groups, ...(line ? { line } : {}), examples: groups.length ? [] : EXAMPLES.goals };
  }
  if (page === 'money') {
    const text = spendingText(c), bars = whereItWent(c, monthStart(c.today), c.today), have = haveOwe(c.s), line = monthLine(c);
    const lines = cards(linesOn(c, 'money').filter((t) => t.id !== 'spending' && !goalsWithLines(c).some((g) => g.lines.includes(t)))), all: Card[] = [...(text ? [{ id: 'spending', name: 'Spending', value: text, bars, go: { to: 'entries' as const } }] : []), ...lines];
    const rows: Row[] = [...(text ? [{ id: 'entries', name: 'Every entry', go: { to: 'entries' as const } }] : []), ...(have.have.length || have.owe.length ? [{ id: 'have', name: 'Have and owe', go: { to: 'haveOwe' as const } }] : [])];
    return { ...empty, ...(line ? { line } : {}), groups: all.length ? [{ cards: all }] : [], rows, coming: comingMoney(c), examples: all.length ? [] : EXAMPLES.money };
  }
  if (page === 'body') {
    const lines = linesOn(c, 'body'), all = cards(lines), line = bodyLine(c, lines), kept = [...c.s.things()].filter((t) => t.page === 'body' && (t.role === 'known' || t.role === 'file' || t.line?.unit === 'dose') && t.state !== 'dropped');
    const note = [...kept.filter((t) => t.role === 'known').map((t) => t.name.split(',')[0]), ...(kept.some((t) => t.line) ? ['medicines'] : []), ...(kept.some((t) => t.role === 'file') ? ['papers'] : [])].join(', ');
    return { ...empty, ...(line ? { line } : {}), groups: all.length ? [{ cards: all }] : [], rows: [...medicinesToday(c), ...(kept.length ? [{ id: 'health', name: 'Health record', note, go: { to: 'health' as const } }] : [])], coming: comingBody(c), examples: all.length || kept.length ? [] : EXAMPLES.body };
  }
  const [mon] = weekOf(c.today), last = weekTime(c, addDays(mon, -7), addDays(mon, -1)), week = last.seen ? last : weekTime(c, mon, c.today), name = last.seen ? 'Last week' : 'This week so far';
  const lines = cards([...c.s.things()].filter((t) => t.role === 'line' && t.page === 'time' && mineAlone(t) && (t.target || t.id === 'screen')));
  const [a, b] = week.work, pair = a && b ? (a.share - b.share < 0.05 && a.text === b.text ? L.matched(...pairOf('Deep work', a, b), a.text, to(c.address)) : L.tookMore(a.label, a.text, b.label.toLowerCase(), b.text)) : undefined;
  const seen: Card[] = week.seen ? [{ id: 'week', name, value: c.f.count(week.hours, 'hour', 'hours'), bars: week.bars, go: { to: 'track', page: 'time' } }, ...(week.work.length ? [{ id: 'workhours', name: 'Work hours', value: `${week.bars.find((x) => x.label === c.s.thing('worktime').name)?.text ?? ''}`, bars: week.work, go: { to: 'track' as const, page: 'time' as const } }] : [])] : [];
  return { ...empty, ...(pair && last.seen ? { line: pair } : {}), groups: [...(seen.length ? [{ cards: seen }] : []), ...(lines.length ? [{ cards: lines }] : [])], examples: seen.length || lines.length ? [] : EXAMPLES.time };
}
/** The one she steers comes first in the sentence. */
const pairOf = (first: string, a: { label: string }, b: { label: string }): [string, string] => a.label === first ? [a.label, b.label.toLowerCase()] : [b.label, a.label.toLowerCase()];
