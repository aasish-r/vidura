import type { Impl } from '../views/types.ts';
import type { Views } from '../views/index.ts';
import { dayViews } from './day.ts';
import { taskViews } from './tasks.ts';
import { trackViews } from './track.ts';

/** Every view, by name. The type makes a missing one an error. */
export const answers: Partial<Impl<Views>> = { ...dayViews, ...taskViews, ...trackViews };
