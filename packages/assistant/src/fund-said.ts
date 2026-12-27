// "The trip fund has 10,000", "Put 5,000 into the trip fund": said by somebody who saves for something, and read by the phone alone (#184). Before, the sum was asked about as if it had been spent, and a new goal could never move.
// Only a whole sentence counts, with one sum and one fund that is on record. "400 for the trip" says neither that it is there nor that it was put there, so it goes its usual way. The file is fetched only for somebody who has a fund and says a figure.
import { fold } from '@vidura/core';
import { act, type Act } from './acts.ts';
import { parseAmount } from './amounts.ts';
import type { Named } from './hands.ts';

const SUM = "(?:[₹€£$] ?|rs\\.? ?)?\\d[\\d.,]*\\d(?: ?(?:k|lakhs?|rupees|dollars|euros|pounds))?|(?:[₹€£$] ?|rs\\.? ?)?\\d(?: ?(?:k|lakhs?))?", OF = "(?:the |my |our )?(?<of>[\\p{L}\\p{M}\\d][\\p{L}\\p{M}\\d '’-]{0,38}?)(?<kind> (?:fund|savings|pot|money))?", END = '(?: (?:now|today|already|so far))?[.! ]*$', re = (s: string): RegExp => new RegExp(`^${s}${END}`, 'iu');
/** What is there now. */
const THERE = [re(`${OF} (?:now )?(?:has|holds|contains|is at|stands at|is) (?:now )?(?<sum>${SUM})(?: in it| in there)?`), re(`(?:i have |i['’]ve got |i['’]ve |there(?:['’]s| is| are) )?(?<sum>${SUM}) (?:is |are )?(?:already )?(?:in|put aside for|set aside for|put away for) ${OF}`), re(`i(?: have|['’]ve got) (?:already )?(?<sum>${SUM}) (?:for|towards) ${OF}`)];
/** What was put there. */
const PUT = re(`(?:i )?(?:have |just )?(?:put|added|add|moved|deposited|paid|transferred|set aside|saved) (?<sum>${SUM}) (?:more )?(?:aside |away )?(?:in|into|to|for|towards) ${OF}`);

const bare = (s: string): string => fold(s.replace(/['’]s\b/g, '').replace(/ (?:fund|savings|pot|money)$/iu, '')).trim();
/** One act about one fund, or nothing. */
export function fundSaid(text: string, funds: Named[], currency: string): Act | undefined {
  const s = text.trim().replace(/\s+/g, ' '); if (s.length > 90 || /[?？\n]/.test(s)) return undefined;
  for (const [all, put] of [[THERE, false], [[PUT], true]] as const) for (const r of all) {
    const g = r.exec(s)?.groups; if (!g) continue; const it = funds.filter((f) => bare(f.name) === bare(g.of)); if (it.length !== 1 || (parseAmount(g.sum, currency)?.minor ?? 0) <= 0) continue;
    // "Paid 400 for the trip" is money that was spent on it. Into the trip fund it was put.
    if (put && /^(?:i )?(?:have |just )?(?:paid|transferred)/i.test(s) && !(g.kind && / (?:in|into|to) /i.test(s))) continue; const name = `${bare(it[0].name) === fold(it[0].name).trim() ? `${it[0].name} fund` : it[0].name}`; return act('log', { what: name, amount: g.sum, day: 'today' });
  }
  return undefined;
}
