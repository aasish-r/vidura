// Whose medicine it is. "Papa has his BP tablet at 8", "give Papa his BP tablet", "Papa took his BP tablet", "Papa ne BP ki goli kha li": each becomes "Papa's BP tablet ..." before any rule for medicines looks at it.
// Two people with one medicine have two: two rings, two records, and what one of them took says nothing about the other (024, row 1).
import { fold } from '@vidura/core';
import { KIN, marked, ownerOf } from './alike.ts';
import { plain } from './meals.ts';
import type { Medicine } from './hands.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';

const WHO = `(?:my )?(${KIN}|\\p{Lu}[\\p{L}\\p{M}]+)`, THEIR = '(?:(?:his|her|their|the|a|an) )?', START = '^((?:please )?(?:remind me to |remind me that |yaad dilana )?)';
const re = (s: string) => new RegExp(s, 'u');
const TOOK = [re(`${START}(?:i )?gave ${WHO} ${THEIR}(.+)$`), re(`${START}${WHO} (?:has (?:already )?(?:taken|had)|(?:already )?took|(?:just )?had) ${THEIR}(.+)$`), re(`^()${WHO} ne (.+?) (?:kha|le) (?:li|liya)(?: hai)?$`)];
const HAS = [re(`${START}give ${WHO} ${THEIR}(.+)$`), re(`${START}${WHO} (?:has to take|needs to take|should take|must take|takes|has|needs|gets) ${THEIR}(.+)$`), re(`^()${WHO} ko (.+?) (?:deni|dena|leni|lena|khilani|khilana)(?: hai)?$`)];
/** Whoever is on record, by their first name: the people, and whose medicines are there. */
export const firstNames = (me: { people?: { name: string }[]; medicines?: { name: string }[] }): string[] => [...new Set([...(me.people ?? []).map((p) => p.name.split(' ')[0]), ...(me.medicines ?? []).map((m) => whoseIs(m.name) ?? '')])].filter((x) => x.length > 2);
/** The sentence with the apostrophe that was left out, and "kiran ki" as "Kiran's" where Kiran is on record. */
export const apostrophes = (raw: string, names: string[] = []): string => names.reduce((s, n) => s.replace(/(?<![\p{L}\p{M}])(\p{L}[\p{L}\p{M}]*) (?:k[aei]|की|का|के)(?=\s)/giu, (all, w: string, at: number) => (fold(w) === fold(n) && ownerOf(all) === undefined && ((rest) => saysMedicine(rest) || namesOne(rest))(s.slice(at + all.length)) ? `${n}'s` : all)), marked(raw, names));
const NAME = "([\\p{L}][\\p{L}\\p{M}'-]*(?: [A-Z\\d][\\p{L}\\d]*)?(?: (?:tablet|pill|capsule))?)", FOR = '(?: is for|(?<=^[Gg]ive .*) to| for) (?:my )?(\\p{L}[\\p{L}\\p{M}]*)', FOR_ONE = re(`^(?:[Tt]ake |[Gg]ive )?${NAME}${FOR},? (?:both )?((?:at |every |daily|\\d).+)$`);
/** Somebody on record, or a word for a relative. "For BP" is nobody. */
const isOne = (w: string, names: string[]): boolean => names.some((n) => fold(n) === fold(w)) || new RegExp(`^(?:${KIN})$`, 'iu').test(w);
/** The sentence with the owner in front of the medicine, or as it was. */
export function owned(raw: string, names: string[] = []): string {
  const said = apostrophes(raw, names);
  const s = said.trim().replace(/[.!]+$/, ''), as = (list: RegExp[], verb: string): string | undefined => { for (const x of list) { const m = x.exec(s.replace(/^(?:Give|Gave|Remind|Please|Yaad|I)(?= )/, (w) => w.toLowerCase())); if (m && !namesOne(m[2]) && !saysMedicine(m[2]) && (saysMedicine(m[3]) || namesOne(m[3])) && ownerOf(m[3]) === undefined && !/^(?:I|You|We|He|She|They|It|Who|Doctor|Every|Each|Nobody|Everybody)$/.test(m[2])) return `${m[1]}${verb}${m[2][0].toUpperCase()}${m[2].slice(1)}'s ${m[3]}`; } return undefined; };
  // A row of spaces is begun at its first one only: tried from each of them, a page of nothing else took a third of a second.
  // "Zorvex at 9 pm every day, the tablet is for Amma": whose it is comes last, and stands in front from here on (#164).
  const last = /^(.+?)[,;.]?(?<!\s)\s+(?:and |aur )?(?:(?:the|this|that) (?:tablet|pill|capsule|medicine|syrup)|it|this one)(?: is|['’]s) for (?:my |our )?(\p{L}[\p{L}\p{M}]*)$/iu.exec(s), of = last && isOne(last[2], names) ? last[2] : undefined;
  if (last && of && !/^(?:me|myself)$/i.test(of) && ownerOf(last[1]) === undefined && (saysMedicine(s) || namesOne(last[1]))) return `${of[0].toUpperCase()}${of.slice(1)}'s ${last[1].replace(/^(?:please |remind me to |to )*(?:take |give )?/i, '')}`;
  // "Telma for Amma at 8", "Telma for Amma, both at 8 am every day" (its part of a sentence about two): the owner stands in front.
  const whom = (w: string): string | undefined => (/^(?:me|myself)$/i.test(w) ? '' : isOne(w, names) ? `${w[0].toUpperCase()}${w.slice(1)}'s ` : undefined), drug = (x: string) => namesOne(x) || saysMedicine(x);
  const one = FOR_ONE.exec(s), who = one && whom(one[2]); if (one && who && drug(one[1]) && ownerOf(one[1]) === undefined) return `${who}${one[1]} ${one[3]}`;
  return as(TOOK, 'took ') ?? as(HAS, '') ?? said;
}
const unownedOf = (x: string): string => x.replace(/^\p{L}+['’]s /u, '').replace(/ (?:tablet|pill|capsule)$/i, '');
const GAVE = String.raw`(?:(?:my|the) )?(?:doctor|doc|dr\.?(?: \p{L}+)?|he|she|they) (?:has |have |now )*(?:gave|given|gives?|prescribed|put|wants|started) (?:me )?(?:on |onto |to )?(?:take )?`, TABLET = String.raw`(\p{L}[\p{L}\p{M}'-]*(?: \p{L}[\p{L}\p{M}'-]*)??(?: \d{1,4}(?: ?mg)?)?)`, INTO = String.raw`(\p{L}.*)`;
const PUT_FOR = [`^(?:please )?(?:switch|change|move|shift)(?: me| over| \\p{Lu}\\p{L}+)? from ${TABLET} to ${INTO}$`, `^(?:please )?replace ${TABLET} (?:with|by) ${INTO}$`, `^${TABLET} (?:was|is|has been|got) replaced (?:with|by) ${INTO}$`, `^(?:instead|in place) of ${TABLET},? (?:${GAVE}|take )?${INTO}$`, `^${TABLET} (?:did not|didn['’]?t|does not|doesn['’]?t|is not|isn['’]?t|was not|wasn['’]?t) (?:help|work|suit|agree)\\p{L}*(?: with| for)?(?: me)?[,;.]? (?:so |and )?${GAVE}${INTO}$`, `^(?:(?:my|the) )?(?:doctor|doc|dr\\.?|he|she|they) (?:has |have )?(?:replaced|changed|switched|swapped) ${TABLET} (?:with|to|by|for) ${INTO}$`].map((x) => new RegExp(x, 'iu'));
const PUT_AFTER = new RegExp(`^(?:please )?(?:take |give )?${TABLET},? (instead of|in place of|rather than|not) ${TABLET},? ((?:at|every|daily|\\d).*)$`, 'iu');
/** One tablet in the place of another: "Instead of Telma the doctor gave me Ecosprin at 9 pm", "Telma didn't help, doc gave Ecosprin, 9 pm", "Telma 40 not Telma 80 at 9 am". `said`: what is left to be read, about the new one alone. `old`: the one that goes, where the words say that it was taken. The hour stood behind the one that was refused, and with it the new one was lost (#164). */
export function inPlace(whole: string, medicines: Medicine[] = []): { said: string; old?: string } | undefined {
  const s = whole.trim().replace(/[.!]+$/, ''), drug = (x: string) => namesOne(x) || saysMedicine(x) || namedIn(unownedOf(x), medicines.map((m) => ({ ...m, name: unownedOf(m.name) }))).length > 0; for (const x of PUT_FOR) { const m = x.exec(s); const who = /^(?:please )?(?:switch|change|move|shift)(?:e?d)? (?!Me |Over )(\p{Lu}\p{L}+) from /u.exec(s)?.[1]; if (m && !/^\d/.test(m[2]) && (drug(m[1]) || drug(m[2]) || /(?<!\p{L})(?:doctor|doc|dr)(?!\p{L})/iu.test(s))) return { said: who ? `${who}'s ${m[2]}` : `Take ${m[2]}`, old: who ? `${who}'s ${m[1]}` : m[1] }; }
  const m = PUT_AFTER.exec(s); return m && (/^not$/i.test(m[2]) ? drug(m[1]) && drug(m[3]) : drug(m[1]) || drug(m[3])) && plain(m[1]) !== plain(m[3]) ? { said: `Take ${m[1]} ${m[4]}`, ...(!/^not$/i.test(m[2]) ? { old: m[3] } : {}) } : undefined;
}
/** Who stands in the name of a medicine: "Papa" for "Papa's BP tablet". As it was written, to be found among the people. */
export const whoseIs = (name: string): string | undefined => (ownerOf(name) === undefined ? undefined : /^(?:my )?(\p{L}[\p{L}\p{M}]*)(?:['’]s| k[aie])(?!\p{L})/iu.exec(name)?.[1]);
/** What a reader calls the medicine, with its owner when the sentence has one right before it: a model says "BP tablet" and puts Papa somewhere else. `said`: as `owned` gave it. */
export function withOwner(what: string, said: string): string {
  const w = owned(what); if (!w || ownerOf(w) !== undefined || !(saysMedicine(w) || namesOne(w))) return w === what ? what : w;
  const m = new RegExp(`(?<!\\p{L})(\\p{L}[\\p{L}\\p{M}]*)(?:['’]s| k[aie]| (?:की|का|के|ने|को)) ${w.replace(/^(?:the|my|his|her|their) /i, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'iu').exec(said); return m && ownerOf(`${m[1]}'s tablet`) !== undefined && ownerOf(m[0]) !== undefined ? m[0][0].toUpperCase() + m[0].slice(1).replace(/ (?:ने|को) /u, ' की ') : w;   // "पापा ने Metformin ले ली"
}
/** The same where something stands between the two: "Papa's morning BP tablet". For a sentence with one medicine, and not where it says "my" as well: then nobody can tell. */
export function ofOwner(name: string, said: string): string {
  const who = ownerOf(said); if (who === undefined || ownerOf(name) !== undefined || /(?<!\p{L})(?:my|mine|meri|mera|apni|apna|मेरी|मेरा|naa|నా|en|என்|mi|minha|meu|meine?)(?!\p{L}|\p{M})/iu.test(said)) return name;
  const word = (said.match(/\p{L}[\p{L}\p{M}]*/gu) ?? []).find((w) => ownerOf(`${w}'s tablet`) === who); return word ? `${word[0].toUpperCase()}${word.slice(1)}'s ${name}` : name;
}
const plainly = (s: string): string => s.normalize('NFKD').replace(/(?<=\p{Script=Latin})\p{M}+/gu, '').toLowerCase().trim();
/** "Walked 5 km with Tara", "Tara and I walked", "I met Tara": somebody was there, and what is told is their own. "I saw Tara come home" is about Tara. */
export function alongside(who: string, said: string): boolean {
  const n = `(?<!\\p{L})${plainly(who).replace(/[^\p{L}\p{M}\p{N} ]/gu, '.')}`, end = "(?![\\p{L}\\p{M}'’])";
  return new RegExp(`(?:with|con|com|avec|mit|i and|me and|(?:i|we)(?: have| had|['’]ve)? (?:met|called|rang|phoned|texted|visited|helped|thanked|told)) (?:my )?${n}${end}|${n}(?: (?:and|aur|y|e|et|und) (?:i|me|main|yo|eu|moi|ich|io)${end}| ke saa?th| se mil[aei]| के साथ| ?తో)`, 'u').test(plainly(said));
}
const DID = 'weighed|weighs|slept|sleeps|walked|walks|ran|jogged|cycled|swam|soya|soyi|chala|chali|dauda|daudi', FIGURE = 'weight|sleep|steps|bp|sugar|pulse|height|waist|wazan|neend';
const NOBODY = /^(?:i|we|it|just|also|only|today|tonight|yesterday|now|then|finally|again|still|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:last )?(?:night|week|month|year)|(?:this )?(?:morning|afternoon|evening)|doctor|scale|scales|weight|my|mera|meri|mere|apna|apni|aaj|kal|abhi|maine|main)$/;
/** Of whom a figure of a body is told, when the reader names nobody: who stands before the verb, or whose it is. "Tara weighed 71 kg", "my son slept 9 hours", "Bruno's weight is 21 kg". Somebody on record, a word for a relative, or a name with its capital. Nobody where the person speaks of themselves in the same clause. */
export function told(said: string, people: string[], amount = ''): string | undefined {
  const all = said.split(/[;!?।\n]+|,(?!\d)|\.(?!\d)|(?<=\d.*) (?:and|aur) (?=.*\d)/), n = /\d+/.exec(amount)?.[0], own = n ? all.filter((x) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(x)) : [];   // two figures in one breath may be of two people: each looks at its own clause
  for (const part of own.length ? own : all) {
    if (/(?<!\p{L})(?:I|i|we|maine|main|hum|my own|my (?:weight|sleep|steps|bp|sugar)|mer[ai] (?:wazan|neend)|मैं|मैंने|मेरा|मेरी)(?!\p{L})/u.test(part)) { const m = /(?<!\p{L})(?:weighed|measured) (?:my |our )?(\p{L}[\p{L}\p{M}]*)(?!\p{L})/u.exec(part), w = m?.[1]; if (w && (people.some((p) => plainly(p).split(' ')[0] === plainly(w)) || new RegExp(`^(?:${KIN})$`, 'iu').test(w))) return w; continue; }
    const m = new RegExp(`(?:^|\\s)((?:my |our |the )?)(\\p{L}[\\p{L}\\p{M}]*)(?:(['’]s| k[aei]) (?:\\p{L}+ )?(?:${FIGURE})| (?:(?:has|had|just|only|today|also|now) )*(?:${DID})| ne |( )(?:${FIGURE}))(?!\\p{L}{2})`, 'iu').exec(`${part} `), w = m?.[2]; if (!w || NOBODY.test(plainly(w))) continue;
    // "Current weight 72" and "Deep sleep 2 hours" name nobody. Before a bare word for a figure it has to be somebody they know.
    if (people.some((p) => plainly(p).split(' ')[0] === plainly(w)) || new RegExp(`^(?:${KIN})$`, 'iu').test(w) || (!m![4] && (m![1] || /^\p{Lu}/u.test(w)))) return w;
  }
  return undefined;
}
/** A figure of a body, by the reader's word for it or by its unit. */
const BODY = /(?<!\p{L})(?:weigh\w*|weight|wazan|vazan|va[jz]an|baruvu|peso|poids|gewicht|sleep|slept|neend|nidra|steps|bp|blood pressure|sugar|pulse|heart rate|height|waist|temperature)(?!\p{L})/u, UNIT = /\d\s?(?:kgs?|kilos?|kilogram\w*|kilolu|lbs?|pounds?|steps|kadam|cm|bpm)(?!\p{L})/u;
const RELATIVE = `${KIN.replace('|mere|', '|(?<=(?:ma|sa|ta|notre) )mere|')}|son|baby|babies|kids?|child|children|boy|girl|twins?|toddler|newborn|partner|uncle|aunt(?:ie|y)?|niece|nephew|cousin|grand(?:son|daughter|mother|father|child)|dog|puppy|cat|bet[aei]|bachch?[aei]|bachi|pati|patni|bhai|behe?n|koduku|kuturu|bharta|bharya|papa|papaa|hij[oa]|bebe|marido|mujer|esposa|herman[oa]|niet[oa]|sohn|tochter|kind|mann|frau|bruder|schwester|enkel(?:in)?|fils|fille|mari|femme|frere|soeur|enfant|petit-fils`;
const MINE = '(?:my|our|mer[aei]|hamar[aei]|apn[aei]|naa?|mi|mis|nuestr[oa]|mein(?:e[mnrs]?)?|unser(?:e[mnrs]?)?|mon|ma|mes|notre)', ME = new RegExp(`(?<!\\p{L})(?:i|we|me|myself|${MINE}|main|maine|mainne|hum|mujhe|nenu|yo|ich|wir|je|j)(?!\\p{L})`, 'u');
/** What is done to somebody before a figure of theirs is told. */
const LOOKED = /(?<!\p{L})(?:weigh\w*|measur\w*|check\w*|took|brought|doctor|clinic|hospital|vet|p(?:a)?ediatrician|tol\w*|wazan|vajan|pese|pesamos|gewogen|arzt|medico|medecin|dr)(?!\p{L})/u, SHE = /^(?:and |now |today )?(she|he|her|his|uska|uski|unka|unki|iska|iski|ella|sie|er|elle|il|aame|atanu|ayana)(?!\p{L})/u;
/** The same where no verb was foreseen: "Tara is 71 kg now", "weight of my son 21 kg", "Tara wiegt 71 kg", "weighed Tara, 21 kg". Somebody on record or a relative stands in the clause and nobody says "I" or "my", so it is not the person's own. */
export function another(said: string, people: string[], what = '', amount = ''): string | undefined {
  if (!BODY.test(plain(what)) && !(/^(?:\d.*)?$/.test(plain(what)) && UNIT.test(plain(amount)))) return undefined;
  const all = plain(said).split(/[;!?|।()\n]+|,(?!\d)|\.(?!\d)|(?<=\d.*) (?:and|aur|und|et|y) (?=.*\d)/).map((x) => x.trim()).filter(Boolean), n = /\d+/.exec(amount)?.[0], own = n ? all.findIndex((x) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(x)) : all.length - 1; if (own < 0) return undefined;
  const names = people.map((x) => plain(x).split(' ')[0]).filter((x) => x.length > 1).map((x) => x.replace(/[^\p{L}\p{M}\p{N}]/gu, '.')), who = new RegExp(`(?<!\\p{L})(${[...names, RELATIVE].join('|')})(?:'s|s'|s)?(?!\\p{L})`, 'u');
  // A figure alone, "weighed Tara, 21 kg", belongs to the clause before it.
  for (const s of [all[own], .../^(?:(?:now|today|is|it is|about|at|only|just|abhi|aaj) )*\d[\d.,]*\s?\p{L}*(?: (?:now|today|only|already))?$/u.test(all[own]) && own ? [all[own - 1]] : []]) {
    const w = who.exec(s)?.[1]; if (!w) { const she = SHE.exec(s)?.[1]; if (she && !ME.test(s)) return she; continue; }
    if (s !== all[own] && !LOOKED.test(s) && !new RegExp(`^(?:(?:${MINE}|the) )?${w}$`, 'u').test(s)) continue;
    // "My son" is no "my" of the person's own, and neither is what they did to weigh somebody.
    const rest = s.replace(new RegExp(`(?<!\\p{L})${MINE} (?=(?:\\p{L}+ )?(?:${[...names, RELATIVE].join('|')})(?!\\p{L}))`, 'gu'), '').replace(/^(?:i|we|ich habe|j'ai|maine|mainne) (?=(?:have |just )?(?:weighed|measured|took|brought)|.*(?:gewogen|pese|tola))/u, '');
    if (ME.test(rest.replace(w, '')) || alongside(w, s) || /^(?:walked|ran|jogged|cycled|swam|slept|woke|did|went|weight|sleep|steps|bp|sugar|(?:me )?pes[oe]|weighed (?:in )?(?:at )?\d+)(?!\p{L})(?! (?:of|for|de|del|von|a) )/u.test(rest) || new RegExp(`(?<!\\p{L})(?:with|at|on|from|than|like|after|before|because of|thanks to|near|bei|chez|como|wie|comme|que|als|se) (?:the |my |our )?${w}`, 'u').test(s)) continue;
    return people.find((x) => plain(x).split(' ')[0] === w) ?? w;
  }
  return undefined;
}
/** "Gave Tara the keys", "Tara returned my book": it went between the two of them. One clause and nothing else, without an hour and without "log it", or a movement could stand behind it. */
export function between(who: string, said: string): boolean {
  const s = plainly(said).replace(/[.!\s]+$/, ''), n = plainly(who).replace(/[^\p{L}\p{M}\p{N} ]/gu, '.'), verb = '(?:gave|sent|returned|handed|lent|brought)';
  return !/[,;:.?\d]| (?:and|then|when|while|at|till|until|after|before|from|with|log|note|track|keep|every|each|always|again) /.test(`${s} `) && new RegExp(`^(?:(?:i )?${verb} ${n} |${n} ${verb} (?:me|us|my|our|back) )`, 'u').test(`${s} `);
}
/** The person who speaks, by a word or by their own name. */
export const oneself = (who: string, me = ''): boolean => /^(?:i|me|my|mine|myself|self|user|main|mera|meri|yo|eu|moi|ich|io|मैं|నేను)$/.test(plainly(who)) || (!!me && [plainly(me), plainly(me).split(' ')[0]].includes(plainly(who)));
/** A figure or a movement of somebody else carries their name, so that nobody reads it as the person's own. "She" names nobody. */
export const titled = (what: string, who: string): string => (plainly(what).includes(plainly(who).split(' ')[0]) || /^(?:s?he|her|hi[ms]|they|them|us(?:ne|k[ia])|unk[ia]|isk[ia]|woh?|ella|sie|er|elle|il|aame|atanu|ayana)$/.test(plainly(who)) ? what : `${who} ${what}`.trim());
