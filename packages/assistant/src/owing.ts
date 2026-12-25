// The words for a debt. Both the reading of a sentence and the looking up of an answer need them, and the second must not load the first, so they stand alone.
const W = String.raw`(?<![\p{L}\p{M}])`, E = String.raw`(?![\p{L}\p{M}])`;
/** That somebody owes: "owes me", "schuldet", "me debe", "dena hai". */
export const OWING = new RegExp(`${W}(?:ow(?:e|es|ed|ing)|den[aei]|dene|baa?k[iy]|bakaya|lautan[aei]|देन[ाेी]|बाकी|बाक़ी|लौटान[ाेी]|deb(?:e|en|o|emos)|dev(?:e|em|o|emos|ono|i)|doi(?:t|s|vent)|devons|schuld\\p{L}*|skyldig|hutang|utang|(?:na|ana|ni)daiwa|deni|borç(?:lu|um|lar)\\p{L}*|winien|winna|wisi|half (?:is )?(?:mine|his|hers|theirs)|(?:my|his|her|their) (?:half|share|part|third))${E}`, 'iu');
/** Is this about who owes whom? */
export const saysOwed = (text: string): boolean => OWING.test(text) || new RegExp(`${W}(?:debts?|udh?aa?r|उधार)${E}`, 'iu').test(text);
