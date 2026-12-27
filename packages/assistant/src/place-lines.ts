// What Vidura says about a reminder with a place. A part of lines.ts that comes only with a sentence that names one, so that no opening pays for it: docs/design/voice.md rules here too, and the same test reads it.
// Such a sentence is read in English, Hindi and Telugu, so there are no rows for other languages. `hi` NEEDS A NATIVE SPEAKER'S READ before release, and all of it a look by team C2.
import { spoken, type Voice } from './lines.ts';

export const PLACE_LINES = {
  placeOr: { en: '{when}. If I cannot tell by {time}, then at {time}.' },
  myHour: { en: 'I chose the hour.' },
  /** The hour first: it stands, whatever becomes of the place. */
  whereIs: { en: 'At {time}.{mine} If you tell me when you are {there}, I can do it as you arrive.' },
  whereGo: { en: 'At {time}.{mine} If you tell me when you are {there}, I can do it as you leave.' },
  without: { en: 'Without that, at {time} at the latest' },
  /** Asked twice already: the place can be taught on its shelf, and nothing is offered any more. */
  atHour: { en: 'At {time}.' },
  /** After a no. It costs the place and nothing else. */
  thenHour: { en: 'Then at {time}.' },
  thereNow: { en: 'I am there now' },
  notNow: { en: 'Not now' },
  hourOnly: { en: '{thing}, {time}. I cannot tell from here where you are, so the hour counts.' },
  onlyYou: { en: 'I only go by where you are, never by where somebody else is. Give me an hour, and I will remind you then.' },
  doseNoPlace: { en: 'A medicine does not wait for a place.' },
  placeOnce: { en: 'By a place I can remind you once, not every day. Which shall it be?' },
  thisOnce: { en: 'This once' },
  everyDayAt: { en: 'Every day at {time}' },
} as const satisfies Record<string, { en: string }>;
export const sayPlace = (key: keyof typeof PLACE_LINES, slots: Record<string, string>, v: Voice): string => spoken(PLACE_LINES[key].en, slots, v);
