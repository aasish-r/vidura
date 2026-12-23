// What Vidura says about a reminder with a place. A part of lines.ts that comes only with a sentence that names one, so that no opening pays for it: docs/design/voice.md rules here too, and the same test reads it.
// Such a sentence is read in English, Hindi and Telugu, so there are no rows for other languages. `hi` NEEDS A NATIVE SPEAKER'S READ before release, and all of it a look by team C2.
import { spoken, type Voice } from './lines.ts';

export const PLACE_LINES = {
  placeOr: { en: '{when}. If I cannot tell by {time}, then at {time}.', hi: '{when}. {time} tak pata na chale, to {time} par.' },
  myHour: { en: 'I chose the hour.', hi: 'Yeh waqt Vidura ne chuna hai.' },
  /** The hour first: it stands, whatever becomes of the place. */
  whereIs: { en: 'At {time}.{mine} If you tell me when you are {there}, I can do it as you arrive.', hi: '{time} par.{mine} {there} hone par batayein, to pahunchte hi yaad dilaya ja sakta hai.' },
  whereGo: { en: 'At {time}.{mine} If you tell me when you are {there}, I can do it as you leave.', hi: '{time} par.{mine} {there} hone par batayein, to nikalte waqt yaad dilaya ja sakta hai.' },
  without: { en: 'Without that, at {time} at the latest', hi: 'Uske bina, der se der {time} par' },
  /** Asked twice already: the place can be taught on its shelf, and nothing is offered any more. */
  atHour: { en: 'At {time}.', hi: '{time} par.' },
  /** After a no. It costs the place and nothing else. */
  thenHour: { en: 'Then at {time}.', hi: 'To phir {time} par.' },
  thereNow: { en: 'I am there now', hi: 'Abhi wahin hoon' },
  notNow: { en: 'Not now', hi: 'Abhi nahi' },
  hourOnly: { en: '{thing}, {time}. I cannot tell from here where you are, so the hour counts.', hi: '{thing}, {time}. Yahan se jagah ka pata nahi chalta, isliye waqt hi chalega.' },
  onlyYou: { en: 'I only go by where you are, never by where somebody else is. Give me an hour, and I will remind you then.', hi: 'Sirf aapki jagah dekhi jaati hai, kisi aur ki nahi. Koi waqt batayein, tab yaad dilaya jayega.' },
  doseNoPlace: { en: 'A medicine does not wait for a place.', hi: 'Dawai ke liye waqt chahiye, jagah nahi.' },
  placeOnce: { en: 'By a place I can remind you once, not every day. Which shall it be?', hi: 'Jagah se sirf ek baar yaad dilaya ja sakta hai, roz nahi. Kya rakhein?' },
  thisOnce: { en: 'This once', hi: 'Sirf ek baar' },
  everyDayAt: { en: 'Every day at {time}', hi: 'Roz {time} par' },
} as const satisfies Record<string, { en: string; hi: string }>;
export const sayPlace = (key: keyof typeof PLACE_LINES, slots: Record<string, string>, v: Voice): string => spoken(PLACE_LINES[key][v.lang === 'hi' && !v.other ? 'hi' : 'en'], slots, v);
