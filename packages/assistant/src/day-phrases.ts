// The ways to say a day that no single word says: "a week on Friday", "Friday week", "3/4", "mid January", "the first Monday in May", "after the festival" (#130). British and American.
// Three answers. A day, where there is one reading. Days to choose from, where there are two or it is a stretch of days. `open`, where it is a day that only the person knows. What is not on this list is none of its business.
// Fetched only for a sentence that may hold one (`saysPhrase` in says-when.ts).
import { addDays, type Day, dow } from '@vidura/core';
import { HOURS } from './clock.ts';
import { monthOf } from './day-names.ts';
import { resolveDay } from './days.ts';
import { placesIn } from './days-said.ts';
import type { Hands } from './hands.ts';
import { CLOCK } from './turn.ts';
import type { Act } from './acts.ts';

/** `rest`: the sentence without it. `day`: the one it is. `could`: it may be any of these, and `both`: all of them were said. `open`: nobody here can know. `like`: the day that a hasty reader takes it for. */
export interface Phrase { rest: string; words: string; day?: Day; could?: Day[]; both?: true; open?: true; like?: Day; /** Two days of the week joined by "and": they may be every week's. */ weekly?: true }
const WD = '(?:mon|tues|wednes|thurs|fri|satur|sun)day|mon|tues?|wed|thurs?|fri', MONTH = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', N = '\\d{1,2}|an?|one|two|three|four|five|six|seven|eight|nine|ten', NTH = '(?:st|nd|rd|th)';
/** What may stand behind a word of when: the end, a comma, an hour, a part of the day, or what it is for. */
const END = String.raw`(?=$|[,.!;?]|\s+(?:at|by|around|about|to|in the|from|for|with|and|because|please|if|so|morning|afternoon|evening|night|noon|remind|\d)(?!\p{L}))`, L = '(?<![\\p{L}\\d/.-])';
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], at = (w: string): number => DAYS.indexOf(w.toLowerCase().slice(0, 3)), num = (w: string): number => (/^an?$/i.test(w) ? 1 : +w || HOURS().get(w.toLowerCase()) || 0);
const iso = (y: number, m: number, d: number): Day | undefined => { const t = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && m <= 12 && d >= 1 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) as Day : undefined; };
/** "The plan for next week", "the talk about Friday": what it is of, and not when it is. */
const ABOUT = String.raw`(?<!(?<!\p{L})(?:plan|prepare|review|discuss|for|about|of) (?:the )?)`;
/** Events of the same day, as far as anybody can tell: "gym at 6 pm after work" is today and asked nothing. Anything else that somebody waits for is on a day that only they know. */
const TODAYS = 'work|lunch|dinner|breakfast|brunch|supper|tea|coffee|meals?|food|meetings?|calls?|gym|yoga|class(?:es)?|lectures?|lessons?|school|college|office|tuition|run|jog|walk|bath|shower|nap|sleep|games?|match(?:es)?|films?|movies?|shows?|news|episode|traffic|rain|prayers?|puja|namaz|sessions?|workouts?|practice|rehearsal|stand-?ups?|appointments?|shift|bus|kids?|children|baby|dishes|laundry|guests?|sun|dark|bedtime|sunset|sunrise|deadline|rush|break|visitors?|delivery|plumber|electrician|maid|cook|nurse|doctor|dentist|bell|market|shops?|bank';
const OUR = "(?:the|my|our|his|her|their|your|this|\\p{Lu}[\\p{L}]*['’]s)";

type Made = Omit<Phrase, 'rest' | 'words'> | undefined;
type Rule = [RegExp, (m: RegExpExecArray) => Made];
/** `country`: which of 3 and 4 is the month stands first on the buttons. It never decides, because people write as they learnt it and not as their phone is set. */
export function phraseIn(said: string, o: { today: Day; country?: string }): Phrase | undefined {
  const { today } = o, y = +today.slice(0, 4), m0 = +today.slice(5, 7), monday = addDays(today, -((dow(today) + 6) % 7)), next = (i: number): Day => addDays(today, ((i - dow(today) + 7) % 7) || 7), last = (yy: number, m: number): Day => addDays(iso(m === 12 ? yy + 1 : yy, (m % 12) + 1, 1)!, -1);
  const ahead = (d: number, m: number): Day | undefined => [y, y + 1, y + 2, y + 3, y + 4].map((x) => iso(x, m, d)).find((x) => x && x >= today), many = (all: (Day | undefined)[]): Made => { const x = [...new Set(all.filter((d): d is Day => !!d && d >= today))]; return x.length > 1 ? { could: x } : x.length ? { day: x[0] } : { open: true }; };
  /** So many weeks on from a day of the week. On that very day it may be counted from today or from the one that comes. */
  const on = (i: number, weeks: number): Made => ({ ...many([...(i === dow(today) ? [addDays(today, 7 * weeks)] : []), addDays(next(i), 7 * weeks)]), like: next(i) });
  /** The month that is meant: its number, "this", "next" or none, and one whose time is over is the one after it. */
  const monthIn = (w: string, over: (yy: number, m: number) => boolean): [number, number] => { const named = monthOf(w.trim()), far = /next/i.test(w) ? 1 : 0; let m = named ?? ((m0 + far - 1) % 12) + 1, yy = named ? (named < m0 ? y + 1 : y) : m0 + far > 12 ? y + 1 : y; if (over(yy, m)) { if (named) yy++; else if (m === 12) { m = 1; yy++; } else m++; } return [yy, m]; };
  const figures = (a: number, b: number, year?: string): Made => { const yy = year ? (year.length === 2 ? 2000 + +year : +year) : 0, of = (d: number, m: number) => (yy ? iso(yy, m, d) : m >= 1 && m <= 12 ? ahead(d, m) : undefined), [dm, md] = [of(a, b), of(b, a)], all = [...new Set((o.country === 'US' ? [md, dm] : [dm, md]).filter((x): x is Day => !!x))]; return all.length > 1 ? { could: all } : all.length ? { day: all[0] } : undefined; };
  const list = (text: string, m?: number): Made => { const ds = (text.match(/\d+/g) ?? []).map(Number), all = ds.map((d) => (m ? ahead(d, m) : [0, 1, 2].map((k) => iso(m0 + k > 12 ? y + 1 : y, ((m0 + k - 1) % 12) + 1, d)).find((x) => x && x >= today))); return ds.length > 1 && all.every((x) => x) ? { could: all as Day[], ...(/(?<!\p{L})or(?!\p{L})/iu.test(text) ? {} : { both: true as const }) } : undefined; };
  const DL = String.raw`\d{1,2}${NTH}?(?:(?:\s*,\s*|\s+)(?:(?:and|or|&)\s+)?(?:on\s+)?(?:the\s+)?\d{1,2}${NTH}?)*?\s*(?:,|and|or|&)\s*(?:the\s+)?\d{1,2}${NTH}?`;
  const RULES: Rule[] = [
    // Written as figures. With a year in front there is one reading.
    [new RegExp(String.raw`${L}(?:on )?(20\d\d)-(\d{1,2})-(\d{1,2})(?![\d-])`, 'iu'), (m) => { const d = iso(+m[1], +m[2], +m[3]); return d ? { day: d } : undefined; }],
    [new RegExp(String.raw`${L}(?:on |by |am |den |vom |zum )?(\d{1,2})\.(\d{1,2})\.(20\d\d|\d\d)?(?!\d)`, 'iu'), (m) => { const yy = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : 0, d = yy ? iso(yy, +m[2], +m[1]) : ahead(+m[1], +m[2]); return d ? { day: d } : undefined; }],
    [new RegExp(String.raw`(?:${L}on (?:the )?(\d{1,2})[/-](\d{1,2})(?:[/-](20\d\d|\d\d))?|${L}(\d{1,2})/(\d{1,2})/(20\d\d|\d\d)|(?<=\p{L} )(\d{1,2})/(\d{1,2})(?=\s+at\s+\d|$))(?![\d/])(?!\s*(?:cups?|kg|kilos?|g|lit(?:re|er)s?|l|ml|inch\p{L}*|miles?|pounds?|lbs?|of|hours?|tsp|tbsp|spoons?)(?!\p{L}))`, 'iu'), (m) => figures(+(m[1] ?? m[4] ?? m[7]), +(m[2] ?? m[5] ?? m[8]), m[3] ?? m[6])],
    [new RegExp(String.raw`${L}(?:on )?(?:the )?(?:(\d{1,2})${NTH}?(?: of)? (${MONTH})|(${MONTH})\.? (?:the )?(\d{1,2})${NTH}?),? (20\d\d)(?!\d)`, 'iu'), (m) => { const d = iso(+m[5], monthOf(m[2] ?? m[3])!, +(m[1] ?? m[4])); return d ? { day: d } : undefined; }],
    // "On 14 and 15 March", "March 14 and 15", "January 3rd or 4th", "on the 14th and 15th".
    [new RegExp(String.raw`${L}(?:on )?(?:the )?(${DL})(?: of)? (${MONTH})(?!\p{L})${END}`, 'iu'), (m) => list(m[1], monthOf(m[2]))],
    [new RegExp(String.raw`${L}(?:on )?(${MONTH})\.? (?:the )?(${DL})(?!\s*(?:[ap]\.?m|o'?clock|:))${END}`, 'iu'), (m) => list(m[2], monthOf(m[1]))],
    [new RegExp(String.raw`${L}on the (\d{1,2}${NTH}(?:\s*,\s*(?:the )?\d{1,2}${NTH})*,?\s+(?:and|or|&)\s+(?:the )?\d{1,2}${NTH})${END}`, 'iu'), (m) => list(m[1])],
    [new RegExp(String.raw`(?<!(?<!\p{L})(?:about|for|of|between|like|love|prefer) )${L}(?:on )?(${WD})(?:,)? (and|or) (?:on )?(${WD})${END}`, 'iu'), (m) => ({ could: [next(at(m[1])), next(at(m[3]))].sort() as Day[], ...(/and/i.test(m[2]) ? { both: true as const, weekly: true as const } : {}) })],
    // Counted in weeks: "a week on Friday", "two weeks from Friday", "Friday week", "a week tomorrow".
    [new RegExp(String.raw`(?<!(?:once|twice|thrice|times?|days?|nights?|hours?|hrs?|minutes?|mins?|each|every|per|of|\d) )${L}(?:in )?(${N}) (weeks?|fortnights?)(?: (?:on|from|after|this|come))? (today|now|tomorrow|${WD})(?!['’]s)${END}`, 'iu'), (m) => { const k = num(m[1]) * (/^f/i.test(m[2]) ? 2 : 1), w = m[3].toLowerCase(); return !k ? undefined : w === 'today' || w === 'now' ? { day: addDays(today, 7 * k), like: today } : w === 'tomorrow' ? { day: addDays(today, 7 * k + 1), like: addDays(today, 1) } : on(at(w), k); }],
    [new RegExp(String.raw`${L}(?:on )?(today|tomorrow|${WD}) (week|fortnight)${END}`, 'iu'), (m) => { const k = /^f/i.test(m[2]) ? 2 : 1, w = m[1].toLowerCase(); return w === 'today' ? { day: addDays(today, 7 * k), like: today } : w === 'tomorrow' ? { day: addDays(today, 7 * k + 1), like: addDays(today, 1) } : on(at(w), k); }],
    [new RegExp(String.raw`${L}(?:(?:on )?(${WD}) in (${N}) weeks?(?:['’]s?)?(?: time)?|in (${N}) weeks?(?:['’]s?)?(?: time)? on (${WD}))${END}`, 'iu'), (m) => { const i = at(m[1] ?? m[4]), k = num(m[2] ?? m[3]), then = addDays(monday, 7 * k + ((i + 6) % 7)); return k ? { ...many([then, addDays(next(i), 7 * k)]), like: next(i) } : undefined; }],
    [new RegExp(String.raw`${L}in (?:(a|two|2) fortnights?(?:['’]s?)?(?: time)?|(${N}) weeks?['’]s? time)${END}`, 'iu'), (m) => { const k = m[1] ? num(m[1]) * 2 : num(m[2]); return k ? { day: addDays(today, 7 * k), like: today } : undefined; }],
    // "The first Monday in January", "the last Friday of the month", "the last day of the month", "the first of the month".
    [new RegExp(String.raw`(?<!(?:every|each) )${L}(?:on )?the (first|1st|second|2nd|third|3rd|fourth|4th|last) (day|${WD}) (?:of|in) ((?:the|this|next) month|${MONTH})(?!\p{L})`, 'iu'), (m) => {
      const k = /^l/i.test(m[1]) ? -1 : /^(?:first|1)/i.test(m[1]) ? 1 : /^(?:second|2)/i.test(m[1]) ? 2 : /^(?:third|3)/i.test(m[1]) ? 3 : 4, i = /^day$/i.test(m[2]) ? -1 : at(m[2]);
      const the = (yy: number, mm: number): Day | undefined => { if (i < 0) return k < 0 ? last(yy, mm) : iso(yy, mm, k); if (k < 0) { const e = last(yy, mm); return addDays(e, -((dow(e) - i + 7) % 7)); } const f = iso(yy, mm, 1)!; return addDays(f, ((i - dow(f) + 7) % 7) + 7 * (k - 1)); }, [yy, mm] = monthIn(m[3], (a, b) => the(a, b)! < today), d = the(yy, mm); return d ? { day: d } : undefined;
    }],
    [new RegExp(String.raw`${L}(?:on )?the (first|1st|last) of (the|next) month${END}`, 'iu'), (m) => { const end = /^l/i.test(m[1]), of = (yy: number, mm: number) => (end ? last(yy, mm) : iso(yy, mm, 1)!), [yy, mm] = monthIn(m[2], (a, b) => of(a, b) < today); return { day: of(yy, mm) }; }],
    // A stretch of a week, a month or a year. What is due "by" its end is a last day, and belongs to whoever reads that.
    [new RegExp(String.raw`(?<!(?<!\p{L})(?:by|before|until|till|for|about|of|since|from) (?:the )?)${L}(?:(?:at|in|towards?|around|on) )?(?:the )?(?:(end|beginning|start|middle)(?: of)?|(mid|early|late)[ -](?:in )?) ?((?:(?:the|this|next) )?(?:week|month|year)|${MONTH})${END}`, 'iu'), (m) => {
      const how = (m[1] ?? m[2]).toLowerCase(), what = m[3].toLowerCase(), end = /^(?:end|late)$/.test(how), mid = /^mid/.test(how), far = /next/.test(what) ? 1 : 0;
      if (/week$/.test(what)) { const from = addDays(monday, 7 * far), all = (end ? [4, 5, 6] : mid ? [2, 1, 3] : [0, 1, 2]).map((k) => addDays(from, k)); return all.some((d) => d >= today) ? many(all) : many(all.map((d) => addDays(d, 7))); }
      if (/year$/.test(what)) { const yy = y + far; return many(end ? [iso(yy, 12, 31), iso(yy, 12, 30), iso(yy, 12, 29)] : mid ? [iso(yy, 6, 30), iso(yy, 7, 1)] : [1, 2, 3].map((d) => iso(yy < y || iso(yy, 1, 3)! < today ? yy + 1 : yy, 1, d))); }
      const of = (yy: number, mm: number): (Day | undefined)[] => { const e = last(yy, mm); return how === 'end' ? [e, addDays(e, -1), addDays(e, -2)] : end ? [addDays(e, -6), addDays(e, -3), e] : (mid ? [15, 14, 16] : [1, 2, 3]).map((d) => iso(yy, mm, d)); }, [yy, mm] = monthIn(what, (a, b) => of(a, b).every((d) => d! < today)); return many(of(yy, mm));
    }],
    // "Monday next week", "next week on Monday": the one of the week that begins next Monday.
    [new RegExp(String.raw`${ABOUT}${L}(?:(?:on )?(${WD}),? (?:of |in )?next week|next week,? (?:on )?(${WD}))${END}`, 'iu'), (m) => { const i = at(m[1] ?? m[2]); return { day: addDays(monday, 7 + ((i + 6) % 7)), like: next(i) }; }],
    [new RegExp(String.raw`${ABOUT}${L}(?:in |during )?the week after next${END}`, 'iu'), () => ({ could: [0, 1, 2, 3, 4].map((k) => addDays(monday, 14 + k)) })],
    [new RegExp(String.raw`${ABOUT}${L}later (?:on )?(?:this|in the) week${END}`, 'iu'), () => many([1, 2, 3, 4, 5, 6].map((k) => addDays(today, k)).filter((d) => d < addDays(monday, 7)))],
    [new RegExp(String.raw`${ABOUT}${L}in the new year${END}`, 'iu'), () => ({ open: true })],
    // Which Friday? "This coming Friday" is the first that comes. "The following Friday" and "Friday next" are said of two.
    [new RegExp(String.raw`${L}(?:on )?(?:this |the )coming (${WD})${END}`, 'iu'), (m) => ({ day: next(at(m[1])) })],
    [new RegExp(String.raw`${L}(?:on )?(?:the following (${WD})|(${WD}) next)${END}`, 'iu'), (m) => { const d = next(at(m[1] ?? m[2])); return { could: [d, addDays(d, 7)] }; }],
    [new RegExp(String.raw`${L}(?:on )?the (${WD}) after next${END}`, 'iu'), (m) => { const d = next(at(m[1])); return { could: [addDays(d, 7), addDays(d, 14)] }; }],
    // Days that only the person knows.
    [new RegExp(String.raw`(?<!(?<!\p{L})(?:plan|prepare|review|discuss|for|about|of) )${L}(?:on )?(?:the )?(?:day|night|evening|morning|afternoon|week|weekend|month) (?:before|after|of) (?!tomorrow|yesterday|next|last|every|each|(?:the |this |next )?(?:week|month|year)(?!\p{L}))(?:${OUR} )?(?:\p{L}[\p{L}'’-]*)(?: (?!at |by |to )\p{L}[\p{L}'’-]*)?${END}`, 'iu'), () => ({ open: true })],
    [new RegExp(String.raw`(?<!(?<!\p{L})(?:look|looks|clean|clear|run|ask|tidy|name|named|up|right|just|soon|shortly|week|day|one|even|well|long) )${L}(?:after|before|during) (?:${OUR.replace('|this', '')}) (?!(?:\p{L}+ )?(?:${TODAYS})(?!\p{L})|(?:end|start|beginning|weekend|week|month|year|day|\d))(?:\p{L}[\p{L}'’-]*)(?: (?!at|by|to)\p{L}[\p{L}'’-]*)?${END}`, 'u'), () => ({ open: true })],
    [new RegExp(String.raw`${L}(?:when|once|after|as soon as) (?!I(?!\p{L}))(?:\p{L}[\p{L}'’]*)(?: \p{L}+)? (?:comes?|gets?|is|are|returns?|arrives?|flies|lands?)(?: (?:back|home|in|over))*(?: from (?!work|school|office|the (?:gym|office|shops?|market)|college|class|lunch|tuition|gym)(?:the )?\p{L}+| (?:to|in) town)${END}`, 'u'), () => ({ open: true })],
    [new RegExp(String.raw`${L}(?:one of these days|some ?day(?: soon)?|sometime(?: soon)?|any day now|(?:in|over|within) (?:the next |a |the coming )(?:few|couple of) (?:days|weeks)|in (?:${N}) (?:(?:mon|tues|wednes|thurs|fri|satur|sun)days)|(?:in |during )?(?:christmas|easter|diwali|holi|thanksgiving) week)(?! (?:next|this) )${END}`, 'iu'), () => ({ open: true })],
  ];
  for (const [re, make] of RULES) { const m = re.exec(said), made = m && make(m); if (m && made) return { ...made, words: m[0].trim(), rest: `${said.slice(0, m.index)} ${said.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').replace(/ ([,.!?;])/g, '$1').trim() }; }
  return undefined;
}
/** "First thing Monday" is Monday morning, and "first thing in the morning" is the next one. */
export const firstThing = (said: string): string => said.replace(/(?<!\p{L})first thing,? (?:on )?((?:next |this )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow)(?! (?:morning|evening|night|afternoon))/iu, '$1 morning').replace(/(?<!\p{L})first thing,? (?:in the morning|(tomorrow|(?:next |this )?(?:mon|tues|wednes|thurs|fri|satur|sun)day) morning)/iu, (_, d?: string) => `${d ?? 'tomorrow'} morning`);
/** The sentence with the date in the place of its words: "move it to Friday week" as "move it to 1 January 2027", which the rules about days read. */
export const dated = (said: string, words: string, day: Day): string => said.replace(words, ` ${/^(?:on|to|by)(?!\p{L})/iu.test(words) ? words.split(/\s/)[0] : ''} ${+day.slice(8)} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+day.slice(5, 7) - 1]} ${day.slice(0, 4)} `).replace(/\s+/g, ' ').trim();
/** The day of what a model made of a sentence, by the words of it. See `phraseSaid` in turn.ts. */
export function saidOf(x: Act, said: string, h: Hands): { x: Act; unread?: { lost?: true; could?: Day[]; both?: true } } | undefined {
  if (!['task', 'event'].includes(x.do) || x.repeat || x.until) return undefined; const found = phraseIn(firstThing(said), { today: h.me.today, country: h.me.country }); if (!found) return undefined; const { day, could, both, open } = found, had = resolveDay(x.day, h.me.today); if (day) return { x: { ...x, day } };
  // "Before the demo" with no hour is what it is for: it goes on the list with no day, and there is nothing to ask. With an hour it would ring on a day that nobody said. A day that only the reader has is on a button.
  if (open) { const other = had?.day && had.day !== h.me.today ? had.day : undefined, { rest } = found; if (other && placesIn(rest, h.me.today).places.length) return undefined; return { x: { ...x, day: '' }, ...(other || x.time || CLOCK.test(said) ? { unread: { lost: true, ...(other ? { could: [...new Set([other, ...[1, 2, 3].map((k) => addDays(h.me.today, k))])] } : {}) } } : {}) }; }
  return { x: { ...x, day: '' }, unread: { lost: true, ...(could ? { could } : {}), ...(both ? { both } : {}) } };
}
