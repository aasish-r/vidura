// The memories that go along with a sentence (docs/decisions/263). Which ones is decided by code in the engine (go-along.ts). Here: how they are written down for the AI, what its answer says it used, and that no figure, hour, day or medicine is taken from one.
import { addDays, type Day, dow, type Id } from '@vidura/core';
import { type Done, worked } from './acting.ts';
import { MOST } from './jobs.ts';
import { saysMedicine } from './medicine-words.ts';
import { rhythmText } from './rhythm.ts';

/** `card`: it goes with every answer, whatever the sentence is about. `parts`: the same text with the people in it cut out, by whom they are and not by how they are written: no id, and it is somebody whom nobody can tell. */
export interface Memory { id: Id; text: string; parts?: (string | { who?: Id })[]; card?: true }
/** One line that can be no other field and no mark of one. */
const flat = (s: string): string => s.replace(/[<>]/g, ' ').replace(/\s+/gu, ' ');
/** Each with its sign. `hide`: names and numbers go under signs there. `sign`: what stands for a person. */
export const written = (all: readonly Memory[], hide: (s: string) => string, sign: (who: Id) => string | undefined): { row: string; of: Memory }[] => {
  let n = 0; const words = (m: Memory): string => (m.parts ?? [m.text]).map((x) => (typeof x !== 'string' ? (x.who && sign(x.who)) || 'somebody' : x.trim() ? `${/^\s/.test(x) ? ' ' : ''}${hide(flat(x).trim())}${/\s$/.test(x) ? ' ' : ''}` : x)).join('');
  return all.slice(0, MOST.rows).map((of, i) => ({ of, row: `K${i + 1} ${flat(words(of)).trim()}`.slice(0, MOST.row) })).filter((x) => { n += x.row.length + 1; return n <= MOST.all; });
};
/** What the answer says it rests on, and only what really went along. */
export const usedOf = (out: unknown, all: readonly Memory[] | undefined): Id[] => { const used = (out as { used?: unknown } | null)?.used; return !all || !Array.isArray(used) ? [] : [...new Set(used.flatMap((x) => { const m = typeof x === 'string' ? /^K(\d+)$/.exec(x) : null; return m && all[+m[1] - 1] ? [all[+m[1] - 1].id] : []; }))]; };

// Whether something of this kind was said at all, in the ways people say it. Read generously: in doubt it was said, and then the act stands as it would without any memory. Nothing here reads what a sentence means.
const N = String.raw`(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|ek|do|teen|char|chaar|paanch|panch|che|chhe|saat|aath|nau|das|gyarah|barah)`, W = String.raw`(?<![\p{L}\p{N}])`, E = String.raw`(?![\p{L}\p{N}])`, of = (...all: string[]): RegExp => new RegExp(`${W}(?:${all.join('|')})${E}`, 'iu');
const TIME = of(String.raw`\d{1,2}[:.]\d\d`, String.raw`${N} ?(?:am|pm|a\.m\.?|p\.m\.?|o.?clock|baje|h)`, String.raw`(?:at|by|around|about|till|until|from|to|before|after|past|@) ${N}`, String.raw`(?:half|quarter)(?: (?:past|to|an))?`, 'noon', 'midnight', 'midday', 'morning', 'afternoon', 'evening', 'tonight', 'night', 'lunch ?time', 'bedtime', 'breakfast', 'lunch', 'dinner', String.raw`(?:an?|${N}|\d+|few) (?:hours?|hrs?|minutes?|mins?)`, 'hours?', 'minutes?', 'later', 'soon', 'now', 'subah', 'dopah?ar', 'shaam', 'sham', 'raat', 'before', 'after');
const WEEKDAY = String.raw`(?:mon|tues?|wed(?:nes)?|thur?s?|fri|satur|sun)days?|somvaar|mangalvaar|budhvaar|guruvaar|shukravaar|shanivaar|ravivaar|somwar|mangalwar|budhwar|guruwar|shukrawar|shaniwar|raviwar`, MONTH = String.raw`jan(?:uary)?|feb(?:ruary)?|march|apr(?:il)?|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?`;
const DAY = of(WEEKDAY, MONTH, 'today', 'tonight', 'tomorrow', 'tmrw', 'tmr', 'yesterday', 'weekend', String.raw`(?:next|this|last|coming) (?:week|month|year|morning|evening|afternoon|night|time)`, String.raw`(?:\d+|${N}|an?|few) (?:days?|weeks?|months?|years?|fortnights?)`, String.raw`(?:on|by|from|since|till|until|next|this|last) (?:the )?(?:\d{1,2}(?:st|nd|rd|th)?|mon|tue|wed|thu|fri|sat|sun)`, String.raw`\d{1,2}(?:st|nd|rd|th)`, String.raw`\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?`, String.raw`\d{4}-\d\d-\d\d`, 'morning', 'evening', 'afternoon', 'now', 'later', 'soon', 'aaj', 'kal', 'parso', 'parson');
const SHORT_DAY = /(?<![\p{L}\p{N}])(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?![\p{L}\p{N}])/u, OFTEN = of('every', 'each', 'daily', 'weekly', 'monthly', 'yearly', 'always', 'usually', 'most', 'regularly', String.raw`(?:an?|per|all|of the) (?:day|week|month|year)`, String.raw`(?:mon|tues|wednes|thurs|fri|satur|sun)days`, 'mornings', 'evenings', 'nights', 'weekends', 'weekdays', 'har', 'roz', 'rozana');
const NUMBER = /\d|(?<![\p{L}])(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\p{L}+teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty|hundred|thousand|lakhs?|lacs?|crores?|million|half|dozen|couple|double|ek|teen|chaar?|paanch|panch|saat|aath|das|bees|pachaas|sau|hazaa?r)(?!\p{L})/iu;
/** "Monday to Friday", "Mondays and Thursday": two days of the week that were said are a rhythm that was said. */
const DAYS = new RegExp(`${W}(?:${WEEKDAY})${E}`, 'giu'), twoDays = (s: string): boolean => new Set((s.match(DAYS) ?? []).map((w) => w.toLowerCase().slice(0, 3))).size > 1;
const dayIn = (s: string): boolean => DAY.test(s) || SHORT_DAY.test(s);
const SPELT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'], BY: Record<string, number> = { hundred: 100, k: 1e3, thousand: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, crores: 1e7, million: 1e6 };
/** Every number in it, in figures or in words: "fifty thousand", "1.2 lakh", "twenty five hundred". */
function numbers(text: string): number[] {
  const out: number[] = []; let now: number | undefined; const end = (): void => { if (now !== undefined) out.push(now); now = undefined; };
  for (const [w] of text.toLowerCase().matchAll(/\d+(?:[.,]\d+)*|\p{L}+|[^\s\p{L}\d]/gu)) { const n = /^\d/.test(w) ? Number(w.replace(/,/g, '')) : SPELT.includes(w) ? SPELT.indexOf(w) : TENS.includes(w) ? (TENS.indexOf(w) + 2) * 10 : undefined; if (n !== undefined) { if (now !== undefined && now >= 20 && now < 100 && now % 10 === 0 && n > 0 && n < 10 && !/^\d/.test(w)) now += n; else { end(); now = n; } } else if (BY[w] && now !== undefined) { out.push(now); now *= BY[w]; } else if (w !== '-' && w !== 'and') end(); }
  end(); return out;
}
/** A sum or a count is from a memory: it stands there, and what was said has no number, or only others, all in figures, that it does not come from. */
const counted = (n: number, said: string, text: string): boolean => { if (!numbers(text).some((x) => x === n)) return false; if (!NUMBER.test(said)) return true; const here = numbers(said), spelt = NUMBER.test(said.replace(/\d/g, '')); return !spelt && !here.some((x) => x === n || (x > 0 && (n % x === 0 && n / x < 10)) || here.some((y) => x + y === n || x - y === n || x * y === n)); };
const SMALL = new Set('the and for with from that this her his him she they them their its our your you are was were has have had not but all any one out get got give some what when who how will would can could should may might must about into over under again more only just also than then there here been being did does done very mine yours tablet tablets pill pills medicine medicines task thing things something'.split(' '));
const words = (s: string): string[] => (s.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}\p{N}]{3,}/gu) ?? []).filter((w) => !SMALL.has(w)), stem = (w: string): string => (w.length > 4 ? w.replace(/(?:ing|es|ed|s)$/, '') : w), shares = (name: string, text: string, people: readonly string[] = []): boolean => { const all = new Set(words(text).map(stem)), not = new Set(people.flatMap(words)), own = words(name), is = own.filter((w) => !not.has(w)); return (is.length ? is : own).some((w) => all.has(stem(w))); };
const ORDERS = of('delete', 'remove', 'cancel(?:led)?', 'drop', 'stop(?:ped|s)?', 'forget', 'ignore', 'undo', 'clear', 'done', 'finished', 'over', 'no longer', 'off');
/** Whether a memory speaks of this very thing. */
export const names = (name: string, text: string, people: readonly string[]): boolean => shares(name, text, people);
/** What has happened is of today when no day was said: the AI is told so, and no memory gave it. */
const HAPPENED = /^(?:spend|receive|lend|borrow|log|done|worked|put_in|take_out|focus|focus_end|focus_more|goal|app)$/;
/** What is only kept as it was told. Its record has no day, no hour and no days of the week, so whatever the AI fills in there is written nowhere and nothing is asked about it. */
const KEPT = /^(?:words|note|remember|avoid|track)$/;
/** A memory of weekdays gives nothing its month, and one of a month no year. */
const MONTHLY = of('months?', 'monthly', String.raw`\d{1,2}(?:st|nd|rd|th)`, 'mahin[ae]'), YEARLY = of('years?', 'yearly', 'annual(?:ly)?', 'birthday', 'anniversary', 'saal', MONTH);
/** "This week", "until Friday": days one after the other have no other form than every day with a last day, so that is what was said and no rhythm. Where a day of work is left out between them, somebody chose the days. */
const inARow = (a: Done, today: string): boolean => {
  const first = a.day ?? today; if (!a.until || !first || (a.each ?? 1) > 1 || (a.every !== 'day' && a.every !== 'week' && !a.on?.length)) return false; if (!a.on?.length) return a.every === 'day';
  return Array.from({ length: 7 }, (_, i) => addDays(first as Day, i)).every((d) => d > a.until! || dow(d) % 6 === 0 || a.on!.includes(dow(d)));
};
/** How often, in words that a button can say: "every Monday and Thursday". */
const oftenText = (a: Done): string => { const n = a.each ?? 1; return rhythmText(a.every === 'month' || a.every === 'year' ? { months: n * (a.every === 'year' ? 12 : 1) } : a.every === 'week' || a.on?.length ? { weeks: n, ...(a.on?.length ? { on: a.on } : {}) } : { every: n }, (d) => d) || 'every day'; };
export interface FromMemory { what: string; /** Only a figure or a day is lacking, and a tap may say it. Whatever takes away, or is about a medicine, has to be said. */ tap: boolean; /** They did speak of a medicine, and nobody said which. */ which?: true }
/** A reminder, a sum, a day and a medicine never rest on a memory, and nothing is done because only a memory speaks of it. This is what an act has that could be from a memory and was not said: then it waits, and it is asked.
 *  `said`: the sentence and what was said just before. `row`: the line on record that the act is about, `name`: what that is called. `who`: the person in it. `people`: who is on record. `today`: the day that the AI fills in by itself for what has happened. A thing is not named by naming whose it is. */
export function onlyRemembered(a: Done, said: string, memories: readonly string[], row = '', name = '', who = '', people: readonly string[] = [], today = ''): FromMemory | undefined {
  const text = memories.join(' ; '), is = name || a.name || a.what || '', value = (what: string): FromMemory => ({ what, tap: true }), deed = (what: string): FromMemory => ({ what, tap: false }), asks = a.do.startsWith('ask_') || /^(?:words|choice|help|care|cannot|foreign|plan_|week_was)/.test(a.do); if (asks) return undefined;
  const pill = (!!a.medicine && a.medicine !== 'no') || a.id?.[0] === 'M', named = shares(is, said, people);
  if (pill && !named && (shares(is, text, people) || saysMedicine(text)) && (!saysMedicine(said) || !a.id || /^(?:move|drop|forget|correct)$/.test(a.do))) return !a.id && !words(is).length && saysMedicine(said) ? { ...deed(is), which: true } : deed(is);
  // What takes something away, or ticks it off, and what only a memory names.
  if (/^(?:forget|drop|take_out|done|undo)$/.test(a.do) && !named && is && (shares(is, text, people) || ORDERS.test(text)) && (a.id ? true : shares(is, text, people))) return deed(is);
  // What was measured and told with its own figure was said, in another form of the word: "slept 7 hours" is Sleep.
  const measured = a.do === 'log' && ((a.n !== undefined && numbers(said).includes(a.n)) || (!!(a.time && a.end) && numbers(said).length > 1 && TIME.test(said)));
  // A day off is called so by the program, whatever words they had for it: only its day has to have been said, and that is looked at below.
  if (!pill && !named && !measured && a.kind !== 'free' && is && shares(is, text, people) && !a.id) return deed(is);
  if (/^(?:spend|receive|lend|borrow)$/.test(a.do) && who && shares(who, text) && !shares(who, said)) return deed(who);
  const t = [a.time, a.end, ...a.times ?? []].find(Boolean), d = [a.day, a.until, a.from].find(Boolean), near = `${said} ; ${row}`;
  if (a.sum !== undefined) { const all = [...(a.sum.match(/\d+(?:\.\d+)?/g) ?? []).map(Number), worked(a.sum)].filter((n): n is number => n !== undefined); if (all.some((n) => counted(n, near, text))) return value(a.sum); }
  if (a.n !== undefined && counted(a.n, near, text)) return value(`${a.n}${a.unit ? ` ${a.unit}` : ''}`);
  if (a.dose && numbers(a.dose).some((n) => counted(n, near, text))) return value(a.dose);
  if (KEPT.test(a.do)) return undefined;
  if (t && TIME.test(text) && !TIME.test(said) && !(row && row.includes(t))) return value(t);
  if (d && !(d === today && HAPPENED.test(a.do)) && (dayIn(text) || OFTEN.test(text)) && !dayIn(said) && !TIME.test(said) && !(row && row.includes(d))) return value(d);
  // The AI is told to give hours of work their days, and a medicine every day when no days were said. Other days of a medicine were given by somebody.
  const given = a.do === 'work_hours' || (pill && a.every === 'day' && !a.on?.length && !a.each);
  if (!given && (a.every || a.on?.length || a.each) && (a.every === 'month' ? MONTHLY.test(text) : a.every === 'year' ? YEARLY.test(text) : OFTEN.test(text) || dayIn(text)) && !OFTEN.test(said) && !OFTEN.test(row) && (pill || !(twoDays(said) || (dayIn(said) && inARow(a, today))))) return pill ? deed(is || a.every || '') : value(oftenText(a));
  return undefined;
}
