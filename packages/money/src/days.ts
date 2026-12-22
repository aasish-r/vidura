// The sums on a paper prove its amounts and say nothing about its days: one damaged digit once turned 2026 into 2096 and everything still added up.
// So the days are proven on their own. What fails is not read. A year is never guessed.
import type { Day } from '@vidura/core';
import type { DateOrder } from './dates.ts';
import { addDays, gap } from './draft.ts';
import type { Pack } from './pack.ts';
import type { Row } from './pdf.ts';

const YEAR = 396;                                       // thirteen months
/** `days`: of every line, in the order printed. `span`: the period the paper prints. */
export function daysHold(days: Day[], today: Day, kind: 'account' | 'card' | 'app', span?: [Day, Day]): boolean {
  const sorted = [...days].sort(), first = sorted[0], last = sorted.at(-1), steps = days.slice(1).map((d, i) => d.localeCompare(days[i])), far = (a: Day, b: Day, most: number) => gap(a, b) > most;
  if (last && last > addDays(today, 1)) return false;                                                        // a day of slack: the bank may be in another time zone
  if (kind !== 'card' && steps.some((s) => s > 0) && steps.some((s) => s < 0)) return false;                 // a card's paper has parts: payments first, then purchases
  if (!span) return !first || (!far(first, last!, YEAR) && !sorted.slice(1).some((d, i) => far(sorted[i], d, 120)));
  if (span[0] > addDays(today, 1)) return false;
  // A shop may send a card payment in late, so it is printed a month after its day. Nothing is ever printed before it happens.
  if (first && (first < (kind === 'card' ? addDays(span[0], -45) : span[0]) || last! > span[1])) return false;
  // A long period is believed only if there are lines near both of its ends.
  return !far(span[0], span[1], YEAR) || (!!first && !far(span[0], first, 100) && !far(last!, span[1] < today ? span[1] : today, 100));
}

const NUMERIC = /(?<!\d)(\d{1,2})([-/.])(\d{1,2})\2(?:\d{4}|\d{2})(?!\d)/g;
/**
 * Is 03/04 the third of April or the fourth of March? The whole paper decides: one 17/12 settles it. The country's own order needs no more than that; the other one
 * needs two such dates and none against, or a single damaged digit could turn every date round. Three or more days of one month settle it too: read the other way
 * they would be the twelfth of June, of July and of August. With nothing to go by, both are tried.
 */
export function ordersOf(rows: Row[], p: Pack): DateOrder[] {
  const own = p.dates.order; if (own === 'ymd') return [own];
  let first = 0, second = 0; const open = new Set<string>();
  for (const r of rows) for (const c of r.cells) for (const [, a, , b] of c.s.matchAll(NUMERIC)) { if (+a > 12 && +b <= 12) first++; else if (+b > 12 && +a <= 12) second++; else if (a !== b) open.add(`${+a}/${+b}`); }
  const [us, them, other] = own === 'dmy' ? [first, second, 'mdy' as const] : [second, first, 'dmy' as const];
  if (us) return [own];
  const months = new Set([...open].map((s) => s.split('/')[own === 'dmy' ? 1 : 0])), oneMonth = open.size >= 3 && months.size === 1;
  return them >= 2 ? [other] : them || !open.size || oneMonth ? [own] : [own, other];
}
