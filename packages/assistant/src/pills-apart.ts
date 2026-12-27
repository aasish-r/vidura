// What a reader makes of a sentence with tablets in it, put straight once, before anything is worked out from it (#164). Behind this, one act is one tablet.
// The reader's own answers of 26 December (evals/round) are what this was written for: two names in one act, "keep count" for a tablet with an hour, "to me" in a name, and "but skip it tonight".
import type { Act } from './acts.ts';
import type { Medicine } from './hands.ts';
import { plain } from './meals.ts';
import { doseIn, ERRAND, namedIn, saysMedicine, strange } from './medicine.ts';

/** What joins two names. A plus or a comma is said by hand. */
const JOIN = /\s*(?:,|&|\+|(?<!\p{L})(?:and|as well as|along with|plus|aur|y|e|et|und)(?!\p{L}))\s*/giu;
const BEFORE = /^(?:(?:please|remind me to|to)\s+)*((?:take|taking|give|swallow|pop|start|begin|nimm|nehmen?|toma|tomar|tome|empieza|dar)(?=\s)|)\s*(?:both(?: of)?\s+)?/iu;
const BEHIND = /\s+(?:len[aei]|khan[aei]|den[aei]|nehmen|einnehmen|prendre)(?:\s+h(?:ai|ain|oga|ogi))?\s*$/iu;
/** A quantity in front of the name goes along with it. */
const SOME = /^(?:(?:my|the|mi|el|la|mein\w*|die|das)\s+)?(?:(?:half(?: an?)?|an?|one|two|\d{1,2}(?:\/\d)?|aadhi|ek|do)\s+(?:(?:tablets?|pills?|capsules?)\s+(?:of\s+)?)?)?/iu;
/** What is measured is counted, and is no tablet: "track my BP at 8". */
const MEASURED = /(?<!\p{L})(?:bp|blood pressure|pressure|sugar|glucose|weight|pulse|heart rate|temperature|fever|sleep|steps?|water|walk|run|pain|mood|spo2|oxygen)(?!\p{L})/iu;

/** "One each", "the other at night", "8 and 9 respectively": which hour belongs to which cannot be split by names. That is asked as it was. */
const SHARED_OUT = /(?<!\p{L})(?:one each|each one|each of|respectively|the other|one of (?:them|each)|first one|second one|ek ek|dusri|doosri|jeweils|cada una?)(?!\p{L})/iu;

const bare = (s: string): string => s.replace(BEFORE, '').replace(BEHIND, '').replace(SOME, '').trim();
/** `sure`: it is on record or on the list of names. Else a short word that nobody knows, which beside a tablet is most likely one. */
const pill = (words: string, medicines: Medicine[], names: string[]): 'sure' | 'may' | undefined => {
  const n = bare(words); if (!n || MEASURED.test(n)) return undefined; const d = doseIn({ what: `take ${n}`, gloss: '', time: '08:00', repeat: 'daily', day: '' }, medicines, names);
  return d?.sure && !d.like?.length ? 'sure' : d || strange(n.toLowerCase(), names) ? 'may' : undefined;
};
/** "Take Telma and Xyzol" is two acts, each with the hour, the days and the person of the whole. Only where every part is a tablet or may be one, and at least one surely is. */
function apart(a: Act, medicines: Medicine[], names: string[]): Act[] {
  if (a.do !== 'task') return [a]; const parts = a.what.replace(BEFORE, '').replace(BEHIND, '').split(JOIN).map((x) => x.trim()).filter(Boolean); if (parts.length < 2 || parts.length > 5) return [a];
  const is = parts.map((x) => pill(x, medicines, names)); if (is.some((x) => !x) || !is.includes('sure')) return [a];
  return parts.map((x) => ({ ...a, what: `Take ${x}`, gloss: '' }));                                           // whoever it is given to stands in `who`
}
export function pillsApart(acts: Act[], said: string, medicines: Medicine[], names: string[]): Act[] {
  const known = saysMedicine(said) || namedIn(said, medicines).length > 0; let out = SHARED_OUT.test(said) || ERRAND.test(plain(said)) ? acts : acts.flatMap((a) => apart(a, medicines, names));
  // "The doctor gave Telma, 9 pm", read as something to keep count of: a tablet with an hour is one that rings.
  out = out.map((a) => (a.do === 'track' && a.time && known && pill(a.what, medicines, names) ? { ...a, do: 'task' as const, what: `Take ${bare(a.what)}`, gloss: '' } : a));
  // "... and Zorvex to me at 9 pm" beside somebody else's: whose it is stands in the name, and hid that it is a tablet.
  if (out.some((a) => a.who && pill(a.what, medicines, names) === 'sure')) out = out.map((a) => { const n = /^(.+?)\s+(?:to|for) me$/i.exec(a.what)?.[1]; return n && a.do === 'task' && a.time && a.repeat && pill(n, medicines, names) === 'may' ? { ...a, what: `Take ${bare(n)}`, gloss: '' } : a; });
  // "Every day but skip it tonight", and it is not on record yet: it begins tomorrow, and there is nothing to be left out.
  const off = out.find((a) => a.do === 'drop' && a.day === 'today' && !namedIn(a.what, medicines).length), one = off && out.find((a) => a.do === 'task' && a.repeat && (!a.day || a.day === 'today') && bare(a.what).toLowerCase() === bare(off.what).toLowerCase());
  return off && one ? out.filter((a) => a !== off).map((a) => (a === one ? { ...a, day: 'tomorrow' } : a)) : out;
}
