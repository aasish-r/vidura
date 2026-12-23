// Words that say what somebody must not have, and words that take that back. Read generously: a line too many is told, and none too few.
export const bare = (s: string): string => s.normalize('NFD').replace(/(?<=[a-z])\p{M}+/giu, '').toLowerCase().replace(/[’]/g, "'");
/** The word itself, in the languages people write in here. */
const ALLERGY = /all?er[gjz]|intoleran|unvertrag|anaphyla|anafila|c(?:o)?eliac|zoliak|g6pd|epi-?pen|एलर्ज|ऐलर्ज|अलर्ज|అలర్జ|ఎలర్జ|అలెర్జ|அலர்ஜ|ஒவ்வாம|ಅಲರ್ಜ|ಎಲರ್ಜ|അലർജ|অ্যালার্জ|এলার্জ|એલર્જ|ਐਲਰਜ|الرج|ایلرج|حساسي/u;
/** "He must not have milk", "can't eat gluten", "reacts badly to penicillin". */
const NEVER = /\b(?:must(?: not|n't)|can(?:not| not|'t)|should(?: not|n't)|may not|not allowed(?: to)?|never|is not to|do(?:es)?(?: not|n't)|not supposed to)(?: \w+)? (?:have|eat|take|drink|get|touch|tolerate|be given|use)\b|\bgive\b.*\bno\b|\bno\b.*\bfor (?:him|her|them)\b|\bavoids?\b|\breact(?:s|ed|ion)?\b.*\bto\b|\bsensitive to\b|\bhives\b|\brash(?:es)? from\b|\bswells? up\b|\bmakes? (?:him|her|them|me|\w+) (?:ill|sick)\b|\bnahi+n?\b.*\b(?:kha|le|pee|pi|de)\w*\b.*\b(?:sakt|chahiye|skt)\w*|\b(?:kha|le|pee|pi)\w* nahi+n? (?:sakt|skt)\w*/u;
const NO = String.raw`(?:not|no|isn't|aren't|never|without|nahi+n?|nicht|kein\w*|pas|nao|non|sem|sin|ohne|outgr[eo]w\w*)`;
/** "Not allergic", "no longer allergic to nuts", "the allergy is gone". */
const LIFTED = new RegExp(String.raw`(?<![\p{L}])${NO}(?: [\p{L}']+){0,2} (?:[\p{L}']*(?:all?er[gjz]|intoleran))|(?:all?er[gjz]|intoleran)[^.;]*(?<![\p{L}])(?:any ?more|gone|over|nahi+n?|outgrown)(?![\p{L}])`, 'u'), BUT = /(?<!\p{L})(?:but|only|except|just|sondern|aber|sino|pero|mais|mas|ma|lekin|par|और|लेकिन)(?!\p{L})/u;
export const warns = (text: string): boolean => { const t = bare(text); return NEVER.test(t) || (ALLERGY.test(t) || ALLERGY.test(text)); };
/** Is it asked in so many words? */
export const asksAllergy = (text: string): boolean => ALLERGY.test(bare(text)) || ALLERGY.test(text);
/** Takes a warning back, wholly. What does both is a warning. */
export const lifts = (text: string): boolean => { const t = bare(text); return LIFTED.test(t) && !NEVER.test(t.replace(LIFTED, ' ')) && !BUT.test(t); };
