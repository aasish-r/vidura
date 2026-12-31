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
const near: Omit<Impl<Views>, keyof Further | keyof GroupViews | 'ahead' | 'different' | 'wrong' | keyof TimeViews> = { ...dayViews, ...saidViews, ...taskViews, ...bellViews, ...noteViews, ...readsViews, ...firstViews };
/** Week, Track, a line's own page and You are a file of their own, fetched when the first of them is opened (further.ts). */
let rest: Further | undefined = atHand;
/** A look ahead is a file too, fetched when somebody opens one (ahead.ts). */
let looking: Pick<Impl<Views>, 'ahead'> | undefined;
const looks = (): Promise<void> => import('../ahead.ts').then((m) => { looking = m.aheadViews; });
/** So is what was different in a week, fetched when somebody goes back to one or asks (different.ts). */
let telling: Pick<Impl<Views>, 'different'> | undefined;
const tells = (): Promise<void> => import('./different.ts').then((m) => { telling = m.differentViews; });
/** So is what explains when something went wrong (wrong.ts). */
let explaining: Pick<Impl<Views>, 'wrong'> | undefined;
const explains = (): Promise<void> => import('./wrong.ts').then((m) => { explaining = m.wrongViews; });
/** And the page of Time, with the week under it (time-page.ts). */
let timing: Impl<TimeViews> | undefined; const TIMES: readonly string[] = ['time', 'timeWeek'] satisfies (keyof TimeViews)[];
const times = (): Promise<void> => import('./time-page.ts').then((m) => { timing = m.timeViews; });
/** So are the pages about groups (groups.ts). */
let grouping: Impl<GroupViews> | undefined; const GROUPS: readonly string[] = ['groups', 'group', 'groupInvite', 'groupOut', 'shared'] satisfies (keyof GroupViews)[];
const meets = (): Promise<void> => import('../groups.ts').then((m) => { grouping = m.groupViews; });
/** All that are here. */
export const everyView = (): Partial<Impl<Views>> => ({ ...near, ...rest, ...looking, ...telling, ...explaining, ...timing, ...grouping });
/** A view by its name. undefined: it is not here yet, or there is none of that name. The type makes a missing one an error. */
export const viewOf = <K extends keyof Views>(name: K): Impl<Views>[K] | undefined => everyView()[name];
/** Is it a view that has to be fetched first? */
export const mustCome = (name: keyof Views): boolean => name === 'ahead' ? !looking : name === 'different' ? !telling : name === 'wrong' ? !explaining : TIMES.includes(name) ? !timing : GROUPS.includes(name) ? !grouping : !rest && !Object.hasOwn(near, name);
const load = () => import('../further.ts'); let coming: Promise<void> | undefined, how = load;
/** One fetch, however many wait for it. After one that failed the next page tries again. */
export const comes = (name?: keyof Views): Promise<void> => name === 'ahead' ? looks() : name === 'different' ? tells() : name === 'wrong' ? explains() : name && TIMES.includes(name) ? times() : name && GROUPS.includes(name) ? meets() : pages();
const pages = (): Promise<void> => coming ??= how().then((m) => { rest = m.further; }).finally(() => { coming = undefined; });
