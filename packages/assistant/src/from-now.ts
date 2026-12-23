// "In 20 minutes", "aadhe ghante mein", "10 मिनट बाद": so far from now, made into a day and an hour. Reckoned on the phone from the time at which it was said. No native speaker has read the words.
import { addDays, type Day, type Wall } from '@vidura/core';

const EN = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'fifteen', 'twenty', 'thirty', 'forty', 'forty-five'], EN_IS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 30, 40, 45];
const HI: Record<string, number> = { ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, das: 10, dus: 10, pandrah: 15, bees: 20, bis: 20, pachees: 25, tees: 30, tis: 30, chalis: 40, chaalis: 40, paintalis: 45, aadha: 0.5, aadhe: 0.5, adha: 0.5, adhe: 0.5, dedh: 1.5, dhai: 2.5, एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, दस: 10, पंद्रह: 15, पन्द्रह: 15, बीस: 20, पच्चीस: 25, तीस: 30, चालीस: 40, पैंतालीस: 45, आधा: 0.5, आधे: 0.5, डेढ़: 1.5, ढाई: 2.5 };
const N = String.raw`(\d{1,3}(?:\.\d)?|an?|half an|${[...EN].reverse().join('|')})`, UNIT = '(minutes?|mins?|hours?|hrs?)', MORE = String.raw`(?:( and a half)|(?: and|,)? (\d{1,2}) (?:minutes?|mins?))?`;
/** Behind it stands what it is counted from, or what lasts so long: then it is not from now. */
const NOT_NOW = '(?! (?:of|after|before|past|earlier|later than|and|or|to \\d|ke|se|pehle|पहले|के|से)(?![\\p{L}\\p{M}]))';
const ENGLISH = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:(?:in|after) ${N} ${UNIT}${MORE}(?: from now| time)?|${N} ${UNIT}${MORE} from now)(?![\p{L}\p{N}-])${NOT_NOW}`, 'iu');
const HINDI = new RegExp(String.raw`(?<![\p{L}\p{M}\p{N}])(?:(?:theek|bas|agle|अगले) )?(\d{1,3}|${Object.keys(HI).join('|')}) (min(?:ute?s?|at|t)?|gh?ant[ae]|मिनट|मिनिट|घंटे|घंटा|घण्टे|घण्टा) (?:(?:ke|के) )?(?:baad|bad|mein|mei|me|में|बाद)(?![\p{L}\p{M}])${NOT_NOW}`, 'iu');
/** "Khane ke 10 minute baad", "3 baje ke 10 minute baad", "har 2 ghante mein": counted from something else, or again and again. */
const OF_IT = /(?:^|[^\p{L}\p{M}])(?:ke|ki|se|har|baje|har ek|के|की|से|हर|बजे)\s*$/iu;

/** Where it stands in the sentence, and which day and hour it is. undefined: nothing of the kind, or it is not from now. */
export function fromNow(said: string, now: Wall): { at: number; to: number; day: Day; time: string; hindi: boolean } | undefined {
  const text = said.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)), en = ENGLISH.exec(text), hi = en ? null : HINDI.exec(text), m = en ?? hi; if (!m || (hi && OF_IT.test(text.slice(0, hi.index)))) return undefined;
  const k = en && en[1] === undefined ? 5 : 1, w = m[k].toLowerCase(), n = /^\d/.test(w) ? +w : hi ? HI[w] : /^half/.test(w) ? 0.5 : /^an?$/.test(w) ? 1 : EN_IS[EN.indexOf(w)], hours = /^(?:h|g|घ)/i.test(m[k + 1]);
  const far = Math.round((n + (en?.[k + 2] ? 0.5 : 0)) * (hours ? 60 : 1)) + (en?.[k + 3] ? +en[k + 3] : 0); if (!(far > 0)) return undefined;
  const all = far + +now.slice(11, 13) * 60 + +now.slice(14, 16), two = (x: number) => String(x).padStart(2, '0');
  return { at: m.index, to: m.index + m[0].length, day: addDays(now.slice(0, 10), Math.floor(all / 1440)), time: `${two(Math.floor(all / 60) % 24)}:${two(all % 60)}`, hindi: !!hi };
}
/** "16:43" as the reader of the phone knows it. */
export const inClock = (time: string): string => { const h = +time.slice(0, 2); return `${h % 12 || 12}${time.slice(2)} ${h < 12 ? 'am' : 'pm'}`; };
