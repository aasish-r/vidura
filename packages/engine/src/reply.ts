// What an answer leaves behind on the sentence it answered. It is stored with the sentence, so that an answer opened again says what it said then.
import { addDays, type Day, type Happening, type Id, type Proposal, type Stamp, type Store, type Thing } from '@vidura/core';
import type { Answer, Asks, Deed, Leads, Pending } from '@vidura/assistant';
import type { Look } from './ahead.ts';
import type { FutureCard, Go, Turn } from './api.ts';

/** A choice as it was put: enough to weigh it again when one way is taken, because life may have moved since. */
export interface Weighing { p: Proposal; flexible: boolean; no: string; yes: string[]; what: string; spend?: { n: number; unit: string }; /** They have decided it, and this is what is written down when they keep the plan. */ deed?: Deed }
export interface Reply {
  state: Turn['state'];
  line?: string;
  change?: string;
  deeds?: Deed[];
  question?: Asks;   // rings: see `Answer` in the assistant
  /** It came with a tap on the question. Between two devices such a word holds against an Undo that was made before it (twins.ts). */
  tapped?: true;
  hour?: true;                   // it asked for the hour of a medicine, and that is over: what rang about it is taken off the screen
  pending?: Pending;
  medicines?: unknown[];         // a card of a medicine, as versions until 1 January 2027 drew it. Nothing of it was ever on record (turn.ts says so)
  weigh?: Weighing; at?: number; cards?: FutureCard[]; more?: true; chosen?: string;   // at: which of the ways is shown beside staying
  quote?: Id;
  show?: Id[];                   // records that were the answer
  from?: { on: string; id: string }[];   // things in groups that were the answer. Their words are not kept here
  ofGroup?: true;                // about what people share: the next sentence takes only what they said themselves along (on-road.ts)
  leads?: Leads;                 // a way on under the line: to the link for somebody who is not in a group yet, or to making one. It says what is asked of whoever comes in by it
  sums?: { value: string; covers: string }[];   // the figures behind a line, as they were worked out then
  ask?: Thing['ask'];            // what `pin` keeps
  shows?: Turn['shows']; go?: Go; could?: true | 'body' | 'money'; /** `export`: asked before that was taken out, and by an app that still has it. */ leaving?: Turn['leaving'] | 'export';
  wrong?: { of?: Id };           // they said that something went wrong: what happened is explained under the line (answers/wrong.ts), afresh each time
  fit?: true;                    // a task with its hours, filed at once: the answer offers to show how it fits (ahead.ts)
  look?: Look;                   // a look ahead: what was asked for, how it was changed, and once it is kept the picture as it was (ahead.ts)
  here?: Go;                     // said on Notes, and state `reading` or still to be read: where, so that it is still a note if the app ended before it was filed
  care?: Turn['care']; sealedKind?: string;
  /** A correction said what stands there already, and this is it: the next correction is about it too. */
  same?: Id;
  /** It once brought up the care page. Whatever became of it later, it stands in no list (hush.ts). */
  hush?: true;
  wish?: Answer['wish'];         // what may be offered to the people who make Vidura
  asksDose?: true;               // a question about a tablet: no task is offered for it
  whole?: true;                  // no other line takes the place of this one
  beside?: true;                 // taken twice, or it came up again
  uses?: Id[]; facts?: { text: string; about?: Id }[];
  quiet?: number;                // so many memories of its subject stayed behind, because they are not to be brought up
  waits?: Waits;
  tried?: true;                  // "Try again" was tapped: the same words were said once more, and this one waits for nothing
  cleared?: true;                // state still open, after "No, go on". It says only that another device asked, and opens nothing: that device reads it (doubt.ts)
  medicine?: true;               // the sentence speaks of a medicine, as the rules saw when it was answered
  /** The records this answer was made from, by name or by their words. When one of them is forgotten, every device takes the answer out, and `lost` is what is left (core/taken.ts). */
  of?: Id[]; lost?: true;
  /** The changes this answer knew of: those it made, and those of the answer before it. `asked`: what else had been made of the sentence, and is settled: another device's answer that the person was asked about, or one that a better one replaced (twins.ts). */
  counts?: Stamp[]; asked?: Stamp[];
  asIs?: true;                   // said on Notes, and only asked about: `change` is the note that holds the words until the answer
  yes?: Stamp;                   // read although it is older than this yes, because the person said so
}
/** Why a sentence is still to be read. `stopped`: the app ended while it was being read. `unasked`: the question whether words may go to a model stands under it.
 *  `held`: said when nothing could or might leave. A later yes was not about these words, so they are read only when the person says so. */
export type Waits = 'offline' | 'shut' | 'turned' | 'busy' | 'late' | 'limit' | 'resting' | 'old' | 'stopped' | 'unasked' | 'held';
export const replyOf = (h: Happening | undefined): Reply | undefined => h?.reply as Reply | undefined;
/** Said, and still waiting to be read. */
export const waits = (h: Happening): boolean => h.act === 'said' && !!replyOf(h)?.waits;
/** A sentence waits this many days to be read. After that it stays as it was said, and nothing may promise otherwise. */
export const WAITS_DAYS = 30;
export const waitedOut = (h: Happening, today: Day): boolean => waits(h) && replyOf(h)!.state === 'kept' && h.when.day < addDays(today, -WAITS_DAYS);
/** Held, and it can become a task with one tap. */
export const canBeTask = (h: Happening): boolean => isHeld(h) && !replyOf(h)!.asksDose;
export const isHeld = (h: Happening): boolean => waits(h) && replyOf(h)!.waits === 'held';
export const CONSENT = 'reads:model';
/** Which words the yes was given to. On 27 December 2026 more began to go with each sentence (#192), so a yes from before is asked once more. `again`: such a yes, given to the new words. */
export const AGREES = '2', AGAIN = '2 again';
export const agrees = (t: Thing | undefined): boolean => t?.state === 'open' && (t.text === AGREES || t.text === AGAIN);
/** That words once went to a model, and nothing about them. It outlives the sentences: "Forget everything" must say that a provider may still have something. */
export const WENT = 'reads:went';
export const wentMark = (): Thing => ({ id: WENT, role: 'service', name: 'model', by: 'vidura', via: 'said', state: 'dropped' });
/**
 * Does the yes that stands now cover this sentence? Only if nothing but that yes came after it: a no, or a yes that was taken back, ends what was said before it,
 * on whatever device it was said. Worked out from the records each time a sentence is about to go, so that no road leads round it.
 */
export function covered(s: Store, h: Happening): boolean {
  // The stamps of the record are never older than its last write in the history. If they all came before the sentence, nothing came after it, and the history need not be fetched for that.
  const said = s.wrote(h.id, 'act') ?? ''; if (Object.values(s.regs.get(CONSENT) ?? {}).every((r) => r.at <= said)) return true;
  const all = s.writes(CONSENT); if (!all.length || replyOf(h)?.yes === all.at(-1)) return true;
  const after = all.filter((x) => x > said).length, open = s.find(CONSENT)?.state === 'open';
  return !after || (open && after === 1 && (all.length === 1 || s.find(CONSENT)?.text === AGAIN));
}
