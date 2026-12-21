import type { Views } from '../views/index.ts';
import type { Impl } from '../views/types.ts';
import { bellViews } from './bell.ts';
import { dayViews } from './day.ts';
import { saidViews } from './said.ts';
import { taskViews } from './tasks.ts';
import { trackViews } from './track.ts';
import { weekViews } from './week.ts';

/** Every view, by name. The type makes a missing one an error. */
export const answers: Partial<Impl<Views>> = { ...dayViews, ...weekViews, ...saidViews, ...taskViews, ...bellViews, ...trackViews };
