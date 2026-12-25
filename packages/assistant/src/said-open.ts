// What somebody said about a tablet today and nobody read (#69). It stands in the answer to "Did I take it?", in their own words: whoever is told only "I cannot tell" may take a second one.
// It comes with every opening and not with the gate, because it has to be there without a connection too.
import type { Medicine } from './hands.ts';

/** The short words for it, and words in other letters, as the longer one that every other rule knows. */
const SHORT: [RegExp, string][] = [[/(?<!\p{L})(?:tab|tabl|tablt|tablat|teblet|med|ma{1,2}th?ra|mandu|mandhu|ma{1,2}th?i?rai)(?!\p{L})/giu, 'tablet'], [/(?<!\p{L})(?:tabs|tablets?lu|mathiraiyum|maathiraiyum)(?!\p{L})/giu, 'tablets'], [/(?<!\p{L})(b\.?p\.?|thyroid|pressure|bipi|बीपी|थायराइड|थायरॉइड) (?:one|wali|wala|vali|vala|वाली|वाला)(?= |$)(?! (?:tablet|tab|goli|dawa|med|pill|गोली|दवा|टैब))/giu, '$1 tablet'], [/(?<!\p{L})(?:தைராய்டு|தைராயிடு|tiroides|tiroide|thairaid|thyriod|thyroyd)(?!\p{L}|\p{M})/giu, 'thyroid']];
/** One illness, and two ways to say it. Only where a medicine on record has the other one in its name. */
const PRESSURE = /(?<!\p{L})(?:blood ?pressure|b\.? p\.?(?=\s)|b\.p\.?|பிபி|(?:presi[oó]n|tensi[oó]n)(?: arterial)?)(?!\p{L}|\p{M})/giu, BP = /(?<!\p{L})(?:b\.?p\.?|b p|பிபி)(?!\p{L}|\p{M})/giu;
export const usual = (raw: string, medicines: Medicine[] = []): string => {
  const s = SHORT.reduce((x, [re, to]) => x.replace(re, to), raw.normalize('NFC')), has = (re: RegExp) => medicines.some((m) => re.test(m.name));
  return (has(/\bbp\b/i) ? s.replace(PRESSURE, 'BP') : has(/\bblood pressure\b/i) ? s.replace(BP, 'blood pressure') : s).replace(/(?<!\p{L})(pastilla|comprimido|tablet) (?:del|de la|de el|de mi|de|para la|para el) (?=BP|thyroid)/giu, '$1 ');
};

/** With food or water, which changes nothing about the dose. */
export const BESIDE = /(?<!\p{L})(?:(?:just )?(?:after|before|with) (?:my |the |some )?(?:breakfast|food|water|milk|tea|chai|coffee|lunch|dinner|eating|a glass of water)|(?:naa?shte|(?:khana )?khaa?ne) (?:ke|se) (?:baa?d|p[ae]hle|saa?th)|paa?ni (?:ke saa?th|se)|(?:नाश्ते|खाने) (?:के|से) (?:बाद|पहले|साथ)|पानी के साथ|(?:después|despues|antes) del? (?:desayuno|desayunar|comer)|con agua|tiffin tarvata|tiffin tarvatha|టిఫిన్ తర్వాత|టిఫిన్ తరువాత)(?!\p{L}|\p{M})/gu;
