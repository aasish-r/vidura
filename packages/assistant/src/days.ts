// Turns the small day words of a reading into dates. No model does calendar sums.
// "Today" is the day as lived: at 00:50, before sleep, tomorrow is still the day after she wakes.
import { addDays, dow, type Clock, type Day, type Wall } from '@vidura/core';
import type { Act, Part, When } from './acts.ts';
import { hoursSaid, saysNo } from './dose-alone.ts';
import { UP } from './shapes.ts';

const WEEKDAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/, PART = /^(morning|afternoon|evening|night)$/;
const real = (d: Day) => { const t = new Date(`${d}T00:00:00Z`); return !Number.isNaN(+t) && t.toISOString().slice(0, 10) === d; };

/** null: it cannot be read. An empty word is an empty answer. */
export function resolveDay(word: string, today: Day): Pick<When, 'day' | 'week' | 'month'> | null {
  const t = word.toLowerCase().trim(), now = dow(today), monday = addDays(today, -((now + 6) % 7)), on = (n: number) => ({ day: addDays(today, n) });
  if (!t) return {};
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return real(t) ? { day: t } : null;
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(t)) return { month: t };
  if (t === 'today' || t === 'tonight') return on(0);
  if (t === 'tomorrow') return on(1);
  if (t === 'yesterday') return on(-1);
  if (t === 'this-week') return { week: monday };
  if (t === 'next-week') return { week: addDays(monday, 7) };
  const rel = t.match(/^([+-]\d{1,3})d$/); if (rel) return on(+rel[1]);
  const m = t.match(/^(last-|next-)?(sun|mon|tue|wed|thu|fri|sat)[a-z]*$/); if (!m) return null;
  const want = WEEKDAY.indexOf(m[2]);
  if (m[1] === 'last-') return on(-(((now - want + 7) % 7) || 7));
  if (m[1] === 'next-') return { day: addDays(monday, 7 + ((want + 6) % 7)) };       // the one in the next calendar week, which starts on Monday
  return on(((want - now + 7) % 7) || 7);
}

/** Was it said of which half of the day this hour is? Then no guess has a say, in no language. */
const told = (said: string, at: string): boolean => !saysNo(said) && hoursSaid(said).some((x) => x.length === 1 && x[0] === at);
/** It is told as something that was. */
const WAS = /\b(was|had|were|tha|thi|went|met|did)\b/i;
const AHEAD = new Set(['task', 'event', 'move', 'choice']);
/** An act's day, time and end. Returns what could not be read, so that nothing is written from it. */
export function resolveWhen(a: Act, o: { today: Day; now: Wall; said: string }): { when: When; bad?: string } {
  const d = resolveDay(a.day, o.today); if (!d) return { when: {}, bad: `day ${a.day}` };
  const when: When = { ...d }, time = a.time.toLowerCase().trim(), until = a.until.toLowerCase().trim();
  if (time) { if (CLOCK.test(time)) when.at = time as Clock; else if (PART.test(time)) when.part = time as Part; else return { when: {}, bad: `time ${a.time}` }; }
  if (until) { if (CLOCK.test(until)) when.untilAt = until as Clock; else { const u = resolveDay(until, o.today); if (!u) return { when: {}, bad: `until ${a.until}` }; when.untilDay = u.day; } }
  // "Gym at 6", said at 16:40, is this evening. A model that writes 06:00 for it is put right here, unless the person said morning.
  if (AHEAD.has(a.do) && !a.repeat && when.at && (when.day ?? o.today) === o.today && o.now.slice(0, 10) === o.today) {
    const h = +when.at.slice(0, 2), later = `${String(h + 12).padStart(2, '0')}${when.at.slice(2)}`;
    if (h < 12 && !(h < 4 && /\b(tonight|night|raat)\b/i.test(o.said)) && when.at < o.now.slice(11, 16) && later > o.now.slice(11, 16) && !/\b(was|had|were|tha|thi)\b/i.test(o.said) && !UP.test(o.said) && !told(o.said, when.at)) when.at = later as Clock;
  }
  // The day turns at four and the calendar at midnight. "Tonight at one" is on the calendar's next day, and so is every hour of a day that is over but for its night: at 00:18 "today at 16:00" is still to come.
  const over = o.now.slice(0, 10) > o.today, gone = when.at && `${o.today}T${when.at}` <= o.now;
  if (AHEAD.has(a.do) && !a.repeat && when.at && when.day === o.today && gone && (over || when.at < '04:00') && !WAS.test(o.said)) when.day = addDays(o.today, 1);
  if (AHEAD.has(a.do) && !a.repeat && over && when.day === o.today && when.part && when.part !== 'night' && !WAS.test(o.said)) when.day = addDays(o.today, 1);
  // An hour with no day is today's, or tomorrow's when today's has passed.
  if ((a.do === 'task' || a.do === 'event') && when.at && !a.repeat && !when.day && !when.week && !when.month) { const next = addDays(o.today, 1); when.day = !gone ? o.today : over && `${next}T${when.at}` <= o.now ? addDays(next, 1) : next; }
  return { when };
}
