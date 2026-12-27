// Has the bank told of payments, by a paper or a mail? Only then bank-told.ts is fetched. This little is with every opening.
import { addDays, type Happening, type Thing } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** The kind of a question about a payment that keeps coming back, with how often behind it. */
export const REPEATS = 'repeats';
export const isRepeat = (q: Thing): boolean => !!q.question?.kind.startsWith(`${REPEATS}:`);
/** `ever`: before a payment is filed, because one that is said may be of any day. Two months are enough for what a page asks. */
export const toldByBank = (c: Ctx, ever = false): boolean => (ever ? c.s.once('a bank told', () => [...c.s.haps()].some(byBank)) : c.s.between(addDays(c.today, -60), c.today).some(byBank));
const byBank = (h: Happening): boolean => h.via === 'read' && h.effects.some((e) => e.kind === 'moves');
/** Does a question of this kind wait for an answer? Then its words are fetched in the quiet, and the bell counts it. */
export const repeatWaits = (c: Ctx): boolean => c.s.things('question').some((q) => q.state === 'open' && isRepeat(q));
