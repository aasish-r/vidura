// Who has not been told. Vidura tells nobody anything, so when a choice or a move touches somebody else, it says so (philosophy, "What Vidura does not do for you").
import { type Happening, type Id, isThing } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** An errand of one's own that only names somebody: to call Asha later, or to buy her a present, is nothing that she waits for. */
const OWN = /^(?:call|phone|ring|text|message|mail|email|write|ask|tell|remind|reply|thank|wish|pay|buy|order|get|collect|send|gift|present|card|birthday)(?!\p{L})/iu;
const has = (words: string, name: string) => new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(words);
/** The names of those whom these changes touch, each once. `''`: more than one person, or a group, and then nobody is named. Undefined: nobody but the person.
 *  `hs`: what was moved or taken out, as it was before. `fresh`: what a choice puts on the day, by its name; the other one may be nobody the records know. */
export function untold(c: Ctx, hs: Happening[], fresh?: string): string | undefined {
  const people = c.s.things('person').filter((t) => t.id !== c.w.me && t.name && t.state !== 'dropped'), who = new Set<string>(); let many = false;
  const add = (id: Id | undefined) => { const t = id && id !== c.w.me ? c.s.find(id) : undefined; if (t?.role === 'group') many = true; else if (t?.role === 'person') who.add(t.name); };
  const named = (words: string) => { if (OWN.test(words.trim())) return; const known = people.filter((t) => has(words, t.name)), [, other] = /(?<!\p{L})with (\p{Lu}\p{L}+)/u.exec(words) ?? []; for (const t of known) who.add(t.name); if (!known.length && other) who.add(other); };
  for (const h of hs) {
    const t = c.s.find(h.thing); if (h.act !== 'do' || h.state !== 'planned') continue;
    add(h.with ?? t?.with); if (t?.role === 'task') continue;                      // a task about somebody is one's own errand, unless it is shared with them
    const words = t?.name ?? h.text ?? ''; if (!OWN.test(words.trim())) add(h.about ?? t?.about); named(words);
  }
  if (fresh) named(fresh);
  return many || who.size > 1 ? '' : [...who][0];
}
/** The planned hours behind these ids, as the records hold them now. What is new has none yet. */
export const asPlanned = (c: Ctx, ids: Iterable<Id>): Happening[] => [...ids].flatMap((id) => { const r = c.s.get(id); return r && !isThing(r) ? [r] : []; });
