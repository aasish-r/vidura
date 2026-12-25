// What is open for this person, and not for everybody yet: THE ONE SWITCH (issue 138, decision 190), for medicines and for help with choices.
// Only the server says it, once for each vault and never by a setting of the device: the owner of the service gives the word with a code. The answer is asked for again whenever this device is in
// touch, and is kept beside the records. No answer, or an old one, means closed. `isOpen` is all that anybody asks; a new part of the app that is not for everybody yet is one more word in `OPENS`.
import { isDose, isDoseId, isThing, type Rec, type Store } from '@vidura/core';
import type { OPENS } from '@vidura/sync/protocol';
import type { Command } from './api.ts';

export type Word = (typeof OPENS)[number];
/** `at`: when the server said it, by its own clock as far as that is known. */
export interface Heard { words: string[]; at: number }
/** `server`: is there one to ask? Without one, in a test or the example life, everything is open. */
export interface Known { server: boolean; heard?: Heard; now: number }
/** After so long without a word from the server its yes is over. */
const OLD = 30 * 864e5;
export const isOpen = (word: Word, k: Known): boolean => !k.server || (!!k.heard && Math.abs(k.now - k.heard.at) <= OLD && k.heard.words.includes(word));

// Medicines need more than a yes or a no, because one that is on record already may be relied on.
//   open     the server has said yes
//   closed   it has said nothing, or not for a long time. Nothing new is taken in; but what is on record goes on ringing, because a line that is down is no reason for silence
//   still    it has said no. Nothing rings, nothing is marked and nothing is deleted: what was on record stands there to read
// Everything that asks goes through `Ctx.medicines` in the engine and `Me.noMedicines` in packages/assistant.
export type Medicines = 'open' | 'closed' | 'still';
/** `fixed`: said by whoever made this engine. */
export const medicinesAre = (k: Known & { fixed?: boolean }): Medicines => k.fixed !== undefined ? k.fixed ? 'open' : 'still' : isOpen('medicines', k) ? 'open' : !k.heard || k.heard.words.includes('medicines') ? 'closed' : 'still';

/** The last door, whoever wrote the record and whatever read the sentence: a medicine that is not on record already is not written. What stands there may be stopped, renamed and forgotten. */
export function newMedicine(r: Rec, s: Store): string | undefined {
  if (r.gone || s.recs.has(r.id) || !isDose(s, r)) return undefined;
  return !isThing(r) && r.thing && s.get(r.thing) ? undefined : 'medicines are not open here';
}
/** What a tap would do to a medicine that only stands there to read. Ending it, forgetting it and taking something back stay as they are. */
export const marksOne = (s: Store, cmd: Command): boolean => (cmd.do === 'tick' || cmd.do === 'move' || cmd.do === 'edit') && isDoseId(s, cmd.id);
/** Is any medicine on record that would ring if they were open? */
export const hasOne = (s: Store, today: string): boolean => s.things('rhythm').some((t) => t.state !== 'dropped' && !!t.rule && (!t.rule.until || t.rule.until >= today) && isDose(s, t));
