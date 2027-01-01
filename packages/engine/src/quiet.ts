// "Don't bring up" (docs/decisions/260). The mark stands on the memory that it was put on, and holds for what was written in its place as well, also when that happened on another device that had not heard of it.
import { type Id, memories, type Rec, type Thing } from '@vidura/core';
import type { Ctx } from './views/types.ts';
import { grave, warns } from './warning.ts';

const text = (t: Thing): string => `${t.name}\n${t.text ?? ''}`;
/** Does it warn? Then it is never kept quiet, and it is asked about before it goes. */
export const warning = (t: Thing): boolean => warns(text(t));
/** In words that the lists do not know for sure, such as "makes her throat swell". Asked about before it goes as well, and never taken out of use with one tap. */
export const mayWarn = (t: Thing): boolean => grave(text(t));
/** Itself, and all that it was written in the place of. */
export function line(c: Pick<Ctx, 's'>, t: Thing): Thing[] { const out: Thing[] = []; for (let x: Thing | undefined = t; x && !out.includes(x); x = c.s.find(x.replaces)) out.push(x); return out; }
export const isQuiet = (c: Pick<Ctx, 's'>, t: Thing): boolean => line(c, t).some((x) => x.quiet) && !warning(t);
/** The sentences that a memory stands on which is not to be brought up, or was not when it ended. What they say is not brought up either: they stay where they were said, and no answer and no request takes them. */
const unspoken = (c: Ctx): ReadonlySet<Id> => c.s.once('unspoken', () => new Set(memories(c.s).filter((q) => q.quiet).flatMap((q) => line(c, q).flatMap((t) => (t.from ?? []).map((x) => x.id)))));
/** One of these sentences, or one whose memory was deleted while it was to be kept quiet. */
export const unsaid = (c: Ctx, r: Rec | undefined): boolean => !!r && (('act' in r && !!r.quiet) || unspoken(c).has(r.id));
