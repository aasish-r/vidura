import type { Clock, Day } from '@vidura/core';
import type { FutureCard, Go, Line, Row, Strip, Text, Turn } from '../api.ts';

export interface DayViews {
  /** Main and Web: one day, dark sleep at both ends, "now" between what happened and what is planned. */
  day: { in: { day: Day }; out: {
    title: Text; line?: Line; isToday: boolean; now?: Clock;
    offer?: { label: Text; go: Go };                                // what the line is about can be moved there. Nothing moves by the tap itself
    away?: Text; could?: Text; words?: Go;                         // of another day than today: how far away it is; for one ahead what could be said to add something, for one that is over where the words of it are nowLabel?: Text;
    sleptBefore?: { text: Text; up?: Text; out?: Text; known: boolean; short?: true; go?: Go };   // out: lights out, drawn only under a closed day. go: the night before. Absent before the first day: Vidura was not there, so it has missed nothing
    above: Row[]; today: Row[]; below: Row[];                     // today: things for today with no hour
    sleepAfter?: { text: Text; note: Text };
    /** "Is there a secret in this?", on top of today until it is answered. Never with the words: `go` leads to them. */
    doubts?: { id: string; line: Line; note: Text; at: Text; show: Text; go: Go }[];
    empty?: Line;
    loose?: Row[];              // what `empty` counts as having no day: the first three, each to be opened. The rest is on Tasks
    asks?: { id: string; said: Text; text: Text; options: { key: string; label: Text }[]; pick?: { key: string; day?: Day }; mayRing?: true; /** No sentence stands behind it, so the answer has no page of its own: the bell says what holds now. */ notice?: true }[];   // on top of today until it is answered: at what time is this medicine? Send the key back with `choose`
    waiting?: { id: string; text: Text; note: Text; held?: true }[];           // said today and not read yet: the words themselves, and why they wait. held: nobody will read it, and it may be something to do, so `choose` with the key `task` makes it a task
    /** The rest of the week, under the day. Absent while nothing is in it. `say` is the sentence its button says for the person. */
    rest?: { text: Text; rows: (Row & { strip: Strip })[]; next?: { name: Text; text: Text; button?: Text; say?: Text } };
  } };
  /** The timetable. Times are minutes from the top of the drawn stretch, so a screen only multiplies. */
  week: { in: { day: Day }; out: {
    title: Text; line?: Line; from: Clock; to: Clock; minutes: number; hours: { at: number; label: Text }[]; now?: { day: Day; at: number };
    days: { day: Day; label: Text; name: Text; isToday: boolean; past: boolean; go: Go; shortNight?: Text; strip: Strip;   // label: T 17. name: Thursday 17 December
      blocks: { id: string; name: Text; at: number; minutes: number; kind: 'sleep' | 'sleepAhead' | 'done' | 'planned' | 'fixed' | 'new' | 'unmarked'; time: Text; go?: Go; dose?: true; daily?: true; theirs?: true; open?: true }[] }[];   // theirs: it stands in the person's calendar. open: an invitation nobody has answered. daily: it is there every day of this week at this hour, so it steps back
    noDay: { count: number; text: Text };
  } };
  /** How a day closed: its last row, and a short note. No parts and no words: no note. `next` is the day that opens under it. */
  night: { in: { day: Day }; out: { title: Text; last?: Row; parts: { key: 'changed' | 'line' | 'tomorrow'; label: Text; text: Text }[]; words?: { text: Text; go: Go }; next: Day } };
  /** Everything said on one day, word for word, with what each became. */
  words: { in: { day: Day }; out: { title: Text; rows: Row[] } };
  said: { in: { id: string }; out: { when: Text; said: Text; editable: boolean; became: Row[]; onlyWords: boolean } };
  /** One answer, opened again later. */
  turn: { in: { id: string }; out: Turn };
  /** What the open say bar offers, for the screen it is on and the hour. */
  couldSay: { in: { here?: Go }; out: { hint: Text; could: Text[] } };
  whatNow: { in: Record<string, never>; out: { line: Line; can: Row[]; shut: Row[]; left: Text } };
  /** One change, seen in the day it changed: what is ahead with its marks, and what moved off it. */
  changed: { in: { change: string }; out: { now?: Clock; rows: Row[]; sleepAfter?: { text: Text; note: Text }; moved?: { title: Text; rows: Row[] } } };
  /** The week as it would be, before or just after placing. A future in `out` is chosen with `answer`, by the row's id. */
  planned: { in: { change: string }; out: { title: Text; line: Line; placed: Row[]; out: { row: Row; futures: FutureCard[] }[]; undo: Text } };
}
