// "Dentist in 20 minutes", where nobody asked to be reminded: so far from now, made into a day and an hour, in English. Reckoned on the phone from the time at which it was said. Whatever is a reminder, a tablet or not English is read in `soon.ts`.
import type { Day, Wall } from '@vidura/core';

const EN = 'one two three four five six seven eight nine ten eleven twelve fifteen twenty thirty forty'.split(' '), IS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 30, 40];
export const N = String.raw`(\d{1,3}(?:\.\d)?|an?|half an|${EN.join('|')})`, count = (s: string): number => +s || (/^half/i.test(s) ? 0.5 : /^an?$/i.test(s) ? 1 : IS[EN.indexOf(s.toLowerCase())]);
const UNIT = '(minutes?|mins?|hours?|hrs?)', MORE = String.raw`(?:( and a half)|(?: and|,)? (\d{1,2}) (?:minutes?|mins?))?`;
/** Behind it stands what it is counted from, or what lasts so long: then it is not from now. */
const NOT_NOW = '(?! (?:of|after|before|past|earlier|later than|and|or|to \\d)(?![\\p{L}\\p{M}]))';
/** Another number with a unit right behind it belongs to the length, also behind a full stop: "1 hr. 30 min." It is not read here, and not cut short either. */
const NO_MORE = String.raw`(?!\.?,? ?(?:and )?(?:\d+(?:[.,]\d+)?|½|half|a|an|${EN.join('|')})(?: a)?[ -]?(?:h|hours?|hrs?|m|min|mins|minutes?|half|quarter)(?!\p{L}))`;
const ENGLISH = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:(?:in|after) ${N} ${UNIT}${MORE}(?: from now| time)?|${N} ${UNIT}${MORE} from now)(?![\p{L}\p{N}-])${NOT_NOW}${NO_MORE}`, 'iu');

/** Where it stands in the sentence, and which day and hour it is. undefined: nothing of the kind, or it is not from now. */
export function fromNow(said: string, now: Wall): { at: number; to: number; day: Day; time: string } | undefined {
  const m = ENGLISH.exec(said); if (!m) return undefined;
  const k = m[1] === undefined ? 5 : 1, n = count(m[k]), hours = /^h/i.test(m[k + 1]);
  const far = Math.round((n + (m[k + 2] ? 0.5 : 0)) * (hours ? 60 : 1)) + (m[k + 3] ? +m[k + 3] : 0); if (!(far > 0)) return undefined;
  const at = new Date(Date.parse(`${now.slice(0, 16)}Z`) + far * 60_000).toISOString(); return { at: m.index, to: m.index + m[0].length, day: at.slice(0, 10) as Day, time: at.slice(11, 16) };
}
