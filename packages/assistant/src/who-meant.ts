// Which medicine is meant, settled once and before every act on one: stopped, left out, moved, put right, begun again or marked (the LEAD's rule of 23 December).
// A name that the person did not say is never a reason to act, whoever wrote it. So this place looks at the words that were said, at the names on record, whose they are and what is due. It is never told what a reader wrote, only which medicine is about to be touched.
// A new way to act on a medicine cannot go past it: `commit` asks it about every deed, and only a thing that is set anew is left to the question about the other hour. No native speaker has read these words.
import { fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import { KIN, likeness } from './alike.ts';
import { bare } from './daywords.ts';
import { whoseIn } from './dose-asked.ts';
import type { Asks, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { namedIn, saysMedicine } from './medicine.ts';
import { usual } from './said-open.ts';
import { countOf, TOOK, whoTook } from './taken.ts';
import { plain } from './meals.ts';
import { hoursIn, MINE, myOwn, otherName, partSaid } from './which.ts';

const words = (s: string): string[] => s.normalize('NFC').replace(/['’]s(?!\p{L})/gu, '').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], far = (w: string): boolean => /[^\p{Script=Latin}\p{M}\p{N}]/u.test(w);
const IT = /(?<!\p{L})(?:it|that|this|ise|isko|use|usko|lo|la|le|es|ihn|sie|इसे|उसे)(?!\p{L}|\p{M})/iu;
const BOTH = /(?<!\p{L})(?:both|all|dono|donon|sab|saari|rendu|irandu|ambas|ambos|todas|todos|toutes|tous|deux|beide|alle|entramb[ei]|tutt[ei])(?!\p{L}|\p{M})/iu;
/** "Skip the tablet" is a wish, also where a reader writes it down as left out: it can be the one that is still to come. */
const WISH = /(?<!\p{L})(?:skip|skipping|leave (?:it )?out|leave (?:the |my )?\S+ out|skip kar\w*|chh?od (?:do|dena|dunga|dungi)|chh?odo|छोड़ (?:दो|देना)|छोड़ो)(?!\p{L}|\p{M})/iu;

// #86, rows 4 to 7. In doubt it is asked: a tap costs less than the wrong tablet.
const whole = (any: string, flags = 'iu'): RegExp => new RegExp(`(?<!\\p{L})(?:${any})(?!\\p{L}|\\p{M})`, flags);
/** Somebody else is in the words: "he" (and not Spanish "he tomado", nor a "hai" that is spelled so), and a parent by a word that `whoseIn` does not know. "Il", "er" and "sie" count only beside what somebody does: "il Metformin" is no person, and "ich nehme sie" is the tablet. */
const OTHER = whole("s?he(?= \\p{L})(?! \\p{L}+(?:[ai]do|cho|sto)(?!\\p{L}))|his|hers?|him|[ui]sne|unhone|unhe\\w*|unk[ioa]|él|ella|el[ea]|lui|lei|(?:il|elle|er|sie) (?:a|n['’]a|hat)|hat (?:er|sie)|[pm]ap[áài]|mam[áài]|mamma|maman|vati|mutti|babbo|they took|(?:meine|ma|mi|minha|mia) (?:frau|femme|espos[ao]|mujer|mulher|moglie)|(?:mein|mon|mi|meu|mio) (?:mann|mari|marido|marito)|the patient|उसने|उन्होंने|उनक[ीा]|मम्मी");
/** Whoever says it took it: then it is one's own, also when Papa is spoken to. "I gave Papa his" is not that. */
const I_TOOK = whole("I(?:['’]ve| have| just| already| did not| didn['’]?t)* (?:took|taken?|had|skipped|missed)|(?:maine|मैंने)(?!.* (?:d[ie]|diya|khila\\w*|दी|दिया|खिला\\p{M}*)(?!\\p{L}|\\p{M}))|ich habe(?!.*gegeben)|j['’]ai pris|tomé|tomei|ho preso");
/** What stands right before a name that is not meant, and right behind it. */
const LESS = /(?<!\p{L})(?:not|nicht|non|pas|except|instead of|than|statt|sauf|au lieu d[eu]|en vez de|excepto|außer)(?: (?:the|my|l[ea]|el|die|de|il))? $/iu, LESS_BEHIND = /^ (?:(?:nahin?|नहीं)\s*(?:$|[,.;])|(?:\d+ ?(?:mg|mcg)? )?(?:(?:tablet|goli|dawa|dawai) )?(?:ki|ke|की|के) (?:jagah|badle|bajaye?|जगह|बदले|बजाय)(?!\p{L}|\p{M}))/iu;
/** "Took Thyronorm, Metformin tonight": no verb stands in its own part, and the time is still to come or may be. */
const AHEAD = /^ (?:in (?:an?|half an|a few|\d+) |after (?!lunch|breakfast)\p{L}|with dinner|before bed|at bedtime|tonight|at night|raat ko|(?:ek|\d+) ghant\S+ (?:me|mein|baad)|khane ke baad|रात को|खाने के बाद|esta noche|en una hora|después de|esta noite|em uma hora|depois d|ce soir|dans une heure|après |heute abend|in einer stunde|nach dem|stasera|tra un['’]ora|dopo )/iu;
/** No tablet that is on record: one for a headache. And no mark at all: stopped, bought, lost. */
const ILL = whole('(?:for|gegen|contre|pour|para|contra|per) (?:\\S+ )?(?:headache|migraine|pain|fever|cold|cough|kopf\\p{L}*|\\p{L}*schmerz\\p{L}*|fieber|dolor|fiebre|dor|febre|douleur|fièvre|tête|testa|febbre)|sir ?dard|bukhar|सिर ?दर्द|बुखार');
const NO_MARK = whole('arr[êe]te\\w*|stop|quit|smett\\w*|(?:threw|lost|bought) (?:my|the|an?)'), TAKEN = whole('took|taken|had|pris|genommen|preso');

/** "A vitamin" is not Vitamin A: a letter that is also a little word counts only right behind a word of the name. */
const without = (name: string, said: string[]): string[] => said.filter((x, i) => !/^[aeioy]$/iu.test(x) || (i > 0 && words(name).some((n) => fold(n) === fold(said[i - 1]))));
/** The words of a name that stand in the sentence, and whose it is. "Tablet" is every tablet's, and a number or a letter alone is nobody's: it only tells two apart that share a word. */
function saidOf(name: string, all: string[], who: string | undefined): Set<string> {
  const said = without(name, all), his = whoseIn(name), own = words(name).filter((w) => !saysMedicine(w) && fold(w) !== his), small = (w: string): boolean => /^(?:\p{L}|\d+)$/u.test(w), hit = own.filter((w) => said.some((x) => bare(x) === bare(w) || fold(x) === fold(w) || ((far(x) || far(w)) && likeness(x, w) === 'same')));
  return new Set([...(hit.some((w) => !small(w)) || own.every(small) ? hit.map(fold) : []), ...(his !== undefined && his === who ? [`@${his}`] : [])]);
}
const within = (a: Set<string>, b: Set<string>): boolean => [...a].every((x) => b.has(x)), distinct = (all: Medicine[]): Medicine[] => [...new Map(all.map((m) => [fold(m.name), m])).values()];

/** Every medicine that the words name. `sure`: each by words that no other one has as well. "Vitamin" is said for both vitamins, "Vitamin D" for one, and "Metformin" for the one that is called so and not for Metformin SR. Without an owner in the words it is one's own, where one's own carries them too. */
export function meantIn(said: string, all: Medicine[]): { of: Medicine[]; sure: boolean } {
  const plain = usual(said, all).replace(/(?<!\p{L})(\p{L})\.(\p{L})(?!\p{L})\.?/gu, '$1$2'), w = words(plain), who = whoseIn(said), hits = distinct(all).map((m) => ({ m, own: saidOf(m.name, w, who), his: whoseIn(m.name) !== undefined, whole: words(m.name).every((x) => saysMedicine(x) || without(m.name, w).some((y) => fold(x) === fold(y))) })).filter((x) => x.own.size);
  const mine = hits.filter((x) => who !== undefined || !x.his || !hits.some((y) => !y.his && within(x.own, y.own))), best = mine.filter((x) => !mine.some((y) => within(x.own, y.own) && (y.own.size > x.own.size || (y.whole && !x.whole)))), tied = best.filter((x) => best.some((y) => y !== x && within(x.own, y.own)));
  if (best.length) return { of: (tied.length ? tied : best).map((x) => x.m), sure: !tied.length };
  const by = distinct(namedIn(plain, all)); return { of: by, sure: by.length === 1 };
}

/** The medicine on record that a deed touches. One that is set anew is not touched: an hour beside the ones it has is asked (other-hour.ts). */
const touched = (d: Deed, all: Medicine[]): Medicine | undefined => ((d.do === 'task' || d.do === 'event') && !d.resumes ? undefined : all.find((m) => m.id === (d.replaces ?? d.id) || (!!d.dose && fold(m.name) === fold(d.dose))));
const inPart = (at: string, part: string): boolean => { const n = +at.slice(-5, -3); return part === 'morning' ? n >= 4 && n < 12 : part === 'afternoon' ? n >= 11 && n < 18 : n >= 16 || n < 4; };

/** Where a name begins and ends in the sentence, by the first of its own words that was said. */
function placeOf(m: Medicine, said: string): [number, number] | undefined {
  const own = words(m.name).filter((w) => !saysMedicine(w) && w.length > 1).map(bare); for (const x of said.matchAll(/[\p{L}\p{M}\p{N}]+/gu)) if (own.includes(bare(x[0])) || (far(x[0]) && own.some((w) => likeness(x[0], w) === 'same'))) return [x.index, x.index + x[0].length]; return undefined;
}
/** Do the words speak against this medicine: somebody else's, one that is not meant, one that is not on record, or nothing that was taken? */
function doubted(d: Deed, m: Medicine, said: string, all: Medicine[]): boolean {
  const his = whoseIn(m.name), who = whoseIn(said), mine = MINE.test(said.replace(whole(`\\S+ (?:${KIN}|frau|femme|espos[ao]|mujer|mulher|moglie|mann|mari|marido|marito)`, 'giu'), ' ')), marks = d.do === 'log' || d.do === 'done', w = words(said), taker = marks ? whoTook(said, words(m.name)) : undefined;
  // "My friend took his Metformin": "my" is the friend's, and the tablet is not one's own (row 15).
  if (his === undefined ? taker === 'other' : taker === 'me') return true;
  if (his === undefined ? !mine && OTHER.test(marks ? said : said.replace(/(?<!\p{L})s?he(?!\p{L})/giu, ' ')) && !/^\p{L}+, .*tom(?:é|ei)(?!\p{L})/iu.test(said) : mine || (marks && I_TOOK.test(said)) || (who !== undefined && who !== his && !w.some((x) => fold(x) === his))) return true;
  const at = placeOf(m, said), drops = d.do === 'drop' || !!d.left; if (at && ((LESS.test(said.slice(0, at[0])) && (!drops || all.some((x) => fold(x.name) !== fold(m.name) && placeOf(x, said)))) || (!drops && LESS_BEHIND.test(said.slice(at[1]))))) return true;
  if (at && marks && !d.left && AHEAD.test(said.slice(at[1])) && !TOOK.test(plain(said.slice(at[0]).split(/[,;.]/)[0])) && all.some((x) => fold(x.name) !== fold(m.name) && placeOf(x, said)) && !TOOK.test(plain(said.slice(0, at[0]).split(/[,;.]/).at(-1)!.split(/(?<!\p{L})(?:and|aur|y|e|et|und)(?!\p{L})/iu).at(-1)!))) return true;
  return marks && !d.left && ((NO_MARK.test(said) && !TAKEN.test(said)) || (!at && ILL.test(said)));
}
/** "I took a sugar tablet", "I took 2 tablets": which one of ours it was, nobody said. */
const vague = (d: Deed, m: Medicine, said: string, all: Medicine[]): boolean => (d.do === 'log' || d.do === 'done') && !d.left && !placeOf(m, said) && (otherName(usual(said, all).replace(/o['’ ]?clock/giu, ' ')) || (countOf(said)?.n ?? 0) > 1);
/** The deeds whose medicine the person named or can only have meant, and "Which one?" for the first of the others. The rest waits for no answer. */
export function whoMeant(deeds: Deed[], said: string, h: Hands, v: Voice): { deeds: Deed[] } | { question: Asks; rest: Deed[] } {
  const all = (h.me.medicines ?? []).filter((m) => !m.over), names = distinct(all); if (names.length < 2 && !names.some((m) => whoseIn(m.name)) && !deeds.some((d) => ((m) => m && !d.picked && (doubted(d, m, said, all) || vague(d, m, said, all)))(touched(d, all)))) return { deeds };   // one's own only one is meant. The only one can be Papa's, and "my" is not his (037)
  const { of, sure } = meantIn(said, all), is = (a: Medicine, b: Medicine): boolean => fold(a.name) === fold(b.name) || a.id === b.id, my = myOwn(said), near = h.me.here ?? h.me.last;
  const at = hoursIn(said).flat(), part = partSaid(said) ?? (/(?<!\p{L})(?:tonight|raat)(?!\p{L})/iu.test(said) ? 'night' : undefined), then = (x: string, moves = false): boolean => (at.length && !moves ? at.includes(x.slice(-5)) : !part || inPart(x, part));
  const marked = (d: Deed): boolean => (d.do === 'log' || d.do === 'done') && !(d.left && WISH.test(said)), own = (m: Medicine): boolean => whoseIn(m.name) === undefined, some = (m: Medicine): Medicine[] => all.filter((x) => is(x, m));
  const open = (d: Deed): Medicine[] => {
    if (of.length) return of; const today = !d.when.day || d.when.day === h.me.today;
    // Marked is what is due, and only when nothing else is. "My" is never Papa's.
    if (marked(d)) { if (!today) return names; const due = names.filter((m) => (!my || own(m)) && some(m).some((x) => x.doses?.some((y) => !y.took && y.at <= h.me.now && then(y.at)))); return due.length ? due : names; }
    const fit = names.filter((m) => (!my || own(m)) && some(m).some((x) => x.at && then(x.at, d.do === 'move' || d.do === 'correct'))); return fit.length ? fit : names;
  };
  const clear = (d: Deed): boolean => {
    const m = touched(d, all); if (!m || d.picked) return true; if (doubted(d, m, said, all)) return false; if (of.length) return sure && of.some((x) => is(x, m));
    // "It" is what stands on the screen, or what was spoken of just now ("No, at nine"), and no tablet that somebody else wrote.
    const marks = marked(d); if (near && is({ id: near.id.split('@')[0], name: near.name }, m) && !saysMedicine(said) && (h.me.here || d.do === 'correct' || (!marks && IT.test(said)))) return true;
    const list = open(d); if (BOTH.test(said) && list.every((x) => deeds.some((y) => y.do === d.do && ((z) => z && is(z, x))(touched(y, all))))) return true;
    if (vague(d, m, said, all)) return false;
    return list.length === 1 && is(list[0], m) && (own(m) || (!marks && !my));
  };
  const d = deeds.find((x) => !clear(x)); if (!d) return { deeds };
  const { turn: _, turns: __, replaces: ___, rests: ____, stays: _____, clause: ______, ...bareDeed } = d, list = open(d);
  // One's own only one, and one dose of it is due: by its hour, with a yes and a no. "Which one?" over a single name sounds as if the friend's tablet were asked about.
  const only = marked(d) && !d.left && names.length === 1 && own(names[0]) ? names[0] : undefined, due = only && (!d.when.day || d.when.day === h.me.today) ? all.flatMap((m) => m.doses ?? []).filter((x) => !x.took && x.at <= h.me.now) : [], quiet = { ...v, address: '' };
  if (only && due.length === 1) return { rest: deeds.filter((x) => clear(x)), question: { text: `${only.name}: ${say('thatOne', { time: h.f.clock(due[0].at) }, quiet)}`, options: [{ key: 'yes', label: say('yesMedicine', {}, v), deeds: [{ ...bareDeed, id: only.id, dose: only.name, what: only.name, turn: { id: due[0].id, at: due[0].at }, picked: true as const }] }, { key: 'no', label: say('noMedicine', {}, v) }] } };
  return { rest: deeds.filter((x) => clear(x)), question: { text: say('whichOne', {}, { ...v, address: '' }), options: [...(list.length > 1 ? list : names).slice(0, 5).map((m, i) => ({ key: `o${i + 1}`, label: m.name, deeds: [{ ...bareDeed, id: m.id, dose: m.name, what: m.name, picked: true as const }] })), { key: 'leave', label: say('leaveIt', {}, v) }] } };
}
