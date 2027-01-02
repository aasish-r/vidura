// How a record looks as a row, wherever it is listed.
import { alone } from '../deleting.ts';
import { roomOf, addDays, unanswered, type Day, dayNo, doseName, type Happening, instant, isDose, isMoney, isThing, nameThen, type Rec, type Rule, isWork, type Store, stoodAs, type Thing, wall, wallAt, goesBy, livedOn, keptForThem, kindName } from '@vidura/core';
import type { Go, Row, Strip } from '../api.ts';
import { spoken, weekday, tonight } from '../format.ts';
import { cleanName } from '@vidura/money/clean-name';
import { ofAButton } from '@vidura/assistant/typed';
import { EXAMPLES, L } from '../lines.ts';
import { inTens } from '../place.ts';
import type { Ctx } from '../views/types.ts';

/** The name under a row that somebody else wrote. */
export const fromWhom = (c: Ctx, r: Rec): { note?: string } => { const o = outsider(c, r); return o?.who ? { note: L.fromWhom(o.who) } : {}; };
/** Who words came from, when they are not the person's own: somebody they share with, by name, or nobody we know, for what was shared from another app or read in a mail. `who` is empty then. Asked wherever a page, an answer or a model is told whose words these are. */
export function outsider(c: Ctx, r: Rec | undefined): { who: string } | undefined {
  if (!r || (isThing(r) ? r.role !== 'note' && r.role !== 'known' : r.act !== 'said')) return undefined;
  const by = r.by === c.w.me ? undefined : c.s.find(r.by), who = by?.role === 'person' ? by.name : ''; return who || r.via === 'sent' || (r.via === 'read' && !keptForThem(r)) ? { who } : undefined;
}

export { inSentence } from '@vidura/assistant/phrase';
export const nameOf = (s: Store, h: Happening): string => unanswered(h) ? L.invitation : h.focus && h.text ? h.text.charAt(0).toUpperCase() + h.text.slice(1) : (h.via === 'read' && h.text ? cleanName(h.text) : h.text) ?? s.find(h.thing)?.name ?? '';

/** What repeats has a page where it can be ended, whether it rings or not: a class and the rent as well (027). Not what Vidura made, what only holds hours free, or what was read: a calendar would bring it back. */
export const ends = (t: Thing): boolean => t.role === 'rhythm' && t.by !== 'vidura' && t.via !== 'read' && t.give !== 'hold';
export function goTo(c: Ctx, r: Rec | undefined): Go | undefined {
  if (!r) return undefined;
  if (!isThing(r)) {
    if (r.act === 'said') return { to: 'said', id: r.id };
    const t = c.s.find(r.thing), line = r.effects.map((e) => c.s.find(e.thing)).find((x) => x?.role === 'line' && x.page);
    // Money leads to the plan it was for, and any other payment to its own page: the account it left holds many (#142).
    if (r.act === 'do' && r.effects.some((e) => isMoney(e.unit))) { const plan = c.s.find(r.effects.find((e) => e.kind === 'serves' && isMoney(e.unit))?.thing); return (t && goTo(c, t)) ?? (plan ? goTo(c, plan) : undefined) ?? { to: 'line', id: r.id }; }
    const go = goTo(c, t); return go?.to === 'task' && t?.role === 'rhythm' && r.slot && !isDose(c.s, r) ? { ...go, turn: r.id } : go ?? (line ? { to: 'line', id: line.id } : alone(c, r) ? { to: 'task', id: r.id } : undefined);
  }
  switch (r.role) {
    case 'task': return { to: 'task', id: r.id };
    case 'rhythm': return r.holder !== undefined ? { to: 'task', id: r.id } : c.s.find(r.serves)?.page ? { to: 'line', id: r.serves! } : ends(r) ? { to: 'task', id: r.id } : undefined;
    case 'goal': case 'project': return { to: 'goal', id: r.id };
    case 'line': return { to: 'line', id: r.id };
    case 'note': return { to: 'note', id: r.id };
    case 'file': { const n = c.s.find(r.parent); return n?.role === 'note' ? { to: 'note', id: n.id } : { to: 'line', id: r.id }; }
    case 'question': return { to: 'bell' };
    case 'person': return r.id === c.w.me ? undefined : { to: 'person', id: r.id };
    default: return undefined;
  }
}

/** What a finished happening came to: its distance, its length, its amount. The first reading on it is the one it is about. */
export function cameTo(c: Ctx, h: Happening): string | undefined {
  const read = h.effects.find((e) => e.kind === 'reads' && e.n !== undefined && e.unit !== 'cycle' && e.unit !== 'dose');
  if (read) return c.f.amount(read.n!, read.unit!, { decimals: h.lab?.decimals });
  const paid = spent(h); return paid ? c.f.money(paid.n, paid.unit) : h.focus && h.when.minutes ? c.f.minutes(h.when.minutes) : undefined;
}
/** What a payment was, as one positive figure and where it went. A refund is negative. */
export function spent(h: Happening): { n: number; unit: string; into: string } | undefined {
  const into = h.effects.filter((e) => e.kind === 'moves' && isMoney(e.unit) && e.n! > 0), n = into.reduce((a, e) => a + e.n!, 0);
  return into.length ? { n, unit: into[0].unit!, into: into.reduce((a, b) => (b.n! > a.n! ? b : a)).thing } : undefined;
}
/** Minutes as a plan: 90 min, 2h, 5 min. */
export const planned = (c: Ctx, n: number): string => n < 120 ? `${n} min` : c.f.minutes(n);

/** "Not marked" is never "not taken". Marked, it says when it was due and when it was taken, the same on every page. */
/** The hour a row stands at. A dose that was taken carries the minute of the tap, and stays where it was due: its row must not move away under the finger. */
export const standsAt = (c: Ctx, h: Happening): string | undefined => { const at = isDose(c.s, h) && h.state === 'done' && !h.moves?.length ? stoodAs(c.s, h)?.rule?.at : undefined; return at ? `${h.slot ?? h.when.day}T${at}` : h.when.start; };
export function medicineRow(c: Ctx, h: Happening): Row {
  const name = nameThen(c.s, h), t = c.s.find(h.thing), from = standsAt(c, h)?.slice(11) ?? t?.rule?.at, to = goTo(c, t), base = { id: h.id, name, dose: true as const, ...(to ? { go: to } : {}), ...(from ? { time: { from } } : {}) };
  if (h.state === 'done') { const n = h.effects.find((e) => e.unit === 'dose')?.n ?? 1; return { ...base, tone: 'done', tick: 'done', right: `taken${h.when.start ? ` ${c.f.clock(h.when.start)}` : ''}${n > 1 ? `, ${n}` : ''}` }; }
  if (h.state === 'skipped') return { ...base, tone: 'done', right: 'left out' };
  const due = !h.when.start || h.when.start <= c.now;
  return { ...base, tone: due ? 'attention' : 'plan', ...(due ? { right: 'not marked', tick: 'open' as const, mark: 'Taken' } : {}) };   // before its hour nobody marks it by a slip
}
/** An event that was read from a calendar. It belongs there: Vidura shows it and plans around it, and never changes it (#140). What it does with its own copy alone would only hide that the meeting still stands. */
export const inCalendar = (h: Happening | undefined): boolean => !!h && h.via === 'read' && h.id.startsWith('cal:');
/** A stranger's title: one line of plain text, and not a long one. */
const oneLine = (s: string): string => { const x = [...s.replace(/\p{C}+/gu, ' ').replace(/\s+/g, ' ').trim()]; return x.length > 100 ? `${x.slice(0, 99).join('')}…` : x.join(''); };
/** A row of the day. */
export function dayRow(c: Ctx, h: Happening): Row {
  if (isDose(c.s, h)) return medicineRow(c, h);
  const t = c.s.find(h.thing), row: Row = { id: h.id, name: nameOf(c.s, h), tone: 'plain', ...(goTo(c, h) ? { go: goTo(c, h)! } : {}) };
  // Done on another day than this one was planned for. It is not open here either.
  if (h.state === 'planned' && t?.role === 'task' && t.state === 'done' && h.when.day < c.today) return { ...row, tone: 'done', tick: 'done' };
  const x = roomOf(h, c.w.zone);
  if (h.when.start) row.time = { from: c.f.clock(h.when.start) };
  // A meeting is over when it is over. Nobody is asked whether it was done.
  if (inCalendar(h)) { row.tone = 'theirs'; if (h.when.minutes && h.when.start) { row.note = `till ${c.f.clock(end(c, h))}`; row.time!.to = c.f.clock(end(c, h)); } if (unanswered(h)) row.under = oneLine(h.text ?? ''); return row; }
  if (h.state === 'done') { const right = cameTo(c, h); return { ...row, tone: 'done', ...(right ? { right } : {}), ...(t?.role === 'task' ? { tick: 'done' as const } : {}) }; }
  if (h.state === 'skipped') return { ...row, tone: 'done', right: 'left out' };
  if (x && x[1] <= c.w.now && h.when.day < c.today && t?.role === 'rhythm') return { ...row, tick: 'open' };   // a routine on a day that is over: it can still be marked, and nothing is said about it
  if (x && x[1] <= c.w.now) return { ...row, tone: 'unknown', right: 'not marked', tick: 'open' };
  const pays = spent(h); if (pays && t?.role !== 'task') row.right = c.f.money(pays.n, pays.unit);
  if (t?.role === 'task') { if (h.when.day <= c.today && !h.when.start) row.tick = 'open'; if (h.when.start && h.when.minutes && h.when.minutes >= 45) row.right = planned(c, h.when.minutes); }
  else if (!t && h.when.minutes && h.when.start) { row.note = `till ${c.f.clock(end(c, h))}`; row.time!.to = c.f.clock(end(c, h)); }
  const was = h.moves?.at(-1);
  if (was && livedOn(c.w, was.at) === c.today && was.from.start && was.from.day === h.when.day && was.from.start !== h.when.start) row.note = `was ${c.f.clock(was.from.start)}`;
  const asked = c.groups?.asked(h.id); if (asked) row.note = asked;      // somebody in a group was asked for it, with a plan that stands
  if (!h.when.start && t?.due?.day === c.today) { row.right = 'last day'; row.tone = 'attention'; }
  return row;
}
const end = (c: Ctx, h: Happening): string => wallAt(roomOf(h, c.w.zone)![1], c.w.zone);

export function ruleText(c: Ctx, r: Rule): string {
  if (r.until && r.until === r.from) return c.f.day(r.from, { from: c.today });   // one evening's tablet
  const on = (r.on ?? []).map((d) => weekday(addDays('2026-12-20', d)).slice(0, 3)).join(', ');   // 20 December 2026 is a Sunday
  if (r.freq === 'day') return (r.every ?? 1) === 1 ? 'every day' : r.every === 2 ? 'every other day' : `every ${r.every} days`;
  if (r.freq === 'week' && r.on?.length === 6 && (r.every ?? 1) === 1) return `every day but ${weekday(addDays('2026-12-20', [0, 1, 2, 3, 4, 5, 6].find((d) => !r.on!.includes(d))!))}`;
  if (r.freq === 'week') return (r.every ?? 1) === 1 ? `${on || weekday(r.from).slice(0, 3)}, weekly` : `${on || weekday(r.from).slice(0, 3)}, every ${r.every} weeks`;
  return r.every === 12 ? `${c.f.day(r.from, { from: c.today })}, yearly` : `${(r.monthDay ?? +r.from.slice(8)) === 31 ? 'last day' : `day ${r.monthDay ?? +r.from.slice(8)}`}, ${(r.every ?? 1) > 1 ? `every ${r.every} months` : 'monthly'}`;
}
/** One tablet of one day is kept as a rule that begins and ends on that day. Nothing about it repeats, and nothing may say so. */
export const once = (t: Thing): boolean => t.role === 'rhythm' && !!t.rule?.until && t.rule.until === t.rule.from;
/** What a thing is, in one word beside its name. */
export const kindOf = (t: Thing): string => (once(t) ? L.once : t.forDays ? L.someDays : L.kinds[kindName(t)] ?? t.role);
/** The next planned day of a task, if it has one. */
export const nextDay = (c: Ctx, t: Thing): Happening | undefined => c.s.touching(t.id).filter((h) => h.act === 'do' && h.thing === t.id && h.state === 'planned' && h.when.day >= c.today).sort((a, b) => (a.when.start ?? a.when.day).localeCompare(b.when.start ?? b.when.day))[0];

/** The newest dose of a medicine whose hour has come, by the clock and not by our day: at 00:40 the one of 00:30 has just rung, though our day is still yesterday's. One whose hour is still to come is marked in the day, where its hour stands beside it (V1). */
export const dueDose = (c: Ctx, t: Thing): Happening | undefined => c.s.between(c.today, c.now.slice(0, 10)).filter((h) => h.act === 'do' && h.thing === t.id && (h.state === 'planned' || h.state === 'done') && (h.when.start ?? `${h.when.day}T00:00`) <= c.now).sort((x, y) => ((x.when.start ?? x.when.day) < (y.when.start ?? y.when.day) ? -1 : 1)).at(-1);
/** The next dose whose hour is still to come. */
export const nextDose = (c: Ctx, t: Thing): Happening | undefined => c.s.between(c.today, addDays(c.today, 40)).find((h) => h.act === 'do' && h.thing === t.id && h.state === 'planned' && !!h.when.start && h.when.start > c.now);
/** That one, where somebody may say that they took it already: only in the last four hours before it, also today: a slip in the morning would silence the evening. The one after it is never meant. */
export const earlyDose = (c: Ctx, t: Thing): Happening | undefined => { const h = nextDose(c, t); return h && (roomOf(h, c.w.zone)?.[0] ?? Infinity) <= c.w.now + 240 ? h : undefined; };
/** Which turn of something that repeats is meant by "Done": the first of today that is still open, or else the next one, which is then done early. For opening it again, the last of today that was done. */
export const turnNow = (c: Ctx, t: Thing, done: boolean): Happening | undefined => {
  if (isDose(c.s, t)) { const h = dueDose(c, t); return h?.state === (done ? 'planned' : 'done') ? h : undefined; }
  const of = (from: Day, to: Day, state: 'planned' | 'done') => c.s.between(from, to).filter((h) => h.act === 'do' && h.thing === t.id && h.state === state);
  return done ? of(c.today, c.today, 'planned')[0] ?? of(c.today, addDays(c.today, 40), 'planned')[0] : of(c.today, c.today, 'done').at(-1);
};
/** Is it done? Something that repeats is done for today, and open again tomorrow. */
export const isDone = (c: Ctx, t: Thing): boolean => t.state === 'done' || (t.role === 'rhythm' && (isDose(c.s, t) ? dueDose(c, t)?.state === 'done' : !!turnNow(c, t, false) && !c.s.between(c.today, c.today).some((h) => h.act === 'do' && h.thing === t.id && h.state === 'planned')));
/** Who has a shared task, where it is not the person here. */
export const heldBy = (c: Ctx, t: Thing): string => (t.holder ? `${c.s.find(t.holder)?.name ?? 'Someone else'} holds it` : 'no one yet');
/** A row of the task list: when it will be done, or how long there is. */
export function taskRow(c: Ctx, t: Thing): Row {
  const row: Row = { id: t.id, name: t.name, go: { to: 'task', id: t.id }, tone: 'plain', ...(isDose(c.s, t) ? { dose: true as const } : {}) };
  if (t.with && t.holder !== c.w.me) row.note = heldBy(c, t); else if (!isDose(c.s, t)) row.tick = isDone(c, t) ? 'done' : 'open';   // a dose is marked where its hour stands
  if (t.state === 'done') return { ...row, tone: 'done', ...(t.closed ? { right: c.f.day(livedOn(c.w, t.closed), { from: c.today }) } : {}) };
  if (t.rule) return { ...row, right: ruleText(c, t.rule) };
  const h = nextDay(c, t), due = t.due?.day, day = (d: string) => c.f.day(d, { from: c.today });
  if (due === c.today) return { ...row, right: 'today, last day', tone: 'attention' };
  if (due && due < c.today && !h) return { ...row, right: `was due ${day(due)}`, tone: 'attention' };
  if (h) return { ...row, right: h.when.start && h.when.day === c.today ? `today ${c.f.clock(h.when.start)}` : tonight(h.when.start, c.today) ? `tonight ${c.f.clock(h.when.start!)}` : day(h.when.day) };
  if (due) return { ...row, right: dayNo(due) - dayNo(c.today) < 7 ? `no day, due ${weekday(due).slice(0, 3)}` : `by ${day(due)}` };
  return { ...row, right: 'no day' };
}

/** What repeats and is the person's own to do: one row on the page of tasks, and not one for each day. A class, a visit and a meal have their place in the day, and a payment that only goes out is nothing to do. */
export const isOften = (c: Ctx, t: Thing): boolean => ends(t) && t.state !== 'dropped' && !!t.rule && !t.with && !t.sealed && t.holder === undefined && !goesBy(t.serves, 'sleep') && (isDose(c.s, t) || (t.give !== 'fixed' && t.give !== 'squeeze' && !t.sameDay && (!!t.give || !t.does?.some((e) => e.kind === 'moves'))));
/** Its turn that can be marked now, and when it comes next. All hours of one medicine of one person are one row, and a tick there is for the one dose whose hour it shows. Undefined: nothing of it is still to come. */
export function oftenRow(c: Ctx, all: Thing[]): (Row & { at: string; open: boolean }) | undefined {
  const dose = isDose(c.s, all[0]), due = all.flatMap((t) => (dose ? dueDose(c, t) : c.s.between(c.today, c.today).find((h) => h.act === 'do' && h.thing === t.id && h.state === 'planned')) ?? []).filter((h) => h.state === 'planned'), first = (hs: Happening[]) => hs.sort((a, b) => (at(a) < at(b) ? -1 : 1))[0], at = (h: Happening): string => h.when.start ?? h.when.day;
  const now = first(due), next = now ?? first(all.flatMap((t) => (dose ? nextDose(c, t) : c.s.between(addDays(c.today, 1), addDays(c.today, 400)).find((h) => h.act === 'do' && h.thing === t.id && h.state === 'planned')) ?? [])); if (!next) return undefined;
  const [t] = all, go = goTo(c, t), day = spoken(c.f, next.when.day, c.today, next.when.start), late = dose && !!now;
  return { id: t.id, name: dose ? doseName(c.s, t) : t.name, tone: late ? 'attention' : 'plain', ...(dose ? { dose: true as const } : {}), ...(go ? { go } : {}), ...(now ? { tick: 'open' as const, of: now.id } : {}), ...(late ? { mark: 'Taken' } : {}), right: `${day}${next.when.start ? ` ${c.f.clock(next.when.start)}` : ''}`, at: at(next), open: !!now };
}

/** A day as one thin bar from midnight to midnight, with sleep at both ends: asleep, at work, taken, free. */
export function strip(c: Ctx, day: string): Strip {
  const from = instant(wall(day, '00:00'), c.w.zone), to = instant(wall(addDays(day, 1), '00:00'), c.w.zone), n = to - from, bar = new Uint8Array(n);
  const paint = (h: Happening, k: number) => { const x = roomOf(h, c.w.zone); if (x) for (let i = Math.max(0, x[0] - from); i < Math.min(n, x[1] - from); i++) if (k > bar[i]) bar[i] = k; };
  for (const h of c.s.between(addDays(day, -1), addDays(day, 1))) {
    if (h.act !== 'do' || h.state === 'skipped' || unanswered(h)) continue; const t = c.s.find(h.thing);
    if (goesBy(t?.serves, 'sleep') || h.effects.some((e) => goesBy(e.thing, 'sleep'))) paint(h, 3);
    else if (isWork(t) || h.effects.some((e) => goesBy(e.thing, 'worktime'))) paint(h, 2); else if (!t?.serves) paint(h, 1);
  }
  const kinds = ['free', 'own', 'work', 'sleep'] as const, parts: Strip['parts'] = []; let start = 0;
  for (let i = 1; i <= n; i++) if (i === n || bar[i] !== bar[start]) { parts.push({ kind: kinds[bar[start]], share: (i - start) / n }); start = i; }
  const free = bar.reduce((a, x) => a + (x ? 0 : 1), 0);
  return { parts, spoken: `${c.f.minutes(Math.round(free / 30) * 30)} free` };
}
/** An example as somebody says it where this person is: nobody in London pays 600 for a dinner. */
export const asHere = (c: Ctx, x: string): string => (inTens(c.country) ? x.replace('22,000', '2,200').replace(/(?<![\d,])([46])00(?![\d,])/, '$10') : x);
/** Vidura suggests only what it can do. After a no to the AI, and where there is no way to one, that is what our own buttons say as well. */
export function suggest(c: Ctx, given: string[]): string[] {
  const reads = c.model === 'yes' || c.model === 'ask', name = c.s.find(c.w.me)?.name ?? '';
  return given.filter((x) => (reads || !!ofAButton(x)) && (name || x !== EXAMPLES.you[1])).map((x) => asHere(c, x));
}
