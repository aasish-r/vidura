// Three things a sentence says plainly and a model has slipped on. Code reads them from the words, whatever the model wrote.
import { latin, type Day } from '@vidura/core';
import { act, type Act, type Reading } from './acts.ts';
import { amountsIn, parseAmount } from './amounts.ts';
import { clauses } from './check.ts';
import { resolveDay } from './days.ts';
import { onlyAsked, REMEDY } from './limits.ts';

const plain = (s: string) => latin(s).toLowerCase().replace(/[’‘]/g, "'");
const words = (a: Act) => plain(`${a.what} ${a.who}`).match(/[\p{L}\p{M}]{3,}/gu) ?? [];

// ---- What is left over

const LEFT = "(?:left|remaining|remains?|pending|to go|more to go|still to (?:pay|go|give)|baa?ki|bakaya|bach[aei]\\w*|reh ga\\w+|rehta|rehte|balance)", END = "(?= *(?:$|[,.;!?)]|(?:to (?:pay|go|give|clear|return)|now|only|still|hai|hain|h|he|and|n|aur|in (?:the|my|hand)|on (?:it|the|my)|with me|for the)\\b))";
const FIG = '((?:₹|rs\\.? ?|€|£|\\$|ksh ?)?\\d[\\d,]*(?:\\.\\d+)?(?: ?(?:k|lakh|lac|hazaar|hazar|thousand))?)(?: ?(?:rs|rupees|rupaye|euros?|pounds?|bucks))?';
const AFTER = new RegExp(`(?<![\\d.,])${FIG} (?:is |are |more |still |abhi |aur )?${LEFT}${END}`, 'g'), BEFORE = new RegExp(`\\b(?:balance|bal|left with|remaining|baa?ki|only|now|abhi)(?: is| now| left)?:? ${FIG}(?: ${LEFT}${END})`, 'g'), BAL = new RegExp(`\\b(?:balance|bal|left with|remaining)(?: is| now)?:? ${FIG}`, 'g');
/** "Gave Manoj back 5000, 15 left": what is left of a sum is nothing that was spent or came in. A bare "15" beside "5000" may be fifteen thousand, so it is filed as nothing at all, and the words are kept. */
export function leftOver(r: Reading, said: string, usual: string): Reading {
  const s = plain(said), left = new Set([AFTER, BEFORE, BAL].flatMap((re) => [...s.matchAll(re)].map((m) => parseAmount(m[1], usual)?.minor ?? 0))); left.delete(0); if (!left.size) return r;
  const all = amountsIn(said, usual).filter((x) => x.sure).map((x) => x.minor), most = Math.max(0, ...all.filter((x) => !left.has(x)));
  const over = (a: Act) => { const n = parseAmount(a.amount, usual)?.minor; if (!n) return false; const f = [...left].find((x) => n === x || (n === x * 1000 && !all.includes(n))); return f !== undefined && all.filter((x) => x === f).length < 2 && (['spend', 'receive'].includes(a.do) || (['lend', 'borrow'].includes(a.do) && f * 20 < most)); };
  const acts = r.acts.filter((a) => !over(a)), sure = acts.some((a) => { const n = parseAmount(a.amount, usual)?.minor; return n !== undefined && !left.has(n); });
  return { acts: acts.length ? acts : [act('words', { what: said.trim() })], unsure: sure || r.unsure === 'amount' ? 'none' : r.unsure };   // the doubt was about what is left
}

// ---- A fever beside a medicine

const FEVER = /\b(fever|temp|temperature|bukhar|bukhaar|tapman|febre|fiebre|fievre|fieber)\b/, DRUG = new RegExp(`\\b(${REMEDY})\\b`), GAVE = /\b(gave|given|give|giving|took|taken|had|di|de di|diya|de diya|dedi|pila\w*|khila\w*|li|le li)\b/;
/** 95 to 108, or 35 to 42 with a decimal. Not a price, a weight, a distance or an hour. */
const HOT = /(?<![\d.,₹$€£/:]|\brs\.? ?|\bksh ?)((?:9[5-9]|10[0-8])(?:\.\d)?|(?:3[5-9]|4[0-2])\.\d)(?!\d|[.,/:]\d| ?(?:rs|rupees|rupaye|bucks|euros?|k|kgs?|kms?|cm|g|mg|ml|am|pm|%|days?|people|pages|steps|min\w*)\b)/;
/** "Vihaan 101.2 at 6am gave him crocin": the fever is a reading of its own. It is not the amount of the medicine, and not money. */
export function fever(r: Reading, said: string): Reading {
  const s = plain(said), m = s.match(HOT); if (!m || !(FEVER.test(s) || (DRUG.test(s) && m[1].includes('.') && GAVE.test(s)))) return r;
  if (/\b(bought|buy|paid|cost|price)\b/.test(s) || (/\b(weigh\w*|sugar|bp|pulse|spo2|oxygen|cholesterol)\b/.test(s) && !FEVER.test(s))) return r;
  if (onlyAsked(act('log', { amount: m[1] }), said) || r.acts.some((a) => a.do === 'care' || a.do === 'correct')) return r;
  const mine = (a: Act) => a.amount.includes(m[1]), hot = (a: Act) => FEVER.test(plain(`${a.what} ${a.gloss}`)), drug = (a: Act) => DRUG.test(plain(`${a.what} ${a.gloss}`)), what = s.match(FEVER)?.[1] ?? 'fever';
  if (r.acts.some((a) => a.do === 'log' && mine(a) && hot(a) && !drug(a))) return r;
  const near = said.slice(m.index).match(/^\D*[\d.]+\D{0,8}?\bat (\d{1,2})(?::(\d\d))? ?(am|pm)\b/i), at = near && +near[1] <= 12 ? `${String((+near[1] % 12) + (near[3].toLowerCase() === 'pm' ? 12 : 0)).padStart(2, '0')}:${near[2] ?? '00'}` : '';
  const from = r.acts.find(mine) ?? r.acts.find((a) => a.do === 'log' && hot(a)) ?? r.acts.find((a) => a.do === 'log'), whose = from && (from.who || (!hot(from) && !drug(from) && from.do === 'log' ? from.what : '')), reading = act('log', { what, who: whose ?? '', amount: m[1], day: from?.day ?? '', time: from?.time || at });
  // The act that held the figure was the fever itself, under a name or as money, unless it was the medicine: that one stays, without the figure.
  return { ...r, acts: [reading, ...r.acts.filter((a) => a.do !== 'words' && !(a.do === 'log' && hot(a) && !drug(a) && (!a.amount || mine(a))) && !(mine(a) && !drug(a))).map((a) => (mine(a) ? { ...a, amount: '' } : a))] };
}

// ---- The last Saturday

const NAMES: [string, string][] = [['sun', 'sunday|ravivar|raviwar|itwaar|itvar|etwar'], ['mon', 'mon|monday|somvar|somwar|somvaar'], ['tue', 'tue|tues|tuesday|mangalvar|mangalwar|mangal'], ['wed', 'wed|weds|wednesday|budhvar|budhwar|budh'], ['thu', 'thu|thur|thurs|thursday|guruvar|guruwar|brihaspativar'], ['fri', 'fri|friday|shukravar|shukrawar|shukrvar'], ['sat', 'saturday|shanivar|shaniwar|shanivaar']];
/** "Sat" and "sun" are also a verb and a star, so alone they count only where a day would stand. */
const SHORT: Record<string, RegExp> = { sat: /(?<!\b(?:i|we|he|she|they|just|and|kids|who) )\bsat\b(?= *(?:$|[,.;!?)]|(?:am|pm|night|morning|evening|afternoon|noon|ko|ke|ki|for|at \d|\d)\b))/, sun: /(?<!\b(?:the|in|hot|no|some|more) )\bsun\b(?= *(?:$|[,.;!?)]|(?:am|pm|night|morning|evening|afternoon|ko|ke|ki|for|at \d|\d)\b))/ };
const named = (s: string): string[] => NAMES.filter(([d, re]) => new RegExp(`\\b(${re})\\b`).test(s) || SHORT[d]?.test(s)).map(([d]) => d);
/** Words that put a day ahead, or a day further back than the last one of its name. */
const AHEAD = /\b(next|won'?t|can'?t|cannot|not going|coming|this coming|upcoming|agl[aei]|will|'ll|gonna|going to|have to|has to|need to|must|should|by|due|before|till|until|comes|arrives|from|every|each|har|tomorrow|kal|aayeg\w+|aayenge|mileg\w+|milenge|dung[ai]|deng[ae]|deg[ai]|denge|den[aei] hai|karn[aei] hai|lautan\w+ hai)\b/, BACK = /\b(before last|week before|last week|ago|do hafte|pichhle hafte|\d{1,2}(?:st|nd|rd|th))\b/;
const PAST = new Set(['spend', 'receive', 'log', 'done', 'lend', 'borrow']), WAS = /\b(was|were|had|happened|tha|thi|the)\b/;
/** A debt may be from last Friday or fall due next Friday, so the words beside the day have to say that it is over. */
const OVER = /\b(forgot|gave|given|lent|borrowed|took|taken|paid|bought|got|came|was|were|had|spent|bhool\w*|di|diya|diye|li|liya|liye|tha|thi)\b/;
/** What is over happened on the last day of that name. A model that writes "sat", or counts back to it and slips, is put right here. */
export function lastDay(r: Reading, said: string, today: Day): Reading {
  const s = plain(said), all = named(s); if (!all.length || BACK.test(s)) return r;
  const each = clauses(said).map(plain).filter((c) => c.trim()), ofMine = (a: Act) => each.filter((c) => (a.amount && c.includes(plain(a.amount))) || words(a).some((w) => new RegExp(`(?<![\\p{L}\\p{M}])${w}(?![\\p{L}\\p{M}])`, 'u').test(c)));
  const acts = r.acts.map((a) => {
    if (!PAST.has(a.do) && !(a.do === 'correct' && a.day && WAS.test(s))) return a;
    const mine = ofMine(a), own = named(mine.join(' , ')), days = own.length ? own : r.acts.length === 1 ? all : []; if (days.length !== 1) return a;
    const [d] = days, holds = each.filter((c) => named(c).includes(d)); if (holds.some((c) => AHEAD.test(c)) || (['lend', 'borrow'].includes(a.do) && !holds.some((c) => OVER.test(c))) || resolveDay(a.day, today) === null) return a;
    // Said on a Saturday, "today" is what the model heard, and it may be right.
    const last = resolveDay(`last-${d}`, today)?.day, now = resolveDay(a.day, today)?.day; return now === last || (now === today && resolveDay(d, today)?.day === resolveDay('+7d', today)?.day) ? a : { ...a, day: `last-${d}` };
  }); return { ...r, acts };
}
