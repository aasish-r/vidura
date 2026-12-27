// On which day was it paid? "Paid 500 on 3 April", "two days ago", "on 3/4" (#170). What was paid lies in the past, so a date with no year is the last one there was, and never one to come.
// Fetched only for a payment whose sentence may name a day (`saysPaidDay` in says-when.ts). Only what was paid already: "rent 22,000 on 5 January" may still be to pay, and that is asked elsewhere.
import { addDays, type Day, dow } from '@vidura/core';
import { HOURS } from './clock.ts';
import { monthOf } from './day-names.ts';

const MONTH = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', WD = '(?:mon|tues|wednes|thurs|fri|satur|sun)day', N = '\\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten', NTH = '(?:st|nd|rd|th)', L = '(?<![\\p{L}\\d/.-])', R = '(?![\\p{L}\\d/-])';
/** It is paid, or was given or got. And nothing in the sentence is still to be done. */
const PAID = /(?<!\p{L})(?:paid|spent|bought|gave|got|received|cost|sent|ordered|lent|borrowed)(?!\p{L})/iu, STILL = /(?<!\p{L})(?:to pay|to be paid|due|will|must|should|shall|have to|has to|need to|owe|owes|by|until|till|remind|if|when|not|never|didn['’]?t|from|since|between|every|each)(?!\p{L})/iu;
const iso = (y: number, m: number, d: number): Day | undefined => { const t = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && m <= 12 && d >= 1 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) as Day : undefined; }, year = (y: string) => (y.length === 2 ? 2000 + +y : +y);

/** Is the name of a payment nothing but its day? "Paid 500 on 3/4" says no word of what it was for. */
export const onlyDay = (what: string, today: Day): boolean => /^[\p{L}\d ./,-]+$/u.test(what) && !!paidDay(`paid on ${what.replace(/^(?:on|the) /i, '')}`, { today }) && !what.replace(new RegExp(`(?<!\\p{L})(?:on|the|of|last|day|days|weeks?|before|yesterday|ago|${MONTH}|${WD}|${N}|\\d+${NTH}?)(?!\\p{L})`, 'giu'), '').replace(/[\s\d./,-]/g, '');
/** `day`: the one there is. `could`: it may be either, the way of the country first. Nothing: no day is said, or more than one, and then nobody here picks. */
export function paidDay(said: string, o: { today: Day; country?: string }): { day: Day } | { could: Day[] } | undefined {
  if (!PAID.test(said) || STILL.test(said)) return undefined; const { today } = o, y = +today.slice(0, 4), num = (w: string) => (/^an?$/i.test(w) ? 1 : +w || HOURS().get(w.toLowerCase()) || 0);
  /** The last time this date was. A 29 February may lie four years back, and further nobody writes down a payment without its year. */
  const last = (m: number, d: number): Day | undefined => [y, y - 1, y - 2, y - 3, y - 4].map((x) => iso(x, m, d)).find((x) => x && x <= today),
    /** "Paid on 30 December", said on the 27th: a year ago, or a slip? A date that comes within two months is not taken for last year's without a word. */
    soon = (d: Day | undefined): boolean => !!d && [+today.slice(0, 4), +today.slice(0, 4) + 1].some((x) => { const next = iso(x, +d.slice(5, 7), +d.slice(8)); return !!next && next > today && next <= addDays(today, 60); }), past = (d: Day | undefined): Day | undefined => (d && d <= today ? d : undefined);
  const one = (d: Day | undefined): Day[] => (d ? [d] : []), found: Day[][] = []; let rest = said;
  const take = (re: string, days: (m: RegExpExecArray) => Day[]): void => { const r = new RegExp(re, 'iu'); for (let m = r.exec(rest); m; m = r.exec(rest)) { rest = `${rest.slice(0, m.index)} | ${rest.slice(m.index + m[0].length)}`; found.push(days(m)); } };
  take(`${L}(20\\d\\d)-(\\d{1,2})-(\\d{1,2})${R}`, (m) => one(past(iso(+m[1], +m[2], +m[3]))));
  take(`${L}(?:on )?(\\d{1,2})\\.(\\d{1,2})\\.(20\\d\\d|\\d\\d)?(?!\\d)`, (m) => one(m[3] ? past(iso(year(m[3]), +m[2], +m[1])) : last(+m[2], +m[1])));
  // "On" or a year makes it a day: "3/4 kg" and "flat 3/4" are none.
  take(`${L}(?:on (\\d{1,2})/(\\d{1,2})(?:/(20\\d\\d|\\d\\d))?|(\\d{1,2})/(\\d{1,2})/(20\\d\\d|\\d\\d))${R}(?! ?(?:kg|kilos?|cups?|lit(?:re|er)s?|l|g)(?!\\p{L}))`, (m) => { const [a, b, c] = [+(m[1] ?? m[4]), +(m[2] ?? m[5]), m[3] ?? m[6]], of = (d: number, mo: number) => (c ? past(iso(year(c), mo, d)) : last(mo, d)), both = o.country === 'US' ? [of(b, a), of(a, b)] : [of(a, b), of(b, a)]; return [...new Set(both.filter((d): d is Day => !!d))]; });
  const named = (d: string, mo: string, c?: string): Day[] => one(c ? past(iso(+c, monthOf(mo)!, +d)) : last(monthOf(mo)!, +d));
  take(`${L}(?:on )?(?:the )?(\\d{1,2})${NTH}?(?: of)? (${MONTH})(?!\\p{L}),?(?: (20\\d\\d))?${R}`, (m) => named(m[1], m[2], m[3])); take(`${L}(?:on )?(${MONTH})\\.? (?:the )?(\\d{1,2})${NTH}?(?:,? (20\\d\\d))?${R}`, (m) => named(m[2], m[1], m[3]));
  take(`${L}(?:the )?day before yesterday${R}`, () => [addDays(today, -2)]); take(`${L}yesterday${R}`, () => [addDays(today, -1)]);
  take(`${L}(${N}) (days?|weeks?) ago${R}`, (m) => { const k = num(m[1]); return k ? [addDays(today, -k * (/^w/i.test(m[2]) ? 7 : 1))] : []; });
  // "On the 3rd": of this month, or of the last one that has it.
  take(`${L}on the (\\d{1,2})${NTH}(?! (?:floor|street|avenue|block|main|cross|day))${R}`, (m) => one([0, 1, 2].map((k) => { const at = y * 12 + +today.slice(5, 7) - 1 - k; return iso(Math.floor(at / 12), (at % 12) + 1, +m[1]); }).find((d) => d && d <= today)));
  take(`${L}(?:on|last) (${WD})${R}`, (m) => { const back = (dow(today) - ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(m[1].toLowerCase().slice(0, 3)) + 7) % 7; return [addDays(today, -(back || (/^last/i.test(m[0].trim()) ? 7 : 0)))]; });
  const [days] = found; if (found.length !== 1 || !days.length) return undefined; if (days.length > 1) return { could: days };
  return days[0] < addDays(today, -300) && !/(?<!\d)(?:20\d\d|\d{1,2}[/.]\d{1,2}[/.]\d\d)(?!\d)/.test(said) && soon(days[0]) ? { could: [days[0], today] } : { day: days[0] };
}
