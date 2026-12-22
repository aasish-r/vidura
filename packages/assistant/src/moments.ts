// The words code puts into a sentence a model wrote: days, lengths of time and small counts, as people say them and in the language of the sentence.
// "2026-12-19T10:00" is "Saturday morning" on the Thursday before, and "Saturday subah" in Hindi. The exact date and hour stand on the card below the line.
import { addDays, type Day, dayNo, dow, type Wall } from '@vidura/core';
import { count, type Voice } from './lines.ts';

type Lang = Voice['lang'];
/** `name` needs no "on": today, last Friday. `day` takes one: on Saturday morning. `month` takes "in", and `start` takes "at". */
export interface Said { text: string; as: 'name' | 'day' | 'month' | 'start' | 'plain' }
export const plain = (text: string): Said => ({ text, as: 'plain' });

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const th = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const PART = { en: ['morning', 'afternoon', 'evening', 'night'], hi: ['subah', 'dopahar', 'shaam', 'raat'] };
const part = (clock: string, hi: boolean) => { const h = +clock.slice(0, 2); return PART[hi ? 'hi' : 'en'][h < 4 ? 3 : h < 12 ? 0 : h < 17 ? 1 : h < 21 ? 2 : 3]; };

/** `exact`: they asked when, so a day months ago keeps its number. `country`: where a month comes before its day. */
export function moment(at: Day | Wall, today: Day, o: { lang?: Lang; exact?: boolean; country?: string } = {}): Said {
  const day = at.slice(0, 10), hi = o.lang === 'hi', p = at.length > 10 ? part(at.slice(11), hi) : '', away = dayNo(day) - dayNo(today), n = +day.slice(8), month = MONTHS[+day.slice(5, 7) - 1], week = DAYS[dow(day)], far = Math.abs(away) > 300 ? ` ${day.slice(0, 4)}` : '';
  const near = (en: string, h: string): Said => ({ text: hi ? [h, p].filter(Boolean).join(' ') : en, as: 'name' });
  if (!away) return near(p === 'night' ? 'tonight' : p ? `this ${p}` : 'today', 'aaj');
  if (away === 1) return near(p ? `tomorrow ${p}` : 'tomorrow', 'kal');
  if (away === -1) return near(p === 'night' ? 'last night' : p ? `yesterday ${p}` : 'yesterday', 'kal');
  if (away > 1 && away < 7) return { text: [week, p].filter(Boolean).join(' '), as: 'day' };
  if (away < 0 && away > -7) return { text: `${hi ? 'pichhle' : 'last'} ${week}`, as: 'name' };
  const same = day.slice(0, 7) === today.slice(0, 7), dated = /^(US|PH)$/.test(o.country ?? '') ? `${month} ${n}` : `${n} ${month}`;
  if (Math.abs(away) < 14) return { text: same && !hi ? `${week} the ${th(n)}` : same ? `${week}, ${n} tareekh` : `${week} ${dated}`, as: 'day' };
  if (same) return { text: hi ? `${n} tareekh` : `the ${th(n)}`, as: 'day' };
  if (far && !o.exact) return { text: `${month}${far}`, as: 'month' };
  if (away > 0 || away > -60 || o.exact) return { text: `${dated}${far}`, as: 'day' };
  return n === 1 ? { text: hi ? `${month} ki shuruaat` : `the start of ${month}`, as: 'start' } : { text: month, as: 'month' };
}

const MONTH = `(?:${MONTHS.map((m) => `${m.slice(0, 3)}(?:${m.slice(3)})?`).join('|').replace('Sep(?:tember)?', 'Sep(?:t(?:ember)?)?')})`;
/** A date as a program writes it: "21 December", "Fri 11 Dec", "February 5, 2027". Never "in May" or "the 3". */
export const DATE = `(?:(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*,? )?(?:\\d{1,2}(?:st|nd|rd|th)? ${MONTH}|${MONTH} \\d{1,2}(?!\\d))(?:,? \\d{4})?\\b`;
const WRITTEN = new RegExp(`^${DATE}$`, 'i'), SHORT = /^(sun|mon|tue|wed|thu|fri|sat)[a-z]*(?: (\d{1,2}))?$/i;
/** Back from words to a day, so that it can be said again in a shorter form or another language. A date with no year is the nearest one. */
export function dayIn(words: string, today: Day): Day | undefined {
  const s = words.trim(), l = s.toLowerCase(), k = ['yesterday', 'today', 'tomorrow'].indexOf(l); if (k >= 0) return addDays(today, k - 1);
  const w = s.match(SHORT);
  if (w) { const want = DAYS.findIndex((d) => d.slice(0, 3).toLowerCase() === w[1].toLowerCase()); for (let i = 1; i <= 31; i++) for (const d of w[2] ? [addDays(today, -i), addDays(today, i)] : [addDays(today, i)]) if (dow(d) === want && (!w[2] || +d.slice(8) === +w[2])) return d; return undefined; }
  if (!WRITTEN.test(s)) return undefined;
  const year = s.match(/\b\d{4}$/)?.[0], n = s.replace(/\b\d{4}$/, '').match(/\d{1,2}/)![0].padStart(2, '0'), m = String(MONTHS.findIndex((x) => new RegExp(`\\b${x.slice(0, 3)}`, 'i').test(s.replace(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*,? /i, ''))) + 1).padStart(2, '0');
  const real = (d: string) => { const t = new Date(`${d}T00:00:00Z`); return !Number.isNaN(+t) && t.toISOString().slice(0, 10) === d; }, y = +today.slice(0, 4), all = (year ? [+year] : [y - 1, y, y + 1]).map((x) => `${x}-${m}-${n}`).filter(real);
  return all.sort((a, b) => Math.abs(dayNo(a) - dayNo(today)) - Math.abs(dayNo(b) - dayNo(today)))[0];
}

/** 45 minutes, an hour and a half, dedh ghanta. */
export function length(minutes: number, lang?: Lang): string {
  const h = Math.floor(minutes / 60), m = minutes % 60, hi = lang === 'hi', n = (x: number) => count(x, lang).toLowerCase();
  if (!hi) return !h ? `${m} minutes` : m === 30 ? (h === 1 ? 'an hour and a half' : `${n(h)} and a half hours`) : `${h === 1 ? 'an hour' : `${n(h)} hours`}${m ? ` and ${m} minutes` : ''}`;
  if (m === 30 && h < 3) return ['aadha ghanta', 'dedh ghanta', 'dhai ghante'][h];
  return !h ? `${m} minute` : m === 30 ? `sadhe ${n(h)} ghante` : `${n(h)} ${h === 1 ? 'ghanta' : 'ghante'}${m ? ` ${m} minute` : ''}`;
}

const NUMBER = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], SPAN: Record<string, [string, string]> = { night: ['raat', 'raaton'], day: ['din', 'dinon'], week: ['hafte', 'hafton'], month: ['mahine', 'mahinon'], entry: ['entry', 'entries'] };
const PHRASE: Record<string, string> = { 'this week': 'is hafte', 'last week': 'pichhle hafte', 'next week': 'agle hafte', 'this month': 'is mahine', 'last month': 'pichhle mahine', 'last night': 'kal raat', 'some days': 'kuch dinon', 'some nights': 'kuch raaton' };
/** A few words the engine wrote, such as "two nights" or "nine days in October", for a sentence in this language. In Hindi they come in the form that stands before "ka": "do raaton". */
export function filled(words: string, today: Day, o: { lang?: Lang; country?: string; exact?: boolean } = {}): Said {
  const s = words.trim(), d = dayIn(s, today); if (d) return moment(d, today, o);
  if (o.lang !== 'hi') return plain(s);
  const l = s.toLowerCase(); if (PHRASE[l]) return plain(PHRASE[l]);
  const t = l.match(/^(\d+)h(?: ?(\d+)m)?$/); if (t) return plain(length(+t[1] * 60 + +(t[2] ?? 0), 'hi'));
  const m = s.match(new RegExp(`^(\\w+) (night|day|week|month|entr)(s|y|ies)?(?: (?:in|of) (${MONTH}))?$`, 'i')); if (!m) return plain(s);
  const n = NUMBER.indexOf(m[1].toLowerCase()), many = n > 0 ? count(n, 'hi').toLowerCase() : /^\d+$/.test(m[1]) ? m[1] : 'kuch', of = SPAN[m[2].toLowerCase() === 'entr' ? 'entry' : m[2].toLowerCase()];
  return plain(`${m[4] ? `${MONTHS.find((x) => x.slice(0, 3).toLowerCase() === m[4].slice(0, 3).toLowerCase())} ${many === 'kuch' || +m[1] !== 1 && n !== 1 ? 'ke' : 'ka'} ` : ''}${many} ${of[many === 'ek' || many === '1' ? 0 : 1]}`);
}
/** Days with nothing in them, for the same place. What cannot be put into Hindi becomes "some days", which is still true. */
export const gap = (words: string, today: Day, o: { lang?: Lang; country?: string } = {}): Said => { const g = filled(words, today, o); return o.lang === 'hi' && g.as === 'plain' && /\b(the|in|of|and|days?|nights?|weeks?|months?|from|to|on)\b/i.test(g.text) ? plain('kuch dinon') : g; };

const LEAD = { name: '', day: 'on ', month: 'in ', start: 'at ' }, TAIL = { name: '', day: ' ko', month: ' mein', start: ' mein' };
/** Puts the values in, and puts right the small word beside a day: a model that writes "on {F1}" cannot know whether F1 is a Saturday, a July or a yesterday. */
export function putIn(line: string, values: Record<string, Said>): string {
  const filledIn = line.replace(/(\b(?:on|in|at) )?\{([A-Z]\d+[a-z]?)\}( (?:ko|par|pe|mein|me)\b)?/gi, (all, before: string | undefined, id: string, after: string | undefined, at: number) => {
    const v = values[id]; if (!v) return all.replace(`{${id}}`, ''); if (v.as === 'plain') return all.replace(`{${id}}`, () => v.text);
    // "the last on last Friday" is said "the last on Friday"
    const twice = v.as === 'name' && /^last \w+day$/.test(v.text) && /\b(last|latest|most recent)\b[^.]{0,16}$/i.test(line.slice(0, at)); if (twice) return `on ${v.text.slice(5)}${after ?? ''}`;
    return `${before ? LEAD[v.as] : ''}${v.text}${after ? TAIL[v.as] : ''}`;
  });
  return filledIn.replace(/(^|[.?] +)(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
}
