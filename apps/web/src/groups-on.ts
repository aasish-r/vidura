// Are there pages about groups (issue 169)? The switch is the engine's own, so one line turns on all of it. The example life has none.
import { ON } from '@vidura/engine/shelves';
import { demoAt } from './keep.ts';

export const groupsOn: boolean = demoAt === null && ON;
