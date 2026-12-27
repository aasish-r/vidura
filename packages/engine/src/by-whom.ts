// Who wrote a field last: a source that is read, or a person. What a person changed by hand is theirs, and no source takes it back or away.
import type { Id } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** Who writes down what a source said. A field that somebody else wrote since is theirs. */
export const PHONE = 'vidura';
/** Did somebody other than the source write this field last? When the history no longer says, the source goes on. */
export const theirs = (c: Ctx, id: Id, field: string): boolean => { const src = c.s.regs.get(id)?.[field]?.src, by = src && c.s.history.get(src)?.by; return !!by && by !== PHONE; };
