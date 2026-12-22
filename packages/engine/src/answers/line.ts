// The pages under Track: a goal, a line, every entry, what is had and owed, and the health record. A figure that Track shows too comes from the same function.
import { addDays, committed, dayNo, type Day, goal, type Happening, haveOwe, history, type Id, isMoney, judge, nextBucket, path, spending, standing, type StepDay, type Thing } from '@vidura/core';
import type { Line, Row } from '../api.ts';
import { inWords, spoken, upper, weekday } from '../format.ts';
import { L, to } from '../lines.ts';
import type { TrackViews } from '../views/track.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { weekOf } from './day.ts';
import { draw, shortDate, sixMonths } from './drawing.ts';
import { goTo, nameOf, nextDay, ruleText, spent, taskRow } from './rows.ts';
import { comingBody, courseLine, cycleText, lineCard, monthStart, standingText, whereItWent } from './track.ts';

const held = (t: Thing) => ['account', 'loan', 'fund'].includes(t.line?.kind ?? '');
const long = (c: Ctx, d: Day): string => c.f.day(d, { long: true, from: c.today }).replace(/^\S+ /, '');   // 14 March, without the day of the week

// ---- a line

/** On how many days there is something. For a line that adds up, `standing` counts this month only. */
const readings = (c: Ctx, t: Thing): number => new Set(c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day <= c.today).map((h) => h.when.day)).size;
function lineText(c: Ctx, t: Thing): string {
  if (t.line!.unit === 'cycle') return upper(cycleText(c, t) ?? L.noneYet);
  const at = standing(c.s, t, c.today), value = standingText(c, t), u = t.line!.unit; if (u === 'dose') return value ? L.marked(value) : L.noneMarked; if (!at || !value) return L.noneYet;
  if (!held(t) && readings(c, t) < 3) return L.tooFew(readings(c, t)); if (at.is === 'total' && !at.n) return `${upper(L.noneNoted(`in ${c.f.month(c.today, { long: true })}`))}.`;
  if (!t.target) return at.is === 'last' ? `${value} on ${spoken(c.f, at.day, c.today)}.` : at.is === 'balance' ? `${value}, ${L.asOf(long(c, at.day))}.` : at.is === 'mean' ? L.lately(value) : `${upper(value)}.`;
  const p = path(c.s, t, c.today), aim = c.f.amount(t.target.value, u), by = long(c, t.target.by);
  if (at.v >= t.target.value && t.target.value > t.target.start) return L.reached(value, aim);
  if (at.is === 'balance') return `${c.f.amount(at.v, u)} of ${aim}. ${p && p.short > 0 ? L.shortBy(c.f.amount(p.short, u), by) : L.courseFor(by)}`;
  return `${value} now. ${L.aiming(aim, by)}${p && p.short > 0 ? ` ${L.behindBy(c.f.amount(p.short, u))}` : ''}`;
}
/** Dated marks: money put in or taken out, the coach's steps, and notes that hang on the goal. */
function marksOf(c: Ctx, t: Thing): { day: Day; text: string }[] {
  const at = (d: Day, text: string) => ({ day: d, text: `${shortDate(c, d)} · ${text}` }), u = t.line!.unit;
  const money = t.line!.kind !== 'fund' ? [] : [...c.s.touching(t.id).filter((h) => h.state === 'done'), ...c.s.between(c.today, addDays(c.today, 120)).filter((h) => h.state === 'planned')].flatMap((h) => h.effects.filter((e) => e.thing === t.id && e.kind === 'moves' && e.unit === u).map((e) => at(h.when.day, e.n! > 0 ? L.putIn(c.f.money(e.n!, u)) : L.tookOut(c.f.money(-e.n!, u)))));
  const notes = [...c.s.things()].filter((n) => n.role === 'note' && n.made && n.parent && (n.parent === t.id || n.parent === t.parent)).map((n) => at(n.made!.slice(0, 10), n.name));
  return [...money, ...steps(c, t).map((s) => at(s.rule!.from, `${s.name}${s.replaces ? `, ${L.madeSmaller}` : ''}`)), ...notes].sort((a, b) => (a.day < b.day ? -1 : 1));
}
/** The coach's steps for a line, oldest first. A medicine or a night also serves a line, and is not a step. */
const steps = (c: Ctx, t: Thing): Thing[] => [...c.s.things()].filter((r) => r.role === 'rhythm' && r.by === 'vidura' && r.serves === t.id && !!r.rule).sort((a, b) => (a.rule!.from + a.id < b.rule!.from + b.id ? -1 : 1));
function stepOf(c: Ctx, t: Thing): TrackViews['line']['out']['step'] {
  const all = steps(c, t), s = all.find((x) => x.state === 'open'); if (!s) return undefined;
  const from = s.rule!.from, days: StepDay[] = c.s.touching(s.id).filter((h) => h.thing === s.id && h.when.day <= c.today).sort((a, b) => (a.when.day < b.when.day ? -1 : 1)).map((h) => ({ day: h.when.day, kept: h.state === 'planned' ? null : h.state === 'done' }));
  const values = (a: Day, b: Day) => history(c.s, t, 'day', a, b).map((p) => p.v), median = (v: (number | null)[]) => { const x = v.filter((n) => n !== null).sort((a, b) => a - b); return x.length ? c.f.amount(x[Math.floor(x.length / 2)], t.line!.unit) : L.unknown; };
  const before = values(addDays(from, -28), addDays(from, -1)), since = values(from, c.today), v = judge(days, before, since, all.length, !t.target || t.target.value >= t.target.start), last = days.filter((d) => d.kept !== null).slice(-10), kept = last.filter((d) => d.kept).length;
  const line = v.is === 'keep' ? L.step.keep(kept, last.length, to(c.address)) : v.is === 'watch' ? L.step.watch : L.step[v.is];
  return { id: s.id, text: `${s.name}.`, before: median(before), since: median(since), line, buttons: v.is === 'keep' || v.is === 'watch' ? [{ key: 'keep', label: 'Keep it' }, { key: 'stop', label: 'Put it down' }] : [{ key: 'stop', label: 'Put it down' }, { key: 'keep', label: 'Keep it' }] };
}
/** What broke into it this week, by name, longest first. */
function brokeOf(c: Ctx, t: Thing): TrackViews['line']['out']['broke'] {
  const into = [...c.s.things()].filter((x) => x.role === 'line' && x.serves === t.id && x.line!.unit === 'min').map((x) => x.id), [mon] = weekOf(c.today), by = new Map<string, number>();
  for (const h of c.s.between(mon, c.today)) if (h.state === 'done') for (const e of h.effects) if (into.includes(e.thing) && e.unit === 'min') by.set(nameOf(c.s, h), (by.get(nameOf(c.s, h)) ?? 0) + e.n!);
  return by.size ? { title: L.brokeIn, rows: [...by].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([name, n]) => ({ id: name, name, right: c.f.minutes(n) })) } : undefined;
}
/** The same line in words, newest first, for someone who does not see the drawing. A stretch with no reading is said to have none. */
function listOf(c: Ctx, t: Thing): { when: string; value: string }[] {
  const u = t.line!.unit, days = c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day <= c.today).map((h) => h.when.day).sort(); if (!days.length || u === 'cycle') return days.reverse().slice(0, 12).map((d) => ({ when: c.f.day(d, { from: c.today }), value: L.dayOne }));
  if (u === 'dose') return c.s.touching(t.id).filter((h) => h.state === 'done').sort((a, b) => (a.when.day < b.when.day ? 1 : -1)).slice(0, 40).map((h) => ({ when: c.f.day(h.when.day, { from: c.today }), value: h.when.start ? c.f.clock(h.when.start) : L.taken }));
  if (held(t)) return history(c.s, t, 'day', days[0], c.today).filter((p) => p.seen && p.v !== null).reverse().slice(0, 26).map((p) => ({ when: c.f.day(p.day, { from: c.today }), value: c.f.amount(p.v!, u) }));
  const few = readings(c, t) < 3, per = few ? 'day' : t.line!.shape === 'sum' ? 'month' : 'week', from = days[0] > addDays(c.today, -180) ? days[0] : addDays(c.today, -180);
  return history(c.s, t, per, from, c.today).filter((p) => !few || p.v !== null).reverse().map((p) => ({ when: per === 'month' ? c.f.month(p.day, { long: true }) : per === 'week' ? L.weekOf(c.f.day(p.day, { from: c.today })) : c.f.day(p.day, { from: c.today }), value: p.v === null ? L.noReading : c.f.amount(p.v, u) }));
}

// ---- money

/** What an entry was, seen from the person: where the money went, or where it came from. */
function kindOf(c: Ctx, h: Happening): { kind: string; n: number; unit: string } | undefined {
  const s = spent(h); if (!s) { const back = h.effects.find((e) => e.kind === 'moves' && isMoney(e.unit) && e.n! < 0 && c.s.find(e.thing)?.line?.kind === 'spend'); return back && { kind: c.s.thing(back.thing).name, n: back.n!, unit: back.unit! }; }
  const refund = h.effects.find((e) => e.kind === 'moves' && e.n! < 0 && c.s.find(e.thing)?.line?.kind === 'spend'); if (refund) return { kind: L.refund(c.s.thing(refund.thing).name), n: refund.n!, unit: refund.unit! };
  const into = c.s.find(s.into), k = into?.line?.kind, from = c.s.find(h.effects.find((e) => e.kind === 'moves' && e.n! < 0)?.thing);
  return { ...s, kind: k === 'fund' ? L.saved : k === 'loan' ? into!.about ? L.lent : L.paidBack : k === 'account' ? from?.line?.kind === 'income' ? from.name : from?.line?.kind === 'loan' ? L.borrowed : L.moneyIn : into?.name ?? '' };
}
const isEntry = (c: Ctx, h: Happening, line: Id | undefined): boolean => h.act === 'do' && h.state === 'done' && h.effects.some((e) => e.kind === 'moves' && isMoney(e.unit) && (line === undefined ? c.s.find(e.thing)?.line : line === 'spending' ? c.s.find(e.thing)?.line?.kind === 'spend' : e.thing === line));

/** What stays in the account they use after everything already decided, at its lowest point in the next weeks. Nothing is forecast, so it is "before everyday spending". */
export function notPromised(c: Ctx, days = 45): { n: number; unit: string; day: Day } | undefined {
  const a = c.s.find('account') ?? haveOwe(c.s).have.find((x) => x.t.line!.kind === 'account')?.t, at = a && standing(c.s, a, c.today); if (!a || !at || dayNo(c.today) - dayNo(at.day) > 7) return undefined;    // an old balance says nothing about today
  let v = at.v, low = v; const all = committed(c.s, a.id, c.today, addDays(c.today, days)).sort((x, y) => (x.day < y.day ? -1 : x.day > y.day ? 1 : x.n - y.n));                                             // on one day, what leaves goes first
  for (const x of all) { v += x.n; low = Math.min(low, v); }
  return low > 0 ? { n: low, unit: a.line!.unit, day: at.day } : undefined;
}
function oweNote(c: Ctx, t: Thing, v: number): string | undefined {
  const next = committed(c.s, t.id, c.today, addDays(c.today, 60)).find((x) => x.n > 0); if (next && next.n >= -v) return L.dueOn(long(c, next.day));
  const pays = [...c.s.things()].find((r) => r.role === 'rhythm' && r.state !== 'dropped' && r.rule?.freq === 'month' && !r.rule.every && r.does?.some((e) => e.thing === t.id && e.n! > 0)), each = pays?.does?.find((e) => e.thing === t.id)?.n; if (!each) return undefined;
  let m = monthStart(c.today); for (let i = Math.min(600, Math.ceil(-v / each)); i > 0; i--) m = nextBucket(m, 'month'); return L.clears(`${c.f.month(m, { long: true })} ${m.slice(0, 4)}`);
}

export const lineViews: Pick<Impl<TrackViews>, 'goal' | 'line' | 'entries' | 'haveOwe' | 'health'> = {
  goal(c, { id }) {
    const g = c.s.find(id); if (g?.role !== 'goal' && g?.role !== 'project') return { title: '', cards: [], todo: [], given: [], notes: [] };
    const all = goal(c.s, id), order = (t: Thing) => `${t.state === 'done' ? 1 : 0}${nextDay(c, t)?.when.day ?? t.due?.day ?? '9'}${t.id}`, todo = all.tasks.filter((t) => t.state !== 'dropped').sort((a, b) => (order(a) < order(b) ? -1 : 1)), left = todo.filter((t) => t.state !== 'done').length;
    const cards = all.lines.map((t) => lineCard(c, t)).filter((x) => !!x), course = courseLine(c, all.lines, true), evening = c.s.touching(id).filter((h) => h.state === 'done' && h.effects.some((e) => e.thing === id && e.kind === 'serves' && e.unit === 'min')).every((h) => (h.when.start?.slice(11) ?? '') >= '17:00');
    const line = [course, left ? L.leftToArrange(left) : todo.length ? L.allArranged : undefined].filter(Boolean).join(' '), unit = spending(c.s, c.today, c.today).unit;
    return {
      title: g.name, ...(line ? { line } : {}), cards, todo: todo.map((t) => taskRow(c, t)), notes: all.notes.map((n) => ({ id: n.id, name: n.name, go: goTo(c, n)! })),
      given: [...(all.money.times ? [{ id: 'money', name: L.moneySpent, right: `${c.f.money(all.money.n, unit)}, ${c.f.count(all.money.times, 'entry', 'entries')}` }] : []), ...(all.time.times ? [{ id: 'time', name: L.timeGiven, right: `${c.f.minutes(all.time.n)}, ${evening ? c.f.count(all.time.times, 'evening', 'evenings') : c.f.count(all.time.times, 'time', 'times')}` }] : [])],
    };
  },

  line(c, { id }) {
    const t = c.s.find(id); if (!t?.line) return { title: '', text: L.noneYet, list: [] };
    const up = c.s.find(t.parent), six = sixMonths(c.today), over = t.target && t.target.by > six.to ? { from: six.from, to: addDays(t.target.by, 14) } : t.target || t.line.kind === 'fund' ? six : { from: addDays(monthStart(c.today), -150), to: addDays(c.today, 14) };
    const few = !held(t) && readings(c, t) < 3, drawing = few || t.line.unit === 'cycle' ? undefined : draw(c, t, over, { ...(t.line.shape === 'sum' ? { per: 'month' as const } : {}), marks: marksOf(c, t) }), step = stepOf(c, t), broke = brokeOf(c, t), kinds = t.takesSpare ? whereItWent(c, monthStart(c.today), c.today) : [];
    return { title: t.name, ...(up && goTo(c, up) ? { parent: { name: up.name, go: goTo(c, up)! } } : {}), text: lineText(c, t), ...(drawing ? { drawing } : {}), list: listOf(c, t), ...(step ? { step } : {}), ...(broke ? { broke } : {}), ...(kinds.length ? { kinds } : {}) };
  },

  entries(c, { line, month }) {
    const t = c.s.find(line), first = /^\d{4}-\d\d$/.test(month ?? '') ? `${month}-01` : monthStart(c.today), end = addDays(nextBucket(first, 'month'), -1), last = end > c.today ? c.today : end, hs = c.s.between(first, last).filter((h) => isEntry(c, h, line)).reverse(), days = [...new Set(hs.map((h) => h.when.day))];
    const asked = new Set([...c.s.things()].filter((q) => q.role === 'question' && q.state === 'open').map((q) => q.question!.of)), own = t?.line?.kind === 'account' || t?.line?.kind === 'fund' || t?.line?.kind === 'loan';
    const row = (h: Happening): Row => {
      const k = kindOf(c, h), here = own ? h.effects.filter((e) => e.thing === line && e.kind === 'moves').reduce((n, e) => n + e.n!, 0) : undefined, into = goTo(c, h);
      return { id: h.id, name: nameOf(c.s, h) || k?.kind || L.payment, ...(asked.has(h.id) ? { note: L.notSure, tone: 'attention' as const, go: { to: 'bell' as const } } : { ...(k?.kind ? { note: k.kind } : {}), ...(into ? { go: into } : {}) }), ...(k ? { right: here === undefined ? c.f.money(k.n, k.unit) : c.f.money(here, t!.line!.unit, { sign: true }) } : {}) };
    };
    const s = spending(c.s, first, last), one = t?.line?.kind === 'spend' && t.id !== 'spending' ? s.by.find((x) => x.t.id === t.id)?.v : line === undefined || own ? undefined : s.total, n = hs.length;
    const said: Line | undefined = one !== undefined && one !== null ? L.theseEntries(c.f.money(one, s.unit), hs.filter((h) => h.effects.some((e) => e.kind === 'moves' && e.unit === s.unit)).length) : hs.some((h) => h.via === 'read') ? L.readHere : undefined;
    const months = new Set<string>(); for (const k of [...c.s.things()].filter((x) => x.line && (line === undefined || line === 'spending' ? isMoney(x.line.unit) : x.id === line))) for (const h of c.s.touching(k.id)) if (isEntry(c, h, line)) months.add(h.when.day.slice(0, 7)); months.add(first.slice(0, 7));
    return {
      title: t && t.id !== 'spending' ? t.name : L.everyEntry, ...(said ? { line: said } : {}), groups: days.map((d) => ({ title: `${weekday(d)} ${+d.slice(8)}`, rows: hs.filter((h) => h.when.day === d).map(row) })),
      months: [...months].sort().reverse().slice(0, 24).map((m) => ({ key: m, label: `${c.f.month(`${m}-01`, { long: true })}${m.slice(0, 4) === c.today.slice(0, 4) ? '' : ` ${m.slice(0, 4)}`}` })),
      foot: [n ? '' : L.noEntries, s.other.size && !own ? L.otherMoney([...s.other].map(([u, v]) => c.f.money(v, u))) : '', L.counted].filter(Boolean).join(' '),
    };
  },

  haveOwe(c) {
    const all = haveOwe(c.s), sort = (xs: typeof all.have) => [...xs].sort((a, b) => Math.abs(b.v) - Math.abs(a.v) || (a.t.id < b.t.id ? -1 : 1)), old = (t: Thing) => { const at = standing(c.s, t, c.today); return at && dayNo(c.today) - dayNo(at.day) > 31 ? L.asOf(long(c, at.day)) : undefined; };
    const row = (note: (t: Thing, v: number) => string | undefined) => ({ t, v }: { t: Thing; v: number }): Row => { const n = note(t, v), who = t.about && c.s.find(t.about)?.name; return { id: t.id, name: who ? (v > 0 ? L.owesMe(who) : L.iOwe(who)) : t.name, right: c.f.money(Math.abs(v), t.line!.unit), go: { to: 'line', id: t.id }, ...(n ? { note: n } : {}) }; };
    const free = notPromised(c), fund = [...c.s.things()].find((t) => t.takesSpare && !t.with);
    return {
      have: sort(all.have).map(row(old)), owe: sort(all.owe).map(row((t, v) => oweNote(c, t, v) ?? old(t))), foot: all.have.length || all.owe.length ? L.figuresFrom : L.noBalances,
      ...(free ? { free: { text: L.notPromised(c.f.money(free.n, free.unit)), note: [L.beforeSpending(long(c, free.day)), fund ? L.shrinks(fund.name) : ''].filter(Boolean).join(' ') } } : {}),
    };
  },

  health(c) {
    const kept = [...c.s.things()].filter((t) => t.page === 'body' && !t.with && t.state !== 'dropped'), rule = (t: Thing) => [...c.s.things()].find((r) => r.role === 'rhythm' && r.serves === t.id && r.state !== 'dropped')?.rule;
    const kind = (t: Thing) => t.file!.type === 'application/pdf' ? 'PDF' : t.file!.type.startsWith('image/') ? L.photo : L.file;
    return {
      about: kept.filter((t) => t.role === 'known').map((t) => ({ id: t.id, name: t.name, ...(t.text ? { note: t.text } : {}), go: { to: 'fact', id: t.id } })),
      medicines: kept.filter((t) => t.line?.unit === 'dose').map((t) => { const r = rule(t), n = r ? `${ruleText(c, r)}${r.at ? `, ${c.f.clock(r.at)}` : ''}` : t.text; return { id: t.id, name: t.name, ...(n ? { note: n } : {}), go: { to: 'line', id: t.id } }; }),
      papers: kept.filter((t) => t.role === 'file').sort((a, b) => ((a.made ?? '') < (b.made ?? '') ? 1 : -1)).map((t) => ({ id: t.id, name: t.name, note: [t.made && long(c, t.made.slice(0, 10)), kind(t)].filter(Boolean).join(', ') })),
      coming: comingBody(c), ...(kept.some((t) => t.role === 'known' || t.role === 'file' || t.line?.unit === 'dose') ? {} : { line: L.noHealth }),
    };
  },
};
/** How many, in words, for a list of names. */
export const someNames = (names: string[], show = 3): string => names.length > show + 1 ? `${names.slice(0, show).join(', ')} and ${inWords(names.length - show)} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '';
