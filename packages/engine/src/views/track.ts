import type { Go, Line, Row, Text } from '../api.ts';

/** A dated thing on a line. `y` is where the line stands then, and is absent when it had no figure. `text` is the whole of it in words; `when`, `name` and `note` are the same in the parts that are drawn. */
export interface Mark { x: number; text: Text; y?: number; when?: Text; name?: Text; note?: Text; ahead?: true; plan?: true; strong?: true }   // ahead: it is still to come. plan: a step that is in play
/**
 * Points for one line. x is time, from 0 (past edge) to 1 (future edge); y is the value, 0 to 1. A gap starts a new stroke.
 * `gaps`: where the line is broken, and since when. `blocks`: days with a beginning and no height, such as a cycle; those ahead are only "your usual".
 * `ends`: what the path comes to after the drawn stretch. `said`: the whole line in words, for someone who does not see it.
 */
export interface Drawing {
  lived: { x: number; y: number; at: Text; value: Text }[][]; path?: { x: number; y: number }[]; now: number;
  target?: { x: number; y: number; text: Text; value?: Text; amount?: Text; day?: Text; full?: Text };          // text: 3h a day · 31 Jan. value: 3h. amount: 3h a day. day: 31 Jan. full: the amount unshortened, with the day
  months: { x: number; text: Text }[]; marks: Mark[]; gaps?: { from: number; to: number; text: Text; said: Text }[]; blocks?: { x: number; text: Text; ahead?: true }[]; years?: true; ends?: Text[]; said?: Text;
  band?: { from: number; to: number; text: Text };                                                              // a lab's own range, behind the line. No colour of a warning, and no word about it
}
export interface Bar { label: Text; share: number; text: Text; unseen?: true }                                 // unseen: the part of a whole that nobody saw
/** `of`: the amount aimed for, after the figure. `aim`: the target and its day. */
export interface Card { id: string; name: Text; value: Text; note?: Text; drawing?: Drawing; bars?: Bar[]; go: Go; tooFew?: Text; of?: Text; aim?: Text }

export interface TrackViews {
  /** `medicines`: those that are due today, for somebody who has one. */
  track: { in: Record<string, never>; out: { line?: Line; groups: { name: Text; go: Go; cards: Card[] }[]; rows: Row[]; medicines?: Row[]; examples: Text[] } };
  goal: { in: { id: string }; out: { title: Text; kind?: Text; line?: Line; cards: Card[]; todo: Row[]; given: Row[]; notes: Row[];
    /** Does this goal's fund give way to other spending? `button`: put it in that place, with `edit` and `givesWay`. */
    giving?: { id: string; text: Text; button?: Text } } };
  line: { in: { id: string }; out: { title: Text; dose?: true; testing?: Line; parent?: { name: Text; go: Go }; text: Text; note?: Text; drawing?: Drawing; list: { when: Text; value: Text }[]; asks?: Row[];
    /** The values of a lab: of one test by their days, or of one report by their names. `open`: the paper itself, with the command of that name. */
    values?: Row[]; open?: { id: string; name: Text };
    /** It can be forgotten here, with this question first. */
    forget?: { id: string; ask: Text };
    /** A medicine: its doses of today, and what it repeats by, each of which can be stopped. */
    doses?: Row[]; hours?: { id: string; name: Text; stop: Text }[];
    step?: { text: Text; before: Text; since: Text; line: Line; id: string; buttons: { key: string; label: Text }[]; /** Not said yet for today: the evening's question can be answered here as well. */ today?: { text: Text; options: { key: string; label: Text }[] } };
    /** Something to try, for the one line that gets a step, or in the place of one that did not do it. The answer goes to `answer`: `take:` with the name, `own:` with their words, `rest`. */
    offer?: { id: string; line: Line; ideas: { key: string; name: Text; why: Text }[]; take: Text; own: { label: Text; button: Text }; rest?: Text };
    broke?: { title: Text; rows: Row[]; bars?: Bar[] }; kinds?: Bar[]; kindsTitle?: Text } };
  /** Every medicine on record. */
  health: { in: Record<string, never>; out: { medicines: Row[]; line?: Line } };
}
