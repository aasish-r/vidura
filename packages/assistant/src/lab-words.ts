// What is said of a lab's values, and of how somebody has been. A part of lines.ts that comes only with such a sentence, so that no opening pays for it: docs/design/voice.md rules here too, and the same tests read it.
// Only the lab's own range, named as the lab's, and never what it means. `hi` NEEDS A NATIVE SPEAKER'S READ before release.
import { abroad, claimed, type Row } from './abroad.ts';
import { spoken, type Voice } from './lines.ts';

export const LAB_WORDS = {
  reportRead: { en: 'I have read {thing}: {n} results of {day}. Look them over, and they count when you say so.', hi: '{thing} padh li: {day} ke {n} result. Ek baar dekh lein, aapke kehne par hi gine jayenge.' },
  reportReadOne: { en: 'I have read {thing}: one result of {day}. Look it over, and it counts when you say so.', hi: '{thing} padh li: {day} ka ek result. Ek baar dekh lein, aapke kehne par hi gina jayega.' },
  handReport: { en: 'When you have the report, hand it over as a PDF, and I read it here. Or tell me a value, such as “haemoglobin 11.2”.', hi: 'Report aa jaye to PDF de dein, wahi yahan padhi jayegi. Ya value bata dein, jaise “haemoglobin 11.2”.' },
  countDays: { en: 'Shall I count the {thing}?', hi: 'Kya {thing} gine jayen?' },
  countThem: { en: 'Count them', hi: 'Haan, ginein' },
  counted: { en: '{thing}: one more, {day}.', hi: '{thing}: ek aur, {day}.' },
  labIs: { en: '{thing}: {value}, {day}. The lab’s own range: {range}.', hi: '{thing}: {value}, {day}. Lab ki apni range: {range}.' }, labIsBare: { en: '{thing}: {value}, {day}.', hi: '{thing}: {value}, {day}.' },
  labSome: { en: '{n} values of {day}.', hi: '{day} ki {n} values.' }, labNewest: { en: '{n} values, the newest of each.', hi: '{n} values, har ek ki sabse nayi.' }, labValues: { en: 'a lab', hi: 'lab' },
  labNone: { en: 'I have no value of {thing}. Hand over the report as a PDF, or tell me the figure.', hi: '{thing} ki koi value nahi hai. Report ki PDF de dein, ya value bata dein.' },
  labNoted: { en: '{thing}, {value}, {day}.', hi: '{thing}, {value}, {day}.' }, labNotPossible: { en: '{value} cannot be {thing}, so I have only kept your words.', hi: '{value}, yeh {thing} nahi ho sakta, isliye sirf aapki baat rakhi hai.' },
  labWhichUnit: { en: '{thing} {value}: in which unit? Say it once more with one of these: {units}.', hi: '{thing} {value}: kis unit mein? Inmein se ek ke saath phir se batayein: {units}.' },
} as const satisfies Record<string, { en: string; hi: string }>;
let five: Record<string, Row> | undefined;
/** The same in five languages, fetched when one of them is spoken. If it does not come, those few lines are said in English. */
export const fillLabs = async (code: string | undefined): Promise<void> => { if (!five && claimed(code)) five = await import('./labs-in-five.ts').then((m) => m.LABS, () => undefined); };
export const sayLab = (key: keyof typeof LAB_WORDS, slots: Record<string, string>, v: Voice): string => spoken((five && abroad(five, key, v.other)) || LAB_WORDS[key][v.lang === 'hi' && !v.other ? 'hi' : 'en'], slots, v);
