// How often, and on which day, for what is no medicine: the person's words beside what a reader made of them. What the phone reads alone is in when-timed.ts.
// Days and hours are put into the form that the reader knows, and what comes again is taken out first (days-said.ts). What is still about when and was not understood is never dropped: it is asked, and never becomes today.
import { addDays, type Day, dow } from '@vidura/core';
import { resolveDay } from './days.ts';
import type { Act } from './acts.ts';
import { oneDay, rhythmIn, type Said, TOO } from './days-said.ts';
import { END_SAID, type Rhythm } from './rhythm.ts';

/** What does not hold for all of what comes again: "except 28 December", "but not this Friday", "unless it rains". */
const BUT = /[, ]+(?:except(?: for)?|but not|but never|and not|not|unless|if|skipping|excluding|apart from|other than)(?!\p{L})(?:(?! at \d| from \d).)*/iu;
/** The sentence without them, and what they were. */
const butFor = (said: string): { rest: string; over?: string } => { const but = BUT.exec(said); return but ? { rest: `${said.slice(0, but.index)}${said.slice(but.index + but[0].length)}`.trim(), over: but[0].replace(/^[, ]+/, '').trim() } : { rest: said }; };
/** How often it comes, as the person said it, with what does not hold for all of it named. "Every day except Sunday" is understood, and only what is not is left over. */
export function oftenIn(said: string, today: Day): { read?: Said; over?: string; rest: string } {
  const whole = rhythmIn(said, today); if (!TOO.test(said) || (whole && !whole.odd && !BUT.test(whole.rest)) || !BUT.test(said)) return { ...(whole ? { read: whole } : {}), rest: said };
  const but = butFor(said), read = rhythmIn(but.rest, today); return { ...(read ? { read } : {}), ...(but.over ? { over: but.over } : {}), rest: but.rest };
}
/** For what a reader made of one act: the day that was said, where it was left out, or beside the other one that was read. */
export function dayOfIt(x: Act, said: string, today: Day): { x: Act; other?: string } {
  if (TOO.test(said)) return { x };
  const one = oneDay(said, today); if (!one) return { x }; if (!x.day) return { x: { ...x, day: one.as } };
  const read = resolveDay(x.day, today)?.day; return read && read !== one.day && !(dow(read) === dow(one.day) && one.as.length === 3) ? { x, other: one.day } : { x };
}
/** How often it comes in the person's words, for one act of a reader. `other`: what the reader has, where the two say different days. */
export function rhythmOf(x: Act, said: string, today: Day): { odd?: string; over?: string; other?: Rhythm } & Rhythm | undefined {
  if (!x.repeat && !TOO.test(said)) return undefined; const but = oftenIn(said, today), { read } = but, over = but.over ? { over: but.over } : {}; if (!read) return but.over ? over : undefined;
  // A last day has its own field, and a reader fills it. What is only that is left to it.
  if (read.odd) return END_SAID.test(read.odd) ? over : { odd: read.odd }; const { rest: _, dates: __, ...days } = read, day = resolveDay(x.day, today)?.day, same = Object.keys(days).filter((k) => k !== 'until').join() === (x.repeat === 'weekly' ? 'on' : x.repeat === 'monthly' ? days.monthDay ? 'months,monthDay' : 'months' : 'none') && (days.on?.length ?? 1) === 1 && (days.months ?? 1) === 1;
  // The reader has the same rhythm and another day of it, or none at all: "every Monday", read as every week from today.
  const start = day ?? (days.months || days.weeks ? oneDay(read.rest, today)?.day : undefined), off = !!day && !!x.repeat && (days.on ? !days.on.includes(dow(day)) : !!days.monthDay && +day.slice(8) !== Math.min(days.monthDay, +addDays(`${addDays(`${day.slice(0, 7)}-28` as Day, 4).slice(0, 7)}-01` as Day, -1).slice(8)) && x.repeat === 'monthly');
  if (off && x.repeat !== 'daily') return { ...days, ...over, other: x.repeat === 'monthly' ? { months: 1, monthDay: +day!.slice(8) } : { on: [dow(day!)] } };
  // Its date in a short month says less than "the last day": the 28th of February is no rule for March.
  if ((same && day && (!days.monthDay || +day.slice(8) === days.monthDay)) || !(days.on || days.every || days.weeks || days.months)) return but.over ? over : undefined; return { ...days, ...((days.weeks || days.months || days.every) && !days.from && start ? { from: start } : {}), ...over };
}
