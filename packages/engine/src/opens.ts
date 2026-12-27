// What is open for this person, and not for everybody yet: THE ONE SWITCH (issue 138, decision 190), for medicines and for help with choices.
// Only the server says it, once for each vault and never by a setting of the device: the owner of the service gives the word with a code. The answer is asked for again whenever this device is in
// touch, and is kept beside the records. No answer, or an old one, means closed. `isOpen` is all that anybody asks; a new part of the app that is not for everybody yet is one more word in `OPENS`.
import { addDays, type Day, doseName, type Id, isDose, isDoseId, isThing, type Rec, type Store, type Thing } from '@vidura/core';
import type { OPENS } from '@vidura/sync/protocol';
import type { Command } from './api.ts';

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

// Medicines need more than a yes or a no, because one that is on record already may be relied on. NO ANSWER OF THE SERVER SILENCES A MEDICINE THAT RINGS: only the person ends it, by a tap that they have read it.
//   open     the server has said yes
//   closed   anything else: no answer, an old one, not decided, or a no. Nothing new is taken in, and what is on record goes on ringing.
//            After a clear no the day says that it will end, and from which day (`endOf`)
//   still    after a clear no they have tapped that they have read it, and that day has come. Nothing rings, nothing is marked and nothing is deleted: it stands there to read
// Everything that asks goes through `Ctx.medicines` and `Ctx.ends` in the engine and `Me.noMedicines` in packages/assistant.
export type Medicines = 'open' | 'closed' | 'still';
/** `day`: from then on they do not ring. `read`: the person has tapped, so it stands. Before that nothing ends, and the day is only what a tap would make it. */
export interface Ends { day: Day; read: boolean; names: string[] }
/** What the tap wrote: the day, and which medicines were on record then. One that comes in later was not meant, so it rings, and they are asked again. */
export const READ = 'stops:medicines';
export const liveOnes = (s: Store, today: Day): Thing[] => s.things('rhythm').filter((t) => t.state !== 'dropped' && !!t.rule && (!t.rule.until || t.rule.until >= today) && isDose(s, t));
export function endOf(s: Store, today: Day): Ends | undefined {
  const live = liveOnes(s, today); if (!live.length) return undefined;
  const [day, ...ids] = s.find(READ)?.text?.split(' ') ?? [], read = !!day && live.every((t) => ids.includes(t.id)); return { day: read ? day : addDays(today, 1), read, names: [...new Set(live.map((t) => doseName(s, t)))] };
}
/** The tap itself. */
export const readIt = (s: Store, today: Day, me: Id, now: string): Thing => ({ id: READ, role: 'service', name: 'medicines', by: me, via: 'said', made: now, text: [addDays(today, 1), ...liveOnes(s, today).map((t) => t.id)].join(' ') });
/** `fixed`: said by whoever made this engine, as clearly as a server would. */
export function medicinesAre(k: Known & { fixed?: boolean }, end: () => Ends | undefined, today: Day): { is: Medicines; ends?: Ends } {
  if (k.fixed ?? isOpen('medicines', k)) return { is: 'open' };
  const no = k.fixed === false || (!!k.heard?.decided && !k.heard.words.includes('medicines')), ends = no ? end() : undefined; return ends ? { is: ends.read && today >= ends.day ? 'still' : 'closed', ends } : { is: 'closed' };
}

/** The last door, whoever wrote the record and whatever read the sentence: a medicine that is not on record already is not written. What stands there may be stopped, renamed and forgotten. */
export function newMedicine(r: Rec, s: Store): string | undefined {
  if (r.gone || s.recs.has(r.id) || !isDose(s, r)) return undefined;
  return !isThing(r) && r.thing && s.get(r.thing) ? undefined : 'medicines are not open here';
}
/** What a tap would do to a medicine that only stands there to read. Ending it, forgetting it and taking something back stay as they are. */
export const marksOne = (s: Store, cmd: Command): boolean => (cmd.do === 'tick' || cmd.do === 'move' || cmd.do === 'edit') && isDoseId(s, cmd.id);
