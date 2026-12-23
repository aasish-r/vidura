// When, for what is no medicine: a reminder, something weekly, an appointment, read on the phone alone. Fetched with the gate, and only for a sentence that says a day or how often.
// Days and hours are put into the form that the reader knows, and what comes again is taken out first (days-said.ts). What is still about when and was not understood is never dropped: it is asked, and never becomes today.
import { addDays, type Day, dow, type Wall } from '@vidura/core';
import { resolveDay } from './days.ts';
import type { Act } from './acts.ts';
import { clocked } from './clock.ts';
import { dateOf, oneDay, rhythmIn, type Said, TOO } from './days-said.ts';
import { daySaid } from './daywords.ts';
import { fromNow, inClock } from './from-now.ts';
import { END_SAID, type Rhythm } from './rhythm.ts';

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], N = String.raw`(\d{1,3}|an?|half an|${NUMBERS.join('|')})`, count = (s: string): number => +s || (/^half/.test(s) ? 0.5 : /^an?$/.test(s) ? 1 : NUMBERS.indexOf(s.toLowerCase()) + 1);
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], dated = (d: Day) => `on ${+d.slice(8)} ${MONTH[+d.slice(5, 7) - 1]}`;
/** What does not hold for all of what comes again: "except 28 December", "but not this Friday", "unless it rains". */
const BUT = /[, ]+(?:except(?: for)?|but not|but never|and not|not|unless|if|skipping|excluding|apart from|other than)(?!\p{L})(?:(?! at \d| from \d).)*/iu;
/** The sentence without them, and what they were. */
const butFor = (said: string): { rest: string; over?: string } => { const but = BUT.exec(said); return but ? { rest: `${said.slice(0, but.index)}${said.slice(but.index + but[0].length)}`.trim(), over: but[0].replace(/^[, ]+/, '').trim() } : { rest: said }; };
/** How often it comes, as the person said it, with what does not hold for all of it named. "Every day except Sunday" is understood, and only what is not is left over. */
export function oftenIn(said: string, today: Day): { read?: Said; over?: string; rest: string } {
  const whole = rhythmIn(said, today); if (!TOO.test(said) || (whole && !whole.odd && !BUT.test(whole.rest)) || !BUT.test(said)) return { ...(whole ? { read: whole } : {}), rest: said };
  const but = butFor(said), read = rhythmIn(but.rest, today); return { ...(read ? { read } : {}), ...(but.over ? { over: but.over } : {}), rest: but.rest };
}
/** "Remind me" in Hindi, with its small words. */
const ASKS = /(?<![\p{L}\p{M}])(?:(?:mujh?e|muje|मुझे|zara|ज़रा)(?= .*(?:yaad|याद))|(?:(?:ko|ka|ki|ke|की|का|के|को) )?(?:yaad|याद) (?:dila\p{L}*(?: (?:do|dena|dijiye))?|kara\p{L}*(?: (?:do|dena))?|दिला[\p{L}\p{M}]*(?: (?:दो|देना))?|करा[\p{L}\p{M}]*(?: (?:दो|देना))?)(?: (?:ki|कि))?)(?![\p{L}\p{M}])/giu;
export interface Timed { act?: Act; days?: Rhythm; over?: string; lost?: true; dates?: number[] }
/** `read`: the reader of the phone. `alone`: nobody but the phone reads this sentence. */
export function timed(said: string, o: { today: Day; now: Wall; country?: string }, read: (s: string) => Act | null): Timed | undefined {
  // Minutes and hours from now are an hour of the clock. They are taken out first: "1 hour 20" is also how some write an hour.
  const from = fromNow(said.trim(), o.now); let t = clocked(from ? `${said.trim().slice(0, from.at)} ${said.trim().slice(from.to)}` : said.trim()).replace(/\s+/g, ' ').replace(/[.!]+$/, '').replace(/^(?:please |pls )/i, '').replace(/,? (?:please|pls)$/i, '');
  // "Remind me in 20 minutes to switch off the geyser": when stands before what.
  t = t.replace(/^(remind me) ((?:every|each|on|at|in|after|by|tomorrow|today|tonight|next|this|daily|weekly|once|the day after|the \d|\d|(?:mon|tues|wednes|thurs|fri|satur|sun)day).*?),? (?:to|that|about) (?!\d)(.+)$/i, '$1 to $3 $2');
  // In Hindi the request stands anywhere: "mujhe 10 minute baad yaad dilana paani peena".
  if (from) {
    let what = t.replace(/ ,/g, ',').trim(); if (from.hindi) { const bare = what.replace(ASKS, ' ').replace(/\s+/g, ' ').replace(/^[ ,]+|[ ,]+$/g, ''); what = !bare || bare === what ? what : `remind me to ${bare}`; }
    t = `${what.replace(/^(remind me),? (?:that|about) /i, '$1 to ')} ${dated(from.day)} at ${inClock(from.time)}`;
  }
  // Days from now are a date.
  t = t.replace(/(?<!\p{L})(?:on )?(?:the )?day after tomorrow(?!\p{L})/iu, dated(addDays(o.today, 2)))
    .replace(new RegExp(String.raw`(?<!\p{L})(?<!once |every |each )(?:(?:in|after) ${N} (days?|weeks?)(?: time)?|${N} (days?|weeks?) from (?:now|today))(?!\p{L})`, 'iu'), (_, a, b, c, d) => dated(addDays(o.today, count(a ?? c) * (/^w/i.test(b ?? d) ? 7 : 1))))
    .replace(/(?<![\d/])(?:on )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\d/])/, (all, a: string, b: string) => { const [d, m] = o.country === 'US' ? [+b, +a] : [+a, +b], day = m >= 1 && m <= 12 ? dateOf(d, m, o.today) : undefined; return day ? dated(day) : all; });
  const again = TOO.test(t), { read: r, over, rest: kept } = oftenIn(t, o.today); t = kept;
  const days = r && !r.odd ? r : undefined;
  if (r?.odd && again) return { act: read(t.replace(r.odd, ' ').replace(/\s+/g, ' ')) ?? undefined, over: r.odd, lost: true };
  // With an hour and something that comes again a bare name is enough: "Book club at 7 pm".
  const act = read(days ? days.rest : t) ?? (days ? read(`${days.rest} every day`) : null); if (!act || (act.do !== 'task' && act.do !== 'event')) return days || again ? { ...(over ? { over } : {}), lost: true } : undefined;
  // A day, or how often, that is still inside what it is called was not read. "Call Asha every" once, on a guessed day, is worse than a question.
  const left = daySaid(act.what) || TOO.test(act.what) || /(?:^| )(?:on|by|at|from|every|each)$/i.test(act.what) || (again && !days && !act.repeat); if (left) return { act: { ...act, day: '', time: act.time }, lost: true, ...(over ? { over } : {}) };
  const { rest: _, odd: __, dates, ...rhythm } = days ?? { rest: '' } as never as { rest: string; odd?: string; dates?: true } & Rhythm;
  // One plain day of the week is the reader's own form, which starts on the first of them.
  if (rhythm.on?.length === 1 && Object.keys(rhythm).length === 1) return { act: { ...act, day: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][rhythm.on[0]], repeat: 'weekly' }, ...(over ? { over } : {}) };
  if (dates) return { act, dates: rhythm.on! };
  return { act, ...(days ? { days: { ...rhythm, ...(/^\d{4}-/.test(act.day) ? { from: act.day } : {}) } } : {}), ...(over ? { over } : {}) };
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
  const start = day ?? (days.months || days.weeks ? oneDay(read.rest, today)?.day : undefined), off = !!day && !!x.repeat && (days.on ? !days.on.includes(dow(day)) : !!days.monthDay && +day.slice(8) !== days.monthDay && x.repeat === 'monthly');
  if (off && x.repeat !== 'daily') return { ...days, ...over, other: x.repeat === 'monthly' ? { months: 1, monthDay: +day!.slice(8) } : { on: [dow(day!)] } };
  if ((same && day) || !(days.on || days.every || days.weeks || days.months)) return but.over ? over : undefined; return { ...days, ...((days.weeks || days.months || days.every) && !days.from && start ? { from: start } : {}), ...over };
}
