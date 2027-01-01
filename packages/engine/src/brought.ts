// What a source brought as a whole, and that it can go again: under "What Vidura reads" and nowhere else (the owner, 1 January 2027: "Remove the take out options everywhere in the normal app UX").
// It is asked of the records and not of the source, so it stands there as well where the source is off, or was never connected on this device.
import { P } from './further-lines.ts';
import { M as MONEY } from './money-lines.ts';
import { L } from './lines.ts';
import { mailSpan, paperSpan, pastSpan } from './past.ts';
import type { Ctx } from './views/types.ts';
import type { Brought } from './views/you.ts';

export function brought(c: Ctx): Brought[] {
  const mail = mailSpan(c), papers = paperSpan(c), health = pastSpan(c), row = (of: Brought['of'], source: Brought['source'], line: string): Brought => ({ of, source, name: L.reads[source].name, note: P.brought.off, line, label: P.brought.out[of] });
  return [...(health ? [row('health', 'health', P.past.health(health.from, health.to))] : []), ...(mail ? [row('mail', 'mail', MONEY.past.mailed(mail.from, mail.to))] : []), ...(papers ? [row('statement', 'files', MONEY.past.from(papers.n, papers.from, papers.to))] : [])];
}
/** The names of a source, and the words that may stand around one without naming anything else. */
const NAMES: Record<Brought['of'], RegExp> = { mail: /^e?mails?$/, statement: /^statements?$/, health: /^health$/ }, AROUND = /^(?:all|every|everything|entry|entries|payments?|records?|what|whatever|that|which|you|it|they|was|were|is|are|has|have|came|come|comes|read|found|brought|added|from|of|by|in|with|the|my|our|your|bank|banks|account|connect|hub|app|data|out)$/;
/** Which source somebody means who wants all of it gone. Only where the name that was understood is the source and nothing beside it: "the note about the mail" is a note. */
export function sourceIn(words: string): Brought['of'] | undefined {
  const all = words.toLowerCase().replace(/[’']s\b/g, '').match(/[\p{L}\p{M}\d]+/gu) ?? [], of = (Object.keys(NAMES) as Brought['of'][]).filter((k) => all.some((w) => NAMES[k].test(w)));
  return of.length === 1 && all.every((w) => NAMES[of[0]].test(w) || AROUND.test(w)) ? of[0] : undefined;
}
/** Where it can be taken out, for somebody who asked in their own words. Nothing goes by being said. Undefined: nothing of it is here. */
export const whereOut = (c: Ctx, words: string): string | undefined => { const of = sourceIn(words); return of && brought(c).some((x) => x.of === of) ? P.brought.where[of] : undefined; };
