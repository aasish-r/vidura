// "I have taken the BP tablet", "BP ki goli kha li", "మాత్ర వేసుకున్నాను": said after a tablet, and read on the phone alone (#69).
// A dose that is marked by mistake hides one that was missed, so every single word has to be understood: a word for "I took", the name of a medicine on record, a word for medicine, or one of the small words below.
// With any other word ("half", "Amma", "yesterday", "almost", "to", "not", "did", "?") the sentence is not read, and it is shown to whoever asks "Did I take it?". No list of refusals has to be complete for that.
// No native speaker and no clinician has read these words.
import type { Medicine, Unread } from './hands.ts';
import { partOf } from './daywords.ts';
import { plain } from './meals.ts';
import { namedIn, saysMedicine } from './medicine.ts';
import { likeness } from './alike.ts';
import { isHour } from './dose-alone.ts';
import { aboutIt, hoursIn, partSaid } from './which.ts';

/** Only the first person, or nobody named, and only what is over. "Vesukunnava" asks, "vesukovali" is a duty, "vesukundi" is somebody else, "tome" is an order, "li thi" may be any day. Longest first. */
const I_TOOK = [
  // English
  'has been taken', 'have been taken', 'is taken', 'have taken', 'have had', 'have swallowed', 'have done', 'took', 'taken', 'had', 'swallowed', 'popped', 'gulped down', 'gulped', 'eaten', 'is done', 'done',
  // Hindi, in both ways of writing
  ...['li hai', 'liya hai', 'li', 'liya', 'chuka hu', 'chuka hun', 'chuka hoon', 'chuki hu', 'chuki hun', 'chuki hoon', 'chuka', 'chuki'].flatMap((x) => ['kha ', 'khaa ', 'le ', 'nigal ', 'pi ', 'pee '].map((y) => y + x)),
  'khali', 'leli', 'khayi hai', 'khaayi hai', 'khai hai', 'khaya hai', 'khayi', 'khaayi', 'khai', 'khaya', 'li hai', 'liya hai', 'li', 'liya',
  ...['ली है', 'लिया है', 'ली', 'लिया', 'चुका हूँ', 'चुका हूं', 'चुकी हूँ', 'चुकी हूं', 'चुका', 'चुकी'].flatMap((x) => ['खा ', 'ले ', 'निगल ', 'पी '].map((y) => y + x)), 'खायी है', 'खाई है', 'खाया है', 'खायी', 'खाई', 'खाया', 'ली है', 'लिया है', 'ली', 'लिया',
  // Telugu
  ...['ve', 'vee', 'te', 'tee', 'ti'].flatMap((x) => ['sukunnanu', 'sukunnaanu', 'sukunna', 'sukunnaa', 'skunna', 'skunnanu', 'skunnaa', 'skunnaanu', 'suku nnanu', 'sesukunna', 'sesukunnanu'].map((y) => x + y)), 'minganu', 'mingaanu', 'mingesanu', 'mingesaanu', 'minga', 'mingesa',
  'వేసుకున్నాను', 'వేసుకున్నా', 'వేసేసుకున్నాను', 'వేసేసుకున్నా', 'తీసుకున్నాను', 'తీసుకున్నా', 'తీసేసుకున్నాను', 'మింగాను', 'మింగేశాను', 'మింగేసాను',
  // Tamil
  ...['saptten', 'sapten', 'saapten', 'saaptten', 'sappitten', 'saappitten', 'sapitten', 'saapitten', 'saptuten', 'saptuttten', 'saptutten', 'saaptuten', 'saaptutten', 'saptachu', 'sapttachu', 'saaptachu', 'saptaachu', 'poten', 'potten', 'potuten', 'potutten', 'pottuten', 'pottutten', 'potachu', 'pottachu', 'potaachu', 'eduthen', 'eduththen', 'edutten', 'eduthuten', 'eduthutten', 'eduthukitten', 'eduthukiten', 'eduthachu', 'eduthaachu', 'vizhunginen'],
  'சாப்பிட்டேன்', 'சாப்பிட்டுட்டேன்', 'சாப்பிட்டுவிட்டேன்', 'சாப்பிட்டு விட்டேன்', 'சாப்பிட்டாச்சு', 'போட்டேன்', 'போட்டுட்டேன்', 'போட்டுவிட்டேன்', 'போட்டுக்கிட்டேன்', 'போட்டுக்கொண்டேன்', 'போட்டாச்சு', 'எடுத்தேன்', 'எடுத்துட்டேன்', 'எடுத்துக்கிட்டேன்', 'எடுத்துக்கொண்டேன்', 'எடுத்துக் கொண்டேன்', 'எடுத்தாச்சு', 'விழுங்கினேன்',
  // Spanish. Without its accent "tomé" is an order, and with it "tomó" is somebody else
  'me la he tomado', 'me he tomado', 'he tomado', 'la he tomado', 'ya me la tomé', 'me la tomé', 'ya me la tome', 'me la tome', 'me tomé', 'ya me tome', 'me tome', 'ya tome', 'tomé', 'ya la tomé', 'la tomé', 'acabo de tomarme', 'acabo de tomar', 'tomada', 'tomado',
].map((x) => x.normalize('NFC')).sort((a, b) => b.length - a.length);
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

/** The short words for it, and words in other letters, as the longer one that every other rule knows. */
const SHORT: [RegExp, string][] = [[/(?<!\p{L})(?:tab|tabl|tablt|tablat|teblet|med|ma{1,2}th?ra|mandu|mandhu|ma{1,2}th?i?rai)(?!\p{L})/giu, 'tablet'], [/(?<!\p{L})(?:tabs|tablets?lu|mathiraiyum|maathiraiyum)(?!\p{L})/giu, 'tablets'], [/(?<!\p{L})(b\.?p\.?|thyroid|pressure|bipi|बीपी|थायराइड|थायरॉइड) (?:one|wali|wala|vali|vala|वाली|वाला)(?= |$)(?! (?:tablet|tab|goli|dawa|med|pill|गोली|दवा|टैब))/giu, '$1 tablet'], [/(?<!\p{L})(?:தைராய்டு|தைராயிடு|tiroides|tiroide|thairaid|thyriod|thyroyd)(?!\p{L}|\p{M})/giu, 'thyroid']];
/** One illness, and two ways to say it. Only where a medicine on record has the other one in its name. */
const PRESSURE = /(?<!\p{L})(?:blood ?pressure|b\.? p\.?(?=\s)|b\.p\.?|பிபி|(?:presi[oó]n|tensi[oó]n)(?: arterial)?)(?!\p{L}|\p{M})/giu, BP = /(?<!\p{L})(?:b\.?p\.?|b p|பிபி)(?!\p{L}|\p{M})/giu;
export const usual = (raw: string, medicines: Medicine[] = []): string => {
  const s = SHORT.reduce((x, [re, to]) => x.replace(re, to), raw.normalize('NFC')), has = (re: RegExp) => medicines.some((m) => re.test(m.name));
  return (has(/\bbp\b/i) ? s.replace(PRESSURE, 'BP') : has(/\bblood pressure\b/i) ? s.replace(BP, 'blood pressure') : s).replace(/(?<!\p{L})(pastilla|comprimido|tablet) (?:del|de la|de el|de mi|de|para la|para el) (?=BP|thyroid)/giu, '$1 ');
};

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
  for (const v of I_TOOK) while (rest.includes(` ${v} `)) { rest = rest.replace(` ${v} `, ' | '); took++; } if (!took || took > 2) return undefined;
  const words = rest.split(' ').filter((x) => x && x !== '|'),
    // "La" behind the name of a medicine is a kind of it, and before it an article.
    spoken = /(?<!\p{L})tom(?:é|e|ado|ada|ar|arme)(?!\p{L})/u.test(flat) ? raw.replace(/(?<!\p{L})(?:la|el|las|los|mi|mis) (?=\p{L})/giu, '') : raw, named = namedIn(spoken, medicines).filter((m, i, all) => all.findIndex((o) => plain(o.name) === plain(m.name)) === i), noun = words.some(saysMedicine);
  if (!named.length && !noun) return undefined; if (SEVERAL.test(flat) && OVER.test(flat)) return undefined;
  // Another medicine with one more word in its name, or a letter that is different, is another medicine.
  if (named.length === 1 && likeness(spoken, named[0].name) !== 'same') return undefined;
  const names = new Set(named.flatMap((m) => plain(m.name).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])), one = (w: string) => named.some((m) => namedIn(`${w} tablet`, [m]).length > 0);
  // "Blood pressure" names it with two words of which neither does. A word beside one that names it by itself ("half BP") is none of its name.
  const pair = (i: number) => i >= 0 && i + 1 < words.length && !one(words[i]) && !one(words[i + 1]) && !SMALL.has(words[i]) && !SMALL.has(words[i + 1]) && one(`${words[i]} ${words[i + 1]}`), called = (w: string) => names.has(plain(w)) || one(w) || words.some((x, i) => x === w && (pair(i) || pair(i - 1)));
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

/** Longer than this a sentence is cut in the answer: it stands whole in the day. */
const QUOTED = 140;
/** The sentence of today that nobody read and that may speak of this medicine (`of`: its name, or of all that are asked about): one that says it was taken before any other, and then the newest.
 *  Too many is a line too much, and too few may be a second dose, so only one that names another medicine, and one that asks, stays out. */
export function openAbout(open: Unread[], of: string[], medicines: Medicine[]): Unread | undefined {
  const mine = open.flatMap((x): (Unread & { took: boolean })[] => {
    const parts = x.text.split(/(?<=[.!।?])\s+|\n+/).map((t) => t.trim()).filter(Boolean), text = parts.find((t) => {
      if (/[?？]$/.test(t)) return false; const s = usual(t, medicines), named = namedIn(s, medicines); if (named.length) return named.some((m) => of.includes(m.name)); return saysMedicine(s) || aboutIt(s);
    }); if (!text) return []; const s = ` ${usual(text).toLowerCase().replace(/[.,!।…]+(?=\s|$)/g, ' ')} `; return [{ ...x, text: text.length > QUOTED ? `${text.slice(0, QUOTED).replace(/\s+\S*$/, '')}…` : text, took: I_TOOK.some((v) => s.includes(` ${v} `)) }];
  });
  const { took: _, ...it } = [...mine].sort((a, b) => +b.took - +a.took || (a.at < b.at ? 1 : -1))[0] ?? { took: false }; return 'text' in it ? it as Unread : undefined;
}
