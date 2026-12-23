// "I have taken the BP tablet", "BP ki goli kha li", "మాత్ర వేసుకున్నాను": said after a tablet, and read on the phone alone (#69).
// A dose that is marked by mistake hides one that was missed, so every single word has to be understood: a word for "I took", the name of a medicine on record, a word for medicine, or one of the small words below.
// With any other word ("half", "Amma", "yesterday", "almost", "to", "not", "did", "?") the sentence is not read, and it is shown to whoever asks "Did I take it?". No list of refusals has to be complete for that.
// No native speaker and no clinician has read these words.
import type { Medicine } from './hands.ts';
import { partOf } from './daywords.ts';
import { plain } from './meals.ts';
import { namedIn, saysMedicine } from './medicine.ts';
import { likeness } from './alike.ts';
import { isHour } from './dose-alone.ts';
import { usual } from './said-open.ts';
import { hoursIn, partSaid } from './which.ts';

/** Only the first person, or nobody named, and only what is over. "Vesukunnava" asks, "vesukovali" is a duty, "vesukundi" is somebody else, "tome" is an order, "li thi" may be any day. */
const I_TOOK = new RegExp(` (?:${[
  // English
  '(?:has|have) been taken', 'is taken', 'have (?:taken|had|swallowed|done)', 'took|taken|had|swallowed|popped|eaten', 'gulped(?: down)?', '(?:is )?done',
  // Hindi, in both ways of writing. "Goli khali hai" may be an empty strip
  '(?:(?:kha{1,2}|le|nigal|pi|pee) )?(?:li|liya)(?: hai)?', '(?:kha{1,2}|le|nigal|pi|pee) chuk[ai](?: (?:hu|hun|hoon))?', 'khali|leli', '(?:kha{1,2}yi|khai|khaya)(?: hai)?',
  '(?:(?:खा|ले|निगल|पी) )?(?:ली|लिया)(?: है)?', '(?:खा|ले|निगल|पी) चुक[ाी](?: (?:हूँ|हूं))?', '(?:खायी|खाई|खाया)(?: है)?',
  // Telugu
  '(?:ve{1,2}|te{1,2}|ti)(?:se)?su?kun ?na{1,2}(?:nu)?', 'minga{1,2}(?:nu)?', 'minges(?:a|a{1,2}nu)', '(?:వేసు|వేసేసు|తీసు|తీసేసు)కున్నా(?:ను)?', 'మింగాను|మింగేశాను|మింగేసాను',
  // Tamil
  'sa{1,2}pp?it?ten', 'sa{1,2}pt(?:h?en|ten|ut{1,3}en|a{1,2}chu|tachu)', 'pott?(?:en|ut?ten|uten|a{1,2}chu)', 'eduth?(?:t?h?en|t?ten|ut?ten|uten|ukit?ten|ukiten|a{1,2}chu)', 'vizhunginen',
  '(?:சாப்பிட்|போட்)(?:டேன்|டுட்டேன்|டுவிட்டேன்|டு விட்டேன்|டாச்சு)', 'போட்டுக்(?:கிட்|கொண்)டேன்', 'எடுத்(?:தேன்|துட்டேன்|துக்கிட்டேன்|துக் ?கொண்டேன்|தாச்சு)', 'விழுங்கினேன்',
  // Spanish. "Tome" alone is an order, and "tomó" is somebody else
  '(?:me )?(?:la )?he tomado', '(?:ya )?me (?:la )?tom[ée]', '(?:ya )?(?:la )?tomé', 'ya tome', 'acabo de tomar(?:me)?', 'tomad[ao]',
].join('|').normalize('NFC')})(?= )`, 'gu');
/** Changes neither who, nor what, nor whether. No word for a no, a doubt, a duty, a share, another day, "again" or "both of us" may stand here. */
const SMALL = new Set(('i ive my the a an this of for just now right already finally today ok okay yes yeah yep hi hey vidura sir madam and also too at by around about it one both dos rendu me um uh so hmm well '
  + 'maine mene main mai ne meri mera mere apni apna ki ka ke ko wali wala vali vala abhi aaj ha haan han ji ek bhi to toh aur dono baje ho '
  + 'मैंने मैने मैं मेरी मेरा अपनी अपना की का के को वाली वाला अभी आज हाँ हां जी एक भी तो और दोनों बजे '
  + 'nenu naa na ippude ippudu ivala ivvala ee roju eeroju indaka avunu haa andi oka okka mariyu rendu నేను నా ఇప్పుడే ఇప్పుడు ఇవాళ ఈరోజు ఈ రోజు ఇందాక అవును హా అండి ఒక మరియు రెండు '
  + 'naan nan en ennoda ippo ippove ippothan ippodhan dhan ippo than thaan inniku innikku indru oru um நான் என் என்னோட இப்போ இப்போது இப்பதான் இப்போதான் தான் இன்னைக்கு இன்று ஒரு '
  + 'listo yo ya mi mis la las el los de del para una hoy ahora mismo recien sí si a y').normalize('NFC').split(/\s+/));
/** With food or water, which changes nothing about the dose. */
const BESIDE = /(?<!\p{L})(?:(?:just )?(?:after|before|with) (?:my |the |some )?(?:breakfast|food|water|milk|tea|chai|coffee|lunch|dinner|eating|a glass of water)|(?:nashte|naashte|khane|khaane|khana khane) (?:ke|se) (?:baad|bad|pehle|pahle|sath|saath)|(?:paani|pani) (?:ke saath|ke sath|se)|(?:नाश्ते|खाने) (?:के|से) (?:बाद|पहले|साथ)|पानी के साथ|(?:después|despues|antes) del? (?:desayuno|desayunar|comer)|con agua|tiffin tarvata|tiffin tarvatha|టిఫిన్ తర్వాత|టిఫిన్ తరువాత)(?!\p{L}|\p{M})/gu;
/** "Li thi" was some day. With one of these it was today. */
const THIS_DAY = /(?<!\p{L})(?:aaj|आज)(?!\p{L}|\p{M})/u;
/** More than one of a kind and "done": the strip may be empty. */
const SEVERAL = /(?<!\p{L})(?:tablets|pills|capsules|medicines|goliyan|goliyaan)(?!\p{L})/u, OVER = /(?<!\p{L})done(?!\p{L})/u;

/** Two of them, and that is all of it when two are on record. */
const BOTH = /(?<!\p{L})(?:both|dono|donon|rendu|dos|दोनों|రెండు|ரெண்டு|இரண்டு)(?!\p{L}|\p{M})/u;
/** `what`: the one that is named, by its own name, or only "tablet". `at`: the hour they say they took it at. `said`: the same in the plainest words, for the rules that look at it after this, so that no "finally" beside "tablet" is taken for a name. */
export interface SaidTaken { what: string; at?: string; said: string }
/** `now`: the clock, HH:MM. An hour that has not come today is not when something was taken. */
export function saidTaken(whole: string, medicines: Medicine[] = [], now = '23:59'): SaidTaken[] | undefined {
  const raw = usual(whole, medicines); if (!medicines.length || raw.length > 120 || /[?？;"“”]/.test(raw)) return undefined;
  const flat = raw.toLowerCase().replace(/[’‘']/g, '').replace(/[.,!।…]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
  const day = THIS_DAY.test(flat) ? flat.replace(/(?<= (?:li|liya|khayi|khaya|ली|लिया|खाई|खायी|खाया)) (?:thi|tha|थी|था)(?= |$)/gu, '') : flat;
  let rest = ` ${day.replace(BESIDE, ' ')} `.replace(/\s+/g, ' '), took = 0;
  rest = rest.replace(I_TOOK, () => { took++; return ' |'; }); if (!took || took > 2) return undefined;
  const words = rest.split(' ').filter((x) => x && x !== '|'),
    // "La" behind the name of a medicine is a kind of it, and before it an article.
    spoken = /(?<!\p{L})tom(?:é|e|ado|ada|ar|arme)(?!\p{L})/u.test(flat) ? raw.replace(/(?<!\p{L})(?:la|el|las|los|mi|mis) (?=\p{L})/giu, '') : raw, named = namedIn(spoken, medicines).filter((m, i, all) => all.findIndex((o) => plain(o.name) === plain(m.name)) === i), noun = words.some(saysMedicine);
  if (!named.length && !noun) return undefined; if (SEVERAL.test(flat) && OVER.test(flat)) return undefined;
  // Another medicine with one more word in its name, or a letter that is different, is another medicine.
  if (named.length === 1 && likeness(spoken, named[0].name) !== 'same') return undefined;
  const names = new Set(named.flatMap((m) => plain(m.name).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])), one = (w: string) => named.some((m) => namedIn(`${w} tablet`, [m]).length > 0);
  // "Blood pressure" names it with two words of which neither does. A word beside one that names it by itself ("half BP") is none of its name.
  const pair = (i: number) => i >= 0 && i + 1 < words.length && !one(words[i]) && !one(words[i + 1]) && !SMALL.has(words[i]) && !SMALL.has(words[i + 1]) && one(`${words[i]} ${words[i + 1]}`), called = (w: string) => names.has(plain(w)) || (/s$/.test(w) && names.has('s') && names.has(plain(w).slice(0, -1))) || one(w) || words.some((x, i) => x === w && (pair(i) || pair(i - 1)));
  const w = words.map(plain), hour = (i: number) => /^\d{1,2}:\d\d$/.test(w[i]) || isHour(w, i) || /^\d{1,2}[ap]m$/.test(w[i]) || (/^\d{1,2}$/.test(w[i]) && /^(?:at|by|around)$/.test(w[i - 1] ?? '')), beside = (x: string) => /^(?:am|pm|oclock|baje|gantala\w*|gantaki|manikku|mani)$/.test(x), clock = words.map((x, i) => !called(x) && (hour(i) || beside(w[i])));
  if (!words.every((x, i) => clock[i] || saysMedicine(x) || SMALL.has(x) || called(x) || partOf(x))) return undefined;
  const part = partSaid(raw.replace(/(\d) ?[ap]\.?m\b\.?/giu, '$1')), made = (what: string, at?: string): SaidTaken => ({ what, ...(at ? { at } : {}), said: `took my ${what}${saysMedicine(what) ? '' : ' tablet'}${at ? ` at ${at}` : ''}${part ? ` in the ${part}` : ''}` }), what = named.length === 1 ? named[0].name : 'tablet';
  const own = [...new Map(medicines.filter((m) => !m.over && m.doses?.length).map((m) => [plain(m.name), m])).values()], both = BOTH.test(flat) || named.length > 1, two = named.length ? named : own;
  // Two are named, or "both" is said and there are two: each one is marked. "Both", and there are three: nobody can tell.
  if (both) return two.length === 2 && !clock.some(Boolean) ? two.map((m) => made(m.name)) : undefined;
  if (!clock.some(Boolean)) return [made(what)];
  // The hours that it can have been: "at 9" at twenty past nine is this morning's. With none, or with two, nothing is read.
  const all = hoursIn(w.filter((x, i) => clock[i] || partOf(x) || x === 'at').join(' '), part), past = all.length === 1 ? all[0].filter((x) => x <= now) : []; return past.length === 1 ? [made(what, past[0])] : undefined;
}
