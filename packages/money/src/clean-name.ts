// A name without what only stood before an address. "MEERA RAO (VPA meera@bank)": the address is taken out, and what named it goes along, or the name would end in "(VPA". By itself, because every page that shows a payment read earlier needs this little.
const LABEL = String.raw`(?:(?:bhim )?(?:upi|vpa)|a\/c|acct|acc|ifsc|account(?= ?(?:id|no|num|number|#))|e-?mail|phone|mobile)(?: ?(?:id|no|num|number|address|handle|ref|#)\.?)*`;
const OPEN = '[(\\[{<]', SHUT = '[)\\]}>]';
/** An address in brackets behind a name, with all that stands in there. */
const BRACKETED = new RegExp(String.raw`(?<=\p{L}{2}[^()\[\]{}<>]*)${OPEN}[^()\[\]{}<>]*\S@\S[^()\[\]{}<>]*(?:${SHUT}|$)`, 'gu');
/** An open bracket at the end, with nothing or only such a label in it. */
const LEFT_OPEN = new RegExp(String.raw`[\s,;:-]*${OPEN}\s*(?:${LABEL}|id|no|account)?[\s.,;:=-]*$`, 'iu');
/** The label alone at the end: "Meera Rao, UPI ID". */
const LEFT_OVER = new RegExp(String.raw`[\s,;:-]+(?:${LABEL})[\s.,;:=-]*$`, 'iu');
export const withoutAddress = (s: string): string => s.replace(BRACKETED, ' ').replace(/\s+/g, ' ').trim();
/** Never empty: where nothing else is there, it stays as it was. */
export function cleanName(s: string): string {
  for (let now = s; ;) { const next = now.replace(LEFT_OPEN, '').replace(LEFT_OVER, ''); if (!/\p{L}/u.test(next)) return now; if (next === now) return now; now = next; }
}
