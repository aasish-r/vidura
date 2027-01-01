import { couldBeTask } from '@vidura/assistant/could-be';
import { roomOf, addDays, unanswered, type Day, day as dayOf, dayNo, doseName, dow, giveOf, type Happening, isDose, isNight, noDay, wallAt, goesBy, livedOn, pageOf, type Thing } from '@vidura/core';
import type { Row } from '../api.ts';
import type { DayViews } from '../views/day.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { CONSENT, canBeTask, replyOf, waitedOut, waits } from '../reply.ts';
import { say } from '@vidura/assistant/lines';
import { openHours } from '../open-hour.ts';
import { atText, folded, saidOn } from './said.ts';
import { inWords, tonight, upper, weekday } from '../format.ts';
import { focusCard, focusOffer } from '../focus-now.ts';
import { L, to } from '../lines.ts';
import { ways } from '../deleting.ts';
import { snoozeRow } from '../snooze.ts';
import { READ } from '../opens.ts';
import { calendarLine, reads } from './reads.ts';
import { dayRow, ends, goTo, inCalendar, inSentence, nameOf, standsAt, strip } from './rows.ts';

const EN = { address: '', lang: 'en' as const };
/** Measured in passing (the phone during deep work, an evening of screens). It has a line of its own and is not a row of the day. */
export const inPassing = (c: Ctx, h: Happening) => h.effects.some((e) => goesBy(e.thing, 'screen') || c.s.find(e.thing)?.serves);
export const isSleep = (h: Happening) => h.effects.some((e) => goesBy(e.thing, 'sleep'));
const minutesPast = (c: Ctx, h: Happening) => roomOf(h, c.w.zone)![1];

/** Time asleep. From lights out to getting up is longer, when a watch has seen the times awake. */
export const asleepFor = (h: Happening): number => h.effects.find((e) => goesBy(e.thing, 'sleep'))?.n ?? h.when.minutes ?? 0;
/** The night that ended on this day, as it was measured. */
export const nightBefore = (c: Ctx, d: Day): Happening | undefined => c.s.between(d, d).filter((h) => h.state === 'done' && isSleep(h)).sort((a, b) => asleepFor(b) - asleepFor(a))[0];
/** Short beside this person's own nights, and not beside anyone's idea of a good one. */
export function isShort(c: Ctx, h: Happening): boolean {
  const own = c.s.touching('sleep').filter((x) => x.state === 'done' && x.when.day < h.when.day && x.when.day >= addDays(h.when.day, -28)).map(asleepFor).sort((a, b) => a - b);
  return own.length >= 7 && asleepFor(h) <= own[Math.floor(own.length / 2)] - 25;
}
/** Does anybody follow this sleep: a phone that may read it, or the person who told a night? For everybody else a missing night is nothing that is missing, and the band asked them what it was (the owner, 31 December). */
const sleepKept = (c: Ctx): boolean => reads(c, 'health') || c.s.touching('sleep').some((h) => h.state === 'done');
function sleptBefore(c: Ctx, d: Day): DayViews['day']['out']['sleptBefore'] {
  const h = nightBefore(c, d), go = { to: 'night' as const, day: addDays(d, -1) };
  if (h) return { text: `Slept ${c.f.minutes(asleepFor(h))}`, known: true, ...(h.when.start ? { up: `Up ${c.f.clock(wallAt(minutesPast(c, h), c.w.zone))}`, out: `Lights out ${c.f.clock(h.when.start)}` } : {}), ...(isShort(c, h) ? { short: true as const } : {}), go };
  const ahead = d > c.today ? nightAhead(c, addDays(d, -1)) : undefined;
  if (!ahead && (d > c.today || !hereBefore(c, d) || !sleepKept(c))) return undefined;   // the night before a day ahead has not been: there is nothing that could have been seen
  return ahead ? { text: `Sleep until ${c.f.clock(wallAt(minutesPast(c, ahead), c.w.zone))}`, known: true } : { text: d === c.today ? L.sleepNotSeen : L.nightNotSeen, known: false, go };
}
const nightAhead = (c: Ctx, d: Day) => c.s.between(d, d).find((h) => isNight(c.s, h) && h.state === 'planned' && !!h.when.start);
export function sleepAfter(c: Ctx, d: Day): DayViews['day']['out']['sleepAfter'] {
  const h = nightAhead(c, d); if (!h) return undefined;
  return { text: `Lights out ${c.f.clock(h.when.start!)}`, note: `${c.f.minutes(h.when.minutes ?? 0)} to ${c.f.clock(wallAt(minutesPast(c, h), c.w.zone))}` };
}

/** Something of one's own today that an event of the calendar overlaps, and neither is over (#140). The first one: the page has room for one line. What gives way by itself, such as dinner, is not named. */
function runsInto(c: Ctx): { mine: Happening; line: string } | undefined {
  const all = c.s.between(c.today, c.today).filter((h) => h.act === 'do' && !h.focus && h.state === 'planned' && h.when.start && roomOf(h, c.w.zone)![1] > c.w.now), at = (h: Happening) => roomOf(h, c.w.zone)!;
  const own = all.filter((h) => { const t = c.s.find(h.thing), give = giveOf(c.s, h); return !inCalendar(h) && !isNight(c.s, h) && !t?.serves && give !== 'hold' && give !== 'squeeze' && (!t || t.role === 'task' || ends(t)); });
  for (const mine of own) for (const h of all.filter((x) => inCalendar(x) && !unanswered(x))) { const [a, b] = at(mine), [x, y] = at(h); if (x >= b || a >= y) continue;
    const name = nameOf(c.s, h).trim(); return { mine, line: L.runsInto(inSentence(nameOf(c.s, mine)), name.length > 48 ? `${name.slice(0, 47).trimEnd()}…` : name, c.f.clock((a < x ? h : mine).when.start!), Math.sign(a - x)) }; }
  return undefined;
}
/** Put off today, on its last day, and not done: it keeps one quiet row until the day is over, or the day would look free of it. Only what somebody took off, and not what an Undo did. */
function putOff(c: Ctx): Thing[] {
  const due = c.s.things('task').filter((t) => t.due?.day === c.today && t.state !== 'done' && t.state !== 'dropped' && (!t.holder || t.holder === c.w.me)), today = (d: Day | undefined) => d === c.today;
  return due.filter((t) => { const hs = c.s.touching(t.id).filter((h) => h.act === 'do' && h.thing === t.id); return !hs.some((h) => h.state === 'planned' && today(h.when.day))
    && (c.s.takenOff(t.id).some((h) => h.state === 'planned' && today(h.when.day) && !c.s.history.get(c.s.wrote(h.id, 'gone') ?? '')?.undoes) || hs.some((h) => h.state === 'planned' && h.when.day > c.today && !!h.moves?.some((m) => today(m.from.day)))); });
}
const putOffRow = (c: Ctx, t: Thing): Row => { const del = ways(c, t.id); return { id: t.id, name: t.name, note: L.putOff, right: L.itsLastDay, tone: 'attention', tick: 'open', go: { to: 'task', id: t.id }, ...(del ? { del } : {}) }; };
/** What is left of today, in one sentence. A short night is named without an address, as health always is. */
function line(c: Ctx, parts: ReturnType<typeof dayOf>, night: Happening | undefined): string | undefined {
  const a = to(c.address), at = (h: Happening) => c.f.clock(h.when.start!), role = (h: Happening) => c.s.find(h.thing)?.role;
  const ahead = parts.below.filter((h) => !unanswered(h) && roomOf(h, c.w.zone)![0] > c.w.now), tasks = ahead.filter((h) => role(h) === 'task'), big = tasks.filter((h) => (h.when.minutes ?? 0) >= 45);
  if (night && isShort(c, night) && c.f.clock(wallAt(c.w.now, c.w.zone)) < '12:00') return L.shortNight(c.f.minutes(asleepFor(night)));
  const moved = ahead.map((h) => ({ h, times: new Set((h.moves ?? []).map((m) => m.from.day).filter((d) => d !== h.when.day)).size })).find((x) => x.times && role(x.h) === 'task');
  if (moved) return L.movedHere(nameOf(c.s, moved.h), at(moved.h), moved.times, a);
  // An evening with a concert in it is not free, whoever wrote the concert down.
  const evening = parts.below.some((h) => !role(h) && roomOf(h, c.w.zone)![0] > c.w.now && wallAt(roomOf(h, c.w.zone)![1], c.w.zone) > `${c.today}T17:00`);
  if (big.length === 1 && !evening) return L.freeAfterOne(inSentence(nameOf(c.s, big[0]), 'one'), a);
  if (big.length > 1 && !evening) return L.freeAfterSome(big.length, a);
  const out = ahead.filter((h) => !role(h));
  // Nobody is told that nothing waits above a tablet or a reminder that does. The frame of a day, as dinner, waits for nobody.
  const asks = (h: Happening) => { if (unanswered(h)) return false; const t = c.s.find(h.thing); return isDose(c.s, h) || t?.role !== 'rhythm' || (ends(t) && !t.sameDay && !t.serves && t.give !== 'squeeze'); };
  const open = [...parts.notMarked, ...parts.noHour, ...parts.below].filter(asks), next = ahead.find(asks), only = (h: Happening) => open.every((x) => x.id === h.id) ? L.onlyThis(nameOf(c.s, h), at(h), a) : L.isAt(isDose(c.s, next!) ? doseName(c.s, next!) : nameOf(c.s, next!), at(next!));
  if (out.length) return only(out[0]);
  const last = parts.noHour.find((h) => c.s.find(h.thing)?.due?.day === c.today);
  if (last) return L.lastDay(upper(inSentence(nameOf(c.s, last))), !open.some((h) => isDose(c.s, h)));
  if (tasks.length) return only(tasks[0]);
  if (next) return L.isAt(isDose(c.s, next) ? doseName(c.s, next) : nameOf(c.s, next), at(next));
  if ((open.length || parts.below.some(unanswered)) && (parts.above.length || parts.below.length || parts.notMarked.length)) return L.nothingAhead;
  return parts.above.length || parts.below.length ? L.freeAlready(a, c.now.slice(11)) : undefined;
}

/** The happenings of a day worth naming when there is room for two: what is hers to do, not the frame of the day. */
const notable = (c: Ctx, d: Day): Happening[] => c.s.between(d, addDays(d, 1)).filter((h) => {
  if (pageOf(c.w, h) !== d || h.act !== 'do' || h.state !== 'planned' || !h.when.start || h.via === 'read') return false;
  const t = c.s.find(h.thing), give = giveOf(c.s, h);
  return !(give === 'hold' || give === 'squeeze' || t?.sameDay || t?.serves || isNight(c.s, h) || (t?.holder && t.holder !== c.w.me));
});
export const placedTasks = (c: Ctx, from: Day, until: Day): Happening[] => c.s.between(from, until).filter((h) => h.act === 'do' && h.state === 'planned' && c.s.find(h.thing)?.role === 'task');
/** Monday to Sunday around a day. */
export const weekOf = (d: Day): [Day, Day] => { const mon = addDays(d, -((dow(d) + 6) % 7)); return [mon, addDays(mon, 6)]; };

function restOfWeek(c: Ctx): DayViews['day']['out']['rest'] {
  const [, sunday] = weekOf(c.today), rows: NonNullable<DayViews['day']['out']['rest']>['rows'] = [];
  for (let d = addDays(c.today, 1); d <= sunday; d = addDays(d, 1)) {
    const hs = notable(c, d), more = hs.length - 2, right = hs.slice(0, 2).map((h) => `${nameOf(c.s, h)} ${c.f.clock(h.when.start!)}`).join(' · ') + (more > 0 ? ` · ${more} more` : '');
    rows.push({ id: d, name: c.f.day(d, { from: d === c.today ? c.today : `${d.slice(0, 7)}-00` }), ...(right ? { note: right } : {}), go: { to: 'day', day: d }, tone: 'plan', strip: strip(c, d) });
  }
  if (!noDay(c.s, c.w.me, c.today).length && !c.s.between(addDays(c.today, 1), addDays(sunday, 7)).some((h) => h.act === 'do')) return undefined;
  const placed = placedTasks(c, addDays(sunday, 1), addDays(sunday, 7)).length, loose = noDay(c.s, c.w.me, c.today).length;
  return { text: c.f.count(rows.length, 'day', 'days'), rows, next: { name: 'Next week', text: [`${placed} placed`, ...(loose ? [`${loose} without a day`] : [])].join(', '), ...(loose ? { button: 'Place them', say: 'Plan my week' } : {}) } };
}

export const dayViews: Pick<Impl<DayViews>, 'day'> = {
  day(c, { day: d }) {
    const all = dayOf(c.w, d), isToday = d === c.today, on = isToday ? focusCard(c) : undefined, hid = new Set(c.s.between(addDays(d, -1), addDays(d, 1)).flatMap((h) => (h.focus && h.state !== 'skipped' ? [...(h.focus.block ? [h.focus.block] : []), ...(h.id === on?.card.id ? [h.id] : [])] : []))), rid = (hs: Happening[]) => (hid.size ? hs.filter((h) => !hid.has(h.id)) : hs), parts = { ...all, above: rid(all.above), notMarked: rid(all.notMarked), below: rid(all.below) }, night = nightBefore(c, d);
    const above = [...parts.above.filter((h) => !isSleep(h) && !inPassing(c, h)), ...parts.notMarked].sort((x, y) => (standsAt(c, x) ?? '') < (standsAt(c, y) ?? '') ? -1 : 1);
    const below = parts.below.filter((h) => !isNight(c.s, h) && (giveOf(c.s, h) !== 'hold' || d > c.today)), frame = (h: Happening) => { const t = c.s.find(h.thing); return !!t && (giveOf(c.s, h) === 'squeeze' || !!t.sameDay || !!t.serves); }, can = (h: Happening) => (h.state === 'planned' && !frame(h) ? ways(c, h.thing ?? h.id, h.id) : undefined), rows = (hs: Happening[]): Row[] => hs.map((h) => { const del = can(h), put = isToday && h.state === 'planned' && !frame(h) ? snoozeRow(c, h.thing ?? h.id, h.id) : undefined; return { ...dayRow(c, h), ...(del ? { del } : {}), ...(put ? { snooze: put } : {}) }; });   // what is done is deleted on its own page: the past of a day is there to be read, and dinner is its frame
    // One thing at most stands out: the longest task still ahead of her today.
    const chief = isToday ? below.filter((h) => c.s.find(h.thing)?.role === 'task' && (h.when.minutes ?? 0) >= 45).sort((x, y) => y.when.minutes! - x.when.minutes!)[0] : undefined;
    // While the hour of a medicine is open, nobody is told that nothing is fixed.
    // What the server has decided about medicines waits here until they have read it: before that nothing ends (opens.ts).
    const ending = isToday && c.ends && !c.ends.read ? [{ id: READ, said: c.ends.names.join(', '), text: L.medicines.ends(c.f.day(c.ends.day, { long: true })), options: [{ key: 'read', label: L.medicines.read }], notice: true as const }] : [];
    const asks = isToday ? [...ending, ...c.coach?.tonight(c) ?? [], ...openHours(c).open.reverse().map(({ h, r }) => ({ id: h.id, said: h.text ?? '', text: r.question!.text, options: r.question!.options.map(({ key, label }) => ({ key, label })), mayRing: true as const }))] : [];
    const put = isToday ? putOff(c) : [], loose = isToday ? noDay(c.s, c.w.me, c.today).filter((t) => !put.includes(t)) : [], bare = !above.length && !parts.noHour.length && !below.length, young = isToday && !firstDay(c);
    const hit = isToday ? runsInto(c) : undefined, begins = hit && hit.mine.when.start! > c.now ? goTo(c, hit.mine) : undefined;
    const first = isToday ? firstPage(c, bare) ?? back(c) : undefined, said = on?.line ?? first ?? (isToday ? hit?.line ?? line(c, parts, night) : undefined), slept = sleptBefore(c, d), rest = isToday ? restOfWeek(c) : undefined;
    return {
      title: c.f.day(d, { long: true }), isToday, whichDel: L.whichDel, ...(isToday ? {} : { away: L.away(dayNo(d) - dayNo(c.today)) }), ...(d > c.today ? { could: L.forDay(dayNo(d) - dayNo(c.today) < 7 ? weekday(d) : c.f.day(d, { long: true }).replace(/^\S+ /, '')) } : d < c.today && saidOn(c, d).length ? { words: { to: 'words' as const, day: d } } : {}), ...(on ? { focus: on.card } : {}), ...((o) => (o ? { begin: { id: o.id, text: o.text, yes: o.yes, no: o.no } } : {}))(isToday && !on ? focusOffer(c) : undefined), ...(said && (!bare || first || on) ? { line: said } : {}), ...(hit && begins && !first && !on ? { offer: { label: L.moveIt(inSentence(nameOf(c.s, hit.mine))), go: begins } } : {}),
      ...(isToday ? { now: c.f.clock(wallAt(c.w.now, c.w.zone)), nowLabel: 'now', ...calendarLine(c) } : {}),
      ...(asks.length ? { asks } : {}),
      // They said yes when less went to the AI. It is asked once more, here at the next opening, and until then nothing goes (#192).
      ...(isToday && c.model === 'ask' && c.s.find(CONSENT)?.state === 'open' ? { agree: { ask: say('mayGo', {}, EN), what: say('mayGoAgain', {}, EN), gets: say('mayGoGets', {}, EN), who: say('mayGoWho', {}, EN), more: say('mayGoMore', {}, EN), without: say('mayGoWithout', {}, EN), yes: say('mayGoYes', {}, EN), no: say('mayGoNo', {}, EN) } } : {}),
      ...(slept ? { sleptBefore: slept } : {}), above: rows(above), today: rows(parts.noHour), ...(put.length ? { putOff: put.map((t) => putOffRow(c, t)) } : {}), below: rows(below).map((r) => r.id === chief?.id ? { ...r, strong: true as const } : r),
      ...(d >= c.today && sleepAfter(c, d) ? { sleepAfter: sleepAfter(c, d)! } : {}),
      ...(isToday && c.doubts?.().length ? { doubts: c.doubts().map((x) => ({ id: x.id, line: say('isSecret', {}, x.voice), note: say('doubtWaits', {}, x.voice), at: atText(c, { when: { day: x.day, start: x.now } }), show: say('showIt', {}, x.voice), go: { to: 'turn' as const, id: x.id } })) } : {}),
      ...(bare && !first && !on && !asks.length ? { empty: d < c.today ? L.nothingWritten : !isToday ? L.nothingThen : c.place.coming ? L.keys.coming : young ? L.nothingYet : L.nothingFixed(loose.length) } : {}),
      // "One thing has no day", and right under it stands which one.
      ...(isToday && bare && !first && !on && !asks.length && !c.place.coming && !young && loose.length ? { loose: loose.slice(0, 3).map((t) => ({ id: t.id, name: t.name, tone: 'plain' as const, go: { to: 'task' as const, id: t.id } })) } : {}),
      ...(rest ? { rest } : {}),
      ...(unread(c, d).length ? { waiting: unread(c, d).map((h) => ({ id: h.id, text: h.text ?? '', note: L.waitingFor(waitedOut(h, c.today) ? 'held' : replyOf(h)!.waits!), ...(canBeTask(h) && couldBeTask(h.text ?? '') ? { held: true as const } : {}) })) } : {}),
    };
  },
};
/** The first days, before a day has much in it. On the first evening the page is closed with a count, and a day with nothing fixed names the next thing that is. */
function firstPage(c: Ctx, bare: boolean): string | undefined {
  const old = firstDay(c), n = old && c.today === old && c.now.slice(11) >= '20:00' ? keptToday(c) : 0; if (!n && (!bare || !old || dayNo(c.today) - dayNo(old) >= 7)) return undefined;
  const h = c.s.between(addDays(c.today, 1), addDays(c.today, 14)).filter((x) => x.act === 'do' && x.state === 'planned' && x.via === 'said' && !x.thing).sort((x, y) => (x.when.start ?? x.when.day) < (y.when.start ?? y.when.day) ? -1 : 1)[0];
  const next = h && `${inSentence(nameOf(c.s, h))} is ${tonight(h.when.start, c.today) ? 'tonight' : h.when.day === addDays(c.today, 1) ? 'tomorrow' : `on ${weekday(h.when.day)}`}`, near = h && h.when.day <= addDays(c.today, 6);
  return n ? L.firstPage(upper(inWords(n)), n, near ? next : undefined) : near ? L.nextIs(upper(next!)) : undefined;
}
/** Back after a week or more without a word or a tick: one line says what has a date. The days between are blank, and nobody counts them.
 *  "The rest can wait" is only said when it is so: not beside a medicine, and not beside what is late. */
function back(c: Ctx): string | undefined {
  if (c.place.coming || c.s.between(addDays(c.today, -7), addDays(c.today, -1)).some((h) => h.act === 'said' || (h.via !== 'read' && (h.state === 'done' || h.state === 'skipped'))) || !hereBefore(c, addDays(c.today, -7))) return undefined;
  const until = addDays(c.today, 6), near = (d: Day) => d === c.today ? 'today' : d === addDays(c.today, 1) ? 'tomorrow' : weekday(d), tasks = c.s.things('task').filter((t) => t.state !== 'done' && t.state !== 'dropped' && (!t.holder || t.holder === c.w.me));
  const by = tasks.filter((t) => t.due && t.due.day >= c.today && t.due.day <= until).map((t) => ({ day: t.due!.day, at: '~', id: t.id, thing: within(t.name), when: t.due!.day === c.today ? 'today' : `by ${near(t.due!.day)}` }));
  // What comes round every week or every day is not news, and a medicine is never the thing that is named here.
  const coming = c.s.between(c.today, until).filter((h) => h.act === 'do' && h.state === 'planned' && h.via !== 'read' && !isNight(c.s, h) && (!h.when.start || h.when.start > c.now)), hers = (h: Happening) => { const t = c.s.find(h.thing), give = giveOf(c.s, h); return give !== 'hold' && give !== 'squeeze' && !isDose(c.s, h) && t?.role !== 'rhythm' && !t?.serves && !(t?.holder && t.holder !== c.w.me) && !by.some((x) => x.id === h.thing); };
  const on = coming.filter(hers).map((h) => { const day = pageOf(c.w, h); return { day, at: h.when.start ?? '~', id: h.id, thing: within(nameOf(c.s, h)), when: day <= addDays(c.today, 1) ? near(day) : `on ${near(day)}` }; });
  const all = [...by, ...on].sort((x, y) => (x.day + x.at < y.day + y.at ? -1 : 1)), one = all[0]; if (!one) return undefined;
  const { thing, when } = one, late = tasks.some((t) => (t.due && t.due.day < c.today) || c.s.touching(t.id).some((h) => h.thing === t.id && h.state === 'planned' && h.when.day < c.today));
  return all.length > 1 ? say('dayBackSome', { n: upper(inWords(all.length)), thing, when }, PLAIN) : say(late || coming.some((h) => !hers(h) && h.when.start) ? 'dayBackOnly' : 'dayBack', { thing, when }, PLAIN);
}
/** A name in the middle of a sentence. */
const within = (name: string): string => inSentence(name).replace(/^(?:The|A|An|My) /, (x) => x.toLowerCase());
const PLAIN = { address: '', lang: 'en' as const };
/** What the sentences of today made, as the rows under their answers count it. */
const keptToday = (c: Ctx): number => folded(saidOn(c, c.today).flatMap((h) => c.s.witnessedBy(h.id))).length;
/** Was anything written down here before this day? */
const hereBefore = (c: Ctx, d: Day): boolean => c.s.things().some((t) => !!t.made && livedOn(c.w, t.made) < d) || [...c.s.haps()].some((h) => h.act === 'said' && h.when.day < d);
/** The first day anything was said or written down, so that a first week can be told from an empty one. A day more than a week ago is as good as the first one, so no long life is walked through. */
function firstDay(c: Ctx): Day | undefined {
  const long = addDays(c.today, -8); let first: Day | undefined; const days = function* () { for (const t of c.s.things()) if (t.role !== 'service' && !goesBy(t.id, 'address') && t.made) yield livedOn(c.w, t.made); for (const h of c.s.haps()) if (h.act === 'said') yield h.when.day; };
  for (const d of days()) { if (!first || d < first) first = d; if (first <= long) return first; } return first;
}
/** Sentences that were kept and not read yet, because there was no connection or the day's readings were used up. One that was filed as heard has been understood: its rows stand in the day, and it is not listed as waiting. */
const unread = (c: Ctx, d: Day): Happening[] => c.s.between(d, d).filter((h) => waits(h));
