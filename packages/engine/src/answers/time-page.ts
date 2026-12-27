// The page of Time (#185): first the apps that take one's time, by the person's own word, and when that was; then the week with its gaps. No verdict, no comparison and no word about being productive.
import { addDays, goesBy } from '@vidura/core';
import type { TimePage, TimeViews } from '../views/track.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { appTime, type AppPart, wordOf } from '../apps.ts';
import { T } from '../time-lines.ts';
import { upper, weekday } from '../format.ts';
import { focusWeeks } from '../focus-weeks.ts';
import { calendarLine, reads } from './reads.ts';
import { pastSpan } from '../past.ts';
import { gapNow, gapsAsked, LEAVES, SEVEN, weekDays } from './week-days.ts';
import { workParts } from './week-time.ts';

export { timeTold } from '../time-told.ts';

const PARTS: AppPart[] = ['work', 'late', 'free'], MOST = 8, LEAST = 5;
export const timeViews: Impl<TimeViews> = { time: (c, { sites }) => timePage(c, sites) };
function timePage(c: Ctx, sites?: 'on' | 'ask'): TimePage {
  const from = addDays(c.today, -SEVEN), until = addDays(c.today, -1), all = appTime(c, from, until), time = (n: number) => c.f.minutes(n), week = weekDays(c), gap = gapNow(c), follows = c.s.things('line').some((t) => t.page === 'time' && !t.with && t.state !== 'dropped' && !goesBy(t.id, 'screen') && !goesBy(t.id, 'worktime') && (t.target || t.via === 'said')), work = follows ? workParts(c, from, until) : [], base = { ...((f) => (f ? { focus: f } : {}))(focusWeeks(c)), week, ...calendarLine(c), ...(work.length ? { work: { title: T.workHours, bars: work } } : {}), ...(gap ? { gap } : {}), ...(gapsAsked(c).left >= LEAVES ? { quiet: true as const } : {}) };
  if (!all.read.length) { const phone = c.place.kind === 'phone', on = reads(c, 'screen'); return { ...base, line: week.line, phone: phone ? { line: on ? T.apps.wait : T.apps.ask, ask: true } : sites ? { line: T.apps.sites[sites], ask: true } : { line: T.apps.onPhone } }; }
  const used = [...all.takes.apps, ...all.useful.apps, ...all.none.apps].sort((a, b) => b.minutes - a.minutes || (a.name < b.name ? -1 : 1)), first = used.length > 0 && used.every((a) => a.guessed);
  const pick = used.filter((a) => a.minutes >= LEAST).slice(0, MOST).map((a) => ({ id: a.id, name: a.name, time: time(a.minutes), as: wordOf(c.s.find(a.id)!) }));
  const days = Array.from({ length: SEVEN }, (_, i) => addDays(from, i)).map((d) => ({ d, n: all.read.includes(d) ? appTime(c, d, d).takes.minutes : undefined })), most = Math.max(1, ...days.map((x) => x.n ?? 0)), top = all.takes.apps, long = Math.max(1, ...top.map((a) => a.minutes));
  const parts = PARTS.filter((p) => all.takes.parts[p] !== undefined), biggest = Math.max(1, ...parts.map((p) => all.takes.parts[p]!)), inWork = all.takes.parts.work ?? 0;
  const line = first && pick.length ? T.apps.first(T.apps.on[all.on]) : top.length ? [T.apps.took(top.slice(0, 2).map((a) => a.name).join(' and '), time(top.slice(0, 2).reduce((n, a) => n + a.minutes, 0))), inWork >= 15 ? T.apps.inWork(upper(time(inWork))) : ''].filter(Boolean).join(' ') : T.apps.none(T.apps.on[all.on]);
  const span = pastSpan(c, 'screen');
  return { ...base, line, ...(span ? { past: { of: 'screen' as const, line: T.past(span.from, span.to), out: T.out } } : {}),
    ...(pick.length ? { pick: { ...(first ? { first: true as const } : {}), note: first ? T.apps.guess : T.apps.holds, rows: pick, right: T.apps.right } } : {}),
    took: { title: T.apps.title, value: `${time(all.takes.minutes)}, ${T.apps.days(all.read.length)}`, days: days.map(({ d, n }) => ({ name: weekday(d).slice(0, 1), share: (n ?? 0) / most, text: `${weekday(d)}: ${n === undefined ? T.apps.noData : time(n)}`, ...(n === undefined ? { missing: true as const } : {}) })), apps: top.slice(0, 5).map((a) => ({ label: a.name, share: a.minutes / long, text: time(a.minutes) })) },
    ...(top.length ? { when: { title: T.apps.when, bars: parts.map((p) => ({ label: T.apps.parts[p], share: all.takes.parts[p]! / biggest, text: time(all.takes.parts[p]!), ...(p === 'free' ? { free: true as const } : {}) })) } } : {}),
    ...(all.useful.minutes ? { useful: { title: T.apps.useful[all.on], value: time(all.useful.minutes), note: `${all.useful.apps.slice(0, 3).map((a) => a.name).join(', ')}. ${T.apps.notAbove}` } } : {}) };
}
