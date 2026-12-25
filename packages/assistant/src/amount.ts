// How much of a medicine is never when. "Insulin 10 units at 8 and 12 units at 8": ten and twelve are no hours, and a ring at twelve would be a dose too many.
// This is the only place that says so. Whatever looks for hours in a sentence asks here first: the filing, the question, its buttons, and the check of what a model read (which.ts, dose-alone.ts).
import { partOf } from './daywords.ts';
import { saysMedicine } from './medicine.ts';

/** What is measured or counted out, in the languages we read. The words of the scripts of India as they come out in Latin letters (`norm`). A tablet, a capsule and the like are known by `saysMedicine`. */
export const isMeasure = (x: string): boolean => MEASURE.test(x);
const MEASURE = new RegExp(`^(?:${['units?|unidad(?:es)?|unidades?|unites?|einheit(?:en)?|unita|yunit\\w*|iunit\\w*|yunirr\\w*|iu|ui|ie', 'mg|mcg|ug|ml|cc|g|gm|grams?|milligram\\w*|milligran\\w*|millikiram\\w*|miligram\\w*|miligran\\w*|mililit\\w*|millilit\\w*|mili|milli|migra|emaji|enji|emel|enel|percent',
  'drops?|gotas?|gouttes?|tropfen|gocc[ae]|bu+nd\\w*|boond\\w*|chukka\\w*|chottu\\w*|sottu\\w*|phonta\\w*|fonta\\w*|thenb\\w*|themb\\w*|tipan|teepan|hani\\w*|tulli\\w*|thulli\\w*', 'puffs?|paph\\w*|spray\\w*|sachets?|strips?|doses?|dosis|shots?|halves|patch(?:es)?|scoops?',
  '(?:tea|table)?spoon\\w*|tsp|tbsp|spun\\w*|cucharad\\w*|colher\\w*|cuiller\\w*|loffel|cucchiai\\w*|chamm?ach\\w*|chenc?ha\\w*|karanti\\w*'].join('|')})$`);
/** For how long and how often: "for 5 days", "3 times". */
const SPAN = /^(?:times?|baar|days?|nights|mornings|evenings|noches|noites|nuits|nachte|notti|ratein|raaton|din|weeks?|hafte|months?|mahine|years?|dias?|semanas?|jours?|semaines?|tage?n?|wochen?|giorni|settimane|fois|veces|vezes|mal|volte|minutes?|mins?|ghante|percent)$/;
const AT = /^(?:at|by|um|as|alle|las)$/, MARK = /^(?:am|pm|baje|bje|o'?clock|oclock|uhr|h|heures?|ore|gant\w+|mani\w*|vaj\w+|vag\w+|ta|tay)$/, OR = /^(?:to|or|ya|se|bis|oder|ou|o|a|oppure|til|till)$/;
/** Half a tablet, 2.5 ml, 1-0-1, 5-6 units: figures that belong together, before the words are counted. */
export const figures = (s: string): string => s.replace(/(?<![\d/-])[0-3½](?:\s?-\s?[0-3½]){2,3}(?![\d/-])/g, ' ').replace(/(\d+)\s?\/\s?(\d+)/g, (_, _a, b: string) => `0${b}00`).replace(/(\d+)[.,](\d+)(?=\s?(?:mg|mcg|ml|units?|iu|g|tablets?)(?!\p{L}))/gu, '$1').replace(/(\d)\s?[-–]\s?(?=\d)/g, '$1 to ');
/** Does the number at this place say how much? `n`: is this word a number? */
export function isAmount(w: string[], i: number, n: (x: string) => boolean): boolean {
  const after = w[i + 1] ?? '', next = w[i + 2] ?? ''; if (MEASURE.test(after) || SPAN.test(after) || saysMedicine(after)) return true; if (/^(?:hours?|hrs?)$/.test(after)) return !AT.test(w[i - 1] ?? '');   // "every 8 hours", and not "at 20 hours"
  // "The one from Asha" is a thing.
  if (w[i] === 'one' && (/^(?:the|this|that|which|another|other|only|every|each|no|small|big|white|red|blue|new|old|first|second|last)$/.test(w[i - 1] ?? '') || /^(?:of|from|with|who|that)$/.test(after))) return true;
  if (MEASURE.test(w[i - 1] ?? '') && !MARK.test(after) && !AT.test(w[i - 1] ?? '')) return true;
  // "Insulin 10 8": the first of two is how much.
  if (saysMedicine(w[i - 1] ?? '') && /^\d+$/.test(w[i]) && /^\d+$/.test(after)) return true;
  // "6 at 9 pm": its hour comes right behind it.
  if (/^\d+$/.test(w[i]) && AT.test(after) && n(next)) return true;
  // "10 subah 8 baje": so does this one, with the part of the day between them. "At 9 at night, 7:50 am" are two hours.
  const front = w[i - 1] ?? ''; if (/^\d+$/.test(w[i]) && !AT.test(front) && !MARK.test(front) && !partOf(front) && !/^(?:and|aur|y|e|et|und)$/.test(front) && !MARK.test(after) && partOf(after) && n(next) && MARK.test(w[i + 3] ?? '')) return true;
  return OR.test(after) && n(next) && !MARK.test(w[i + 3] ?? '') && isAmount(w, i + 2, n);
}
