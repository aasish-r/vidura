// The pages under Track: a goal, a line, every entry, what is had and owed, and the health record. A figure that Track shows too comes from the same function.
import { mailWords } from './tasks.ts';
import { whereIs } from '../files.ts';
import { addDays, canGive, committed, type Day, doseName, fresh, givesWay, goal, type Happening, haveOwe, history, type Id, isDose, isMoney, isThing, judge, nextBucket, path, type Rule, sameDose, spending, standing, startOf, type StepDay, type Thing, goesBy, livedOn, isMemory, keptForThem, toCheck } from '@vidura/core';
import type { Line, Row } from '../api.ts';
import { inWords, spoken, upper, weekday } from '../format.ts';
import { P } from '../further-lines.ts';
import { M } from '../money-lines.ts';
import { EXAMPLES, L, to } from '../lines.ts';
import { goneIn, tookAsk } from '../took.ts';
import { stillTested } from '../tested.ts';
import { UNSORTED } from '@vidura/money';
import type { Card, Drawing, EntryRow, TrackViews } from '../views/track.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { weekOf } from './day.ts';
import { standingText } from './standing.ts';
import { openQuestions } from './bell.ts';
import { uncoveredText } from './covered.ts';
import { clearsIn, type Dated, daysRead, draw, frame, held, long, ofDay, oldBalance, shortDate, sixMonths, type Stretch } from './drawing.ts';
import { labPages } from './lab-here.ts';
import { takenBefore } from '../medicine-past.ts';
import { onRecord } from '../medicines.ts';
import { countOf, medicinesPage } from './medicines.ts';
import { isLabLine } from './lab-records.ts';
import { earlyDose, goTo, medicineRow, nameOf, nextDay, ruleText, spent, suggest, taskRow } from './rows.ts';
import { mailsOf } from '../behind.ts';
import { entryPage, paidFor } from './entry.ts';
import { paidOn } from './paid.ts';
import { memoriesOf } from './memory.ts';
import { comingBody, courseLine, cycleAt, cycleDrawing, cycleText, lineCard, lineName, monthStart, whereItWent, young } from './track.ts';

/** Sentences for a page that has nothing yet, or no list at all. */
const couldSay = (c: Ctx, all: string[]): { examples?: string[] } => { const examples = suggest(c, all); return examples.length ? { examples } : {}; };

// ---- a line

/** On how many days there is something. For a line that adds up, `standing` counts this month only. */
const readings = (c: Ctx, t: Thing): number => new Set(c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day <= c.today).map((h) => h.when.day)).size;
/** "72 kg today", "72 kg on Monday". */
const onDay = (c: Ctx, value: string, day: Day): string => { const d = spoken(c.f, day, c.today); return `${value}${/^(?:today|yesterday)$/.test(d) ? '' : ' on'} ${d}.`; };
function lineText(c: Ctx, t: Thing): string {
  if (t.line!.unit === 'cycle') return upper(cycleText(c, t) ?? P.noneYet);
  const at = standing(c.s, t, c.today), value = standingText(c, t), u = t.line!.unit; if (u === 'dose') return value ? P.marked(value) : P.noneMarked; if (!at || !value) return [t.target ? L.aiming(c.f.amount(t.target.value, u, { decimals: t.decimals }), long(c, t.target.by)) : t.wanted !== undefined ? `${P.noDayYet(c.f.amount(t.wanted, u, { decimals: t.decimals }))}.` : '', t.line!.kind === 'fund' ? P.howMuchThere : P.firstPoint].filter(Boolean).join(' ');
  // One or two readings are no average of anything.
  if (!held(t) && !t.target && at.is === 'mean' && readings(c, t) < 3) return `${upper(value)}.`; if (at.is === 'total' && !at.n) return `${upper(P.noneNoted(`in ${c.f.month(c.today, { long: true })}`))}.`;
  if (!t.target && t.wanted !== undefined && at.is === 'balance') return `${value} of ${P.noDayYet(c.f.amount(t.wanted, u, { decimals: t.decimals }))}.`;
  if (!t.target) return at.is === 'last' ? onDay(c, value, at.day) : at.is === 'balance' ? `${value}, ${ofDay(c, at)}.` : at.is === 'mean' ? P.lately(value) : `${upper(value)}.`;
  const p = path(c.s, t, c.today), aim = c.f.amount(t.target.value, u, { decimals: t.decimals }), by = long(c, t.target.by);
  if (at.v >= t.target.value && (held(t) || t.target.value > (startOf(c.s, t, c.today)?.v ?? Infinity))) return P.reached(value, aim);
  if (at.is === 'balance') return `${c.f.amount(at.v, u, { decimals: t.decimals })} of ${aim}. ${p && p.short > 0 ? P.shortBy(c.f.amount(p.short, u, { decimals: t.decimals }), by) : P.courseFor(by)}`;
  return `${value} now. ${L.aiming(aim, by)}${p && p.short > 0 ? ` ${P.behindBy(c.f.amount(p.short, u, { decimals: t.decimals }))}` : ''}`;
}
/** Dated marks: money put in or taken out, the coach's steps, and notes that hang on the line itself. */
function marksOf(c: Ctx, t: Thing): Dated[] {
  const at = (day: Day, name: string, more: Partial<Dated> = {}): Dated => { const when = shortDate(c, day); return { day, when, name, text: [`${when} · ${name}`, more.note].filter(Boolean).join('. '), ...more }; }, u = t.line!.unit, all = steps(c, t);
  const money = !held(t) ? [] : [...c.s.touching(t.id).filter((h) => h.state === 'done'), ...c.s.between(c.today, addDays(c.today, 420)).filter((h) => h.state === 'planned')].flatMap((h) => h.effects.filter((e) => e.thing === t.id && e.kind === 'moves' && e.unit === u).map((e) => { const paid = t.line!.kind === 'loan' && e.n! > 0, n = c.f.money(Math.abs(e.n!), u); return at(h.when.day, paid ? h.state === 'planned' ? P.toPay(n) : P.paidOff(n) : e.n! > 0 ? P.putIn(n) : P.tookOut(n), h.state === 'planned' ? { ahead: true } : {}); }));
  const notes = c.s.things('note').filter((n) => n.made && !keptForThem(n) && n.parent === t.id).map((n) => at(livedOn(c.w, n.made!), n.name));
  const step = all.map((s) => { const days = daysOf(c, s).filter((d) => d.kept !== null), open = s.state === 'open', when = `${shortDate(c, s.rule!.from)}${s.replaces ? ` · ${P.madeSmaller}` : ''}`, note = !open && days.length ? P.stepKept(days.filter((d) => d.kept).length, days.length) : undefined; return { ...at(s.rule!.from, s.name, note ? { note } : {}), when, text: [`${when} · ${s.name}`, note].filter(Boolean).join('. '), ...(open ? { plan: true as const, strong: true as const } : {}) }; });
  return [...money, ...step, ...notes].sort((a, b) => (a.day < b.day ? -1 : 1));
}
const daysOf = (c: Ctx, s: Thing): StepDay[] => c.s.touching(s.id).filter((h) => h.thing === s.id && h.when.day <= c.today).sort((a, b) => (a.when.day < b.when.day ? -1 : 1)).map((h) => ({ day: h.when.day, kept: h.state === 'planned' ? null : h.state === 'done' }));
/** The coach's steps for a line, oldest first. A medicine or a night also serves a line, and is not a step. */
const steps = (c: Ctx, t: Thing): Thing[] => c.s.things('rhythm').filter((r) => r.by === 'vidura' && r.serves === t.id && !!r.rule).sort((a, b) => (a.rule!.from + a.id < b.rule!.from + b.id ? -1 : 1));
function stepOf(c: Ctx, t: Thing): TrackViews['line']['out']['step'] {
  const all = steps(c, t), s = all.find((x) => x.state === 'open'); if (!s) return undefined;
  const from = s.rule!.from, days = daysOf(c, s);
  const values = (a: Day, b: Day) => history(c.s, t, 'day', a, b).map((p) => p.v), median = (v: (number | null)[]) => { const x = v.filter((n) => n !== null).sort((a, b) => a - b); return x.length ? c.f.amount(x[Math.floor(x.length / 2)], t.line!.unit) : P.unknown; };
  const before = values(addDays(from, -28), addDays(from, -1)), since = values(from, c.today), v = judge(days, before, since, c.coach?.size(c, s) ?? all.length, !t.target || t.target.value >= (startOf(c.s, t, c.today)?.v ?? -Infinity)), last = days.filter((d) => d.kept !== null).slice(-10), kept = last.filter((d) => d.kept).length;
  const line = v.is === 'keep' ? P.step.keep(kept, last.length, t.page === 'body' ? '' : to(c.address)) : v.is === 'watch' ? P.step.watch : P.step[v.is];
  const more = c.coach?.step(c, t, s);
  return { ...(more?.today ? { today: more.today } : {}), id: s.id, text: `${s.name}.`, before: median(before), since: median(since), line, buttons: v.is === 'keep' || v.is === 'watch' ? [{ key: 'keep', label: 'Keep it' }, { key: 'stop', label: P.stopStep }] : [...(more?.half ? [more.half] : []), { key: 'stop', label: P.stopStep }, { key: 'keep', label: 'Keep it' }] };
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
  if (held(t)) return history(c.s, t, 'day', days[0], c.today).filter((p) => p.seen && p.v !== null).reverse().slice(0, 26).map((p) => ({ when: c.f.day(p.day, { from: c.today }), value: t.line!.kind === 'loan' ? L.left(c.f.amount(0 - p.v!, u, { decimals: t.decimals })) : c.f.amount(p.v!, u, { decimals: t.decimals }) }));
  const few = readings(c, t) < 3, per = few ? 'day' : t.line!.shape === 'sum' ? 'month' : 'week', from = days[0] > addDays(c.today, -180) ? days[0] : addDays(c.today, -180);
  return history(c.s, t, per, from, c.today).filter((p) => !few || p.v !== null).reverse().map((p) => ({ when: per === 'month' ? c.f.month(p.day, { long: true }) : per === 'week' ? P.weekOf(c.f.day(p.day, { from: c.today })) : c.f.day(p.day, { from: c.today }), value: p.v === null ? P.noReading : c.f.amount(p.v, u, { decimals: t.decimals }) }));
}

// ---- money

/** What an entry was, seen from the person: where the money went, or where it came from. */
function kindOf(c: Ctx, h: Happening): { kind: string; n: number; unit: string; saved?: true } | undefined {
  const s = spent(h); if (!s) { const back = h.effects.find((e) => e.kind === 'moves' && isMoney(e.unit) && e.n! < 0 && c.s.find(e.thing)?.line?.kind === 'spend'); return back && { kind: c.s.find(back.thing)!.name, n: back.n!, unit: back.unit! }; }
  const refund = h.effects.find((e) => e.kind === 'moves' && e.n! < 0 && c.s.find(e.thing)?.line?.kind === 'spend'); if (refund) return { kind: M.refund(c.s.find(refund.thing)!.name), n: refund.n!, unit: refund.unit! };
  const into = c.s.find(s.into), k = into?.line?.kind, from = c.s.find(h.effects.find((e) => e.kind === 'moves' && e.n! < 0)?.thing);
  if ((into?.line?.kind === 'loan' && into.about && !from?.line?.kind) || (from?.line?.kind === 'loan' && from.about && !k)) return { ...s, kind: M.owed };   // no money went from one to the other
  return { ...s, ...(k === 'fund' ? { saved: true as const } : {}), kind: k === 'fund' ? M.saved : k === 'loan' ? into!.about && !h.effects.some((e) => e.kind === 'uses' && e.thing === into!.id) ? M.lent : M.paidBack : k === 'account' ? from?.line?.kind === 'income' || from?.id.startsWith('place:') ? from.name : from?.line?.kind === 'loan' ? M.borrowed : M.moneyIn : into?.name ?? '' };
}
const isEntry = (c: Ctx, h: Happening, line: Id | undefined): boolean => h.act === 'do' && h.state === 'done' && h.effects.some((e) => e.kind === 'moves' && isMoney(e.unit) && (line === undefined ? c.s.find(e.thing)?.line : line === 'spending' ? c.s.find(e.thing)?.line?.kind === 'spend' : e.thing === line));

/** A payment that no kind is known for: the spending line it waits on. */
const sortedInto = (c: Ctx, h: Happening): Thing | undefined => h.effects.filter((e) => e.kind === 'moves' && isMoney(e.unit) && e.n! > 0).map((e) => c.s.find(e.thing)).find((t) => t?.line?.kind === 'spend' && new RegExp(`^(line:)?${UNSORTED}([-~]|$)`).test(t.id));
/** The three kinds this person uses most, to choose from. Anything else can be said. */
function usualKinds(c: Ctx): { key: string; label: string }[] {
  const unit = spending(c.s, c.today, c.today).unit; return c.s.things('line').filter((t) => t.line!.kind === 'spend' && t.line!.unit === unit && !t.with && t.parent && !t.id.includes(UNSORTED)).map((t) => ({ t, n: c.s.touching(t.id).filter((h) => h.state === 'done').length })).filter((x) => x.n).sort((a, b) => b.n - a.n || (a.t.id < b.t.id ? -1 : 1)).slice(0, 3).map(({ t }) => ({ key: t.id, label: t.name }));
}
/** What waits for an answer and would change this line: a question about something on it, or one that would spend what goes into it. */
function asksOn(c: Ctx, t: Thing): Row[] {
  const spends = (q: Thing) => q.question!.ways.some((w) => w.add?.some((a) => a.spend)), about = (q: Thing) => { const h = c.s.get(q.question!.of ?? ''); return h && !('role' in h) ? h.effects.some((e) => e.thing === t.id) : h?.id === t.id; };
  const gives = givesWay(c.s, t.line!.unit, c.today).one?.id === t.id;
  return openQuestions(c).filter((q) => (gives && spends(q)) || about(q)).map((q) => ({ id: q.id, name: q.name, right: P.yourCall, tone: 'attention', go: { to: 'bell' } }));
}
const inUse = (c: Ctx): Thing | undefined => { const a = c.s.find('account'); return a?.line ? a : haveOwe(c.s, c.today).have.find((x) => x.t.line!.kind === 'account')?.t; };
/** What stays in the account they use after everything already decided, at its lowest point in the next weeks. Nothing is forecast, so it is "before everyday spending". */
export function notPromised(c: Ctx, days = 45): { n: number; unit: string; day: Day; since: boolean } | undefined {
  const a = inUse(c), at = a && fresh(c.s, a, c.today); if (!a || !at) return undefined;    // an old balance says nothing about today, however new the entries on it are
  // What was due since the balance was read and is still open has left nothing yet, so it is not free. What was to come in by now and did not is not there either.
  // Where the bank told since of a payment that large, a quarter more or less, it may be that bill under another name, and has left the balance already.
  const left = c.s.between(at.read, c.today).filter((h) => h.via === 'read' && h.state === 'done').flatMap((h) => h.effects.filter((e) => e.thing === a.id && e.kind === 'moves' && e.unit === a.line!.unit).map((e) => e.n!)), late = (n: number) => n < 0 && !left.some((x) => Math.abs(x - n) <= -n / 4);
  let v = at.v, low = v; const all = committed(c.s, a.id, at.read, addDays(c.today, days)).filter((x) => x.day >= c.today || late(x.n)).sort((x, y) => (x.day < y.day ? -1 : x.day > y.day ? 1 : x.n - y.n));                                             // on one day, what leaves goes first
  for (const x of all) { v += x.n; low = Math.min(low, v); }
  return low > 0 ? { n: low, unit: a.line!.unit, day: at.read, since: at.day > at.read } : undefined;
}
function oweNote(c: Ctx, t: Thing, v: number): string | undefined {
  const next = committed(c.s, t.id, c.today, addDays(c.today, 60)).find((x) => x.n > 0); if (next && next.n >= -v) return M.dueOn(long(c, next.day));
  const m = clearsIn(c, t, v); return m && M.clears(`${c.f.month(m, { long: true })} ${m.slice(0, 4)}`);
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
    const { one, among } = givesWay(c.s, t.line!.unit, c.today); if (one?.id === t.id) return { id: t.id, text: M.givesWay };
    // Would it, if it were marked? One that nothing goes into, or that is reached, has nothing to give.
    if (canGive(c.s, t, c.today)) return { id: t.id, text: one ? M.otherGives(one.name) : among ? M.noneChosen : M.noneGives, button: M.letItGive };
  }
  return undefined;
}

/** A file that is kept: when it came, what was said with it, and two things to do with it. */
function filePage(c: Ctx, t: Thing): TrackViews['line']['out'] {
  const words = (t.from ?? []).flatMap((x) => { const h = c.s.get(x.id); return h && !isThing(h) && h.act === 'said' && h.text ? [h.text] : []; }), note = c.s.find(t.parent);
  return { title: t.name, text: [t.made ? P.keptOn(c.f.day(livedOn(c.w, t.made), { long: true, from: c.today })) : '', ...words.map((w) => P.youSaidWith(w))].filter(Boolean).join(' '), list: [], ...(note && goTo(c, note) ? { parent: { name: note.name, go: goTo(c, note)! } } : {}), open: { id: t.id, name: P.openFile, called: t.name, type: t.file?.type ?? '', ...whereIs(c, t) }, forget: { id: t.id, ask: P.forgetFile } };
}

const isRight = () => ({ text: M.isRight, options: [{ key: 'right', label: M.right }, { key: 'wrong', label: M.wrong }], check: true as const });
/** The newest payments, for the page of money. Each leads to its own page, and a likely one asks here as well. */
export const lastEntries = (c: Ctx, n: number): EntryRow[] => c.s.between(addDays(c.today, -35), c.today).filter((h) => isEntry(c, h, undefined)).reverse().slice(0, n).map((h) => {
  const k = kindOf(c, h), day = spoken(c.f, h.when.day, c.today), check = toCheck(h), mail = check ? mailsOf(c, h)[0] : undefined;
  return { id: h.id, name: nameOf(c.s, h) || k?.kind || M.payment, ...(k ? { right: c.f.money(k.n, k.unit) } : {}), note: check ? M.check : h.effects.some((e) => e.kind === 'moves' && e.thing.startsWith('place:')) ? `${M.ownMoney}, ${day}` : day, go: { to: 'line' as const, id: h.id }, ...(mail ? { mail } : {}), ...(check ? { tone: 'attention' as const, asks: isRight() } : {}) };
});
export const lineViews: Pick<Impl<TrackViews>, 'goal' | 'line' | 'entries' | 'haveOwe' | 'health' | 'medicines'> = {
  goal(c, { id }) {
    const g = c.s.find(id); if (g?.role !== 'goal' && g?.role !== 'project') return { title: '', cards: [], todo: [], given: [], notes: [] }; const kind = g.role === 'goal' ? P.goalKind : P.projectKind;
    const all = goal(c.s, id), paid = paidFor(c, id), order = (t: Thing) => `${t.state === 'done' ? 1 : 0}${nextDay(c, t)?.when.day ?? t.due?.day ?? '9'}${t.id}`, todo = all.tasks.filter((t) => t.state !== 'dropped').sort((a, b) => (order(a) < order(b) ? -1 : 1)), left = todo.filter((t) => t.state !== 'done').length;
    const cards = all.lines.flatMap((t) => { const k = lineCard(c, t) ?? { id: t.id, name: t.name, value: P.yet, empty: true as const, drawing: frame(c, t), go: { to: 'line' as const, id: t.id } }; return [k.empty ? k : farCard(c, t, k)]; }), course = courseLine(c, all.lines, true), giving = givingOf(c, all.lines), evening = c.s.touching(id).filter((h) => h.state === 'done' && h.effects.some((e) => e.thing === id && e.kind === 'serves' && e.unit === 'min')).every((h) => (h.when.start?.slice(11) ?? '') >= '17:00'), gone = g.role === 'project' ? goneIn(c, id, (h) => nameOf(c.s, h)) : all.time.times ? [{ id: 'time', name: P.timeGiven, right: `${c.f.minutes(all.time.n)}, ${evening ? c.f.count(all.time.times, 'evening', 'evenings') : c.f.count(all.time.times, 'time', 'times')}`, go: { to: 'track' as const, page: 'time' as const } }] : [], took = tookAsk(c, all.tasks);
    // A goal always has its three parts. An empty one says what will stand there.
    const given = [...paid, ...gone], yet = { ...(cards.length || kind !== P.goalKind ? {} : { cards: P.noLineOf }), ...(todo.length ? {} : { todo: P.noTodo }), ...(given.length || all.notes.length ? {} : { given: P.noGiven }) };
    const line = [course, left ? P.leftToArrange(left) : todo.length ? P.allArranged : undefined].filter(Boolean).join(' ');
    const known = memoriesOf(c, g);
    return {
      ...(took ? { took } : {}), ...(known ? { memories: known } : {}), title: g.name, kind, ...(line ? { line } : {}), cards, ...(giving ? { giving } : {}), todo: todo.map((t) => taskRow(c, t)), notes: all.notes.map((n) => ({ id: n.id, name: n.name, right: P.noteKind, go: goTo(c, n)! })),
      given, ...(Object.keys(yet).length ? { yet } : {}),
    };
  },

  line(c, { id }) {
    const own = entryPage(c, c.s.get(id), P.forgetFact); if (own) return own;
    const t = c.s.find(id), report = t?.role === 'file' ? labPages(c)?.reportPage(c, t) ?? filePage(c, t) : undefined; if (report) return report; const pages = t?.line && isLabLine(t) ? labPages(c) : undefined; if (t && pages) return pages.labLine(c, t); if (!t?.line) return { title: '', text: P.noneYet, list: [] };
    const up = c.s.find(t.parent), over = stretchOf(c, t);
    const cycle = t.line.unit === 'cycle' ? cycleAt(c, t) : undefined, read = readings(c, t), drawing: Drawing | undefined = cycle ? cycleDrawing(c, cycle) : t.line.unit === 'dose' && read < 3 ? undefined : (read || held(t) ? draw(c, t, over, { ...(t.line.shape === 'sum' ? { per: 'month' as const } : young(c, t) ? { per: 'day' as const } : {}), ...(held(t) ? { steps: true as const } : {}), marks: marksOf(c, t), near: 0.046 }) : undefined) ?? (t.line.unit === 'dose' || t.line.unit === 'cycle' ? undefined : frame(c, t));
    const step = stepOf(c, t), offer = c.coach?.offer(c, t), broke = brokeOf(c, t), kinds = givesWay(c.s, t.line.unit, c.today).one?.id === t.id ? whereItWent(c, monthStart(c.today), c.today) : [], asks = asksOn(c, t), money = isMoney(t.line.unit), n = [...c.s.touching(t.id)].filter((h) => isEntry(c, h, t.id)).length, note = held(t) ? uncoveredText(c, [t], monthStart(c.today), c.today) : '';
    const links: Row[] = [...(money && n ? [{ id: 'entries', name: M.itsEntries, go: { to: 'entries' as const, line: t.id } }] : []), ...(money ? [{ id: 'money', name: M.everything, go: { to: 'track' as const, page: 'money' as const } }] : [])];
    // Up to the clock's own date: at 00:40 the dose of 00:30 is due, though the day is still yesterday's.
    const dose = t.line.unit === 'dose', mineToo = (r: Thing | Happening) => isDose(c.s, r) && sameDose(doseName(c.s, r), t.name), doses = dose ? c.s.between(c.today, c.now.slice(0, 10)).filter((h) => h.act === 'do' && mineToo(h) && (h.when.day <= c.today || (h.when.start ?? '9') <= c.now)) : [];
    const next = dose && !doses.some((h) => h.state === 'planned' && (h.when.start ?? '') <= c.now) ? c.s.things('rhythm').filter((x) => x.state !== 'dropped' && mineToo(x) && (x.holder === undefined || x.holder === c.w.me)).flatMap((x) => earlyDose(c, x) ?? []).sort((x, y) => (x.when.start! < y.when.start! ? -1 : 1))[0] : undefined;
    const hours = dose ? c.s.things('rhythm').filter((r) => r.state !== 'dropped' && !!r.rule && mineToo(r) && (r.holder === undefined || r.holder === c.w.me) && (!r.rule.until || r.rule.until >= c.today)).map((r) => ({ id: r.id, name: `${upper(ruleText(c, r.rule!))}${r.rule!.at ? ` at ${c.f.clock(`${c.today}T${r.rule!.at}`)}` : ''}`, stop: L.stopThis })) : [];
    return {
      ...(doses.length || next ? { doses: [...doses, ...(next && !doses.some((h) => h.id === next.id) ? [next] : [])].map((h) => ({ ...medicineRow(c, h), go: undefined, ...(h.when.day < c.now.slice(0, 10) ? { note: P.yesterday } : {}), ...(h.state === 'done' ? { mark: 'Open it again' } : h.id === next?.id ? { tick: 'open' as const, mark: L.already } : {}) })) } : {}), ...(hours.length ? { hours } : dose && t.state === 'open' ? { needed: L.medicinePage.took } : {}),
      title: lineName(c, t), ...(dose ? { dose: true as const } : {}), ...stillTested(dose), ...(up && goTo(c, up) ? { parent: { name: up.name, go: goTo(c, up)! } } : {}), ...(c.mailAt?.(t) ? { mailed: c.mailAt(t)! } : {}), text: money && n && !standingText(c, t) ? c.f.count(n, 'entry', 'entries') : lineText(c, t), ...(!dose ? { forget: { id: t.id, ask: P.forgetFact } } : {}), ...(note ? { note } : {}), ...(drawing ? { drawing } : {}), list: listOf(c, t), ...(asks.length ? { asks } : {}), ...(links.length ? { links } : {}),
      ...(step ? { step } : {}), ...(offer ? { offer } : {}), ...(broke ? { broke } : {}), ...(kinds.length ? { kinds, kindsTitle: P.whereWent(c.f.month(c.today, { long: true })) } : {}),
    };
  },

  entries(c, { line, month }) {
    const t = c.s.find(line), goalId = t && ['goal', 'project'].includes(t.role) ? t.id : undefined, first = /^\d{4}-\d\d$/.test(month ?? '') ? `${month}-01` : monthStart(c.today), end = addDays(nextBucket(first, 'month'), -1), last = end > c.today ? c.today : end;
    // What a goal was given is listed whole, since its page counts it whole.
    const serves = (h: Happening) => h.state === 'done' && h.effects.some((e) => e.thing === goalId && e.kind === 'serves' && isMoney(e.unit)), hs = goalId ? c.s.touching(goalId).filter(serves).sort((a, b) => (a.when.day < b.when.day ? 1 : -1)) : c.s.between(first, last).filter((h) => isEntry(c, h, line)).reverse(), days = [...new Set(hs.map((h) => h.when.day))];
    const asked = new Set(c.s.things('question').filter((q) => q.state === 'open').map((q) => q.question!.of)), own = held({ ...(t ?? {}) } as Thing), loose = (h: Happening) => !!sortedInto(c, h) && !c.names?.has(h);
    // One question at a time, about the newest. Forty payments that nobody has sorted are not forty things to do.
    const ask = hs.find((h) => !asked.has(h.id) && !toCheck(h) && loose(h))?.id, options = usualKinds(c);
    const unsure = { note: M.notSure, tone: 'attention' as const }, q = ask && options[0] ? { id: ask, asks: { text: M.whatWasIt, options } } : goalId ? undefined : c.bank?.unsure(c);
    /** On the page of an account, what left it in another currency stands in that one. */
    const inOwn = (h: Happening): string => { const legs = h.effects.filter((e) => e.thing === line && e.kind === 'moves').map((e) => e.unit!); return legs.includes(t!.line!.unit) ? t!.line!.unit : legs[0] ?? t!.line!.unit; };
    const row = (h: Happening) => {
      const k = kindOf(c, h), here = own ? k && h.effects.filter((e) => e.thing === line && e.kind === 'moves' && e.unit === inOwn(h)).reduce((n, e) => n + e.n!, 0) : goalId ? h.effects.filter((e) => e.thing === goalId && e.kind === 'serves' && isMoney(e.unit)).reduce((n, e) => n + e.n!, 0) : undefined, into = c.s.find(h.thing) ? goTo(c, h) : { to: 'line' as const, id: h.id }, right = k && (here === undefined ? c.f.money(k.n, k.unit) : c.f.money(here, own ? inOwn(h) : k.unit, { sign: own }));
      const mail = mailsOf(c, h)[0], base = { id: h.id, name: nameOf(c.s, h) || k?.kind || M.payment, ...(right ? { right } : {}), ...(mail ? { mail } : {}) };
      if (asked.has(h.id)) return { ...base, ...unsure, go: { to: 'bell' as const } };
      if (h.id === q?.id) return { ...base, ...unsure, asks: q.asks };
      const why = mailWords(c, h);
      if (toCheck(h)) return { ...base, ...(why ? { why } : {}), note: M.check, tone: 'attention' as const, ...(into ? { go: into } : {}), asks: isRight() };
      return { ...base, ...(why ? { why } : {}), ...(k?.kind ? { note: k.kind } : {}), ...(k?.saved ? { tone: 'plan' as const } : {}), ...(into ? { go: into } : {}) };
    };
    const s = spending(c.s, first, last), given = goalId ? goal(c.s, goalId).money : undefined, one = given ? (given.times ? given.n : null) : t?.line?.kind === 'spend' && !goesBy(t.id, 'spending') ? s.by.find((x) => x.t.id === t.id)?.v : line === undefined || own ? undefined : s.total, n = hs.length;
    const mailed = hs.some((h) => h.from?.some((x) => x.id.startsWith('mail:')));
    const said: Line | undefined = one !== undefined && one !== null ? M.theseEntries(c.f.money(one, s.unit), given ? given.times : hs.filter((h) => h.effects.some((e) => e.kind === 'moves' && e.unit === s.unit)).length) : hs.some((h) => h.via === 'read') ? M.readHere(mailed) : undefined;
    const label = (m: string) => `${c.f.month(`${m}-01`, { long: true })}${m.slice(0, 4) === c.today.slice(0, 4) ? '' : ` ${m.slice(0, 4)}`}`, now = first.slice(0, 7);
    const months = new Set<string>(); if (!goalId) { for (const k of c.s.things().filter((x) => x.line && (line === undefined || line === 'spending' ? isMoney(x.line.unit) : x.id === line))) for (const h of c.s.touching(k.id)) if (isEntry(c, h, line)) months.add(h.when.day.slice(0, 7)); months.add(now); }
    const all = [...months].sort().reverse(), to = (m: string | undefined): Row | undefined => (m ? { id: m, name: label(m), go: { to: 'entries', ...(line ? { line } : {}), ...(m === c.today.slice(0, 7) ? {} : { month: m }) } } : undefined), before = to(all.find((m) => m < now)), after = to(all.findLast((m) => m > now));
    const accounts = goalId ? [] : own ? [t!] : line === undefined || line === 'spending' ? c.s.things('line').filter((x) => (x.line!.kind === 'account' || x.line!.kind === 'loan') && !x.with) : [], open = uncoveredText(c, accounts, first, last);
    return {
      title: t ? lineName(c, t) : M.everyEntry, ...(goalId ? {} : { month: label(now) }), ...(said ? { line: said } : {}), groups: days.map((d) => ({ title: goalId || d.slice(0, 7) !== now ? c.f.day(d, { long: true, from: c.today }) : `${weekday(d)} ${+d.slice(8)}`, rows: hs.filter((h) => h.when.day === d).map(row) })),
      months: all.slice(0, 24).map((m) => ({ key: m, label: label(m) })), ...(before ? { before } : {}), ...(after ? { after } : {}), ...(open ? { uncovered: open } : {}),
      ...(all.length < 2 && !n && !goalId ? couldSay(c, EXAMPLES.money) : {}), foot: [n ? '' : goalId ? M.nothingServes : M.noEntries, s.other.size && !own && !goalId ? M.otherMoney([...s.other].map(([u, v]) => c.f.money(v, u))) : '', M.counted(mailed)].filter(Boolean).join(' '),
    };
  },

  haveOwe(c) {
    const all = haveOwe(c.s, c.today), sort = (xs: typeof all.have) => [...xs].sort((a, b) => Math.abs(b.v) - Math.abs(a.v) || (a.t.id < b.t.id ? -1 : 1)), old = (t: Thing) => oldBalance(c, t);
    const row = (note: (t: Thing, v: number) => string | undefined) => ({ t, v }: { t: Thing; v: number }): Row => { const n = note(t, v), who = t.about && c.s.find(t.about)?.name; return { id: t.id, name: who ? (v > 0 ? L.owesMe(who) : L.iOwe(who)) : t.name, right: c.f.money(Math.abs(v), t.line!.unit), go: { to: 'line', id: t.id }, ...(n ? { note: n } : {}) }; };
    // An account whose balance nobody has told is there all the same, or nobody could open its page.
    const known = new Set([...all.have, ...all.owe].map((x) => x.t.id)), bare = [...c.s.things('line')].filter((t) => t.via === 'read' && !t.with && !t.about && t.state !== 'dropped' && t.id.startsWith('account:') && !known.has(t.id)).sort((a, b) => a.name.localeCompare(b.name)).map((t): Row => ({ id: t.id, name: t.name, right: M.noBalance, go: { to: 'line', id: t.id } }));
    const free = notPromised(c), used = free ? undefined : inUse(c), was = used && !fresh(c.s, used, c.today) ? standing(c.s, used, c.today)?.read : undefined, fund = free && givesWay(c.s, free.unit, c.today).one;
    return {
      day: c.f.day(c.today, { long: true }), have: [...sort(all.have).map(row((t) => (t.id.startsWith('place:') ? M.sentThere : old(t)))), ...bare], owe: sort(all.owe).map(row((t, v) => oweNote(c, t, v) ?? old(t))), foot: [all.have.length || all.owe.length ? M.figuresFrom : M.noBalances, was ? M.freeUnknown(long(c, was)) : ''].filter(Boolean).join(' '),
      ...(free ? { free: { text: M.notPromised(c.f.money(free.n, free.unit)), note: [M.beforeSpending(long(c, free.day), free.since), fund ? M.shrinks(fund.name) : ''].filter(Boolean).join(' ') } } : {}),
    };
  },

  medicines: (c, { about }) => medicinesPage(c, about as Id | undefined),

  health(c) {
    const kept = c.s.things().filter((t) => t.page === 'body' && !t.with && t.state !== 'dropped'), count = [...new Set(['' as const, ...onRecord(c).map((m) => m.is.who), ...takenBefore(c).map((x) => x.who)])].map((who) => [who, countOf(c, who)] as const).filter(([who, n]) => n && (!who || c.s.find(who))), pills = count.find(([who]) => !who)?.[1] ?? '';
    const kind = (t: Thing) => t.file!.type === 'application/pdf' ? 'PDF' : t.file!.type.startsWith('image/') ? P.photo : P.file;
    const name = c.s.find(c.w.me)?.name;
    return {
      ...(name ? { name } : {}), about: kept.filter(isMemory).map((t) => ({ id: t.id, name: t.name, ...(t.text ? { note: t.text } : {}), go: { to: 'note', id: t.id } })),
      // One row, and behind it a page of their own: what is taken now, what was taken earlier, and each other person.
      medicines: count.length ? [{ id: 'medicines', name: L.medicinePage.title, ...(pills ? { note: pills } : {}), go: { to: 'medicines' as const } }] : [],
      papers: kept.filter((t) => t.role === 'file').sort((a, b) => ((a.made ?? '') < (b.made ?? '') ? 1 : -1)).map((t) => ({ id: t.id, name: t.name, note: [labPages(c)?.paperNote(c, t) ?? (t.made && long(c, livedOn(c.w, t.made))), kind(t)].filter(Boolean).join(', '), ...(labPages(c)?.paperNote(c, t) ? { go: { to: 'line' as const, id: t.id } } : {}) })),
      coming: comingBody(c), ...(kept.some((t) => isMemory(t) || t.role === 'file' || t.line?.unit === 'dose') ? {} : { line: P.noHealth, ...couldSay(c, EXAMPLES.body) }),
    };
  },
};
