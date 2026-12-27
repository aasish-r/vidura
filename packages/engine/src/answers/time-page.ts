// The page of Time (#185): first the apps that take one's time, by the person's own word, and when that was; then the week with its gaps. No verdict, no comparison and no word about being productive.
import { addDays } from '@vidura/core';
import type { TimePage } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';
import { appTime, type AppPart, wordOf } from '../apps.ts';
import { P } from '../further-lines.ts';
import { upper, weekday } from '../format.ts';
import { reads } from './reads.ts';
import { gapNow, gapsAsked, LEAVES, SEVEN, weekDays } from './week-days.ts';

const PARTS: AppPart[] = ['work', 'late', 'free'], MOST = 8, LEAST = 5;
export function timePage(c: Ctx): { line: string; time: TimePage } {
  const from = addDays(c.today, -SEVEN), until = addDays(c.today, -1), all = appTime(c, from, until), time = (n: number) => c.f.minutes(n), week = weekDays(c), gap = gapNow(c), base = { week, ...(gap ? { gap } : {}), ...(gapsAsked(c).left >= LEAVES ? { quiet: true as const } : {}) };
  if (!all.read.length) { const phone = c.place.kind === 'phone', on = reads(c, 'screen'); return { line: week.line, time: { ...base, phone: phone ? { line: on ? P.apps.wait : P.apps.ask, ask: true } : { line: P.apps.onPhone } } }; }
  const used = [...all.takes.apps, ...all.useful.apps, ...all.none.apps].sort((a, b) => b.minutes - a.minutes || (a.name < b.name ? -1 : 1)), first = used.length > 0 && used.every((a) => a.guessed);
  const pick = used.filter((a) => a.minutes >= LEAST).slice(0, MOST).map((a) => ({ id: a.id, name: a.name, time: time(a.minutes), as: wordOf(c.s.find(a.id)!) }));
  const days = Array.from({ length: SEVEN }, (_, i) => addDays(from, i)).map((d) => ({ d, n: all.read.includes(d) ? appTime(c, d, d).takes.minutes : undefined })), most = Math.max(1, ...days.map((x) => x.n ?? 0)), top = all.takes.apps, long = Math.max(1, ...top.map((a) => a.minutes));
  const parts = PARTS.filter((p) => all.takes.parts[p] !== undefined), biggest = Math.max(1, ...parts.map((p) => all.takes.parts[p]!)), inWork = all.takes.parts.work ?? 0;
  const line = first && pick.length ? P.apps.first : top.length ? [P.apps.took(top.slice(0, 2).map((a) => a.name).join(' and '), time(top.slice(0, 2).reduce((n, a) => n + a.minutes, 0))), inWork >= 15 ? P.apps.inWork(upper(time(inWork))) : ''].filter(Boolean).join(' ') : P.apps.none;
  return { line, time: { ...base,
    ...(pick.length ? { pick: { ...(first ? { first: true as const } : {}), note: first ? P.apps.guess : P.apps.holds, rows: pick, right: P.apps.right } } : {}),
    took: { title: P.apps.title, value: `${time(all.takes.minutes)}, ${P.apps.days(all.read.length)}`, days: days.map(({ d, n }) => ({ name: weekday(d).slice(0, 1), share: (n ?? 0) / most, text: `${weekday(d)}: ${n === undefined ? P.apps.noData : time(n)}`, ...(n === undefined ? { missing: true as const } : {}) })), apps: top.slice(0, 5).map((a) => ({ label: a.name, share: a.minutes / long, text: time(a.minutes) })) },
    ...(top.length ? { when: { title: P.apps.when, bars: parts.map((p) => ({ label: P.apps.parts[p], share: all.takes.parts[p]! / biggest, text: time(all.takes.parts[p]!), ...(p === 'free' ? { free: true as const } : {}) })) } } : {}),
    ...(all.useful.minutes ? { useful: { title: P.apps.useful, value: time(all.useful.minutes), note: `${all.useful.apps.slice(0, 3).map((a) => a.name).join(', ')}. ${P.apps.notAbove}` } } : {}) } };
}
