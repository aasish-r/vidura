// By itself, because whoever changes one payment by hand needs this little, and not the grouping of names (names.ts).
import type { Effect, Id } from '@vidura/core';
import type { Draft } from './draft.ts';
import { fold, tag } from './text.ts';

/** What they said of a name: one record for each way in which that name is known. */
export const PAYEE = 'payee:';
export const isPayee = (id: Id): boolean => id.startsWith(PAYEE);
/** Sorted by an answer about its name, and not by hand. */
export const byName = (es: readonly Effect[]): Id | undefined => es.find((e) => e.kind === 'uses' && isPayee(e.thing))?.thing;
/** Changed by hand: from now on no answer about the name touches it. */
export const byHand = (es: Effect[]): Effect[] => (byName(es) ? es.filter((e) => !(e.kind === 'uses' && isPayee(e.thing))) : es);
export const idOf = (d: Draft, key: string): Id => d.free(`${PAYEE}${tag(key)}`);
/** What was only said names no address: it goes by the words alone. */
export const saidName = (d: Draft, what: string, unit: string): Id | undefined => { const t = d.thing(idOf(d, `|${fold(what)}|${unit}`)), to = t?.serves ? d.thing(t.serves) : undefined; return to?.line?.kind === 'spend' && to.line.unit === unit && t!.state !== 'dropped' ? to.id : undefined; };
