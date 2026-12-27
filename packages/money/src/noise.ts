// The words of a country's papers that name nobody. In a file of its own: what is only said needs them too, and not the rest of match.ts.
import type { Draft } from './draft.ts';
import { fold } from './text.ts';

const noises = new WeakMap<object, ReadonlySet<string>>();
export const noise = (d: Draft): ReadonlySet<string> => { const p = d.k.pack, set = noises.get(p) ?? new Set(p.noise.map(fold)); noises.set(p, set); return set; };
