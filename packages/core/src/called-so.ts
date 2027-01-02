// What somebody calls a person. "Amma", "mom" and "my mother" are one person to whoever says them, and only they know who that is (docs/decisions/289). No sentence is read here: it compares one name with another.
import type { Thing } from './schema.ts';

/** Words of which everybody has one person. "Sister" and "uncle" are not among them: there may be two. */
const ONE = [['mother', 'mom', 'mum', 'mummy', 'mommy', 'amma', 'ammi', 'maa'], ['father', 'dad', 'daddy', 'papa', 'appa', 'abbu']];
/** What somebody is to them, which may be on record beside the name. */
const KIN = new Set(['sister', 'brother', 'wife', 'husband', 'son', 'daughter', 'aunt', 'aunty', 'auntie', 'uncle', 'cousin', 'niece', 'nephew', 'grandmother', 'grandma', 'grandfather', 'grandpa', 'partner', 'flatmate', 'roommate']);
/** A name as it is compared: without "my", without its capitals. */
export const bareCall = (s: string): string => s.normalize('NFC').toLowerCase().replace(/[’]/g, "'").replace(/[^\p{L}\p{M}\p{N}' ]+/gu, ' ').replace(/ +/g, ' ').trim().replace(/^(?:my|our|the) /, '');
/** All the words for that one person, or only the word itself. */
export const sameKin = (word: string): string[] => { const w = bareCall(word); return ONE.find((x) => x.includes(w)) ?? [w]; };
/** "mother", for whoever is called Amma, and "sister" for "my sister". */
export const kinOf = (word: string): string | undefined => { const w = bareCall(word); return ONE.find((x) => x.includes(w))?.[0] ?? (KIN.has(w) ? w : undefined); };
/** What this person calls them, in so many words. */
const own = (p: Thing): string[] => [p.name, ...p.callWords ?? []].map(bareCall);
/** "Amma" is what somebody is called, and "sister" only what she is: a person on record stands under a name. */
const NAMES = new Set(['amma', 'ammi', 'maa', 'appa', 'abbu', 'papa']);
export const isName = (word: string): boolean => !kinOf(word) || NAMES.has(bareCall(word));
/** Everything that leads to this person: their names, and the other words for a mother or a father, where these were not given to somebody else. */
export function callsOf(p: Thing, people: readonly Thing[]): string[] {
  const mine = own(p), others = new Set(people.filter((x) => x.id !== p.id).flatMap(own)); return [...new Set([...mine, ...[...mine, bareCall(p.text ?? '')].flatMap((w) => (kinOf(w) ? sameKin(w) : [])).filter((w) => !others.has(w))])];
}
/** The one person on record who is called so. Of two nobody can say which. */
export function personCalled(people: readonly Thing[], said: string): Thing | undefined {
  const w = bareCall(said); if (!w) return undefined; const named = people.filter((p) => own(p).includes(w)); if (named.length) return named.length === 1 ? named[0] : undefined;
  const by = people.filter((p) => callsOf(p, people).includes(w)); return by.length === 1 ? by[0] : undefined;
}
/** The names that go with a person, beside the one they stand under. Another one's name is never among them. */
export const withCalls = (p: Thing, more: string[], people: readonly Thing[]): string[] => { const taken = new Set([bareCall(p.name), ...people.filter((x) => x.id !== p.id).flatMap(own)]), out: string[] = []; for (const n of [...p.callWords ?? [], ...more].map((x) => x.trim())) if (n && !taken.has(bareCall(n))) { taken.add(bareCall(n)); out.push(n); } return out; };
/** What else they call somebody goes under the same sign as the name, so that it leaves as little as the name does. "Mom" stays a word: "Kiran's mom" is somebody else. */
export const nicks = (p: Thing): string[] => (p.callWords ?? []).filter((w) => !kinOf(w));
