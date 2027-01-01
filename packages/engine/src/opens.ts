// What is open for this person, and not for everybody yet: THE ONE SWITCH (issue 138, decision 190), today for help with choices.
// Only the server says it, once for each vault and never by a setting of the device: the owner of the service gives the word with a code. The answer is asked for again whenever this device is in
// touch, and is kept beside the records. No answer, or an old one, means closed. `isOpen` is all that anybody asks; a new part of the app that is not for everybody yet is one more word in `OPENS`.
import { type Day, isDose, type Store, type Thing } from '@vidura/core';
import type { OPENS } from '@vidura/sync/protocol';

/** The coach's step and the sealed guess (#128, decision 210): `true` opens them for whoever has the word `choices`, and since 27 December 2026 that is everybody (OPEN_FOR_ALL at the server). On since that day, by the owner's word. `false`: nobody with a vault has them, only tests and the example life. */
export const COACH: boolean = true;
export type Word = (typeof OPENS)[number];
/** `at`: when the server said it, by its own clock as far as that is known. `decided`: somebody has decided about this vault. One that is older than the switch, and had no code since, is not decided, and that is no "no". */
export interface Heard { words: string[]; at: number; decided: boolean }
/** `server`: is there one to ask? Without one, in a test or the example life, everything is open. */
export interface Known { server: boolean; heard?: Heard; now: number }
/** After so long without a word from the server its yes is over. */
const OLD = 30 * 864e5;
export const isOpen = (word: Word, k: Known): boolean => !k.server || (!!k.heard && k.heard.words.includes(word) && Math.abs(k.now - k.heard.at) <= OLD);

/** The medicines that ring or may ring again. No word of a server stands before one (docs/decisions/265). */
export const liveOnes = (s: Store, today: Day): Thing[] => s.things('rhythm').filter((t) => t.state !== 'dropped' && !!t.rule && (!t.rule.until || t.rule.until >= today) && isDose(s, t));
