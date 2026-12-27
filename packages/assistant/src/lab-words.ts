// What is said of a lab's values, and of how somebody has been. A part of lines.ts that comes only with such a sentence, so that no opening pays for it: docs/design/voice.md rules here too, and the same tests read it.
// Only the lab's own range, named as the lab's, and never what it means. `hi` NEEDS A NATIVE SPEAKER'S READ before release.
import { spoken, type Voice } from './lines.ts';

export const LAB_WORDS = {
  reportRead: { en: 'I have read {thing}: {n} results of {day}. Look them over, and they count when you say so.' },
  reportReadOne: { en: 'I have read {thing}: one result of {day}. Look it over, and it counts when you say so.' },
  handReport: { en: 'When you have the report, hand it over as a PDF, and I read it here. Or tell me a value, such as “haemoglobin 11.2”.' },
  countDays: { en: 'Shall I count the {thing}?' },
  countThem: { en: 'Count them' },
  counted: { en: '{thing}: one more, {day}.' },
  labIs: { en: '{thing}: {value}, {day}. The lab’s own range: {range}.' }, labIsBare: { en: '{thing}: {value}, {day}.' },
  labSome: { en: '{n} values of {day}.' }, labNewest: { en: '{n} values, the newest of each.' }, labValues: { en: 'a lab' },
  labNone: { en: 'I have no value of {thing}. Hand over the report as a PDF, or tell me the figure.' },
  labNoted: { en: '{thing}, {value}, {day}.' }, labNotPossible: { en: '{value} cannot be {thing}, so I have only kept your words.' },
  labWhichUnit: { en: '{thing} {value}: in which unit? Say it once more with one of these: {units}.' },
} as const satisfies Record<string, { en: string }>;
export const sayLab = (key: keyof typeof LAB_WORDS, slots: Record<string, string>, v: Voice): string => spoken(LAB_WORDS[key].en, slots, v);
