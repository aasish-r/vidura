// Which record a sentence makes, by its id.
import type { Id } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/**
 * What a sentence makes has an id that is worked out from the sentence, the kind of record and a number, and not one by chance. So two devices that file the same
 * sentence before they have met write one record and not two. A sum is not in it: what was forgotten leaves its id behind, and that must say nothing.
 */
export function idsFrom(c: Ctx, from: Id): (kind: string) => Id {
  const n = new Map<string, number>(), taken = (id: Id) => c.s.recs.has(id) || c.s.forgotten.has(id);
  return (kind) => { for (;;) { const i = (n.get(kind) ?? 0) + 1; n.set(kind, i); const id = madeOf(from, kind, i); if (!taken(id)) return id; } };
}
/** The id that the n-th record of this kind has, when it was made of this sentence. */
export const madeOf = (from: Id, kind: string, n: number): Id => mixed(`${from} ${kind} ${n}`);
/** Sixteen letters of 32, as an id by chance has, that are always the same for the same text. Two rounds of cyrb53, which spreads well and is no secret. */
function mixed(text: string): Id {
  const half = (seed: number) => { let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed; for (let i = 0; i < text.length; i++) { const x = text.charCodeAt(i); a = Math.imul(a ^ x, 2654435761); b = Math.imul(b ^ x, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return [a >>> 0, b >>> 0]; };
  return [...half(1), ...half(2)].map((x) => (x >>> 0).toString(32).padStart(7, '0').slice(-4)).join('');
}
