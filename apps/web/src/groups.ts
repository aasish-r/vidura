// The page's side of letting somebody into a group. A link and six digits are for the eyes once: they stand in a page's memory and nowhere else, not in the address, the history or anything that is kept.
import type { GroupBack, GroupStep } from '@vidura/engine';
import { arrived } from './arrival.ts';
import { COPY } from './copy.ts';
import { engine } from './engine.ts';
import { joins } from './lock.ts';

export const step = async (s: GroupStep): Promise<GroupBack> => (await engine).groups(s).catch((): GroupBack => ({ ok: false, line: COPY.keys.moved }));
/** The address that a link begins with. */
export const base = (): string => joins()?.base ?? location.origin;
/** The link this window was opened with, given out once. */
export const opened = (): string | undefined => { const { group } = arrived; delete arrived.group; return group; };
