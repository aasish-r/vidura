// What Vidura says about things that people share (docs/decisions/212). A part of lines.ts that comes only to somebody who shares something: docs/design/voice.md rules here too, and the same test reads it.
// Such a sentence is read in English and Hindi, so there are no rows for other languages. `hi` NEEDS A NATIVE SPEAKER'S READ before release.
import { spoken, type Voice } from './lines.ts';

export const SHELF_LINES = {
  put: { en: '{things}: with {shelf} now.', hi: '{things}: ab {shelf} ke saath.' },
  told: { en: 'Written down for {shelf}. They see it when they next open Vidura.', hi: '{shelf} ke liye likh liya. Agli baar Vidura kholne par unhe dikhega.' },
  yours: { en: 'You have {thing}. {shelf} can see that.', hi: '{thing} aapke paas. {shelf} ko dikhega.' },
  /** It is in the group for all to see, and one of them is meant. When their phone says so nobody here knows, so no hour is promised. */
  asked: { en: '{who} is asked: {thing}. {shelf} can see that.', hi: '{who} se poocha hai: {thing}. {shelf} ko dikhega.' },
  waits: { en: '{who} was asked, and has not answered yet.', hi: '{who} se poocha hai, jawab abhi nahi aaya.' },
  free: { en: 'Nobody has {thing} now.', hi: '{thing} ab kisi ke paas nahi.' },
  done: { en: '{thing} is done, for {shelf} too.', hi: '{thing} ho gaya, {shelf} ke liye bhi.' },
  /** The group first: whoever asks has to see at once where it is from. The words stand below it, with who wrote them (`from` in the turn), and are not kept among one's own. */
  heard: { en: 'This is from {shelf}.', hi: 'Yeh {shelf} se hai.' },
  copied: { en: 'A copy of {things} is with {shelf} now. The other one stays where it is.', hi: '{things} ki copy ab {shelf} ke saath hai. Doosri wahin rahegi.' },
  called: { en: 'I know {shelf} as “{name}” too. Only you do.', hi: '{shelf} ko “{name}” bhi kahenge. Yeh sirf aapko pata hai.' },
  yoursToo: { en: 'Yours alone: {things}', hi: 'Sirf aapka: {things}' },
  someone: { en: 'Somebody', hi: 'Kisi ne' },
  you: { en: 'You', hi: 'Aapne' },
  has: { en: '{who} has it.', hi: '{who} ke paas hai.' },
  nobody: { en: 'Nobody has it yet.', hi: 'Abhi kisi ke paas nahi.' },
  open: { en: 'Still open with {shelf}: {things}.', hi: '{shelf} ke saath abhi baaki: {things}.' },
  empty: { en: 'Nothing is open with {shelf}.', hi: '{shelf} ke saath kuch baaki nahi.' },
  which: { en: 'For which group{, address}? Nothing is shared until you choose.', hi: 'Kis group ke liye{, address}? Chunne tak kuch share nahi hoga.' },
  onlyMine: { en: 'Only mine', hi: 'Sirf mera' },
  wentAway: { en: 'That group is not open any more. Nothing was shared.', hi: 'Woh group ab khula nahi hai. Kuch share nahi hua.' },
  whichThing: { en: 'Which one: {names}? Say it once more by its name.', hi: 'Kaun sa: {names}? Naam lekar phir se kahein.' },
  notThere: { en: 'Health, money and secret numbers do not go to others from here. It is not shared.', hi: 'Sehat, paisa aur gupt number yahan se kisi ko nahi jaate. Yeh share nahi hua.' },
  notFound: { en: 'I have nothing by that name to share.', hi: 'Is naam ka kuch nahi mila jo share ho sake.' },
} as const satisfies Record<string, { en: string; hi: string }>;
export const sayShelf = (key: keyof typeof SHELF_LINES, slots: Record<string, string>, v: Voice): string => spoken(SHELF_LINES[key][v.lang === 'hi' && !v.other ? 'hi' : 'en'], slots, v);
