import { addDays, bucketOf, committed, type Day, dayNo, history, isDose, isMoney, nextBucket, path, spending, standing, type Thing, } from '@vidura/core';
import type { Line, Row } from '../api.ts';
import type { Card, TrackViews } from '../views/track.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { inWords, } from '../format.ts';
import { P } from '../further-lines.ts';
import { EXAMPLES, L, to } from '../lines.ts';
import { clearsIn, type Dated, daysRead, draw, held, long, oldBalance, shortDate, sixMonths } from './drawing.ts';
import { isLabLine } from './lab-records.ts';
import { standingText } from './standing.ts';
import { goTo, medicineRow, suggest, } from './rows.ts';

const mineAlone = (t: Thing) => !t.with;
const under = (c: Ctx, id: string, t: Thing): boolean => { const up = c.s.find(t.parent); return t.parent === id || (!!up && under(c, id, up)); };
export const monthStart = (d: Day): Day => `${d.slice(0, 8)}01`;

/** What a line is called. What somebody owes goes both ways, so its name follows its figure. */
export const lineName = (c: Ctx, t: Thing): string => { const who = t.line?.kind === 'loan' && t.about ? c.s.find(t.about)?.name : undefined; return who ? (standing(c.s, t, c.today)?.v ?? 0) < 0 ? L.iOwe(who) : L.owesMe(who) : t.name; };

export function lineCard(c: Ctx, t: Thing): Card | undefined {
  if (t.line!.unit === 'cycle') return cycleCard(c, t);
  if (t.line!.unit === 'count' && t.line!.shape === 'sum') return countCard(c, t);
  const at = standing(c.s, t, c.today), value = standingText(c, t); if (!at || !value) return t.line!.kind === 'fund' ? { id: t.id, name: t.name, value: P.notSaid, note: P.howMuchThere, ...(t.target ? { aim: P.byDay(c.f.amount(t.target.value, t.line!.unit, { decimals: t.decimals }), long(c, t.target.by)) } : {}), go: { to: 'line', id: t.id } } : undefined;   // a fund is there before anybody says what it holds
  const base: Card = { id: t.id, name: lineName(c, t), value, go: { to: 'line', id: t.id } }, holds = at.is === 'balance', u = t.line!.unit, monthly = holds ? monthlyInto(c, t) : undefined;
  const old = oldBalance(c, t), note = [monthly ? `${c.f.money(monthly, u)} a month` : '', old].filter(Boolean).join(', '); if (note) base.note = note;
  if (t.target) { base.aim = P.byDay(`${c.f.amount(t.target.value, u, { decimals: t.decimals })}${at.is === 'mean' ? ' a day' : ''}`, long(c, t.target.by)); if (holds) base.of = P.ofAll(c.f.amount(t.target.value, u, { decimals: t.decimals })); }
  // One reading is no line, and it is all there is so far: so it is shown, with its day.
  if (!holds && at.n < 3) { const day = c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day <= c.today).map((h) => h.when.day).sort().at(-1); return { ...base, ...(day ? { note: c.f.day(day, { from: c.today }) } : {}), tooFew: P.tooFew(at.n) }; }
  const clears = t.line!.kind === 'loan' ? clearsIn(c, t, at.v) : undefined, over = sixMonths(c.today);
  const drawing = draw(c, t, over, { ...(young(c, t) ? { per: 'day' as const } : {}), marks: holds ? dueOn(c, t, over.to) : [], ...(clears ? { ends: ['clears', `${c.f.month(clears)} ${clears.slice(0, 4)}`] } : {}) });
  // One balance that never moved is a figure and not a line.
  return { ...base, ...(drawing && (holds ? t.target || drawing.path || drawing.marks.length || new Set(drawing.lived.flat().map((p) => p.y)).size > 1 : drawing.path || drawing.lived.flat().length > 1) ? { drawing } : {}) };
}
/** In its first three weeks a line is drawn by the day. By the week it would be a dot. */
export const young = (c: Ctx, t: Thing): boolean => !held(t) && (daysRead(c, t)[0] ?? '') > addDays(c.today, -21);
/** What goes into a fund, or off a loan, each month by itself. */
const monthlyInto = (c: Ctx, t: Thing): number | undefined => c.s.things('rhythm').find((r) => r.state !== 'dropped' && r.rule?.freq === 'month' && !r.rule.every && r.does?.some((e) => e.thing === t.id && e.n! > 0))?.does?.find((e) => e.thing === t.id)?.n;
/** Payments that already have a day, as dated marks on the line they land on. */
const dueOn = (c: Ctx, t: Thing, to: Day): Dated[] => committed(c.s, t.id, c.today, to).filter((x) => x.n > 0 && x.day < to).map((x) => { const n = c.f.money(x.n, t.line!.unit), when = shortDate(c, x.day); return { day: x.day, ahead: true as const, when, name: n, text: `${when} · ${x.name}, ${n}` }; });
/** Something counted when it is mentioned. A month with nothing noted says so; it is never drawn as a zero. */
function countCard(c: Ctx, t: Thing): Card | undefined {
  const all = c.s.touching(t.id).filter((h) => h.state === 'done').sort((a, b) => (a.when.start ?? a.when.day).localeCompare(b.when.start ?? b.when.day)), last = all.at(-1); if (!last) return undefined;
  const months = history(c.s, t, 'month', all[0].when.day > addDays(c.today, -80) ? all[0].when.day : addDays(monthStart(c.today), -35), c.today).slice(-3), most = Math.max(...months.map((m) => m.v ?? 0));
  return { id: t.id, name: t.name, value: standingText(c, t)!, go: { to: 'line', id: t.id },
    note: P.lastOne(last.when.day === c.today ? 'today' : c.f.day(last.when.day, { long: true, from: c.today }), last.when.minutes ? roughly(c, last.when.minutes) : ''),
    bars: months.map((m) => ({ label: c.f.month(m.day, { long: true }), share: m.v === null ? 0 : m.v / most, text: m.v === null ? 'none noted' : String(m.v) })) };
}
const roughly = (c: Ctx, n: number): string => (n % 60 === 0 && n <= 720 ? `${inWords(n / 60)} ${n === 60 ? 'hour' : 'hours'}` : c.f.minutes(n));
/** An answer that was kept as a card, worked out again now. It counts by the same rules as the line itself. */
function pinnedCard(c: Ctx, t: Thing): Row | undefined {
  const a = t.ask!, line = c.s.find(a.thing); if (!line?.line || isMoney(line.line.unit)) return undefined; const go = { to: 'line' as const, id: line.id };
  if (a.of === 'level') return { id: t.id, name: t.name, right: standingText(c, line) ?? P.noneYet, go };
  const now = history(c.s, line, a.per, bucketOf(c.today, a.per), c.today)[0]?.v ?? null, during = a.per === 'month' ? `in ${c.f.month(c.today)}` : a.per === 'week' ? 'this week' : 'today';
  return { id: t.id, name: t.name, right: now === null ? P.noneNoted(during) : `${c.f.amount(now, line.line.unit, { decimals: line.decimals })} ${during}`, go };
}
/** Answers that were kept as a card, as rows. One about money is found by its words, and not worked out again. */
const pinned = (c: Ctx): Row[] => c.s.things('card').filter((t) => t.ask && t.state !== 'dropped').sort((a, b) => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1)).flatMap((t) => pinnedCard(c, t) ?? []);
/** Expected days are drawn only as "your usual", and only when the past ones were regular (the lead's ruling on R7). */
function cycleCard(c: Ctx, t: Thing): Card | undefined { const x = cycleAt(c, t); return x && { id: t.id, name: t.name, value: x.day, go: { to: 'line', id: t.id }, ...(x.usual ? { note: x.usual } : {}), drawing: cycleDrawing(c, x) }; }
/** Past first days are blocks. The ones ahead are outlines, and there are none unless the past ones were regular. */
export function cycleDrawing(c: Ctx, x: NonNullable<ReturnType<typeof cycleAt>>): NonNullable<Card['drawing']> {
  const over = sixMonths(c.today), at = (d: Day) => (dayNo(d) - dayNo(over.from)) / (dayNo(over.to) - dayNo(over.from)), months = []; for (let m = over.from; m < over.to; m = nextBucket(m, 'month')) months.push({ x: at(m), text: c.f.month(m) });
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

/** Where a month went, largest first. One function, so that the money page, the fund and the entries show the same bars. */
export function whereItWent(c: Ctx, from: Day, until: Day): NonNullable<Card['bars']> {
  const { by } = spending(c.s, from, until), most = Math.max(...by.map((k) => k.v), 1);
  return by.map((k) => ({ label: k.t.name, share: Math.max(0, k.v / most), text: c.f.money(k.v, k.t.line!.unit) }));
}


/** Medicines for today, from their rhythms. "Not marked" is never "not taken". */
export function medicinesToday(c: Ctx): Row[] {
  return c.s.between(c.today, c.today).filter((h) => h.act === 'do' && isDose(c.s, h)).map((h) => medicineRow(c, h));
}

/** The card "Medicines today", for somebody who has one due. A medicine with an hour is asked about today. The ones for when they are needed stand beside it, and never alone: nothing waits for them. */
function medicineCard(c: Ctx): Row[] {
  const today = medicinesToday(c); if (!today.length) return [];
  const loose = c.s.things('line').filter((t) => t.page === 'body' && mineAlone(t) && t.line!.unit === 'dose' && t.state !== 'dropped' && !c.s.things('rhythm').some((r) => r.serves === t.id && r.state !== 'dropped'));
  return [...today, ...loose.map((t) => ({ id: t.id, name: t.name, right: t.text ?? P.whenNeeded, go: { to: 'line' as const, id: t.id } }))];
}



/** One page. Lines under the goal they serve, the medicines that are due today, and below them what somebody asked to count, as it was said last: a name, a figure and its day, and no sentence about it. */
export const trackViews: Pick<Impl<TrackViews>, 'track'> = {
  track(c) {
    const goals = goalsWithLines(c), aimed = new Set(goals.flatMap((g) => g.lines)), groups = goals.map(({ g, lines }) => ({ name: g.name, go: goTo(c, g)!, cards: lines.map((t) => lineCard(c, t)).filter((x) => !!x) })).filter((g) => g.cards.length), drawn = new Set(groups.map((g) => g.name));
    const medicines = medicineCard(c), all = c.s.things('line').filter((t) => t.page === 'body' && mineAlone(t) && t.line!.unit === 'dose' && t.state !== 'dropped').length, bare = c.s.things('goal').filter((g) => g.state !== 'dropped' && g.state !== 'done' && mineAlone(g) && !drawn.has(g.name)), own = c.s.things('line').filter((t) => t.via === 'said' && mineAlone(t) && t.state !== 'dropped' && !isMoney(t.line!.unit) && t.line!.unit !== 'dose' && !isLabLine(t) && !aimed.has(t)).map((t) => ownRow(c, t));
    const line = groups.length ? courseLine(c, goals.flatMap((x) => x.lines)) : all || own.length ? undefined : P.noLines;
    return { groups, ...(line ? { line } : {}), ...(medicines.length ? { medicines } : {}), rows: [...(all ? [{ id: 'medicines', name: P.medicines, right: String(all), go: { to: 'health' as const } }] : []), ...bare.map((g) => ({ id: g.id, name: g.name, go: goTo(c, g)! })), ...own, ...pinned(c)], examples: groups.length || all || own.length ? [] : suggest(c, EXAMPLES.goals) };
  },
};
/** The last figure of a line of their own, and its day. */
function ownRow(c: Ctx, t: Thing): Row {
  const last = c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day <= c.today && h.effects.some((e) => e.thing === t.id && e.n !== undefined)).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? -1 : 1)).at(-1), n = last?.effects.find((e) => e.thing === t.id)?.n;
  return { id: t.id, name: t.name, ...(n === undefined ? { right: P.nothingOnIt } : { right: t.line!.unit === 'cycle' ? P.dayOne : c.f.amount(n, t.line!.unit, { decimals: t.decimals }), note: c.f.day(last!.when.day, { from: c.today }) }), go: { to: 'line', id: t.id } };
}
