// What a reader makes of a sentence with tablets in it, put straight once, before anything is worked out from it (#164). Behind this, one act is one tablet.
// The reader's own answers of 26 December (evals/round) are what this was written for: two names in one act, "keep count" for a tablet with an hour, "to me" in a name, and "but skip it tonight".
import type { Act } from './acts.ts';
import type { Medicine } from './hands.ts';
import { KIN } from './alike.ts';
import { plain } from './meals.ts';
import { inPlace } from './in-place.ts';
import { doseIn, ERRAND, namedIn, namesOne, saysMedicine, strange } from './medicine.ts';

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

const SOMEBODY = /(?<!\p{L})(?:he|she|him|her|his|hers|they|them|their|us(?:ko|ki|ka|ke|ne)?|unhe\w*|un(?:ko|ki|ka|ke)|ell?[ao]s?|lui|lei|ihr\w*|ihm|sie|er|su|sus|sua|seu|son|sa|ses|gli|le)(?!\p{L})/iu;
const RELATIVE = new RegExp(`(?<!\\p{L})(?:${KIN})(?!\\p{L})`, 'iu');
const STARTS = /(?<!\p{L})(?:start\w*|begin\w*|instead|switch\w*|empie\w+|commence\w*|beginn\w*|shuru)(?!\p{L})/iu;

const bare = (s: string): string => s.replace(BEFORE, '').replace(BEHIND, '').replace(SOME, '').trim();
/** `sure`: it is on record or on the list of names. Else a short word that nobody knows, which beside a tablet is most likely one. */
const pill = (words: string, medicines: Medicine[], names: string[]): 'sure' | 'may' | undefined => {
  const n = bare(words); if (!n || MEASURED.test(n)) return undefined; const d = doseIn({ what: `take ${n}`, gloss: '', time: '08:00', repeat: 'daily', day: '' }, medicines, names);
  return d?.sure && !d.like?.length ? 'sure' : d || strange(n.toLowerCase(), names) ? 'may' : undefined;
};
/** "Take Telma and Xyzol" is two acts, each with the hour, the days and the person of the whole. Only where every part is a tablet or may be one, and at least one surely is. */
function apart(a: Act, medicines: Medicine[], names: string[]): Act[] {
  if (a.do !== 'task') return [a]; const to = a.who ? new RegExp(`\\s+(?:to|for) (?:my )?${a.who.replace(/[^\p{L}\p{M}\p{N} ]/gu, '.')}$`, 'iu') : /$^/, parts = a.what.replace(BEFORE, '').replace(BEHIND, '').replace(to, '').split(JOIN).map((x) => x.trim()).filter(Boolean); if (parts.length < 2 || parts.length > 5) return [a];
  const is = parts.map((x) => pill(x, medicines, names)); if (is.some((x) => !x) || !is.includes('sure')) return [a];
  return parts.map((x) => ({ ...a, what: `Take ${x}`, gloss: '' }));                                           // whoever it is given to stands in `who`
}
/** "Switch from Telma to Ecosprin at 8 am", "instead of Telma": the old one stops, where it is on record, and the new one rings every day. As one errand it rang once, and nobody could mark it. */
function changed(acts: Act[], said: string, medicines: Medicine[], names: string[]): Act[] {
  const put = inPlace(said, medicines), own = (x: string): string => x.replace(/^\p{L}+['’]s /u, '').replace(/ (?:tablet|pill|capsule)$/i, ''), is = (a: Act, x: string): boolean => bare(own(a.what)).toLowerCase() === bare(own(x)).toLowerCase(), a = put?.old && acts.find((x) => (x.do === 'task' || x.do === 'track') && x.time && !is(x, put.old!)); if (!put?.old || !a) return acts;
  const n = bare(own(a.what.replace(/,? (?:instead|in place|rather) (?:of|than) .+$/i, '').replace(/^.* (?:to|with|by) (?=\S+(?: \d+(?: ?mg)?)?$)/i, ''))), rest = acts.filter((x) => x !== a && !((x.do === 'task' || x.do === 'track') && is(x, put.old!))), there = medicines.some((m) => namedIn(put.old!, [m]).length); if (!put.said.toLowerCase().includes(n.toLowerCase()) || !(pill(n, medicines, names) || there)) return acts;
  // "Switch from Telma to Ecosprin", and only Kiran takes Telma: then it is Kiran's, the one that goes and the one that comes.
  const theirs = there || a.who ? [] : medicines.filter((m) => /^\p{L}+['’]s /u.test(m.name) && namedIn(put.old!, [{ ...m, name: own(m.name) }]).length), whose = theirs.length === 1 ? /^\p{L}+['’]s /u.exec(theirs[0].name)![0] : /^\p{L}+['’]s /u.exec(put.old)?.[0] ?? '', who = a.who || whose.replace(/['’]s $/, '');
  const old = `${whose}${bare(own(put.old))}`, on = medicines.some((m) => namedIn(old, [m]).length);
  return [...rest, ...(on && !rest.some((x) => x.do === 'drop') ? [{ ...a, do: 'drop' as const, what: old, who: '', gloss: '', day: '', time: '', until: '', repeat: '' as const }] : []), { ...a, do: 'task' as const, what: whose ? `${whose}${n}` : `Take ${n}`, who, gloss: '', day: '', repeat: 'daily' as const }];
}
/** "Pause Telma" read as something to do: it is to leave Telma out, and no reminder of that name. */
const paused = (medicines: Medicine[]) => (a: Act): Act => { const n = a.do === 'task' && !a.time ? /^(?:pause|hold|suspend|stop) (?:my |the )?(.+)$/i.exec(a.what)?.[1] : undefined; return n && (namedIn(n, medicines).length || namesOne(n)) ? { ...a, do: 'drop', what: n, gloss: '', repeat: '' } : a; };
export function pillsApart(acts: Act[], said: string, medicines: Medicine[], names: string[]): Act[] {
  const known = saysMedicine(said) || namesOne(said) || namedIn(said, medicines).length > 0;
  // Somebody whom the sentence does not name, neither by name nor as "her": a reader took them from what it knows, and the tablet would ring as theirs. In another script nobody here can tell, so it stays.
  if (known && !/[^\p{Script=Latin}\p{P}\p{N}\p{S}\s]/u.test(said) && !SOMEBODY.test(said) && !RELATIVE.test(said)) acts = acts.map((a) => (a.who && names.some((n) => n.toLowerCase() === a.who.toLowerCase()) && !said.toLowerCase().includes(a.who.toLowerCase().slice(0, 3)) ? { ...a, who: '' } : a));
  let out = SHARED_OUT.test(said) || ERRAND.test(plain(said)) ? acts : changed(acts, said, medicines, names).map(paused(medicines)).flatMap((a) => apart(a, medicines, names));
  // "Telma for 10 days" is Telma, and its end stands in a field of its own.
  out = out.map((a) => { const n = a.do === 'task' && a.until ? /^(.+?) for (?:the next )?\d{1,3} (?:days?|nights?|weeks?)$/i.exec(a.what)?.[1] : undefined; return n && pill(n, medicines, names) === 'sure' ? { ...a, what: n } : a; });
  // "The doctor gave Telma, 9 pm", read as something to keep count of: a tablet with an hour is one that rings.
  out = out.map((a) => (a.do === 'track' && a.time && known && pill(a.what, medicines, names) ? { ...a, do: 'task' as const, what: pill(a.what, medicines, names) === 'may' && acts.length > 1 ? bare(a.what) : `Take ${bare(a.what)}`, gloss: '' } : a));
  // "... and Zorvex to me at 9 pm" beside somebody else's: whose it is stands in the name, and hid that it is a tablet.
  if (out.some((a) => a.who && pill(a.what, medicines, names) === 'sure')) out = out.map((a) => { const n = /^(.+?)\s+(?:to|for) me$/i.exec(a.what)?.[1]; return n && a.do === 'task' && a.time && a.repeat && pill(n, medicines, names) === 'may' ? { ...a, what: `Take ${bare(n)}`, gloss: '' } : a; });
  // "Stop Telma, start Zorvex 9 pm": what takes the place of a tablet goes on, and is not for one evening.
  const gone = out.some((a) => a.do === 'drop' && !a.day && pill(a.what, medicines, names) === 'sure'), next = out.filter((a) => a.do === 'task' && a.time); if (gone && next.length === 1 && !next[0].repeat && !next[0].day && STARTS.test(said) && pill(next[0].what, medicines, names)) out = out.map((a) => (a === next[0] ? { ...a, what: bare(a.what), gloss: '', repeat: 'daily' } : a));
  // "Every day but skip it tonight", and it is not on record yet: it begins tomorrow, and there is nothing to be left out.
  const off = out.find((a) => a.do === 'drop' && a.day === 'today' && !namedIn(a.what, medicines).length), one = off && out.find((a) => a.do === 'task' && a.repeat && (!a.day || a.day === 'today') && bare(a.what).toLowerCase() === bare(off.what).toLowerCase());
  return off && one ? out.filter((a) => a !== off).map((a) => (a === one ? { ...a, day: 'tomorrow' } : a)) : out;
}
