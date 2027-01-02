import type { Clock, Day, Id } from '@vidura/core';
import type { DayStrip } from './track.ts';
import type { FutureCard, Go, Line, Row, Strip, Text, Turn } from '../api.ts';

/** The person's calendar, where the week stands. offer: it is not read here, and nobody has said "Not now". read: when a browser last read it at Google. Whether there is a way to it the page knows. */
export interface CalendarLine { offer?: true; read?: Text }
export interface DayViews {
  /** Main and Web: one day, dark sleep at both ends, "now" between what happened and what is planned. */
  day: { in: { day: Day }; out: {
    /** What they are on now, on top of today. Its buttons send `focus` with its id. */ focus?: import('../focus-now.ts').FocusCard; /** At the hour of a task: shall it be a focus? `focus` with `start` or `leave`, and this id. */ begin?: { id: Id; text: Text; yes: Text; no: Text };
    title: Text; line?: Line; isToday: boolean; now?: Clock; calendar?: CalendarLine;   // on today alone
    offer?: { label: Text; go: Go };                                // what the line is about can be moved there. Nothing moves by the tap itself
    away?: Text; could?: Text; words?: Go;                         // of another day than today: how far away it is; for one ahead what could be said to add something, for today and one that is over where all that was said on it is nowLabel?: Text;
    sleptBefore?: { text: Text; up?: Text; out?: Text; known: boolean; short?: true; go?: Go };   // out: lights out, drawn only under a closed day. go: the night before. Absent before the first day: Vidura was not there, so it has missed nothing
    whichDel: Text;                                                 // asked before something that repeats is deleted on its row
    above: Row[]; today: Row[]; below: Row[];                     // today: things for today with no hour
    putOff?: Row[];                                                // taken off today though it is its last day: a quiet row until the day is over
    sleepAfter?: { text: Text; note: Text };
    /** "Is there a secret in this?", on top of today until it is answered. Never with the words: `go` leads to them. */
    doubts?: { id: string; line: Line; note: Text; at: Text; show: Text; go: Go }[];
    empty?: Line;
    loose?: Row[];              // what `empty` counts as having no day: the first three, each to be opened. The rest is on Tasks
    /** The question whether words may go to the AI, asked once more because more goes now. */
    agree?: NonNullable<Turn['mayGo']>;
    asks?: { id: string; said: Text; text: Text; options: { key: string; label: Text }[]; mayRing?: true; /** Answered where it stands: it has no page of its own to go to. */ stays?: true }[];   // on top of today until it is answered: at what time is this medicine? Send the key back with `choose`
    waiting?: { id: string; text: Text; note: Text; held?: true }[];           // said today and not read yet: the words themselves, and why they wait. held: nobody will read it, and it may be something to do, so `choose` with the key `task` makes it a task
    /** The rest of the week, under the day. Absent while nothing is in it. `say` is the sentence its button says for the person. */
    rest?: { text: Text; rows: (Row & { strip: Strip })[]; next?: { name: Text; text: Text; button?: Text; say?: Text } };
  } };
  /** The timetable. Times are minutes from the top of the drawn stretch, so a screen only multiplies. */
  week: { in: { day: Day }; out: {
    title: Text; line?: Line; from: Clock; to: Clock; minutes: number; hours: { at: number; label: Text }[]; now?: { day: Day; at: number };
    days: { /** What is on that day and has no hour: a wedding, days away. It stands over the hours. */ whole?: { id: string; name: Text; go?: Go }[]; day: Day; label: Text; name: Text; isToday: boolean; past: boolean; go: Go; shortNight?: Text; strip: Strip;   // label: T 17. name: Thursday 17 December
      blocks: { id: string; name: Text; at: number; minutes: number; kind: 'sleep' | 'sleepAhead' | 'done' | 'planned' | 'fixed' | 'new' | 'unmarked'; time: Text; go?: Go; dose?: true; daily?: true; theirs?: true; open?: true }[] }[];   // theirs: it stands in the person's calendar. open: an invitation nobody has answered. daily: it is there every day of this week at this hour, so it steps back
    noDay: { count: number; text: Text }; calendar?: CalendarLine;
  } };
  /** What was different in a week that is over, each line beside its usual. Nothing stood out: no rows, and then no card is drawn. `waits`: the rules about a person's own words are not here yet. No `usual`: fewer than four of the eight weeks before have records. */
  different: { in: { day: Day }; out: { line?: Line; rows: { id: Id; name: Text; value: Text; usual?: Text }[]; words: { id: Id; intro: Text; text: Text; go: Go }[]; foot?: Text; waits?: true; /** The days of a week that is over, each as a strip of its hours: what was seen or told, what is only usual, and nothing where nobody knows. */ days?: (DayStrip & { go: Go })[] } };
  /** How a day closed: its last row, and a short note. No parts and no words: no note. `next` is the day that opens under it. */
  night: { in: { day: Day }; out: { title: Text; last?: Row; parts: { key: 'changed' | 'line' | 'tomorrow'; label: Text; text: Text }[]; words?: { text: Text; go: Go }; next: Day } };
  /** Everything said on one day, word for word, with what each became. */
  /** `again`: Vidura could not use this one. "Try again" says it once more as if it were said now: `sayAgain`, and then the same words. */
  words: { in: { day: Day }; out: { title: Text; rows: (Row & { again?: true })[] } };
  said: { in: { id: string }; out: { when: Text; said: Text; editable: boolean; became: Row[]; onlyWords: boolean } };
  /** One answer, opened again later. */
  turn: { in: { id: string }; out: Turn };
  /** What the open say bar offers, for the screen it is on and the hour. */
  couldSay: { in: { here?: Go }; out: { hint: Text; could: Text[] } };
  whatNow: { in: Record<string, never>; out: { line: Line; can: Row[]; shut: Row[]; left: Text } };
  /** One change, seen in the day it changed: what is ahead with its marks, and what moved off it. */
  changed: { in: { change: string }; out: { now?: Clock; rows: Row[]; sleepAfter?: { text: Text; note: Text }; moved?: { title: Text; rows: Row[] } } };
  /** The week as it would be, before or just after placing. A future in `out` is chosen with `answer`, by the row's id. */
  /** Something that was asked for, not saved yet: their days before it and after it (ahead.ts). Every word is in the language of the sentence. */
  ahead: { in: { turn: Id }; out: AheadOut };
  planned: { in: { change: string }; out: { title: Text; line: Line; placed: Row[]; out: { row: Row; futures: FutureCard[] }[]; undo: Text } };
}

/** room: kept for an older promise that has no hours yet. taken: already full. free: nothing stands there. new: what was asked for. moved, promise: what goes elsewhere or could, and what somebody waits for. `share` is a part of that day's hours. */
export interface Bar { kind: 'room' | 'taken' | 'free' | 'new' | 'moved' | 'promise'; share: number; text?: Text; /** After the usual hours of that day. */ more?: true }
/** `spoken`: the whole day as one sentence, for whoever does not see the bars. `gap`: a week ends above it. */
export interface DayBars { id: string; day: Text; gap?: true; before: Bar[]; after: Bar[]; spoken: Text }
/** The two limits of a day of work, in hours, each in a field. */
export interface LimitsForm { button: Text; day: { label: Text; text: Text; value: string }; extra: { label: Text; text: Text; value: string }; set: Text }
/** One thing that the choice moves (look-lines.ts). `from` and `to`: where it stood and where it would stand. `stays`: the word before `to`, where it stays. `spoken`: the whole line as one sentence, for whoever hears the page. `cost`: later or less than it was. `more`: what a tap on the line opens.
 *  `ask`: it is theirs to decide, and stands in a box with its `ways`. Without it the ways are buttons in the line. Send `choose` with the key of a way; the same key again takes it off. */
export interface AheadLine { id: string; area: 'work' | 'home' | 'money' | 'you'; areaName: Text; name: Text; from?: Text; to?: Text; stays?: Text; cost?: true; spoken: Text; more?: Text; ask?: Text; ways?: { key: string; label: Text; on: boolean }[] }
export interface AheadOut {
  /** What the choice moves, one line for each thing. Where it is there, the page draws it in place of `changes`. */ lines?: AheadLine[];
  turn: Id; gone?: true; lang: string; title: Text; status: Text; saved: boolean; line: Line;
  ways: { name: Text; value: 'asked' | 'later' | 'no'; options: { key: 'asked' | 'later' | 'no'; label: Text }[] };
  days: { title: Text; before: Text; after: Text; rows: DayBars[]; note: Text };
  /** The way in which nothing has to give: some hours more on each day. Send `choose` with its key; the same key again takes it off. No key: it would not be enough, and the line says by how much. */
  longer?: { text: Line; key?: string; on?: true; /** A limit of theirs keeps it from being offered: it is named, and can be changed here. */ limits?: LimitsForm };
  changes: { title: Text; rows: { id: string; what: Text; from?: Text; /** It stands where it stood: the words before the day. */ stays?: Text; to: Text }[] };
  /** How long it takes, said or guessed. `open`: nobody knows, so it is asked. Send `choose` with `hours:12.5`. */
  hours?: { text?: Text; value?: string; open?: true; button: Text; label: Text; set: Text };
  /** Nobody has said when they work: what was taken for it stands under the headline, and can be put right there. No `yes`: the headline asks something already, so this is one line and no second question. Send `choose` with `works:1.2.3@09:00-17:00`. */
  asks?: { text: Text; yes?: { key: string; label: Text }; change: Text; daysName: Text; days: { n: number; label: Text; on: boolean }[]; from: { label: Text; value: string }; to: { label: Text; value: string }; set: Text };
  /** They were said just now, on this page. */
  works?: { text: Text; change: string };
  notes?: Text[]; /** Beside Keep, where there are lines: it stays as it is. */ leave?: { key: string; label: Text }; keep?: { key: string; label: Text }; chips: { key: string; label: Text; on: boolean }[];
  /** It is over: kept, with the change that Undo takes back, or left as it was. */
  kept?: { text: Text; change?: string };
}
