import type { Clock, Day } from '@vidura/core';
import type { FutureCard, Go, Line, Row, Text } from '../api.ts';

export interface DayViews {
  /** Main and Web: one day, dark sleep at both ends, "now" between what happened and what is planned. */
  day: { in: { day: Day }; out: {
    title: Text; line?: Line; isToday: boolean; now?: Clock; nowLabel?: Text;
    sleptBefore: { text: Text; up?: Text; known: boolean; short?: true };
    above: Row[]; today: Row[]; below: Row[];                     // today: things for today with no hour
    sleepAfter?: { text: Text; note: Text };
    empty?: Line; rest?: { text: Text; rows: Row[]; next?: { text: Text; button?: Text } };   // the rest of the week, under the day
  } };
  /** The timetable. Times are minutes from the top of the drawn stretch, so a screen only multiplies. */
  week: { in: { day: Day }; out: {
    title: Text; from: Clock; to: Clock; now?: { day: Day; at: number };
    days: { day: Day; label: Text; isToday: boolean; past: boolean; go: Go; shortNight?: Text;
      blocks: { id: string; name: Text; at: number; minutes: number; kind: 'sleep' | 'sleepAhead' | 'done' | 'planned' | 'fixed' | 'new' | 'unmarked'; time: Text; go?: Go }[] }[];
    noDay: { count: number; text: Text };
  } };
  night: { in: { day: Day }; out: { title: Text; line: Line; rows: Row[]; tomorrow?: Row; words: Row[] } };
  said: { in: { id: string }; out: { when: Text; said: Text; editable: boolean; became: Row[]; onlyWords: boolean } };
  whatNow: { in: Record<string, never>; out: { line: Line; can: Row[]; shut: Row[]; left: Text } };
  /** The week as it would be, before or just after placing. */
  planned: { in: { change: string }; out: { line: Line; placed: Row[]; out: { row: Row; futures: FutureCard[] }[] } };
}
