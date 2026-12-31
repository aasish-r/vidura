import type { DayViews } from './day.ts';
import type { FirstViews } from './first.ts';
import type { GroupViews } from './groups.ts';
import type { NoteViews } from './notes.ts';
import type { TaskViews } from './tasks.ts';
import type { TimeViews, TrackViews } from './track.ts';
import type { WrongViews } from './wrong.ts';
import type { YouViews } from './you.ts';

/** Every view there is. One file for each area, each with one owner. */
export interface Views extends DayViews, TaskViews, TrackViews, TimeViews, NoteViews, YouViews, FirstViews, GroupViews, WrongViews {}
