import { addDays, bucketOf, committed, type Day, dayNo, type Happening, history, isDose, nextBucket, path, spending, spendKinds, standing, type Thing, goesBy, upwards, isMemory } from '@vidura/core';
import type { Line, Row } from '../api.ts';
import type { Card, Page, Past, TrackViews } from '../views/track.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { inWords, spoken, upper } from '../format.ts';
import { P } from '../further-lines.ts';
import { M } from '../money-lines.ts';
import { L, to } from '../lines.ts';
import { clearsIn, type Dated, daysRead, draw, frame, held, long, oldBalance, scaleOf, shortDate, sixMonths, type Stretch, thirtyDays } from './drawing.ts';
import { lastEntries } from './line.ts';
import { labPages } from './lab-here.ts';
import { isLabLine } from './lab-records.ts';
import { standingText } from './standing.ts';
import { paperSpan, pastSpan } from '../past.ts';
import { reads } from './reads.ts';
import { ends, goTo, medicineRow, nextDay, spent, taskRow } from './rows.ts';

const mineAlone = (t: Thing) => !t.with;
const linesOn = (c: Ctx, page: Page) => c.s.things('line').filter((t) => t.page === page && mineAlone(t) && t.line!.unit !== 'dose' && !isLabLine(t));
const under = (c: Ctx, id: string, t: Thing): boolean => [...upwards(c.s, t)].some((q) => q.parent === id);
export const monthStart = (d: Day): Day => `${d.slice(0, 8)}01`;

/** What a line is called. What somebody owes goes both ways, so its name follows its figure. */
export const lineName = (c: Ctx, t: Thing): string => { const who = t.line?.kind === 'loan' && t.about ? c.s.find(t.about)?.name : undefined; return who ? (standing(c.s, t, c.today)?.v ?? 0) < 0 ? L.iOwe(who) : L.owesMe(who) : t.name; };

export function lineCard(c: Ctx, t: Thing, over = sixMonths(c.today)): Card | undefined {
  if (t.line!.unit === 'cycle') return cycleCard(c, t, over);
  if (t.line!.unit === 'count' && t.line!.shape === 'sum') return countCard(c, t);
  const at = standing(c.s, t, c.today), value = standingText(c, t); if (!at || !value) return t.line!.kind === 'fund' ? { id: t.id, name: t.name, value: P.notSaid, note: P.howMuchThere, ...(t.target ? { aim: P.byDay(c.f.amount(t.target.value, t.line!.unit, { decimals: t.decimals }), long(c, t.target.by)) } : t.wanted !== undefined ? { aim: P.noDayYet(c.f.amount(t.wanted, t.line!.unit, { decimals: t.decimals })) } : {}), drawing: frame(c, t), empty: true, go: { to: 'line', id: t.id } } : undefined;   // a fund is there before anybody says what it holds
  const base: Card = { id: t.id, name: lineName(c, t), value, go: { to: 'line', id: t.id } }, holds = at.is === 'balance', u = t.line!.unit, monthly = holds ? monthlyInto(c, t) : undefined;
  const old = t.id.startsWith('place:') ? M.sentThere : oldBalance(c, t), note = [monthly ? `${c.f.money(monthly, u)} a month` : '', old].filter(Boolean).join(', '); if (note) base.note = note;
  if (t.target) { base.aim = P.byDay(`${c.f.amount(t.target.value, u, { decimals: t.decimals })}${at.is === 'mean' ? ' a day' : ''}`, long(c, t.target.by)); if (holds) base.of = P.ofAll(c.f.amount(t.target.value, u, { decimals: t.decimals })); }
  else if (t.wanted !== undefined) { const all = c.f.amount(t.wanted, u, { decimals: t.decimals }); base.aim = P.noDayYet(all); if (holds) base.of = P.ofAll(all); }
  // One reading is a dot, and its day stands beside it.
  if (!holds && at.n === 1) { const day = c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day <= c.today).map((h) => h.when.day).sort().at(-1); if (day) base.note = c.f.day(day, { from: c.today }); }
  const clears = t.line!.kind === 'loan' ? clearsIn(c, t, at.v) : undefined;
  const drawing = draw(c, t, over, { ...(young(c, t) ? { per: 'day' as const } : {}), marks: holds ? dueOn(c, t, over.to) : [], ...(clears ? { ends: ['clears', `${c.f.month(clears)} ${clears.slice(0, 4)}`] } : {}) });
  // What lies in an account and never moved is a figure and not a line.
  return { ...base, ...(drawing && (t.line!.kind !== 'account' || t.target || drawing.path || drawing.marks.length || new Set(drawing.lived.flat().map((p) => p.y)).size > 1) ? { drawing } : {}) };
}
/** In its first three weeks a line is drawn by the day. By the week it would be a dot. */
export const young = (c: Ctx, t: Thing): boolean => !held(t) && (daysRead(c, t)[0] ?? '') > addDays(c.today, -21);
/** What goes into a fund, or off a loan, each month by itself. */
const monthlyInto = (c: Ctx, t: Thing): number | undefined => c.s.things('rhythm').find((r) => r.state !== 'dropped' && r.rule?.freq === 'month' && !r.rule.every && r.does?.some((e) => e.thing === t.id && e.n! > 0))?.does?.find((e) => e.thing === t.id)?.n;
/** Payments that already have a day, as dated marks on the line they land on. */
const dueOn = (c: Ctx, t: Thing, to: Day): Dated[] => committed(c.s, t.id, c.today, to).filter((x) => x.n > 0 && x.day < to).map((x) => { const n = c.f.money(x.n, t.line!.unit), when = shortDate(c, x.day); return { day: x.day, ahead: true as const, when, name: n, text: `${when} · ${x.name}, ${n}` }; });
/** What is already to be paid, each by the kind it is of. */
const dueSpend = (c: Ctx, to: Day): Dated[] => spendKinds(c.s).filter((k) => !k.with).flatMap((k) => dueOn(c, k, to).map((m) => ({ ...m, name: k.name }))).sort((a, b) => (a.day + a.text < b.day + b.text ? -1 : 1));
/** All spending as one line: each point is the seven days up to it, so that a week that has only begun is never set beside a whole one. */
function spendingDrawing(c: Ctx): Card['drawing'] {
  const over = sixMonths(c.today), t = c.s.find('spending') ?? c.s.things('line').find((x) => x.line!.kind === 'spend'); if (!t) return undefined;
  const points = []; for (let d = c.today; d >= over.from; d = addDays(d, -7)) points.unshift({ day: d, v: spending(c.s, addDays(d, -6), d).total, seen: 1 });
  const d = draw(c, t, over, { points, unit: spending(c.s, c.today, c.today).unit, marks: dueSpend(c, over.to) }); if (!d) return undefined;
  const last = d.lived.at(-1)!.at(-1)!; return { ...d, said: [P.eachWeek(last.value), ...(d.gaps ?? []).map((g) => g.said)].join(' ') };
}
/** What goes into the one fund each month: the figure above the line and the line itself are both that, and what the fund holds stands under it. A month in which nothing went in has no point. */
function putAway(c: Ctx, t: Thing, k: Card): Card {
  const over = sixMonths(c.today), u = t.line!.unit, by = new Map<Day, { day: Day; v: number }>();
  for (const h of c.s.touching(t.id)) if (h.state === 'done' && h.when.day >= over.from && h.when.day <= c.today) for (const e of h.effects) if (e.thing === t.id && e.kind === 'moves' && e.n! > 0) { const m = monthStart(h.when.day), x = by.get(m); by.set(m, { day: x && x.day > h.when.day ? x.day : h.when.day, v: (x?.v ?? 0) + e.n! }); }
  const { drawing: _, ...rest } = k, last = [...by.keys()].sort().at(-1), usual = monthlyInto(c, t)!, points = [];
  for (let m = [...by.keys()].sort()[0]; m && m <= last!; m = nextBucket(m, 'month')) points.push({ day: by.get(m)?.day ?? m, v: by.get(m)?.v ?? null, seen: 1 });
  if (last === monthStart(c.today) && points.at(-1)!.day < c.today) points.push({ ...points.at(-1)!, day: c.today });
  const same = !last || by.get(last)!.v === usual, value = same ? M.aMonth(c.f.money(usual, u)) : M.inMonth(c.f.money(by.get(last)!.v, u), c.f.month(last)), d = points.length ? draw(c, t, over, { points, span: 1, marks: dueOn(c, t, over.to) }) : undefined;
  return { ...rest, name: M.putAway, value, note: [k.value, oldBalance(c, t)].filter(Boolean).join(', '), ...(d ? { drawing: { ...d, said: `${value}. ${d.said}` } } : {}) };
}
/** Something counted when it is mentioned. A month with nothing noted says so; it is never drawn as a zero. */
function countCard(c: Ctx, t: Thing): Card | undefined {
  const all = c.s.touching(t.id).filter((h) => h.state === 'done').sort((a, b) => (a.when.start ?? a.when.day).localeCompare(b.when.start ?? b.when.day)), last = all.at(-1); if (!last) return undefined;
  const months = history(c.s, t, 'month', all[0].when.day > addDays(c.today, -80) ? all[0].when.day : addDays(monthStart(c.today), -35), c.today).slice(-3), most = Math.max(...months.map((m) => m.v ?? 0));
  return { id: t.id, name: t.name, value: standingText(c, t)!, go: { to: 'line', id: t.id },
    note: P.lastOne(last.when.day === c.today ? 'today' : c.f.day(last.when.day, { long: true, from: c.today }), last.when.minutes ? roughly(c, last.when.minutes) : ''), ...twelveWeeks(c, all),
    bars: months.map((m) => ({ label: c.f.month(m.day, { long: true }), share: m.v === null ? 0 : m.v / most, text: m.v === null ? 'none noted' : String(m.v) })) };
}
const roughly = (c: Ctx, n: number): string => (n % 60 === 0 && n <= 720 ? `${inWords(n / 60)} ${n === 60 ? 'hour' : 'hours'}` : c.f.minutes(n));
/** Twelve weeks, one square each, and the months under them. A week before the first one was ever noted is not a week with none. */
function twelveWeeks(c: Ctx, all: Happening[]): Pick<Card, 'weeks' | 'months'> {
  const now = bucketOf(c.today, 'week'), first = bucketOf(all[0].when.day, 'week'), noted = new Set(all.map((h) => bucketOf(h.when.day, 'week'))), weeks: Day[] = []; for (let i = 11; i >= 0; i--) weeks.push(addDays(now, -7 * i));
  return { weeks: weeks.map((w) => { const is = w < first ? 'before' as const : noted.has(w) ? 'noted' as const : 'none' as const; return { is, text: P.weekIs(c.f.day(w, { from: c.today }), { before: P.notCounting, noted: P.noted, none: P.noneThen }[is]) }; }), months: [...new Set([addDays(weeks[0], 6), weeks[6], c.today].map((d) => c.f.month(d, { long: true })))] };
}
/** An answer that was kept as a card, worked out again now. It counts by the same rules as the line itself. */
function pinnedCard(c: Ctx, t: Thing): Card | undefined {
  const a = t.ask!, line = c.s.find(a.thing); if (!line?.line) return undefined; const go = goesBy(line.id, 'spending') || line.line.kind === 'spend' ? { to: 'entries' as const, ...(goesBy(line.id, 'spending') ? {} : { line: line.id }) } : { to: 'line' as const, id: line.id };
  if (a.of === 'level') return { id: t.id, name: t.name, value: standingText(c, line) ?? P.noneYet, ...(oldBalance(c, line) ? { note: oldBalance(c, line)! } : {}), go };
  const now = history(c.s, line, a.per, bucketOf(c.today, a.per), c.today)[0]?.v ?? null, during = a.per === 'month' ? `in ${c.f.month(c.today)}` : a.per === 'week' ? 'this week' : 'today';
  return { id: t.id, name: t.name, value: now === null ? P.noneNoted(during) : `${c.f.amount(now, line.line.unit, { decimals: line.decimals })} ${during}`, go };
}
export const pinned = (c: Ctx, page: Page): Card[] => c.s.things('card').filter((t) => t.page === page && t.ask && t.state !== 'dropped').sort((a, b) => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1)).map((t) => pinnedCard(c, t)).filter((x) => !!x);
/** Expected days are drawn only as "your usual", and only when the past ones were regular (the lead's ruling on R7). */
function cycleCard(c: Ctx, t: Thing, over: Stretch): Card | undefined { const x = cycleAt(c, t); return x && { id: t.id, name: t.name, value: x.day, go: { to: 'line', id: t.id }, ...(x.usual ? { note: x.usual } : {}), drawing: cycleDrawing(c, x, over) }; }
/** Past first days are blocks. The ones ahead are outlines, and there are none unless the past ones were regular. */
export function cycleDrawing(c: Ctx, x: NonNullable<ReturnType<typeof cycleAt>>, over: Stretch = sixMonths(c.today)): NonNullable<Card['drawing']> {
  const at = (d: Day) => (dayNo(d) - dayNo(over.from)) / (dayNo(over.to) - dayNo(over.from)), months = scaleOf(c, over, at);
  const past = x.starts.filter((d) => d >= over.from).map((d) => ({ x: at(d), text: P.dayOneOn(c.f.day(d, { from: c.today })) })), ahead = x.next ? [x.next, addDays(x.next, x.every)].filter((d) => d < over.to).map((d) => ({ x: at(d), text: P.usualOn(shortDate(c, d)), ahead: true as const })) : [];
  return { lived: [], now: at(c.today), months, marks: [], blocks: [...past, ...ahead], ...(x.next ? { ends: [P.usualDay(shortDate(c, x.next))] } : {}), said: [...past, ...ahead].map((b) => `${b.text}.`).join(' ') };
}
export const cycleText = (c: Ctx, t: Thing): string | undefined => { const x = cycleAt(c, t); return x && `${x.day}${x.usual ? `, ${x.usual}` : ''}.`; };
export function cycleAt(c: Ctx, t: Thing): { day: string; usual?: string; starts: Day[]; next?: Day; every: number } | undefined {
  const starts = c.s.touching(t.id).filter((h) => h.state === 'done').map((h) => h.when.day).sort(), last = starts.at(-1); if (!last) return undefined;
  const gaps = starts.slice(1).map((d, i) => dayNo(d) - dayNo(starts[i])), usual = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
  const regular = gaps.length >= 3 && gaps.every((g) => Math.abs(g - usual) <= 3), next = regular ? addDays(last, usual) : '';
  return { day: `day ${dayNo(c.today) - dayNo(last) + 1}`, starts, every: usual, ...(next > c.today ? { next, usual: `your usual: near ${c.f.day(next, { from: c.today })}` } : {}) };
}

/** Goals: each with the lines that serve it. */
export const goalsWithLines = (c: Ctx) => c.s.things('goal').filter((t) => t.state !== 'dropped' && mineAlone(t)).sort((a, b) => ((a.made ?? '9') + a.id < (b.made ?? '9') + b.id ? -1 : 1))
  .map((g) => ({ g, lines: c.s.things('line').filter((t) => mineAlone(t) && under(c, g.id, t)) })).filter((x) => x.lines.length);
/** On course, and which has the least room; or the one that is behind, and by how much. */
export function courseLine(c: Ctx, lines: Thing[], alone = false): Line | undefined {
  const on = lines.flatMap((t) => { const p = path(c.s, t, c.today), at = standing(c.s, t, c.today); return p && at && (at.is === 'balance' || at.n >= 3) ? [{ t, p }] : []; }).sort((a, b) => a.p.room - b.p.room);
  if (!on.length) return undefined;
  const late = on.find((x) => x.p.short > 0); if (late) return late.p.shape === 'steps' ? P.planShort(late.t.name, c.f.amount(late.p.short, late.t.line!.unit, { decimals: late.t.decimals }), long(c, late.t.target!.by)) : P.behind(late.t.name, c.f.amount(late.p.short, late.t.line!.unit, { decimals: late.t.decimals }));
  return P.onCourse(on.length, alone ? undefined : on[0].t.name, to(c.address));
}

/** December beside other months up to the same day of the month: a part of a month is never set against a whole one. */
export function monthLine(c: Ctx): Line | undefined {
  const start = monthStart(c.today), now = spending(c.s, start, c.today); if (now.total === null) return undefined;
  const same: ReturnType<typeof spending>[] = []; let m = start;
  for (let i = 0; i < 6; i++) { m = monthStart(addDays(m, -1)); const end = addDays(m, +c.today.slice(8) - 1), x = spending(c.s, m, end < nextBucket(m, 'month') ? end : addDays(nextBucket(m, 'month'), -1)); if (x.total !== null) same.push(x); }
  if (same.length < 2) { const entries = now.by.flatMap((k) => c.s.touching(k.t.id).filter((h) => h.state === 'done' && h.when.day >= start)); if (same.length || entries.length !== 1) return undefined;
    const e = spent(entries[0])!; return M.firstMoney([c.f.money(e.n, e.unit), c.s.find(e.into)?.name.toLowerCase(), spoken(c.f, entries[0].when.day, c.today)].filter(Boolean).join(', ')); }
  const mean = (f: (x: (typeof same)[number]) => number) => same.reduce((n, x) => n + f(x), 0) / same.length, usual = mean((x) => x.total!), by = now.total - usual;
  if (Math.abs(by) < usual * 0.1) return undefined;
  const why = now.by.map((k) => ({ name: k.t.name, d: k.v - mean((x) => x.by.find((q) => q.t.id === k.t.id)?.v ?? 0) })).sort((a, b) => (b.d - a.d) * Math.sign(by))[0];
  return M.overUsual(c.f.month(c.today, { long: true }), c.f.money(Math.round(Math.abs(by)), now.unit, { paise: false }), by > 0, why && why.d / by >= 0.75 ? why.name : undefined, to(c.address));
}
/** Where a month went, largest first. One function, so that the money page, the fund and the entries show the same bars. */
export function whereItWent(c: Ctx, from: Day, until: Day): NonNullable<Card['bars']> {
  const { by } = spending(c.s, from, until), most = Math.max(...by.map((k) => k.v), 1);
  return by.map((k) => ({ label: k.t.name, share: Math.max(0, k.v / most), text: c.f.money(k.v, k.t.line!.unit) }));
}
export const spendingText = (c: Ctx): string | undefined => { const { total, unit } = spending(c.s, monthStart(c.today), c.today); return total === null ? undefined : `${c.f.money(total, unit)} in ${c.f.month(c.today)}`; };

/** Money that repeats leads to where it can be ended, and not to the line it is counted in. */
const pageOfTurn = (c: Ctx, h: Happening): Pick<Row, 'go'> => { const t = c.s.find(h.thing), go = t && ends(t) ? { to: 'task' as const, id: t.id } : t?.role === 'task' ? goTo(c, t) : undefined; return go ? { go } : {}; };
/** What is already committed to leave or arrive, soonest first. Nothing is forecast. */
export function comingMoney(c: Ctx, days = 45): Row[] {
  const accounts = c.s.things().filter((t) => t.line?.kind === 'account' && mineAlone(t));
  return accounts.flatMap((a) => committed(c.s, a.id, c.today, addDays(c.today, days)).filter((x) => x.n < 0).map((x, i) => ({ id: `${a.id}:${x.day}:${i}`, name: x.name, right: c.f.money(-x.n, a.line!.unit), note: c.f.day(x.day, { from: c.today }), tone: 'plan' as const, day: x.day, ...pageOfTurn(c, x.h) })))
    .sort((x, y) => (x.day < y.day ? -1 : 1)).map(({ day: _, ...row }) => row);
}

/** Medicines for today, from their rhythms. "Not marked" is never "not taken". */
export function medicinesToday(c: Ctx): Row[] {
  return c.s.between(c.today, c.today).filter((h) => h.act === 'do' && isDose(c.s, h)).map((h) => medicineRow(c, h));
}

function bodyLine(c: Ctx, lines: Thing[]): Line | undefined {
  const counted = lines.find((t) => t.line!.shape === 'sum' && t.line!.unit === 'count' && standing(c.s, t, c.today)?.n);
  if (counted) { const n = standing(c.s, counted, c.today)!.v, name = counted.name.toLowerCase(); return P.countThisMonth(n, name, name.endsWith('s') ? name : `${name}s`); }
  // What a person never asked to follow is not spoken of, their weight least of all.
  const asked = lines.filter((t) => t.via === 'said' && t.decimals === undefined && t.line!.unit !== 'cycle' && t.line!.shape !== 'sum' && t.line!.shape !== 'max'), from = addDays(c.today, -75), month = c.f.month(from, { long: true });
  const moved = asked.flatMap((t) => {
    const u = t.line!.unit, ps = history(c.s, t, 'day', from, c.today).filter((p) => p.v !== null), then = ps.filter((p) => c.f.month(p.day, { long: true }) === month), late = ps.filter((p) => p.day > addDays(c.today, -28)), mean = (xs: typeof ps) => xs.reduce((n, p) => n + p.v!, 0) / xs.length;
    if (ps.length < 3 || !then.length || !late.length || month === c.f.month(c.today, { long: true })) return [];
    const level = t.line!.shape === 'level', was = level ? then[0].v! : mean(then), is = level ? late.at(-1)!.v! : mean(late), time = u === 'min', by = time ? Math.round((is - was) / 5) * 5 : is - was;
    if (Math.abs(by) < (time ? 10 : was * (level ? 0.01 : 0.05))) return [];
    return [{ name: t.name, by: time ? `${inWords(Math.abs(by))} minutes` : c.f.amount(level ? Math.abs(by) : Math.round(Math.abs(by) / (was >= 1000 ? 100 : 1)) * (was >= 1000 ? 100 : 1), u), how: time ? by < 0 ? 'shorter' as const : 'longer' as const : by < 0 ? 'lower' as const : 'higher' as const }];
  });
  return moved.length ? P.bodyMoved(moved.slice(0, 2), month) : undefined;
}
/** Appointments and checks: health tasks, and health things that repeat rarely. What still needs a day comes first. `days`: only what is that near. */
export function comingBody(c: Ctx, days = 400): Row[] {
  const until = addDays(c.today, days), tasks = c.s.things('task').filter((t) => t.page === 'body' && t.state !== 'done' && t.state !== 'dropped').map((t) => ({ key: nextDay(c, t)?.when.day ?? '', row: { ...taskRow(c, t), ...(nextDay(c, t) ? {} : { right: P.noDayFor, tone: 'attention' as const }) } }));
  const checks = c.s.things('rhythm').filter((t) => t.page === 'body').flatMap((t) => { const h = c.s.between(c.today, addDays(c.today, 400)).find((x) => x.thing === t.id && x.state === 'planned'); return h ? [{ key: h.when.day, row: { id: h.id, name: t.name, right: `due in ${c.f.month(h.when.day, { long: true })}` } }] : []; });
  return [...tasks, ...checks].filter((x) => x.key <= until).sort((a, b) => (`${a.key} ${a.row.id}` < `${b.key} ${b.row.id}` ? -1 : 1)).map((x) => x.row);
}

/** The card "Medicines today", under Body alone (the owner, 1 January 2027), for somebody who has one due. A medicine with an hour is asked about today. The ones for when they are needed stand beside it, and never alone: nothing waits for them. */
function medicineCard(c: Ctx): Row[] {
  const today = medicinesToday(c); if (!today.length) return [];
  const loose = c.s.things('line').filter((t) => t.page === 'body' && mineAlone(t) && t.line!.unit === 'dose' && t.state !== 'dropped' && !c.s.things('rhythm').some((r) => r.serves === t.id && r.state !== 'dropped'));
  return [...today, ...loose.map((t) => ({ id: t.id, name: t.name, right: t.text ?? P.whenNeeded, go: { to: 'line' as const, id: t.id } }))];
}

type Track = TrackViews['track']['out'];
const PAGES: Page[] = ['goals', 'money', 'body', 'time'];
export const trackViews: Pick<Impl<TrackViews>, 'track'> = {
  track(c, { page }) {
    const all = new Map(PAGES.map((p) => { const t = trackPage(c, p), mine = pinned(c, p); return [p, mine.length ? { ...t, groups: [...t.groups, { name: M.keptCards, cards: mine }] } : t]; }));
    // The four words always stand there. Without a goal it opens on Body when a medicine is due today, and otherwise on the first page with something on it.
    const filled = PAGES.filter((p) => { const t = all.get(p)!; return t.groups.some((g) => g.cards.some((k) => !k.empty)) || (p === 'goals' && t.groups.length) || t.rows.some((r) => r.id === 'health' && r.note !== P.yetThere) || (p === 'time' && c.s.between(addDays(c.today, -7), c.today).some((h) => h.act === 'reading' && h.id.startsWith('apps:'))) || t.coming.length || (p === 'body' && t.medicines?.length) || !!t.labs; }), at = page ?? (!filled.includes('goals') && medicinesToday(c).length ? 'body' : filled[0]) ?? 'goals';
    return { ...all.get(at)!, page: at, pages: PAGES, frame: frame(c), asks: { weight: c.country === 'US' ? 'lb' : 'kg', money: signOf(c), months: monthsAhead(c) } };
  },
};
/** A lane that waits for its first figure. A tap asks for it, and steps come from the phone. Money opens the page where it will stand, and asks nothing (the owner, 31 December). */
const none = (c: Ctx, id: 'weight' | 'sleep' | 'steps' | 'spending' | 'savings', name: string, page: Page): Card => ({ id: `none:${id}`, name, value: P.yet, empty: true, drawing: frame(c), go: id === 'steps' ? { to: 'reads' } : id === 'spending' ? { to: 'entries', line: 'spending' } : id === 'savings' ? { to: 'haveOwe' } : { to: 'track', page, add: id } });
const monthsAhead = (c: Ctx): string[] => { const all: string[] = []; for (let m = nextBucket(monthStart(c.today), 'month'); all.length < 18; m = nextBucket(m, 'month')) all.push(`${c.f.month(m, { long: true })} ${m.slice(0, 4)}`); return all; };
/** The sign of the money that this person counts in. */
const signOf = (c: Ctx): string => c.f.money(100, c.unit ?? spending(c.s, c.today, c.today).unit).replace(/[\d.,\s\u00a0]/g, '');
/** On Body a figure that is read comes before an average, and an average before a count. */
const ORDER = (t: Thing): number => (t.line!.unit === 'cycle' ? 4 : t.line!.shape === 'sum' ? 0 : t.line!.shape === 'level' ? 1 : t.line!.unit === 'min' ? 2 : 3);
/** Thirty days that a phone has just brought are drawn over thirty days, until anything on Body is older than that. */
const bodyOver = (c: Ctx): Stretch => { const old = addDays(c.today, -31); return (pastSpan(c) || asksPhone(c)) && !linesOn(c, 'body').some((t) => (daysRead(c, t)[0] ?? c.today) < old) ? thirtyDays(c.today) : sixMonths(c.today); };
/** Goals that have only just begun, and none of them with a day it is to be reached by or money that is on its way: thirty days. Over six months two mornings on the scales are one tick (the owner, 31 December). All lanes share one scale. */
const goalsOver = (c: Ctx): Stretch => { const all = [...goalsWithLines(c).flatMap((g) => g.lines), ...c.s.things('line').filter((t) => t.target && t.state !== 'dropped' && mineAlone(t) && !isLabLine(t))]; return all.length && all.every((t) => !t.target && !held(t) && t.line!.unit !== 'cycle' && young(c, t)) ? thirtyDays(c.today) : sixMonths(c.today); };
/** The question whether the phone's last thirty days are to be brought in, once, and nothing once they are here: where they came from, and the way out, stand under "What Vidura reads". */
function bodyPast(c: Ctx): { past?: Past } {
  if (pastSpan(c)) return { past: { of: 'health' } };
  if (asksPhone(c)) return { past: { of: 'health', ask: { title: P.past.bring, text: P.past.bringText, yes: P.past.yes, no: P.past.no } } };
  // A browser cannot read any of it, so it says what can, and leads there. With a phone among the devices the yes is said on that phone.
  if (c.place.kind === 'phone' || !unasked(c)) return {}; const phone = c.place.devices?.some((d) => !d.closed && d.phone === true);
  return { past: { of: 'health', ask: { title: P.past.connect, text: phone ? P.past.onPhone : P.past.needsPhone, ...(phone ? {} : { yes: P.past.addPhone, go: { to: 'devices' as const } }), no: P.past.no } } };
}
/** Nobody has said yes or no to it yet. */
const unasked = (c: Ctx): boolean => !c.s.find('reads:health') && c.s.find('offer:health')?.state !== 'done';
const asksPhone = (c: Ctx): boolean => c.place.kind === 'phone' && unasked(c);
/** What Body always has a lane for. */
const USUAL: { id: 'weight' | 'sleep' | 'steps'; name: string; is: (t: Thing) => boolean }[] = [{ id: 'weight', name: P.weight, is: (t) => goesBy(t.id, 'weight') || (t.line!.shape !== 'sum' && /^(?:my |body )*(?:weight|wazan)$/i.test(t.name)) }, { id: 'sleep', name: P.sleep, is: (t) => goesBy(t.id, 'sleep') || (t.line!.unit === 'min' && /sleep|slept/i.test(t.name)) }, { id: 'steps', name: P.steps, is: (t) => goesBy(t.id, 'steps') || (t.line!.unit === 'count' && t.line!.shape === 'mean' && /^steps?$/i.test(t.name)) }];
function trackPage(c: Ctx, page: Page): Omit<Track, 'asks' | 'frame'> {
  // A line that somebody asked for is there from that moment, also before anything stands on it.
  const over = page === 'body' ? bodyOver(c) : page === 'goals' ? goalsOver(c) : sixMonths(c.today), cards = (ts: Thing[]) => ts.map((t) => lineCard(c, t, over) ?? (t.via === 'said' || t.target ? { id: t.id, name: t.name, value: P.yet, empty: true as const, drawing: frame(c, t, over), go: { to: 'line' as const, id: t.id } } : undefined)).filter((x): x is Card => !!x), empty = { groups: [], rows: [], coming: [] }, goals = goalsWithLines(c), aimed = new Set(goals.flatMap((g) => g.lines));
  if (page === 'goals') {
    const own = goals.map(({ g, lines }) => ({ name: g.name, go: goTo(c, g)!, cards: cards(lines) })).filter((g) => g.cards.length), drawn = new Set(own.map((g) => g.name));
    // A goal whose line nobody has named yet is a goal all the same, and has a lane that waits.
    const bare = c.s.things('goal').filter((g) => g.state !== 'dropped' && g.state !== 'done' && mineAlone(g) && !drawn.has(g.name)).map((g) => ({ name: g.name, go: goTo(c, g)!, cards: [{ id: `none:${g.id}`, name: P.itsLine, value: P.yet, empty: true as const, drawing: frame(c, undefined, over), go: goTo(c, g)! }] }));
    // A line with an aim of its own stands here as well. Everything else is watched on its own page (the owner, 27 December).
    const aims = c.s.things('line').filter((t) => t.target && t.state !== 'dropped' && mineAlone(t) && !aimed.has(t) && !isLabLine(t)).flatMap((t) => cards([t]).map((k) => ({ name: k.name, go: k.go, cards: [k] })));
    const line = own.length + aims.length ? courseLine(c, [...goals.flatMap((x) => x.lines), ...c.s.things('line').filter((t) => aims.some((g) => g.cards[0].id === t.id))]) : undefined; return { ...empty, groups: [...own, ...aims, ...bare], ...(line ? { line } : {}) };
  }
  if (page === 'money') {
    const text = spendingText(c), bars = whereItWent(c, monthStart(c.today), c.today), line = monthLine(c), funds = c.s.things('line').filter((t) => t.line!.kind === 'fund' && mineAlone(t) && !aimed.has(t)), forGoals = goals.filter((g) => g.lines.some((t) => t.line!.kind === 'fund')).map((g) => g.g.name);
    const lines = [...funds, ...linesOn(c, 'money').filter((t) => !goesBy(t.id, 'spending') && t.line!.kind !== 'fund' && !aimed.has(t))].flatMap((t) => { const k = lineCard(c, t); return k ? [t.line!.kind === 'fund' && funds.length === 1 && monthlyInto(c, t) && !t.target ? putAway(c, t, k) : k] : []; });
    const entries = new Set(spendKinds(c.s).flatMap((k) => c.s.touching(k.id).filter((h) => h.state === 'done').map((h) => h.id))).size, drawing = entries ? spendingDrawing(c) : undefined, ahead = frame(c, undefined, sixMonths(c.today), dueSpend(c, sixMonths(c.today).to));
    const all: Card[] = [entries ? { id: 'spending', name: M.spending, value: text ?? M.noneIn(c.f.month(c.today)), bars, go: { to: 'entries' as const, line: 'spending' }, drawing: drawing ?? ahead } : { ...none(c, 'spending', M.spending, 'money'), drawing: ahead }, ...(funds.some((t) => t.state !== 'dropped') ? [] : forGoals.length ? [{ id: 'putaway', name: M.putAway, value: M.withGoals(forGoals.join(', ')), drawing: frame(c), empty: true as const, go: { to: 'track' as const, page: 'goals' as const } }] : [none(c, 'savings', M.putAway, 'money')]), ...lines];
    const rows: Row[] = [{ id: 'entries', name: M.everyEntry, go: { to: 'entries' as const } }, { id: 'have', name: M.haveOwe, go: { to: 'haveOwe' as const } }];
    // In the first week of a month there is little of it yet, so the last thirty days stand there.
    const young = +c.today.slice(8) < 8, kinds = whereItWent(c, young ? addDays(c.today, -29) : monthStart(c.today), c.today).filter((k) => k.share > 0).slice(0, 6), last = lastEntries(c, 5);
    const coming = comingMoney(c), first = line ?? (all.every((k) => k.empty) && !coming.length ? M.first : undefined), name = last.some((r) => r.asks) ? undefined : c.names?.ask();
    return { ...empty, ...(first ? { line: first } : {}), groups: [{ cards: all }], rows, coming, ...(name ? { name } : {}), ...(kinds.length ? { went: { title: young ? M.wentLately : P.whereWent(c.f.month(c.today, { long: true })), bars: kinds, ...(c.s.things('line').some((t) => /^(?:line:)?card-bills(?:[-~]|$)/.test(t.id) && kinds.some((k) => k.label === t.name)) ? { note: M.billsKnown } : {}) } } : {}), ...(last.length ? { last: { title: M.lastEntries, rows: last } } : {}), ...(!paperSpan(c) && !entries && c.s.find('offer:statement')?.state !== 'done' ? { past: { of: 'statement' as const, ask: { title: M.past.bring, text: M.past.text, yes: M.past.yes, no: P.past.no } } } : {}) };
  }
  if (page === 'body') {
    const lines = linesOn(c, 'body').sort((a, b) => ORDER(a) - ORDER(b)), usual = USUAL.map((u) => ({ u, t: lines.find(u.is) })), line = bodyLine(c, lines), kept = c.s.things().filter((t) => t.page === 'body' && mineAlone(t) && (isMemory(t) || t.role === 'file' || t.line?.unit === 'dose') && t.state !== 'dropped');
    const known = kept.filter(isMemory), papers = kept.filter((t) => t.role === 'file').length, doses = kept.filter((t) => t.line), note = upper([...known.map((t) => t.name.split(',')[0]), ...(doses.length ? ['medicines'] : []), ...(papers ? ['papers'] : [])].join(', '));
    const record: Row[] = !kept.length ? [{ id: 'health', name: P.healthRecord, note: P.yetThere, go: { to: 'health' } }] : papers === kept.length ? [{ id: 'health', name: P.papersKept, right: String(papers), go: { to: 'health' } }] : [{ id: 'health', name: P.healthRecord, note, go: { to: 'health' } }];
    // Weight, sleep and steps have their lanes from the first day, also where one of them serves a goal. A cycle comes only with the person's own word.
    const rest = lines.filter((t) => !aimed.has(t) && !usual.some((x) => x.t === t)), all = [...cards(rest.filter((t) => t.line!.shape === 'sum')), ...usual.flatMap(({ u, t }) => (t && cards([t])[0]) ?? { ...none(c, u.id, u.name, 'body'), drawing: frame(c, undefined, over) }), ...cards(rest.filter((t) => t.line!.shape !== 'sum'))];
    const labs = labPages(c)?.labCards(c, c.s.things('line').filter((t) => t.page === 'body' && mineAlone(t) && t.state !== 'dropped'));
    const coming = comingBody(c, 90), first = line ?? (all.every((k) => k.empty) && !kept.length && !labs && !coming.length ? (asksPhone(c) ? P.past.known : P.bodyFirst) : undefined);
    return { ...empty, ...(first ? { line: first } : {}), ...(labs ? { labs } : {}), groups: [{ cards: all }], medicines: medicineCard(c), rows: record, coming, ...bodyPast(c) };
  }
  // The apps and the week have a view of their own (time-page.ts), which is fetched when somebody opens this page (#185). Here stand the lines somebody follows, and one total of the screen if they made it.
  const lines = cards(c.s.things('line').filter((t) => t.page === 'time' && mineAlone(t) && (t.target || (t.via === 'said' && !goesBy(t.id, 'worktime'))))).map((k) => { const g = c.s.find(c.s.find(k.id)?.parent), note = g?.role === 'goal' ? P.goalIs(g.name) : undefined; return { ...k, ...(goesBy(k.id, 'screen') ? { name: P.screenTime } : {}), ...(note ? { note } : {}) }; });
  return { ...empty, groups: lines.length ? [{ cards: lines }] : [] };
}
