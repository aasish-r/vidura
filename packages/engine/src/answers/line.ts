// The pages under Track: a goal, a line, every entry, what is had and owed, and the health record. A figure that Track shows too comes from the same function.
import { addDays, canGive, type Day, doseName, givesWay, goal, type Happening, history, type Id, ideas, isDose, isMoney, isThing, judge, livedOn, path, type Rec, type Rule, type StepDay, sameDose, sizeOf, standing, startOf, type Thing } from '@vidura/core';
import type { Row } from '../api.ts';
import { inWords, spoken, upper, } from '../format.ts';
import { P } from '../further-lines.ts';
import { L, to } from '../lines.ts';
import { stillTested } from '../tested.ts';
import type { Card, Drawing, TrackViews } from '../views/track.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { stepDayId, waiting } from './bell.ts';
import { halfOf, named, offered } from '../step-offer.ts';
import { weekOf } from './day.ts';
import { type Dated, daysRead, draw, held, long, ofDay, type Stretch, shortDate, sixMonths } from './drawing.ts';
import { labLine, reportPage } from './lab.ts';
import { isLabLine } from './lab-records.ts';
import { earlyDose, goTo, medicineRow, nameOf, nextDay, ruleText, taskRow } from './rows.ts';
import { paidFor } from './paid.ts';
import { standingText } from './standing.ts';
import { courseLine, cycleAt, cycleDrawing, cycleText, lineCard, lineName, monthStart, whereItWent, young } from './track.ts';

// ---- a line

/** On how many days there is something. For a line that adds up, `standing` counts this month only. */
const readings = (c: Ctx, t: Thing): number => new Set(c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day <= c.today).map((h) => h.when.day)).size;
function lineText(c: Ctx, t: Thing): string {
  if (t.line!.unit === 'cycle') return upper(cycleText(c, t) ?? P.noneYet);
  const at = standing(c.s, t, c.today), value = standingText(c, t), u = t.line!.unit; if (u === 'dose') return value ? P.marked(value) : P.noneMarked; if (!at || !value) return [t.target ? L.aiming(c.f.amount(t.target.value, u, { decimals: t.decimals }), long(c, t.target.by)) : '', t.line!.kind === 'fund' ? P.howMuchThere : P.noneYet].filter(Boolean).join(' ');
  if (!held(t) && readings(c, t) < 3) return [at.is === 'last' ? `${value} on ${spoken(c.f, at.day, c.today)}.` : at.is === 'total' && !at.n ? '' : `${upper(value)}.`, P.tooFew(readings(c, t))].filter(Boolean).join(' '); if (at.is === 'total' && !at.n) return `${upper(P.noneNoted(`in ${c.f.month(c.today, { long: true })}`))}.`;
  if (!t.target) return at.is === 'last' ? `${value} on ${spoken(c.f, at.day, c.today)}.` : at.is === 'balance' ? `${value}, ${ofDay(c, at)}.` : at.is === 'mean' ? P.lately(value) : `${upper(value)}.`;
  const p = path(c.s, t, c.today), aim = c.f.amount(t.target.value, u, { decimals: t.decimals }), by = long(c, t.target.by);
  if (at.v >= t.target.value && (held(t) || t.target.value > (startOf(c.s, t, c.today)?.v ?? Infinity))) return P.reached(value, aim);
  if (at.is === 'balance') return `${c.f.amount(at.v, u, { decimals: t.decimals })} of ${aim}. ${p && p.short > 0 ? P.shortBy(c.f.amount(p.short, u, { decimals: t.decimals }), by) : P.courseFor(by)}`;
  return `${value} now. ${L.aiming(aim, by)}${p && p.short > 0 ? ` ${P.behindBy(c.f.amount(p.short, u, { decimals: t.decimals }))}` : ''}`;
}
/** Dated marks: money put in or taken out, the coach's steps, and notes that hang on the line itself. */
function marksOf(c: Ctx, t: Thing): Dated[] {
  const at = (day: Day, name: string, more: Partial<Dated> = {}): Dated => { const when = shortDate(c, day); return { day, when, name, text: [`${when} · ${name}`, more.note].filter(Boolean).join('. '), ...more }; }, u = t.line!.unit, all = steps(c, t);
  const money = !held(t) ? [] : [...c.s.touching(t.id).filter((h) => h.state === 'done'), ...c.s.between(c.today, addDays(c.today, 420)).filter((h) => h.state === 'planned')].flatMap((h) => h.effects.filter((e) => e.thing === t.id && e.kind === 'moves' && e.unit === u).map((e) => { const paid = t.line!.kind === 'loan' && e.n! > 0, n = c.f.money(Math.abs(e.n!), u); return at(h.when.day, paid ? h.state === 'planned' ? P.toPay(n) : P.paidOff(n) : e.n! > 0 ? P.putIn(n) : P.tookOut(n), h.state === 'planned' ? { ahead: true } : {}); }));
  const notes = c.s.things('note').filter((n) => n.made && n.parent === t.id).map((n) => at(livedOn(c.w, n.made!), n.name));
  const step = all.map((s) => { const days = daysOf(c, s).filter((d) => d.kept !== null), open = s.state === 'open', when = `${shortDate(c, s.rule!.from)}${s.replaces ? ` · ${P.madeSmaller}` : ''}`, note = !open && days.length ? P.stepKept(days.filter((d) => d.kept).length, days.length) : undefined; return { ...at(s.rule!.from, s.name, note ? { note } : {}), when, text: [`${when} · ${s.name}`, note].filter(Boolean).join('. '), ...(open ? { plan: true as const, strong: true as const } : {}) }; });
  return [...money, ...step, ...notes].sort((a, b) => (a.day < b.day ? -1 : 1));
}
const daysOf = (c: Ctx, s: Thing): StepDay[] => c.s.touching(s.id).filter((h) => h.thing === s.id && h.when.day <= c.today).sort((a, b) => (a.when.day < b.when.day ? -1 : 1)).map((h) => ({ day: h.when.day, kept: h.state === 'planned' ? null : h.state === 'done' }));
/** The coach's steps for a line, oldest first. A medicine or a night also serves a line, and is not a step. */
const steps = (c: Ctx, t: Thing): Thing[] => c.s.things('rhythm').filter((r) => r.by === 'vidura' && r.serves === t.id && !!r.rule).sort((a, b) => (a.rule!.from + a.id < b.rule!.from + b.id ? -1 : 1));
function verdictOf(c: Ctx, t: Thing, s: Thing) {
  const from = s.rule!.from, values = (a: Day, b: Day) => history(c.s, t, 'day', a, b).map((p) => p.v);
  return judge(daysOf(c, s), values(addDays(from, -28), addDays(from, -1)), values(from, c.today), sizeOf(c.s, s), !t.target || t.target.value >= (startOf(c.s, t, c.today)?.v ?? -Infinity)).is;
}
function stepOf(c: Ctx, t: Thing): TrackViews['line']['out']['step'] {
  const all = steps(c, t), s = all.find((x) => x.state === 'open'); if (!s) return undefined;
  const from = s.rule!.from, days = daysOf(c, s);
  const values = (a: Day, b: Day) => history(c.s, t, 'day', a, b).map((p) => p.v), median = (v: (number | null)[]) => { const x = v.filter((n) => n !== null).sort((a, b) => a - b); return x.length ? c.f.amount(x[Math.floor(x.length / 2)], t.line!.unit) : P.unknown; };
  const before = values(addDays(from, -28), addDays(from, -1)), since = values(from, c.today), v = judge(days, before, since, sizeOf(c.s, s), !t.target || t.target.value >= (startOf(c.s, t, c.today)?.v ?? -Infinity)), last = days.filter((d) => d.kept !== null).slice(-10), kept = last.filter((d) => d.kept).length;
  const line = v.is === 'keep' ? P.step.keep(kept, last.length, t.page === 'body' ? '' : to(c.address)) : v.is === 'watch' ? P.step.watch : P.step[v.is];
  const half = v.is === 'smaller' && c.coach ? halfOf(s) : undefined, day = c.s.get(stepDayId(s, c.today)), open = !!c.coach && from <= c.today && !(day && !isThing(day) && day.state !== 'planned');
  return { ...(open ? { today: { text: P.idea.today, options: [{ key: 'kept', label: P.idea.kept }, { key: 'missed', label: P.idea.missed }] } } : {}), id: s.id, text: `${s.name}.`, before: median(before), since: median(since), line, buttons: v.is === 'keep' || v.is === 'watch' ? [{ key: 'keep', label: 'Keep it' }, { key: 'stop', label: P.stopStep }] : [...(half ? [{ key: 'smaller', label: P.idea.half(c.f.minutes(half)) }] : []), { key: 'stop', label: P.stopStep }, { key: 'keep', label: 'Keep it' }] };
}
/** A step to try. For the one line that is chosen, or on a line whose step did not do it: there another one may take its place. */
function offerOf(c: Ctx, t: Thing): TrackViews['line']['out']['offer'] {
  if (!c.coach || !t.target) return undefined; const now = steps(c, t).find((x) => x.state === 'open'), is = now && verdictOf(c, t, now); if (now ? is !== 'smaller' && is !== 'other' : offered(c)?.id !== t.id) return undefined;
  const p = path(c.s, t, c.today), by = c.f.day(t.target.by), all = ideas(c.s, t, c.today).map((x) => named(c, t, x)).filter((x) => x.name !== now?.name);
  return { id: `step:${t.id}`, line: now ? P.idea.another : p && p.short > 0 ? P.idea.ask(t.name, c.f.amount(p.short, t.line!.unit, { decimals: t.decimals }), by) : P.idea.askOnly(t.name, by), ideas: all.map((x) => ({ key: `take:${x.name}`, name: x.name, why: x.why })), take: P.idea.take, own: { label: P.idea.own, button: P.idea.ownButton }, ...(now ? {} : { rest: P.idea.notNow }) };
}
/** What broke into it this week, by name, longest first. */
function brokeOf(c: Ctx, t: Thing): TrackViews['line']['out']['broke'] {
  const into = c.s.things('line').filter((x) => x.serves === t.id && x.line!.unit === 'min').map((x) => x.id), [mon] = weekOf(c.today), by = new Map<string, number>();
  for (const h of c.s.between(mon, c.today)) if (h.state === 'done') for (const e of h.effects) if (into.includes(e.thing) && e.unit === 'min') by.set(nameOf(c.s, h), (by.get(nameOf(c.s, h)) ?? 0) + e.n!);
  const all = [...by].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); return all.length ? { title: P.brokeIn, rows: all.map(([name, n]) => ({ id: name, name, right: c.f.minutes(n) })), bars: all.map(([label, n]) => ({ label, share: n / all[0][1], text: c.f.minutes(n) })) } : undefined;
}
/** The same line in words, newest first, for someone who does not see the drawing. A stretch with no reading is said to have none. */
function listOf(c: Ctx, t: Thing): { when: string; value: string }[] {
  const u = t.line!.unit, days = c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day <= c.today).map((h) => h.when.day).sort(); if (!days.length || u === 'cycle') return days.reverse().slice(0, 12).map((d) => ({ when: c.f.day(d, { from: c.today }), value: P.dayOne }));
  if (u === 'dose') return c.s.touching(t.id).filter((h) => h.state === 'done').sort((a, b) => (a.when.day < b.when.day ? 1 : -1)).slice(0, 40).map((h) => ({ when: c.f.day(h.when.day, { from: c.today }), value: h.when.start ? c.f.clock(h.when.start) : P.taken }));
  if (held(t)) return history(c.s, t, 'day', days[0], c.today).filter((p) => p.seen && p.v !== null).reverse().slice(0, 26).map((p) => ({ when: c.f.day(p.day, { from: c.today }), value: t.line!.kind === 'loan' ? L.left(c.f.amount(-p.v!, u, { decimals: t.decimals })) : c.f.amount(p.v!, u, { decimals: t.decimals }) }));
  const few = readings(c, t) < 3, per = few ? 'day' : t.line!.shape === 'sum' ? 'month' : 'week', from = days[0] > addDays(c.today, -180) ? days[0] : addDays(c.today, -180);
  return history(c.s, t, per, from, c.today).filter((p) => !few || p.v !== null).reverse().map((p) => ({ when: per === 'month' ? c.f.month(p.day, { long: true }) : per === 'week' ? P.weekOf(c.f.day(p.day, { from: c.today })) : c.f.day(p.day, { from: c.today }), value: p.v === null ? P.noReading : c.f.amount(p.v, u, { decimals: t.decimals }) }));
}

// ---- money


/** What waits for an answer and would change this line: a question about something on it, or one that would spend what goes into it. */
function asksOn(c: Ctx, t: Thing): Row[] {
  const spends = (q: Thing) => q.question!.ways.some((w) => w.add?.some((a) => a.spend)), about = (q: Thing) => { const h = c.s.get(q.question!.of ?? ''); return h && !('role' in h) ? h.effects.some((e) => e.thing === t.id) : h?.id === t.id; };
  const gives = givesWay(c.s, t.line!.unit, c.today).one?.id === t.id;
  return waiting(c).questions.filter((q) => (gives && spends(q)) || about(q)).map((q) => ({ id: q.id, name: q.name, right: P.yourCall, tone: 'attention', go: { to: 'bell' } }));
}

/** How much time a line's own page shows: up to its target, or half a year behind it, and never months before its first day. */
function stretchOf(c: Ctx, t: Thing): Stretch {
  const six = sixMonths(c.today), by = t.target?.by, far = by && by > six.to, first = held(t) ? undefined : daysRead(c, t)[0], from = far && t.target!.since < six.from ? t.target!.since : by || held(t) ? six.from : addDays(monthStart(c.today), -150);
  const near = first && addDays(first, -7);
  return { from: near && !far && first > from ? (near < monthStart(first) ? monthStart(first) : near) : from, to: by ? addDays(by, far ? 14 : 7) : held(t) ? six.to : addDays(c.today, 14) };
}
/** On the goal's page a target that is years away has its whole path, as on the line's own page. */
const farCard = (c: Ctx, t: Thing, k: Card): Card => { const d = t.target && t.target.by > sixMonths(c.today).to ? draw(c, t, stretchOf(c, t), { ...(held(t) ? { steps: true as const } : {}) }) : undefined; return d ? { ...k, drawing: d } : k; };

/** Which fund gives way when money is spent that no plan knew of. Said on the page of its goal, and moved there: on another goal's page, that one can be put in its place. */
function givingOf(c: Ctx, funds: Thing[]): { id: string; text: string; button?: string } | undefined {
  for (const t of funds.filter((x) => x.line!.kind === 'fund' && x.state !== 'dropped')) {
    const { one, among } = givesWay(c.s, t.line!.unit, c.today); if (one?.id === t.id) return { id: t.id, text: P.givesWay };
    // Would it, if it were marked? One that nothing goes into, or that is reached, has nothing to give.
    if (canGive(c.s, t, c.today)) return { id: t.id, text: one ? P.otherGives(one.name) : among ? P.noneChosen : P.noneGives, button: P.letItGive };
  }
  return undefined;
}

/** What one entry moved: the sum of it, whichever way it went. */
const movedBy = (h: Happening): { n: number; unit: string } | undefined => { const e = h.effects.find((x) => x.kind === 'serves' && isMoney(x.unit)) ?? h.effects.find((x) => x.kind === 'moves' && isMoney(x.unit) && x.n! > 0); return e && { n: Math.abs(e.n!), unit: e.unit! }; };
const entryName = (c: Ctx, h: Happening): string => nameOf(c.s, h) || c.s.find(h.effects.find((e) => e.kind === 'moves' && e.n! > 0)?.thing)?.name || P.moneySpent;
/** One payment, as it was kept: its sum, its day and what it was for. Nothing is added up, and it can be forgotten here (#142). */
function entryPage(c: Ctx, h: Rec | undefined): TrackViews['line']['out'] | undefined {
  if (!h || isThing(h) || h.gone || h.act !== 'do') return undefined; const m = movedBy(h); if (!m) return undefined;
  const plan = c.s.find(h.effects.find((e) => e.kind === 'serves' && isMoney(e.unit))?.thing), who = c.s.find(h.about)?.name;
  return { title: entryName(c, h), text: [c.f.money(m.n, m.unit), who, c.f.day(h.when.day, { long: true, from: c.today })].filter(Boolean).join(', '), list: [], ...(plan && goTo(c, plan) ? { parent: { name: plan.name, go: goTo(c, plan)! } } : {}), forget: { id: h.id, ask: P.forgetFact } };
}
/** A file that is kept: when it came, what was said with it, and two things to do with it. Nothing is read out of it (#142). */
function filePage(c: Ctx, t: Thing): TrackViews['line']['out'] {
  const words = (t.from ?? []).flatMap((x) => { const h = c.s.get(x.id); return h && !isThing(h) && h.act === 'said' && h.text ? [h.text] : []; }), note = c.s.find(t.parent);
  return { title: t.name, text: [t.made ? P.keptOn(c.f.day(livedOn(c.w, t.made), { long: true, from: c.today })) : '', ...words.map((w) => P.youSaidWith(w)), P.notRead].filter(Boolean).join(' '), list: [], ...(note && goTo(c, note) ? { parent: { name: note.name, go: goTo(c, note)! } } : {}), open: { id: t.id, name: P.openFile }, forget: { id: t.id, ask: P.forgetFile } };
}
/** The payments of an account or of what somebody owes, the newest first: each leads to its own page. */
const entriesOn = (c: Ctx, t: Thing): Row[] => [...c.s.touching(t.id)].filter((h) => h.act === 'do' && h.state === 'done' && h.effects.some((e) => e.thing === t.id && e.kind === 'moves')).sort((a, b) => (a.when.day < b.when.day ? 1 : a.when.day > b.when.day ? -1 : a.id < b.id ? 1 : -1)).slice(0, 60).map((h) => ({ id: h.id, name: entryName(c, h), note: c.f.day(h.when.day, { from: c.today }), right: c.f.money(movedBy(h)?.n ?? 0, movedBy(h)?.unit ?? t.line!.unit), go: { to: 'line', id: h.id } }));

export const lineViews: Pick<Impl<TrackViews>, 'goal' | 'line' | 'health'> = {
  goal(c, { id }) {
    const g = c.s.find(id); if (g?.role !== 'goal' && g?.role !== 'project') return { title: '', cards: [], todo: [], given: [], notes: [] }; const kind = g.role === 'goal' ? P.goalKind : P.projectKind;
    const all = goal(c.s, id), paid = paidFor(c, id), order = (t: Thing) => `${t.state === 'done' ? 1 : 0}${nextDay(c, t)?.when.day ?? t.due?.day ?? '9'}${t.id}`, todo = all.tasks.filter((t) => t.state !== 'dropped').sort((a, b) => (order(a) < order(b) ? -1 : 1)), left = todo.filter((t) => t.state !== 'done').length;
    const cards = all.lines.flatMap((t) => { const k = lineCard(c, t); return k ? [farCard(c, t, k)] : []; }), course = courseLine(c, all.lines, true), giving = givingOf(c, all.lines), evening = c.s.touching(id).filter((h) => h.state === 'done' && h.effects.some((e) => e.thing === id && e.kind === 'serves' && e.unit === 'min')).every((h) => (h.when.start?.slice(11) ?? '') >= '17:00');
    const line = [course, left ? P.leftToArrange(left) : todo.length ? P.allArranged : undefined, !cards.length && !todo.length && !all.notes.length && !paid.length && !all.time.times ? P.goalEmpty : undefined].filter(Boolean).join(' ');
    return {
      title: g.name, kind, ...(line ? { line } : {}), cards, ...(giving ? { giving } : {}), todo: todo.map((t) => taskRow(c, t)), notes: all.notes.map((n) => ({ id: n.id, name: n.name, right: P.noteKind, go: goTo(c, n)! })),
      given: [...paid, ...(all.time.times ? [{ id: 'time', name: P.timeGiven, right: `${c.f.minutes(all.time.n)}, ${evening ? c.f.count(all.time.times, 'evening', 'evenings') : c.f.count(all.time.times, 'time', 'times')}` }] : [])],
    };
  },

  line(c, { id }) {
    const own = entryPage(c, c.s.get(id)); if (own) return own;
    const t = c.s.find(id), report = t?.role === 'file' ? reportPage(c, t) ?? filePage(c, t) : undefined; if (report) return report; if (t?.line && isLabLine(t)) return labLine(c, t); if (!t?.line) return { title: '', text: P.noneYet, list: [] };
    const up = c.s.find(t.parent), over = stretchOf(c, t);
    const cycle = t.line.unit === 'cycle' ? cycleAt(c, t) : undefined, few = !held(t) && readings(c, t) < 3, drawing: Drawing | undefined = cycle ? cycleDrawing(c, cycle) : few ? undefined : draw(c, t, over, { ...(t.line.shape === 'sum' ? { per: 'month' as const } : young(c, t) ? { per: 'day' as const } : {}), ...(held(t) ? { steps: true as const } : {}), marks: marksOf(c, t), near: 0.046 });
    const step = stepOf(c, t), offer = offerOf(c, t), broke = brokeOf(c, t), kinds = givesWay(c.s, t.line.unit, c.today).one?.id === t.id ? whereItWent(c, monthStart(c.today), c.today) : [], asks = asksOn(c, t), note = t.line.unit === 'dose' && c.medicines === 'still' && c.s.things('rhythm').some((r) => r.state !== 'dropped' && !!r.rule && r.serves === t.id) ? L.medicines.here : '';
    // Up to the clock's own date: at 00:40 the dose of 00:30 is due, though the day is still yesterday's.
    const dose = t.line.unit === 'dose', mineToo = (r: Thing | Happening) => isDose(c.s, r) && sameDose(doseName(c.s, r), t.name), doses = dose && c.medicines !== 'still' ? c.s.between(c.today, c.now.slice(0, 10)).filter((h) => h.act === 'do' && mineToo(h) && (h.when.day <= c.today || (h.when.start ?? '9') <= c.now)) : [];
    const next = dose && !doses.some((h) => h.state === 'planned' && (h.when.start ?? '') <= c.now) ? c.s.things('rhythm').filter((x) => x.state !== 'dropped' && mineToo(x) && (x.holder === undefined || x.holder === c.w.me)).flatMap((x) => earlyDose(c, x) ?? []).sort((x, y) => (x.when.start! < y.when.start! ? -1 : 1))[0] : undefined;
    const hours = dose ? c.s.things('rhythm').filter((r) => r.state !== 'dropped' && !!r.rule && mineToo(r) && (r.holder === undefined || r.holder === c.w.me) && (!r.rule.until || r.rule.until >= c.today)).map((r) => ({ id: r.id, name: `${upper(ruleText(c, r.rule!))}${r.rule!.at ? ` at ${c.f.clock(`${c.today}T${r.rule!.at}`)}` : ''}`, stop: L.stopThis })) : [];
    const entries = isMoney(t.line.unit) ? entriesOn(c, t) : [];
    return {
      ...(doses.length || next ? { doses: [...doses, ...(next && !doses.some((h) => h.id === next.id) ? [next] : [])].map((h) => ({ ...medicineRow(c, h), go: undefined, ...(h.when.day < c.now.slice(0, 10) ? { note: P.yesterday } : {}), ...(h.state === 'done' ? { mark: 'Open it again' } : h.id === next?.id ? { tick: 'open' as const, mark: L.already } : {}) })) } : {}), ...(hours.length ? { hours } : {}),
      title: lineName(c, t), ...(dose ? { dose: true as const } : {}), ...stillTested(dose && c.medicines !== 'still'), ...(up && goTo(c, up) ? { parent: { name: up.name, go: goTo(c, up)! } } : {}), text: entries.length && !standingText(c, t) ? c.f.count(entries.length, 'entry', 'entries') : lineText(c, t), ...(entries.length ? { values: entries } : {}), ...(!dose ? { forget: { id: t.id, ask: P.forgetFact } } : {}), ...(note ? { note } : {}), ...(drawing ? { drawing } : {}), list: listOf(c, t), ...(asks.length ? { asks } : {}), 
      ...(step ? { step } : {}), ...(offer ? { offer } : {}), ...(broke ? { broke } : {}), ...(kinds.length ? { kinds, kindsTitle: P.whereWent(c.f.month(c.today, { long: true })) } : {}),
    };
  },

  /** Every medicine on record, also one that is not due today or is over. */
  health(c) {
    const rules = (t: Thing) => c.s.things('rhythm').filter((r) => r.serves === t.id && r.state !== 'dropped' && r.rule).map((r) => r.rule!).sort((a, b) => ((a.at ?? '') < (b.at ?? '') ? -1 : 1));
    // Every hour of it, and a course that is over says so: "every day" would be read as what is taken now.
    const said = (t: Thing) => { const all = rules(t), live = all.filter((r) => !r.until || r.until >= c.today), hours = (r: Rule) => `${ruleText(c, r)}${r.at ? `, ${c.f.clock(`${c.today}T${r.at}`)}` : ''}`; return live.length ? live.map(hours).join('; ') : all.length ? P.courseOver(c.f.day(all.map((r) => r.until!).sort().at(-1)!)) : undefined; };
    const medicines = c.s.things('line').filter((t) => t.page === 'body' && !t.with && t.state !== 'dropped' && t.line!.unit === 'dose').map((t) => { const when = said(t) ?? t.text, n = c.medicines === 'still' && when ? `${when}. ${L.medicines.noRing}` : when; return { id: t.id, name: t.name, dose: true as const, ...(n ? { note: n } : {}), go: { to: 'line' as const, id: t.id } }; });
    return { medicines, ...(medicines.length ? {} : { line: P.noMedicine }) };
  },
};
/** How many, in words, for a list of names. */
export const someNames = (names: string[], show = 3): string => names.length > show + 1 ? `${names.slice(0, show).join(', ')} and ${inWords(names.length - show)} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '';
