// When, for what is no medicine, read on the phone alone: a reminder, something weekly, an appointment. Fetched only for a sentence that says a day or how often, or whose hour was read and whose day was not.
// Days and hours are put into the form that the reader knows, and what comes again is taken out first (days-said.ts). What is still about when and was not understood is never dropped: it is asked, and never becomes today (#79).
import { addDays, type Day, dow, type Wall } from '@vidura/core';
import type { Act } from './acts.ts';
import { byDay } from './last-day.ts';
import { clocked } from './clock.ts';
import { dateOf, END_OF_MONTH, endOf, TOO } from './days-said.ts';
import { hoursSaid, onlyWhen } from './dose-alone.ts';
import { daySaid } from './daywords.ts';
import { count, fromNow, N } from './from-now.ts';
import type { Rhythm } from './rhythm.ts';
import { whenLeft } from './says-when.ts';
import { oftenIn } from './when-said.ts';

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], dated = (d: Day) => `on ${+d.slice(8)} ${MONTH[+d.slice(5, 7) - 1]}`;
/** "March 5th", "Christmas Day": days that are the same date every year. Where Christmas may be in January, it is asked. */
const MONTH_FIRST = new RegExp(String.raw`(?<!\p{L})(?<!(?<!\p{L})(?:until|till|til|from|since|starting|beginning|by|before|after|the|for|about|of|in) )(?:on )?(${MONTH.join('|')}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\.? (?:the )?(\d{1,2})(?:st|nd|rd|th)?(?=$|,? at (?:\d|noon|midnight))`, 'iu');
const FIXED: [string, number, number][] = [['(?:christmas|xmas) eve', 24, 12], ['(?:christmas|xmas)(?: day)?', 25, 12], ['boxing day', 26, 12], ["new year['’]?s eve", 31, 12], ["new year['’]?s day", 1, 1]], IN_JANUARY = /^(?:RU|BY|UA|RS|ME|MK|MD|GE|AM|ET|ER|EG|KZ)$/;
export interface Timed { act?: Act; /** The same thing on another day as well, at an hour of its own. */ more?: Act[]; days?: Rhythm; over?: string; lost?: true; dates?: number[]; could?: Day[]; both?: true }
/** `read`: the reader of the phone. `alone`: nobody but the phone reads this sentence. */
export function timed(said: string, o: { today: Day; now: Wall; country?: string; each?: typeof import('./each-day.ts').eachDay }, read: (s: string) => Act | null): Timed | undefined {
  // Something to do and its last day is read as it stands (last-day.ts): "until Monday" is no rule for every day then.
  if (!TOO.test(said) && byDay(said, o.today)) return undefined;
  // "Pack for the weekend" and "the plan for next week" are what it is for, and no day. The word is put aside while the rest is read.
  const FOR = /(?<=(?<!\p{L})(?:for|plan|prepare|review|discuss) (?:(?:the|this|next|our|my|coming) )*)(weekend|week|month)(?!\p{L})/giu; if (!FOR.test(said)) return inTime(said, o, read);
  const back = (x: string) => x.replace(/aside(weekend|week|month)/gi, '$1'), g = inTime(said.replace(FOR, 'aside$1'), o, read); return g?.act ? { ...g, act: { ...g.act, what: back(g.act.what) } } : g;
}
function inTime(said: string, o: { today: Day; now: Wall; country?: string; each?: typeof import('./each-day.ts').eachDay }, read: (s: string) => Act | null): Timed | undefined {
  let t = clocked(said.trim()).replace(/\s+/g, ' ').replace(/[.!]+$/, '').replace(/^(?:please |pls )/i, '').replace(/,? (?:please|pls)$/i, '');
  // "Remind me in 20 minutes to switch off the geyser": when stands before what.
  t = t.replace(/^(remind me) ((?:every|each|on|at|in|after|by|tomorrow|today|tonight|next|this|daily|weekly|once|the day after|the \d|\d|(?:mon|tues|wednes|thurs|fri|satur|sun)day).*?),? (?:to|that|about) (?!\d)(.+)$/i, '$1 to $3 $2');
  // "Today at 5 pm and tomorrow at 9 am": twice, and neither is lost (#149). Only where each day has one hour that can be no other, and nothing else is said beside the second.
  const each = o.each?.(t, o.today)?.map((x) => ({ ...x, hours: hoursSaid(x.words) })); if (each?.every((x) => !x.twice && x.hours.length === 1 && x.hours[0].length === 1) && each.slice(1).every((x) => onlyWhen(x.words))) { const a = read(each[0].words); if (a && a.do === 'task' && !a.repeat && a.time === each[0].hours[0][0]) { const open = each.filter((x) => `${x.day}T${x.hours[0][0]}` > o.now.slice(0, 16)), gone = each.filter((x) => !open.includes(x)).map((x) => `today at ${x.hours[0][0]}`), [first, ...more] = open.map((x): Act => ({ ...a, day: x.day, time: x.hours[0][0] })); if (first) return { act: first, more, ...(gone.length ? { over: gone.join(', ') } : {}) }; } }
  // "On the last day of the month", "at month end": one day, unless something says that it comes again.
  let ended: Day | undefined; if (!TOO.test(t)) t = t.replace(new RegExp(`(?:${END_OF_MONTH.source})( (?=\\d))?`, 'iu'), (all, name?: string, hour?: string) => { const day = endOf(name, o.today); ended = day; return day ? `${dated(day)}${hour ? ' at ' : ''}` : all; });
  // Minutes and hours from now are an hour of the clock, and days from now are a date.
  const soon = fromNow(t, o.now); if (soon) t = `${`${t.slice(0, soon.at)} ${t.slice(soon.to)}`.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim()} ${dated(soon.day)} at ${soon.time}`;
  t = t.replace(/(?<!\p{L})(?:on )?(?:the )?day after tomorrow(?!\p{L})/iu, dated(addDays(o.today, 2)))
    .replace(new RegExp(String.raw`(?<!\p{L})(?<!once |every |each )(?:(?:in|after) ${N} (days?|weeks?)(?: time)?|${N} (days?|weeks?) from (?:now|today))(?!\p{L})`, 'iu'), (_, a, b, c, d) => dated(addDays(o.today, count(a ?? c) * (/^w/i.test(b ?? d) ? 7 : 1))))
    .replace(/(?<![\d/])(?:on )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\d/])/, (all, a: string, b: string) => { const [d, m] = o.country === 'US' ? [+b, +a] : [+a, +b], day = m >= 1 && m <= 12 ? dateOf(d, m, o.today) : undefined; return day ? dated(day) : all; });
  // "Next week on Friday" is next Friday, and "next month on the 5th" is that date.
  const DAY = '((?:mon|tues|wednes|thurs|fri|satur|sun)day)'; t = t.replace(new RegExp(String.raw`(?<!\p{L})next week,? (?:on )?${DAY}(?!\p{L})|(?<!\p{L})(?:on )?${DAY} (?:of )?next week(?!\p{L})`, 'iu'), (_, a?: string, b?: string) => `next ${a ?? b}`)
    .replace(/(?<!\p{L})(?:on )?the (\d{1,2})(?:st|nd|rd|th) of next month(?!\p{L})/iu, 'next month on the $1th')
    .replace(/(?<!\p{L})next month,? (?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)(?!\p{L})/iu, (all, d: string) => { const y = +o.today.slice(0, 4), m = +o.today.slice(5, 7), day = new Date(Date.UTC(y, m, +d)).toISOString().slice(0, 10); return +day.slice(8) === +d ? dated(day) : all; });
  t = t.replace(MONTH_FIRST, (all, m: string, d: string) => { const day = dateOf(+d, MONTH.findIndex((x) => x.toLowerCase().startsWith(m.toLowerCase().slice(0, 3))) + 1, o.today); return day ? dated(day) : all; });
  if (!IN_JANUARY.test(o.country ?? '')) for (const [name, d, m] of FIXED) t = t.replace(new RegExp(String.raw`(?<!\p{L})on ${name}(?= at \d|$)`, 'iu'), dated(dateOf(d, m, o.today)!));
  // "On 5 and 6 January": two dates, and neither is dropped. "This weekend" is its two days, and no rule for every week.
  const pair = new RegExp(String.raw`(?<!\p{L})(?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)? (?:and|&|or) (?:the )?(\d{1,2})(?:st|nd|rd|th)? (?:of )?(${MONTH.join('|')}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)(?=$|,? at (?:\d|noon|midnight))`, 'iu').exec(t), away = /(?<!\p{L})(?:(?:on|at|over) )?(?:the )?(next|this|coming|this coming) weekend(?!\p{L})/iu.exec(t), cut = pair ?? away;
  if (cut && !TOO.test(t)) {
    const act = read(`${t.slice(0, cut.index)}${t.slice(cut.index + cut[0].length)}`.replace(/\s+/g, ' ').trim()), month = pair ? MONTH.findIndex((x) => x.toLowerCase().startsWith(pair[3].toLowerCase().slice(0, 3))) + 1 : 0, saturday = addDays(o.today, (/^next$/i.test(away?.[1] ?? '') ? 12 : 5) - ((dow(o.today) + 6) % 7));
    const could = pair ? [dateOf(+pair[1], month, o.today), dateOf(+pair[2], month, o.today)].flatMap((x) => x ?? []) : [saturday, addDays(saturday, 1)]; if (act && !act.day && ['task', 'event'].includes(act.do) && could.length === 2 && could[0] !== could[1]) return { act, lost: true, could, ...((pair ? !/ or /i.test(pair[0]) : !/^next$/i.test(away![1])) ? { both: true as const } : {}) };
  }
  // "At the weekend" may be this one or every one, and is asked.
  const weekend = /(?<!\p{L})weekend(?!\p{L})/iu.test(t) && !TOO.test(t);
  const again = TOO.test(t), { read: r, over, rest: kept } = oftenIn(t, o.today); t = kept;
  const days = r && !r.odd ? r : undefined;
  if (r?.odd && again) return { act: read(t.replace(r.odd, ' ').replace(/\s+/g, ' ')) ?? undefined, over: r.odd, lost: true };
  // With an hour and something that comes again a bare name is enough: "Book club at 7 pm".
  const act = read(days ? days.rest : t) ?? (days ? read(`${days.rest} every day`) : null); if (!act || (act.do !== 'task' && act.do !== 'event')) return days || again ? { ...(over ? { over } : {}), lost: true } : ended ? { lost: true, could: [ended] } : undefined;
  const open = act.time ? whenLeft({ ...act, repeat: act.repeat || (days ? 'daily' : '') }) : undefined; if (open === 'hour') return { act: { ...act, what: said.trim().replace(/[.!]+$/, '').replace(/^remind me (?:to |about |of |that )?/i, ''), day: '', time: '' } };
  if (open) {
    // A week or a month that was said is a frame for the day, and no part of the name. Anything else stays in it, as it was said.
    const span = / (?:in |for )?(?:(next|this|coming) (week|month)|(?:in|next|this|coming) (\p{L}+))$/iu.exec(act.what), named = span?.[3] ? MONTH.findIndex((x) => x.toLowerCase() === span[3].toLowerCase()) + 1 : 0, whole = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`, y = +o.today.slice(0, 4), m = +o.today.slice(5, 7), far = /^this$/i.test(span?.[1] ?? '') ? 0 : 1;
    const frame = span?.[2] ? /^week$/i.test(span[2]) ? far ? 'next-week' : 'this-week' : whole(m + far > 12 ? y + 1 : y, ((m + far - 1) % 12) + 1) : named ? whole(named < m ? y + 1 : y, named) : '';
    // "On Good Friday": a part of the day was read, and the name gets all of it back.
    const asSaid = act.day || act.repeat ? said.trim().replace(/[.!]+$/, '').replace(/^(?:please )?remind me (?:to |about |of |that )?/i, '').replace(/,? at [^ ]+(?: ?[ap]\.?m\.?)?$/i, '') : act.what;
    return { act: { ...act, what: frame ? act.what.slice(0, span!.index) : asSaid, repeat: '', day: frame }, lost: true, ...(over ? { over } : {}), ...(frame ? {} : { could: [0, 1, 2, 3, 4].map((n) => addDays(o.today, n)) }) };
  }
  // A day, or how often, that is still inside what it is called was not read. "Call Asha every" once, on a guessed day, is worse than a question.
  const left = daySaid(act.what) || TOO.test(act.what) || /(?:^| )(?:on|by|at|from|every|each)$/i.test(act.what) || (again && !days && !act.repeat); if (left) return { act: { ...act, day: '', time: act.time }, lost: true, ...(over ? { over } : {}) };
  const { rest: _, odd: __, dates, ...rhythm } = days ?? { rest: '' } as never as { rest: string; odd?: string; dates?: true } & Rhythm;
  // One plain day of the week is the reader's own form, which starts on the first of them.
  if (rhythm.on?.length === 1 && Object.keys(rhythm).length === 1) return { act: { ...act, day: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][rhythm.on[0]], repeat: 'weekly' }, ...(over ? { over } : {}) };
  if (dates || (weekend && rhythm.on)) return { act, dates: rhythm.on! };
  return { act, ...(days ? { days: { ...rhythm, ...(/^\d{4}-/.test(act.day) ? { from: act.day } : {}) } } : {}), ...(over ? { over } : {}) };
}
