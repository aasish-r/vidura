// The pages that an opening does not need. Fetched when somebody opens one of them (answers/index.ts). Nothing may import it at once but the tests.
import type { Views } from './views/index.ts';
import type { Impl } from './views/types.ts';
import { lineViews } from './answers/line.ts';
import { trackViews } from './answers/track.ts';
import { weekViews } from './answers/week.ts';
import { noteViews } from './answers/notes.ts';
import { youViews } from './answers/you.ts';

export type Further = Pick<Impl<Views>, keyof typeof lineViews | keyof typeof trackViews | keyof typeof weekViews | keyof typeof youViews | keyof typeof noteViews>;
export const further: Further | undefined = { ...weekViews, ...trackViews, ...lineViews, ...youViews, ...noteViews };
