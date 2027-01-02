import type { Clock, Day } from '@vidura/core';
import type { Asks, FutureCard, Go, Line, Row, Text } from '../api.ts';
import type { LimitsForm } from './day.ts';
import type { Way } from '../deleting.ts';
import type { SnoozeWay } from '../snooze.ts';
import type { Tag } from './notes.ts';

export interface TaskViews {
  /** `filter`: a word, as `tag:work`, or the id of the goal, the project, the person or the note that it names; without it, everything. `at`: the filter that is shown, and `open` the page of what it names. */
  tasks: { in: { filter?: string }; out: { /** Nothing is here yet: one sentence to tap. */ example?: Text; filters: { key: string; name: Text; count: number }[]; at: string; open?: { text: Text; go: Go }; line?: Line; groups: { id: string; name: Text; kind?: Text; rows: Row[]; /** Of what is done, the older ones behind a tap. */ rest?: { label: Text; rows: Row[] } }[]; ask: Text } };   // ask: over the ways of a row that repeats
  task: { in: { id: string; turn?: string }; out: {
    title: Text; tags?: Tag[]; dose?: true; testing?: Line; done: boolean; notes: { text: Text; tone?: 'attention' }[]; line?: Line;
    limits?: LimitsForm;                                                          // on the page of the hours of work: how long a day may become. Send `limits`
    facts: { label: Text; value: Text; field?: string; raw?: unknown }[];         // field: may be edited with `edit`
    source?: { text: Text; go?: Go }; thread: { who: Text; when: Text; text: Text }[];
    buttons: { key: 'done' | 'early' | 'not-today' | 'place' | 'reopen' | 'focus'; label: Text; of?: string }[];   // of: that very dose, so that a press never means another one than the button named
    free?: { ask: Text; times: { day: Day; at: Clock; label: Text }[]; other: Text };   // under `place`: the next free times. Nothing moves before one is tapped; then send `move` with its day and hour
    snooze?: SnoozeWay[];               // it can be put off, with `snooze`
    del?: { ask: Text; ways: Way[] };   // it can be deleted, with `delete`
    given?: Row[];                    // what was told to be spent on it: each entry leads to its own page
    stop?: Text; ended?: true;       // stop: it repeats, and may end here. ended: it was stopped, and nothing can be done with it any more but Undo
  } };
  /** Waiting on you: what needs an answer, and nothing else. */
  bell: { in: Record<string, never>; out: { notice?: { text: Text; go?: Go; off: string[] }; line: Line; /** `off`: what to name to take it off the bell, with `dismiss`. */ tasks: (Row & { off?: string[] })[];
    /** Taken off and still without an answer: it can be answered here. */ away?: TaskViews['bell']['out']['questions'];
    /** Who can open the records changed: one row for each who came or went, for two weeks. Devices that came in on one day are one row, with the list behind it. */
    told?: { rows: (Row & { rows?: Row[]; off?: string[] })[]; foot: Text };
    /** `decided` replaces the futures once it is answered: what was chosen, the opened guess, and perhaps an offer to stop asking (answered with `answer`). */
    questions: { id: string; off?: string[]; when?: Text; title: Text; futures: FutureCard[]; guess?: Text; note?: Text;            // note: why it is asked, although it need not be, or again
      asks?: Asks;                                                 // a paper that waits: `title` says which, `asks` what is not known. No futures. Answered with the command `paper`
      decided?: { change: string; by?: Text; guess?: { text: Text; right?: boolean[]; note?: Text }; offer?: { id: string; line: Line; options: { key: string; label: Text }[] } } }[] } };
}
