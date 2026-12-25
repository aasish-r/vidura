// What is open for this person, and for nobody else yet. THE ONE SWITCH for medicines (issue 138, decision 190).
// An early version is shown to a few invited people, and it is not ready for medicines. So a medicine is taken in only where the server has said that this vault may:
// the owner of the service gives that word with an invite, and it is asked for again whenever this device is in touch. The last word is kept beside the records, so that a lost connection silences nobody.
//   open     the server has said yes. Or there is no server at all: a test, the example life
//   closed   nobody has said anything yet. Whoever is in doubt is a guest, so nothing new is taken in; but a medicine that is on record already goes on ringing, because a line that is down is no reason for silence
//   still    the server has said no. Nothing rings, nothing is marked and nothing is deleted: what was on record stands there to read
// Everything that asks goes through `Ctx.medicines` in the engine and `Me.noMedicines` in packages/assistant. Nobody else decides.
import { isDose, isDoseId, isThing, type Rec, type Store } from '@vidura/core';
import type { Command } from './api.ts';

export type Medicines = 'open' | 'closed' | 'still';
/** Everything the server can open for one vault. */
export const WORDS = ['medicines'] as const;
/** `fixed`: said by whoever made this engine. `server`: is there one to ask? `said`: its last word, or undefined when it has never answered. */
export const medicinesAre = (o: { fixed?: boolean; server: boolean; said?: readonly string[] }): Medicines =>
  o.fixed !== undefined ? o.fixed ? 'open' : 'still' : !o.server ? 'open' : o.said === undefined ? 'closed' : o.said.includes('medicines') ? 'open' : 'still';

/** The last door, whoever wrote the record and whatever read the sentence: a medicine that is not on record already is not written. What stands there may be stopped, renamed and forgotten. */
export function newMedicine(r: Rec, s: Store): string | undefined {
  if (r.gone || s.recs.has(r.id) || !isDose(s, r)) return undefined;
  return !isThing(r) && r.thing && s.get(r.thing) ? undefined : 'medicines are not open here';
}
/** What a tap would do to a medicine that only stands there to read. Ending it, forgetting it and taking something back stay as they are. */
export const marksOne = (s: Store, cmd: Command): boolean => (cmd.do === 'tick' || cmd.do === 'move' || cmd.do === 'edit') && isDoseId(s, cmd.id);
/** Is any medicine on record that would ring if they were open? */
export const hasOne = (s: Store, today: string): boolean => s.things('rhythm').some((t) => t.state !== 'dropped' && !!t.rule && (!t.rule.until || t.rule.until >= today) && isDose(s, t));
