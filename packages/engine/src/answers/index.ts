import type { Views } from '../views/index.ts';
import type { Impl } from '../views/types.ts';
import { bellViews } from './bell.ts';
import { dayViews } from './day.ts';
import { firstViews } from './first.ts';
import { lineViews } from './line.ts';
import { noteViews } from './notes.ts';
import { saidViews } from './said.ts';
import { taskViews } from './tasks.ts';
import { trackViews } from './track.ts';
import { weekViews } from './week.ts';
import { youViews } from './you.ts';

/** Every view, by name. The type makes a missing one an error. */
export const answers: Impl<Views> = { ...dayViews, ...weekViews, ...saidViews, ...taskViews, ...bellViews, ...trackViews, ...lineViews, ...noteViews, ...youViews, ...firstViews };
