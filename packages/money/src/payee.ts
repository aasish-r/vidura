// Who is meant by a bank's narration.
import type { Pack } from './pack.ts';
import { cleanName } from './clean-name.ts';
import { calm, clean } from './text.ts';

const compiled = new WeakMap<Pack, { re: RegExp; person?: true; way?: 'out' | 'in' }[]>();
const patterns = (p: Pack) => { const list = compiled.get(p) ?? p.payees.map(({ text, ...x }) => ({ re: new RegExp(text, 'iu'), ...x })); compiled.set(p, list); return list; };
interface Named { payee: string; person?: true; ref?: string; ends?: string; way?: 'out' | 'in' }
/** The payee inside a bank's narration, by the pack's patterns. Nothing, when none of them fits. */
export function named(words: string, p: Pack): Named | undefined {
  for (const { re, person, way } of patterns(p)) {
    const g = re.exec(words)?.groups; if (!g?.payee?.trim()) continue;
    return { payee: calm(cleanName(clean(g.payee, 80))), ...(person ? { person } : {}), ...(g.ref ? { ref: g.ref } : {}), ...(g.ends ? { ends: g.ends.slice(-4) } : {}), ...(way ? { way } : {}) };
  }
  return undefined;
}
/** With no pattern, the words as they stand. */
export const payeeIn = (words: string, p: Pack): Named => named(words, p) ?? { payee: calm(clean(words, 80)) };
