// The page of Time (#185, docs/decisions/236): today until now, then six whole weeks of deep work and of the apps that take one's time. One tap below it stands the week by its hours, with its gaps. No verdict, no comparison and no word about being productive.
import { addDays, goesBy } from '@vidura/core';
import type { TimePage, TimeViews, TimeWeek } from '../views/track.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { appTime, type AppPart, type AppTime, wordOf } from '../apps.ts';
import { P } from '../time-page-lines.ts';
import { upper, weekday } from '../format.ts';
import { focusWeeks } from '../focus-weeks.ts';
import { calendarLine, reads } from './reads.ts';
import { timeToday } from './time-today.ts';
import { timeWeeks } from './time-weeks.ts';
import { gapNow, gapsAsked, LEAVES, SEVEN, weekDays } from './week-days.ts';
import { workParts } from './week-time.ts';

export { timeTold } from '../time-told.ts';

const PARTS: AppPart[] = ['work', 'late', 'free'], MOST = 8, LEAST = 5;
export const timeViews: Impl<TimeViews> = { time: (c, { sites }) => timePage(c, sites), timeWeek };
/** The apps of the seven days up to yesterday, each with its word. */
function picked(c: Ctx, all: AppTime): TimeWeek['pick'] {
  const used = [...all.takes.apps, ...all.useful.apps, ...all.none.apps].sort((a, b) => b.minutes - a.minutes || (a.name < b.name ? -1 : 1)), first = used.length > 0 && used.every((a) => a.guessed), rows = used.filter((a) => a.minutes >= LEAST).slice(0, MOST).map((a) => ({ id: a.id, name: a.name, time: c.f.minutes(a.minutes), as: wordOf(c.s.find(a.id)!) }));
  return rows.length ? { ...(first ? { first: true as const } : {}), note: first ? P.ways.guess : P.apps.holds, rows, right: P.apps.right } : undefined;
}
const seven = (c: Ctx): AppTime => appTime(c, addDays(c.today, -SEVEN), addDays(c.today, -1));

function timePage(c: Ctx, sites?: 'on' | 'ask'): TimePage {
  const all = seven(c), { line, today } = timeToday(c), focus = focusWeeks(c), pick = picked(c, all), many = (as: 'takes' | 'useful') => pick!.rows.filter((r) => r.as === as).length, phone = c.place.kind === 'phone';
  return {
    line, today, weeks: timeWeeks(c), ways: { week: { name: P.ways.week, note: P.ways.about }, ...(pick ? { apps: pick.first ? P.ways.guess : P.ways.words(many('takes'), many('useful')) } : {}) }, ...(focus ? { focus } : {}),
    ...(all.read.length ? {} : { phone: phone ? { line: reads(c, 'screen') ? P.apps.wait : P.apps.ask, ask: true as const } : sites ? { line: P.apps.sites[sites], ask: true as const } : { line: P.apps.onPhone } }),
    // Without a word, a day whose apps another device counts would look like one without any.
    ...(all.read.length && !phone && !today.rows.some((r) => r.is === 'takes' || r.is === 'useful') ? { later: P.today.later[all.on === 'computer' ? 'computer' : 'phone'] } : {}),
  };
}
function timeWeek(c: Ctx): TimeWeek {
  const from = addDays(c.today, -SEVEN), until = addDays(c.today, -1), all = seven(c), time = (n: number) => c.f.minutes(n), week = weekDays(c), gap = gapNow(c), pick = picked(c, all), follows = c.s.things('line').some((t) => t.page === 'time' && !t.with && t.state !== 'dropped' && !goesBy(t.id, 'screen') && !goesBy(t.id, 'worktime') && (t.target || t.via === 'said')), work = follows ? workParts(c, from, until) : [];
  const base = { title: P.ways.week, span: P.span, line: week.line, week, ...calendarLine(c), ...(work.length ? { work: { title: P.workHours, bars: work } } : {}), ...(gap ? { gap } : {}), ...(gapsAsked(c).left >= LEAVES ? { quiet: true as const } : {}) }; if (!all.read.length) return base;
  const days = Array.from({ length: SEVEN }, (_, i) => addDays(from, i)).map((d) => ({ d, n: all.read.includes(d) ? appTime(c, d, d).takes.minutes : undefined })), most = Math.max(1, ...days.map((x) => x.n ?? 0)), top = all.takes.apps, long = Math.max(1, ...top.map((a) => a.minutes));
  const parts = PARTS.filter((p) => all.takes.parts[p] !== undefined), biggest = Math.max(1, ...parts.map((p) => all.takes.parts[p]!)), inWork = all.takes.parts.work ?? 0;
  const line = top.length ? [P.apps.took(top.slice(0, 2).map((a) => a.name).join(' and '), time(top.slice(0, 2).reduce((n, a) => n + a.minutes, 0))), inWork >= 15 ? P.apps.inWork(upper(time(inWork))) : ''].filter(Boolean).join(' ') : P.apps.none(P.apps.on[all.on]);
  return { ...base, line, ...(pick ? { pick } : {}),
    took: { title: P.apps.title, value: `${time(all.takes.minutes)}, ${P.apps.days(all.read.length)}`, days: days.map(({ d, n }) => ({ name: weekday(d).slice(0, 1), share: (n ?? 0) / most, text: `${weekday(d)}: ${n === undefined ? P.apps.noData : time(n)}`, ...(n === undefined ? { missing: true as const } : {}) })), apps: top.slice(0, 5).map((a) => ({ label: a.name, share: a.minutes / long, text: time(a.minutes) })) },
    ...(top.length ? { when: { title: P.apps.when, bars: parts.map((p) => ({ label: P.apps.parts[p], share: all.takes.parts[p]! / biggest, text: time(all.takes.parts[p]!), ...(p === 'free' ? { free: true as const } : {}) })) } } : {}),
    ...(all.useful.minutes ? { useful: { title: P.apps.useful[all.on], value: time(all.useful.minutes), note: `${all.useful.apps.slice(0, 3).map((a) => a.name).join(', ')}. ${P.apps.notAbove}` } } : {}) };
}
