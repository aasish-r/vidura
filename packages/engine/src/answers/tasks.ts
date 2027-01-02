import { addDays, type Clock, dayNo, type Day, doseName, fold, freeTimes, type Happening, isDose, isMoney, isTask, limitsOf, isWork, plansOf, sameDose, type Source, tagKey, type Thing, WORK, thread, type Wall, livedOn, planOf, timeOf, wallAt } from '@vidura/core';
import type { Row } from '../api.ts';
import type { TaskViews } from '../views/tasks.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { paidOn } from './paid.ts';
import { canTag, tagShelves, tagsOf, tagUnder } from './tags.ts';
import { spoken, upper, weekday } from '../format.ts';
import { happening } from '../commands.ts';
import { stillTested } from '../tested.ts';
import { EXAMPLES, L, to } from '../lines.ts';
import { alone, ways } from '../deleting.ts';
import { snoozeRow, snoozeWays } from '../snooze.ts';
import { F, focusHere } from '../focus-now.ts';
import { once, dueDose, earlyDose, ends, goTo, heldBy, inSentence, isDone, isOften, nameOf, oftenRow, nextDay, nextDose, planned, ruleText, standsAt, suggest, taskRow, turnNow, outsider } from './rows.ts';

const own = (c: Ctx, t: Thing) => t.holder === undefined || t.holder === c.w.me;
/** How many of these were open at the end of that day. Unknown if any of them never said when it was made. */
function pileOn(c: Ctx, under: (t: Thing) => boolean, day: Day): number | undefined {
  const all = c.s.things().filter((t) => (t.role === 'task' || (t.role === 'rhythm' && t.holder !== undefined)) && under(t) && own(c, t));
  if (all.some((t) => !t.made || (!isTask(t) && !t.closed))) return undefined;
  // Nothing that was written down is as old as that: then nobody knows how many there were, and it was not none.
  if (![...c.s.things()].some((t) => !!t.made && t.by !== 'vidura' && livedOn(c.w, t.made) <= day)) return undefined;
  return all.filter((t) => livedOn(c.w, t.made!) <= day && (!t.closed || livedOn(c.w, t.closed) > day)).length;
}
/** The hour so many minutes later, on whichever day that is. */
const endClock = (at: string, n: number): string => { const m = (+at.slice(0, 2) * 60 + +at.slice(3, 5) + n) % 1440; return `2026-12-27T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** Soonest first, by the day that the row names: the one it lies on, or else its last day. Of one day first what ends on it, then by the hour, then the order it was written down. The same on every device. */
export const inOrder = (c: Ctx, ts: Thing[]): Thing[] => { const key = (t: Thing) => { const h = nextDay(c, t)?.when; return `${t.rule ? '9' : '1'}|${h?.day ?? t.due?.day ?? '9'}|${t.due?.day ?? '9'}|${h?.start ?? ''}|${t.made ?? '9'}|${t.id}`; }; return [...ts].sort((a, b) => (key(a) < key(b) ? -1 : 1)); };

/** Rows for the page. Two of one name that would read the same get their hour, so that nobody ticks the wrong one (docs/decisions/229). */
function rowsOf(c: Ctx, shown: Thing[], row: (t: Thing) => Row): (ts: Thing[]) => Row[] {
  const face = (r: Row) => `${fold(String(r.name))}|${r.right ?? ''}`, rows = new Map(shown.map((t) => [t.id, row(t)])), seen = new Map<string, number>();
  for (const r of rows.values()) seen.set(face(r), (seen.get(face(r)) ?? 0) + 1);
  return (ts) => inOrder(c, ts).map((t) => { const r = rows.get(t.id)!, at = t.rule ? undefined : nextDay(c, t)?.when.start; return at && seen.get(face(r))! > 1 && !String(r.right).includes(c.f.clock(at)) ? { ...r, right: `${r.right} ${c.f.clock(at)}` } : r; });
}

/** What repeats: one entry for each, and for all hours of one medicine of one person. What can be marked today comes first, then what comes next. */
function oftenOf(c: Ctx): { t: Thing; row: Row; /** A turn of today is still to come, or to be marked. */ today: boolean }[] {
  const by = new Map<string, Thing[]>(); for (const t of c.s.things('rhythm')) if (isOften(c, t)) { const k = isDose(c.s, t) ? `${fold(doseName(c.s, t).trim())}|${t.about ?? c.s.find(t.serves)?.about ?? c.w.me}` : t.id; by.set(k, [...by.get(k) ?? [], t]); }
  return [...by.values()].map((all) => all.sort((a, b) => (a.id < b.id ? -1 : 1))).flatMap((all) => { const row = oftenRow(c, all); return row ? [{ t: all[0], row }] : []; }).sort(({ row: a }, { row: b }) => +b.open - +a.open || (a.at + a.name < b.at + b.name ? -1 : 1)).map(({ t, row: { at, open, ...row } }) => ({ t, row, today: open || at.slice(0, 10) === c.today }));
}

/** So many days a finished task stays on the page, today counted, and so many of the older ones stand there before "Show all". */
const STAYS = 3, OLDER = 5;
/** When it was marked as done, for the order: the change that wrote it. */
const marked = (c: Ctx, id: string): string => c.s.wrote(id, 'state') ?? '';
const markedOn = (c: Ctx, id: string): Day | undefined => { const at = marked(c, id); return at ? livedOn(c.w, wallAt(Math.floor(timeOf(at) / 60_000_000), c.w.zone)) : undefined; };
/** What was finished (the owner, 2 January 2027): a task for three days from the day on which it was marked, and each turn of what repeats until the end of the day on which it was done; one of yesterday that was marked only today stands there today. Each turn is a row of its own, so that a tap takes back that one. The newest stands first. */
function doneOf(c: Ctx): { t: Thing; day: Day; row: Row }[] {
  const from = addDays(c.today, 1 - STAYS), all: { t: Thing; day: Day; row: Row; at: string }[] = [], called = (d: Day) => (d >= c.today ? 'today' : d === addDays(c.today, -1) ? 'yesterday' : weekday(d));
  for (const t of c.s.things('task')) {
    const day = t.state === 'done' && !t.sealed && own(c, t) && t.closed ? livedOn(c.w, t.closed) : undefined;
    if (day && day >= from) all.push({ t, day, at: marked(c, t.id), row: { id: t.id, name: t.name, tone: 'done', tick: 'done', right: called(day), go: { to: 'task', id: t.id }, ...(isDose(c.s, t) ? { dose: true as const } : {}) } });
  }
  for (const h of c.s.between(addDays(c.today, -1), c.now.slice(0, 10) as Day)) {
    const t = h.act === 'do' && h.state === 'done' ? c.s.find(h.thing) : undefined; if (t?.role !== 'rhythm' || !isOften(c, t)) continue;
    const day = livedOn(c.w, h.when.start ?? h.when.day); if (day !== c.today && markedOn(c, h.id) !== c.today) continue;
    const dose = isDose(c.s, t), at = standsAt(c, h), go = goTo(c, h);
    all.push({ t, day, at: marked(c, h.id), row: { id: h.id, name: dose ? doseName(c.s, t) : t.name, tone: 'done', tick: 'done', mark: dose ? 'Taken' : 'Done', right: `${called(day)}${at ? ` ${c.f.clock(at)}` : ''}`, ...(go ? { go } : {}), ...(dose ? { dose: true as const } : {}) } });
  }
  return all.sort((a, b) => (a.day !== b.day ? (a.day > b.day ? -1 : 1) : a.at > b.at ? -1 : 1));
}

const age = (c: Ctx, id: string) => `${c.s.find(id)?.made ?? '9'}|${id}`;
/** Whom or what a word on the page can stand for, while it is not over. */
const lives = (c: Ctx, id: string): Thing | undefined => { const x = c.s.find(id); return x && ['goal', 'project', 'person', 'note'].includes(x.role) && !x.sealed && x.state !== 'done' && x.state !== 'dropped' ? x : undefined; };
/** The words that each task stands under: its goal first, then Work, because the hours rest on it, then the others. A goal has its id for a key, so a new name breaks no address.
 *  A plain word and whom or what has the same name are one word, and Work is always the tag. Two of one name are told apart by who they are, or by a number. */
function wordsOf(c: Ctx, ts: Thing[], work: string) {
  const plain = (k: string) => k.startsWith('tag:'), raw = new Map(ts.map((t) => { const g = planOf(c.s, t); return [t.id, [...(g ? [{ key: g.id, name: g.name }] : []), ...tagShelves(c, t).sort((x, y) => +(y.key === work) - +(x.key === work))]]; }));
  const ids = new Map<string, string[]>(); for (const { key, name } of [...plansOf(c.s).map((g) => ({ key: g.id, name: g.name })), ...[...raw.values()].flat()]) if (!plain(key)) { const k = `tag:${tagKey(name)}`, all = ids.get(k) ?? []; if (!all.includes(key)) ids.set(k, [...all, key]); }
  const labels = new Map<string, string>(); for (const [k, all] of ids) if (k !== work && all.length > 1) { const who = all.map((id) => c.s.find(id)!.text), apart = who.every(Boolean) && new Set(who).size === all.length; [...all].sort((x, y) => (age(c, x) < age(c, y) ? -1 : 1)).forEach((id, i) => { const { name, text } = c.s.find(id)!; if (apart) labels.set(id, `${name}, ${text}`); else if (i) labels.set(id, `${name} ${i + 1}`); }); }
  const atWork = ids.get(work) ?? [], one = (key: string) => (key === work || atWork.includes(key) ? work : ids.get(key)?.[0] ?? key);
  const on = new Map([...raw].map(([id, all]) => [id, all.map((x) => { const key = one(x.key); return { key, name: key === work ? WORK : labels.get(key) ?? c.s.find(key)?.name ?? x.name }; }).filter((x, i, xs) => xs.findIndex((y) => y.key === x.key) === i)]));
  return { one, on: (t: Thing) => on.get(t.id) ?? [], named: (key: string) => lives(c, key === work && atWork.length === 1 ? atWork[0] : key) };
}

export const taskViews: Pick<Impl<TaskViews>, 'tasks' | 'task'> = {
  tasks(c, { filter }) {
    const often = oftenOf(c), ended = doneOf(c), all = [...c.s.things()].filter(isTask), listed = [...all, ...often.map((x) => x.t)], a = to(c.address), work = `tag:${tagKey(WORK)}`, words = wordsOf(c, listed, work);
    const tags = new Map<string, { name: string; n: number }>([[work, { name: WORK, n: 0 }]]);
    for (const t of listed) { const mine = own(c, t); if (mine && isWork(t)) tags.get(work)!.n++; for (const { key, name } of words.on(t)) { if (!tags.has(key)) tags.set(key, { name, n: 0 }); if (mine && !(key === work && isWork(t))) tags.get(key)!.n++; } }
    // The last task under a word was ticked: the list stays where it is, and is empty. An address of a word that is gone shows all.
    const asked = filter && words.one(filter), still = asked && !tags.has(asked) ? tagUnder(c, asked) ?? lives(c, asked)?.name : undefined; if (still) tags.set(asked!, { name: still, n: 0 });
    const at = asked && tags.has(asked) ? asked : '', under = (t: Thing) => !at || (at === work && isWork(t)) || words.on(t).some((x) => x.key === at), shown = all.filter(under), mine = shown.filter((t) => own(c, t));
    const [first, ...rest] = [...tags].map(([k, x]) => ({ key: k, name: x.name, count: x.n }));
    const marks = (t: Thing) => { const more = words.on(t).filter((x) => x.key !== at).map((x) => x.name), del = ways(c, t.id), put = snoozeRow(c, t.id); return { ...(del ? { del } : {}), ...(put ? { snooze: put } : {}), ...(more.length ? { tags: more } : {}) }; }, row = (t: Thing): Row => ({ ...taskRow(c, t), ...marks(t) }), again = often.filter((x) => under(x.t)).map((x) => ({ today: x.today, row: { ...x.row, ...marks(x.t) } }));
    // A word that only finished ones have names no list of its own, so they are asked apart.
    const endedOn = ended.length ? wordsOf(c, [...new Set([...listed, ...ended.map((x) => x.t)])], work) : words, done = ended.filter(({ t }) => !at || (at === work && isWork(t)) || endedOn.on(t).some((x) => x.key === at)), old = done.filter((x) => x.day < c.today).slice(OLDER).map((x) => x.row), near = done.map((x) => x.row).filter((r) => !old.includes(r));
    // What is for today stands together on top, what is late first. All the rest is one list, soonest first, and nothing stands twice (docs/decisions/273). Somebody else's part of today is not the person's to do today.
    const late = (t: Thing) => !!t.due && t.due.day < c.today && !nextDay(c, t), now = (t: Thing) => own(c, t) && (late(t) || t.due?.day === c.today || nextDay(c, t)?.when.day === c.today), today = shown.filter(now), ahead = shown.filter((t) => !now(t)), rows = rowsOf(c, shown, row);
    // The heading says "today", so the row does not.
    const short = ({ right, ...r }: Row): Row => { const when = right?.replace(/^today(?:,? |$)/, ''); return { ...r, ...(when ? { right: when } : {}) }; };
    const top = [...rows(today.filter(late)), ...rows(today.filter((t) => !late(t))), ...again.filter((x) => x.today).map((x) => x.row)].map(short), later = again.filter((x) => !x.today).map((x) => x.row), n = mine.length + again.length, none = !top.length;
    const of = words.named(at), go = goTo(c, of);
    return {
      filters: [{ key: '', name: L.all, count: listed.filter((t) => own(c, t)).length }, first, ...rest.sort((x, y) => y.count - x.count || (x.name < y.name ? -1 : 1))],
      at, ...(of && go ? { open: { text: L.openOf(of.role), go } } : {}), ...(!listed.length && !ended.length ? { example: suggest(c, EXAMPLES.tasks)[0] } : {}),
      line: !shown.length && !again.length ? L.noneHere : !shown.length && !at ? L.onlyAgain(again.length, a) : at === work ? L.atWork(n, none, a) : at ? L.underTag(n, tags.get(at)!.name, none, a) : L.pile(mine.length, today.length ? undefined : pileOn(c, under, addDays(c.today, -30)), a),
      groups: [
        ...(none ? [] : [{ id: 'today', name: L.forToday, kind: c.f.count(top.length, 'thing', 'things'), rows: top }]),
        ...(ahead.length ? [{ id: 'later', name: L.laterOn, kind: c.f.count(ahead.length, 'task', 'tasks'), rows: rows(ahead) }] : []),
        // What has no turn today stands below the tasks, and pushes none of them out of sight.
        ...(later.length ? [{ id: 'again', name: L.comesAgain, rows: later }] : []),
        // Last of all, and last too in what goes along with a sentence: no open task falls out for one that is done.
        ...(done.length ? [{ id: 'done', name: L.finished, rows: near, ...(old.length ? { rest: { label: L.showAll(done.length), rows: old } } : {}) }] : []),
      ], ask: L.whichDel,
    };
  },

  task(c, { id, turn }) {
    const t = c.s.find(id), h0 = t ? undefined : happening(c, id), del = ways(c, id, turn), put = snoozeWays(c, id, turn), delOf = { ...(del ? { del: { ask: del[0]?.ask ?? L.whichDel, ways: del.map(({ id, label }) => ({ id, label })) } } : {}), ...(put ? { snooze: put } : {}) };
    // An appointment is one happening and no thing. Its page says when it is, and there it is moved or deleted.
    if (h0 && alone(c, h0)) return { title: nameOf(c.s, h0), done: h0.state === 'done', notes: [], thread: [], buttons: [], ...delOf, ...(source(c, h0.from) ? { source: source(c, h0.from)! } : {}), facts: [{ label: h0.state === 'done' ? 'Done' : 'Planned', value: `${upper(spoken(c.f, h0.when.day, c.today, h0.when.start))}${h0.when.start ? `, ${c.f.clock(h0.when.start)}` : ''}` }, ...(h0.when.minutes ? [{ label: 'Takes', value: planned(c, h0.when.minutes) }] : [])] };
    if (!t) return { title: '', done: false, notes: [], facts: [], thread: [], buttons: [] };   // forgotten, perhaps on another device while the page was open
    const done = isDone(c, t), h = nextDay(c, t), paid = paidOn(c, id), due = t.due?.day, parent = planOf(c.s, t) ?? c.s.find(t.parent), pays = t.does?.find((e) => e.kind === 'moves' && isMoney(e.unit) && e.n! > 0);
    const notes: { text: string; tone?: 'attention' }[] = [];
    if (!done && due === c.today) notes.push({ text: L.lastDayToday, tone: 'attention' });
    if (!done && !h && !t.rule && due !== c.today) notes.push({ text: L.noDayYet });
    const others = !!t.with && t.holder !== c.w.me; if (others && !done) notes.push({ text: `${upper(heldBy(c, t))}.` });
    const waited = t.made && !h && !due && !t.rule ? Math.floor((dayNo(c.today) - dayNo(livedOn(c.w, t.made))) / 7) : 0;
    const day = (d: Day) => d === c.today ? `Today, ${c.f.day(d, { long: true }).replace(/^\S+ /, '')}` : c.f.day(d, { long: true });
    const facts: TaskViews['task']['out']['facts'] = [
      ...(pays ? [{ label: 'Amount', value: c.f.money(pays.n!, pays.unit!), field: 'amount', raw: pays.n }] : []),
      ...(due ? [{ label: 'Due', value: day(due) + (t.due!.at ? `, ${t.due!.at}` : ''), field: 'due', raw: t.due }] : []),
      ...(h && !(h.when.day === due && !h.when.start) ? [{ label: 'Planned', value: h.when.start ? `${upper(spoken(c.f, h.when.day, c.today, h.when.start))}, ${c.f.clock(h.when.start)}` : upper(spoken(c.f, h.when.day, c.today)) }] : []),
      ...(done && t.rule ? [{ label: 'Done', value: 'Today' }] : []),                       // before what it repeats by, because "You said it yesterday" under the card is about that
      ...(t.give === 'hold' && t.rule?.at ? [{ label: L.limits.hoursOf, value: `${t.rule.on?.length ? [...t.rule.on].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => weekday(addDays('2026-12-27', d)).slice(0, 3)).join(', ') : ruleText(c, t.rule)}, ${c.f.clock(`${c.today}T${t.rule.at}`)} to ${c.f.clock(endClock(t.rule.at, t.rule.minutes ?? 0))}` }, ...(t.forDays ? [{ label: L.limits.onlyOn, value: L.limits.fromTo(c.f.day(t.rule.from, { from: c.today }), c.f.day(t.rule.until!, { from: c.today })) }] : [])] : t.rule ? [{ label: once(t) ? upper(L.once) : t.state === 'dropped' ? 'Repeated' : 'Repeats', value: `${upper(ruleText(c, t.rule))}${t.rule.at ? `, ${c.f.clock(`${c.today}T${t.rule.at}`)}` : ''}` }] : []),
      ...(t.minutes ? [{ label: 'Takes', value: planned(c, t.minutes), field: 'minutes', raw: t.minutes }] : []),
      ...(paid ? [{ label: 'Spent', value: paid.sum }] : []),
      ...(t.text ? [/^for /i.test(t.text) ? { label: 'For', value: upper(t.text.slice(4)), field: 'text', raw: t.text } : { label: 'About', value: t.text, field: 'text', raw: t.text }] : []),
      ...(parent ? [{ label: 'Part of', value: parent.name, field: 'parent', raw: parent.id }] : []),
      ...(done && !t.rule ? [{ label: 'Done', value: upper(spoken(c.f, t.closed ? livedOn(c.w, t.closed) : c.today, c.today)) }] : []),
    ];
    const l = t.give === 'hold' ? limitsOf(c.s) : undefined; if (l) facts.push({ label: L.limits.day, value: L.limits.hours(l.day) }, { label: L.limits.extra, value: L.limits.hours(l.extra) });
    const dose = t.role === 'rhythm' && isDose(c.s, t), ended = t.role === 'rhythm' && t.state === 'dropped', due1 = dose && !ended ? dueDose(c, t) : undefined, next = dose && !ended ? nextDose(c, t) : undefined;
    // Which dose it is stands on the button, and before the hour there is none: then the next one stands in its place.
    if (ended) notes.push({ text: stopLine(c, t) }); else if (next && due1?.state !== 'planned') notes.push({ text: L.nextAt(spoken(c.f, next.when.day, c.today), c.f.clock(next.when.start!)) });
    const soon = dose && !ended && due1?.state !== 'planned' && !(t.holder && !own(c, t)) ? earlyDose(c, t) : undefined;
    // A class is not over before it began: "Done" is for its turn of today, once that has come.
    const begun = t.give !== 'fixed' || c.s.between(c.today, c.today).some((x) => x.thing === t.id && x.act === 'do' && x.state === 'planned' && (x.when.start ?? '') <= c.now);
    const buttons: TaskViews['task']['out']['buttons'] = ended || l ? [] : dose ? (t.holder && !own(c, t)) ? [] : [...(!due1 ? [] : [due1.state === 'done' ? { key: 'reopen' as const, label: 'Open it again', of: due1.id } : { key: 'done' as const, label: due1.when.start ? L.takenAt(c.f.clock(due1.when.start), due1.when.start.slice(0, 10) < c.now.slice(0, 10)) : 'Taken', of: due1.id }]), ...(soon ? [{ key: 'early' as const, label: L.already, of: soon.id }] : [])] : done ? [{ key: 'reopen', label: 'Open it again' }] : t.holder && !own(c, t) ? [] : [
      ...(t.role !== 'rhythm' || (begun && turnNow(c, t, true)) ? [{ key: 'done' as const, label: pays ? L.paid : 'Done' }] : []), ...(h?.when.day === c.today || due === c.today ? [{ key: 'not-today' as const, label: 'Not today' }] : !h && !t.rule ? [{ key: 'place' as const, label: 'Find it a place' }] : []), ...(t.role === 'task' && focusHere(c)?.h.thing !== id ? [{ key: 'focus' as const, label: F.begin }] : [])];
    const free = buttons.some((b) => b.key === 'place') ? freeTimes(c.w, t).map((at) => ({ day: at.slice(0, 10) as Day, at: at.slice(11, 16) as Clock, label: `${upper(spoken(c.f, at.slice(0, 10) as Day, c.today, at as Wall))}, ${c.f.clock(at)}` })) : [];
    return {
      title: t.name, ...(free.length ? { free: { ask: L.whenPlace, times: free, other: L.anotherTime } } : {}), ...delOf, ...(canTag(t) ? { tags: tagsOf(c, t) } : {}), ...(paid ? { given: paid.rows } : {}), ...(dose ? { dose: true as const } : {}), ...(l ? { limits: { button: L.limits.button, day: { label: L.limits.day, text: L.limits.hours(l.day), value: String(l.day / 60) }, extra: { label: L.limits.extra, text: L.limits.hours(l.extra), value: String(l.extra / 60) }, set: L.limits.set } } : {}), ...stillTested(dose), done, notes, facts, buttons, ...(ended ? { ended } : t.role === 'rhythm' && ends(t) && !(t.holder && !own(c, t)) ? { stop: L.stopThis } : {}),
      ...(waited >= 3 && !done && !others ? { line: L.waited(waited) } : {}), ...(source(c, t.from) ? { source: source(c, t.from)! } : {}),
      thread: thread(c.s, id).map((x) => ({ who: x.by === c.w.me ? 'You' : c.s.find(x.by)?.name ?? 'Vidura', when: x.when.day === c.today && x.when.start ? c.f.clock(x.when.start) : c.f.day(x.when.day, { from: c.today }), text: x.text ?? '' })),
    };
  },
};

/** What is said when something that repeats was stopped. A medicine is named, and so are its other hours: they ring on, and nobody may think that they do not. */
export function stopLine(c: Ctx, t: Thing): string {
  const dose = isDose(c.s, t), never = !dose && !t.rule?.at, name = dose ? doseName(c.s, t) : '';
  const rests = dose ? c.s.things('rhythm').filter((x) => x.id !== t.id && x.state !== 'dropped' && !!x.rule?.at && isDose(c.s, x) && sameDose(doseName(c.s, x), name) && (!x.rule.until || x.rule.until >= c.today)).map((x) => c.f.clock(`${c.today}T${x.rule!.at}`)).sort() : [];
  return L.stoppedNow(name, t.rule?.at ? c.f.clock(`${c.today}T${t.rule.at}`) : '', [...new Set(rests)], never);
}

/** "Why do you think this?", for what was read in a mail: the one sentence it stands in. */
export const mailWords = (c: Ctx, h: Happening): string | undefined => { const s = h.from?.findLast((x) => x.id.startsWith('mail:') && x.words); return s?.words ? L.mailWhy(spoken(c.f, h.when.day, c.today), s.words) : undefined; };

/** "You said it today, 08:05." Where a record came from, in words, and the way back to it. */
export function source(c: Ctx, from: Source[] | undefined): { text: string; go?: Row['go'] } | undefined {
  const s = from?.at(-1), r = s && c.s.get(s.id); if (!s) return undefined;
  const h = r && !('role' in r) ? r as Happening : undefined, t = r && 'role' in r ? r as Thing : undefined, day = h?.when.day ?? (t?.made && livedOn(c.w, t.made)), when = day ? spoken(c.f, day, c.today) : undefined, go = goTo(c, r);
  const theirs = outsider(c, r); if (theirs) return { text: theirs.who ? `${L.fromWhom(theirs.who)}${when ? `, ${when}` : ''}.` : `${L.sharedWithYou}${when ? ` ${when}` : ''}.`, ...(go ? { go } : {}) };
  const read = s.as === 'statement' || s.as === 'app' ? 'a statement' : s.as === 'bank mail' || s.as === 'shop mail' ? 'a mail' : undefined; if (!read && !['said', 'note', 'device', 'helper'].includes(s.as)) return undefined;   // a kind of witness that a later version added
  if (s.id.startsWith('mail:') && s.words) return { text: L.mailWhy(when ?? '', s.words) };
  const text = s.as === 'said' ? `You said it${when ? ` ${when}` : ''}${h?.when.start ? `, ${c.f.clock(h.when.start)}` : ''}.` : s.as === 'note' ? `From your note${t ? ` “${t.name}”` : ''}.` : s.as === 'device' ? 'Measured on this phone.' : s.as === 'helper' ? 'From a helper.' : `Read on this phone from ${read}${when ? ` of ${when}` : ''}.`;
  return { text, ...(go ? { go } : {}) };
}
