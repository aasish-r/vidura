// "What was going on in early November?", "How was last week?" (#187): a question about weeks that are over. Read whole or not at all, on the device, and the answer is worked out there too: no model hears of either.
// A file of its own, fetched when such a question may have come (WEEK_ASKED in turn.ts).
import { addDays, type Day, dow } from '@vidura/core';
import type { Answer, Hands } from './hands.ts';

const MONTHS = 'january february march april may june july august september october november december'.split(' ');
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)', YEAR = '(?: (\\d{4}))?', NTH = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const ASKS = /^(?:(?:hey|ok|okay|so|and|please|vidura|can you tell me|tell me) )*(?:what (?:was|s) (?:going on|different|unusual|special|odd)(?: with me)?(?: about)?|what (?:stood out|was up)|how (?:was|did)(?: my| the)?(?= )) ?(.+?)(?: go| like)?$/;
export interface Weeks { mondays: Day[]; said: string }
const monday = (d: Day): Day => addDays(d, -((dow(d) + 6) % 7)), cap = (m: number) => MONTHS[m - 1][0].toUpperCase() + MONTHS[m - 1].slice(1), iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` as Day;
const real = (d: Day): boolean => { const x = new Date(`${d}T00:00Z`); return !Number.isNaN(+x) && x.toISOString().slice(0, 10) === d; };
/** The weeks a sentence asks about, or undefined: it is another question. A month without its year is the last one that has begun. */
export function weeksAsked(text: string, today: Day): Weeks | undefined {
  const s = text.toLowerCase().replace(/[’']/g, ' ').replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim(), rest = ASKS.exec(s)?.[1].replace(/^(?:in|during|around|at|over) /, ''); if (!rest) return undefined;
  const now = monday(today), one = (d: Day, said: string): Weeks | undefined => (addDays(monday(d), 6) < today ? { mondays: [monday(d)], said } : undefined), last = rest.replace(/^(?:the|my) /, '');
  if (/^(?:last|previous|past) week$/.test(last)) return one(addDays(now, -7), 'last week');
  const ago = new RegExp(`^(?:the )?(?:week )?(?:(\\d|${NTH.join('|')}) weeks ago|before last(?: week)?)$`).exec(rest) ?? /^(?:the )?week before last$/.exec(rest);
  if (ago) { const n = ago[1] ? +ago[1] || NTH.indexOf(ago[1]) + 2 : 2; return n ? one(addDays(now, -7 * n), n === 2 && !ago[1] ? 'in the week before last' : `${NTH[n - 2] ?? 'one'} weeks ago`) : undefined; }
  const year = (m: number, y?: string, d = 1): number => (y ? +y : +today.slice(0, 4) - (iso(+today.slice(0, 4), m, d) > today ? 1 : 0)), monthOf = (w: string) => MONTHS.findIndex((x) => x.startsWith(w.slice(0, 3))) + 1;
  const date = new RegExp(`^(?:the )?(?:week (?:of|from|around) )?(?:the )?(?:(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH}|${MONTH} (?:the )?(\\d{1,2})(?:st|nd|rd|th)?)${YEAR}$`).exec(rest);
  if (date) { if (!/\bweek\b/.test(rest) && !/ around /.test(` ${s} `)) return undefined; const m = monthOf(date[2] ?? date[3]), n = +(date[1] ?? date[4]), d = iso(year(m, date[5], n), m, n); return real(d) ? one(d, `in the week of ${n} ${cap(m)}`) : undefined; }
  const part = new RegExp(`^(?:the )?(?:(early|mid|late|start of|beginning of|middle of|end of) )?(?:${MONTH}${YEAR}|(last month))$`).exec(rest); if (!part) return undefined;
  const back = addDays(`${today.slice(0, 8)}01` as Day, -1), m = part[4] ? +back.slice(5, 7) : monthOf(part[2]), y = part[4] ? +back.slice(0, 4) : year(m, part[3]), end = +addDays(m === 12 ? iso(y + 1, 1, 1) : iso(y, m + 1, 1), -1).slice(8);
  const w = part[1] ?? '', [a, b] = /^(?:early|start|beg)/.test(w) ? [1, 10] : /^mid/.test(w) ? [11, 20] : w ? [21, end] : [1, end], from = iso(y, m, a), to = iso(y, m, b), mondays: Day[] = [];
  // A week belongs to a stretch when two of its days or more lie in it.
  for (let q = monday(from); q <= to; q = addDays(q, 7)) { const x = q > from ? q : from, z = addDays(q, 6) < to ? addDays(q, 6) : to; if (addDays(x, 1) <= z && addDays(q, 6) < today) mondays.push(q); }
  const name = `${part[4] ? 'last month' : cap(m)}${part[3] ? ` ${y}` : ''}`; return mondays.length ? { mondays, said: w ? `${/ of$/.test(w) ? `at the ${w}` : `in ${w}`} ${name}`.replace('at the middle', 'in the middle') : part[4] ? name : `in ${name}` } : undefined;
}
/** Undefined: it is none of these, and goes its usual way. */
export async function weekAsked(text: string, h: Hands): Promise<Pick<Answer, 'line' | 'opens' | 'week'> | undefined> {
  const q = h.differs && weeksAsked(text, h.me.today); if (!q) return undefined; const x = await h.differs!(q.mondays);
  if ('day' in x) return { line: x.line, opens: 'different', week: x.day };
  return { line: x.why === 'none' ? `Nothing stood out ${q.said}.` : x.why === 'few' ? 'There is too little on record from before that to say what is usual.' : `Nothing is on record ${q.said.startsWith('in ') || q.said.startsWith('at ') ? q.said : `of ${q.said}`}.` };
}
