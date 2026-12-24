// What a payment is called, and the words of a payee that tell nothing. Every opening needs these two, and the rest of `match.ts` only a paper or a mail.
import type { Happening } from '@vidura/core';
import type { Draft } from './draft.ts';
import { fold } from './text.ts';

export const nameOf = (d: Draft, h: Happening) => h.text ?? (h.thing ? d.thing(h.thing)?.name : undefined) ?? '';

const noises = new WeakMap<object, ReadonlySet<string>>();
export const noise = (d: Draft): ReadonlySet<string> => { const p = d.k.pack, set = noises.get(p) ?? new Set(p.noise.map(fold)); noises.set(p, set); return set; };
