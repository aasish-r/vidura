import type { GroupViews } from '../views/groups.ts';
import type { Views } from '../views/index.ts';
import type { TimeViews } from '../views/track.ts';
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
const near: Omit<Impl<Views>, keyof Further | keyof GroupViews | 'ahead' | 'different' | 'time'> = { ...dayViews, ...saidViews, ...taskViews, ...bellViews, ...noteViews, ...readsViews, ...firstViews };
/** Week, Track, a line's own page and You are a file of their own, fetched when the first of them is opened (further.ts). */
let rest: Further | undefined = atHand;
/** A look ahead is a file too, fetched when somebody opens one (ahead.ts). */
let looking: Pick<Impl<Views>, 'ahead'> | undefined;
const looks = (): Promise<void> => import('../ahead.ts').then((m) => { looking = m.aheadViews; });
/** So is what was different in a week, fetched when somebody goes back to one or asks (different.ts). */
let telling: Pick<Impl<Views>, 'different'> | undefined;
const tells = (): Promise<void> => import('./different.ts').then((m) => { telling = m.differentViews; });
/** And the page of Time (time-page.ts). */
let timing: Impl<TimeViews> | undefined;
const times = (): Promise<void> => import('./time-page.ts').then((m) => { timing = m.timeViews; });
/** So are the pages about groups (groups.ts). */
let grouping: Impl<GroupViews> | undefined; const GROUPS: readonly string[] = ['groups', 'group', 'groupInvite', 'groupOut', 'shared'] satisfies (keyof GroupViews)[];
const meets = (): Promise<void> => import('../groups.ts').then((m) => { grouping = m.groupViews; });
/** All that are here. */
export const everyView = (): Partial<Impl<Views>> => ({ ...near, ...rest, ...looking, ...telling, ...timing, ...grouping });
/** A view by its name. undefined: it is not here yet, or there is none of that name. The type makes a missing one an error. */
export const viewOf = <K extends keyof Views>(name: K): Impl<Views>[K] | undefined => everyView()[name];
/** Is it a view that has to be fetched first? */
export const mustCome = (name: keyof Views): boolean => name === 'ahead' ? !looking : name === 'different' ? !telling : name === 'time' ? !timing : GROUPS.includes(name) ? !grouping : !rest && !Object.hasOwn(near, name);
const load = () => import('../further.ts'); let coming: Promise<void> | undefined, how = load;
/** One fetch, however many wait for it. After one that failed the next page tries again. */
export const comes = (name?: keyof Views): Promise<void> => name === 'ahead' ? looks() : name === 'different' ? tells() : name === 'time' ? times() : name && GROUPS.includes(name) ? meets() : pages();
const pages = (): Promise<void> => coming ??= how().then((m) => { rest = m.further; }).finally(() => { coming = undefined; });
/** For the tests, which take it away, let its fetching fail, and bring it back. */
export function setFurther(on: boolean, by = load): void { rest = on ? atHand : undefined; how = by; }
