import type { Views } from '../views/index.ts';
import type { Impl } from '../views/types.ts';
import { bellViews } from './bell.ts';
import { dayViews } from './day.ts';
import { firstViews } from './first.ts';
import { noteViews } from './notes.ts';
import { readsViews } from './reads.ts';
import { saidViews } from './said.ts';
import { taskViews } from './tasks.ts';

import { type Further, further as atHand } from '#further';

/** What an opening needs: the day, a sentence, a thing to do, the bell and a note. */
const near: Omit<Impl<Views>, keyof Further> = { ...dayViews, ...saidViews, ...taskViews, ...bellViews, ...noteViews, ...readsViews, ...firstViews };
/** Week, Track, a line's own page and You are a file of their own, fetched when the first of them is opened (further.ts). */
let rest: Further | undefined = atHand;
/** All that are here. */
export const everyView = (): Partial<Impl<Views>> => ({ ...near, ...rest });
/** A view by its name. undefined: it is not here yet, or there is none of that name. The type makes a missing one an error. */
export const viewOf = <K extends keyof Views>(name: K): Impl<Views>[K] | undefined => everyView()[name];
/** Is it a view that has to be fetched first? */
export const mustCome = (name: keyof Views): boolean => !rest && !Object.hasOwn(near, name);
const load = () => import('../further.ts'); let coming: Promise<void> | undefined, how = load;
/** One fetch, however many wait for it. After one that failed the next page tries again. */
export const comes = (): Promise<void> => coming ??= how().then((m) => { rest = m.further; }).finally(() => { coming = undefined; });
/** For the tests, which take it away, let its fetching fail, and bring it back. */
export function setFurther(on: boolean, by = load): void { rest = on ? atHand : undefined; how = by; }
