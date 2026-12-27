// Is a medicine named here? Asked for what must be kept back or left out, and never to understand a sentence: that is the AI's alone (#192).
import { fold } from '@vidura/core';
import type { Medicine } from './hands.ts';

const WORDS = /(?<!\p{L})(?:tablets?|pills?|capsules?|medicines?|medications?|meds|doses?|dosage|syrup|antibiotics?|painkillers?|insulin|injections?|inhalers?|eye ?drops|paracetamol|ibuprofen|aspirin|metformin|thyroxine|statins?|steroids?|antacids?|prescriptions?)(?!\p{L})/iu;
export const saysMedicine = (text: string): boolean => WORDS.test(text);
const flat = (s: string): string => ` ${fold(s).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;
/** Which of the medicines on record these words name, by their whole name. */
export const namedIn = (text: string, medicines: readonly Medicine[]): Medicine[] => { const s = flat(text); return medicines.filter((m) => flat(m.name).trim() && s.includes(flat(m.name))); };
/** "Papa's BP tablet" is Papa's. Undefined: nobody is named, so it is one's own. */
export const whoseIs = (name: string): string | undefined => /^(?:my )?(\p{L}[\p{L}\p{M}]*)['’]s(?!\p{L})/iu.exec(name)?.[1];
