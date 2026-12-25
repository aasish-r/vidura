// Whose medicine it is. "Papa has his BP tablet at 8", "give Papa his BP tablet", "Papa took his BP tablet", "Papa ne BP ki goli kha li": each becomes "Papa's BP tablet ..." before any rule for medicines looks at it.
// Two people with one medicine have two: two rings, two records, and what one of them took says nothing about the other (024, row 1).
import { KIN, ownerOf } from './alike.ts';
import { namesOne, saysMedicine } from './medicine.ts';

const WHO = `(?:my )?(${KIN}|\\p{Lu}[\\p{L}\\p{M}]+)`, THEIR = '(?:(?:his|her|their|the|a|an) )?', START = '^((?:please )?(?:remind me to |remind me that |yaad dilana )?)';
const re = (s: string) => new RegExp(s, 'u');
const TOOK = [re(`${START}(?:i )?gave ${WHO} ${THEIR}(.+)$`), re(`${START}${WHO} (?:has (?:already )?(?:taken|had)|(?:already )?took|(?:just )?had) ${THEIR}(.+)$`), re(`^()${WHO} ne (.+?) (?:kha|le) (?:li|liya)(?: hai)?$`)];
const HAS = [re(`${START}give ${WHO} ${THEIR}(.+)$`), re(`${START}${WHO} (?:has to take|needs to take|should take|must take|takes|has|needs|gets) ${THEIR}(.+)$`), re(`^()${WHO} ko (.+?) (?:deni|dena|leni|lena|khilani|khilana)(?: hai)?$`)];
/** The sentence with the owner in front of the medicine, or as it was. */
export function owned(said: string): string {
  const s = said.trim().replace(/[.!]+$/, ''), as = (list: RegExp[], verb: string): string | undefined => { for (const x of list) { const m = x.exec(s.replace(/^(?:Give|Gave|Remind|Please|Yaad|I)(?= )/, (w) => w.toLowerCase())); if (m && !namesOne(m[2]) && !saysMedicine(m[2]) && (saysMedicine(m[3]) || namesOne(m[3])) && ownerOf(m[3]) === undefined && !/^(?:I|You|We|He|She|They|It|Who|Doctor|Every|Each|Nobody|Everybody)$/.test(m[2])) return `${m[1]}${verb}${m[2][0].toUpperCase()}${m[2].slice(1)}'s ${m[3]}`; } return undefined; };
  return as(TOOK, 'took ') ?? as(HAS, '') ?? said;
}
/** Who stands in the name of a medicine: "Papa" for "Papa's BP tablet". As it was written, to be found among the people. */
export const whoseIs = (name: string): string | undefined => (ownerOf(name) === undefined ? undefined : /^(?:my )?(\p{L}[\p{L}\p{M}]*)(?:['’]s| k[aie])(?!\p{L})/iu.exec(name)?.[1]);
/** What a reader calls the medicine, with its owner when the sentence has one right before it: a model says "BP tablet" and puts Papa somewhere else. `said`: as `owned` gave it. */
export function withOwner(what: string, said: string): string {
  const w = owned(what); if (!w || ownerOf(w) !== undefined || !(saysMedicine(w) || namesOne(w))) return w === what ? what : w;
  const m = new RegExp(`(?<!\\p{L})(\\p{L}[\\p{L}\\p{M}]*)(?:['’]s| k[aie]) ${w.replace(/^(?:the|my|his|her|their) /i, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'iu').exec(said); return m && ownerOf(`${m[1]}'s tablet`) !== undefined && ownerOf(m[0]) !== undefined ? m[0][0].toUpperCase() + m[0].slice(1) : w;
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
/** "Gave Tara the keys", "Tara returned my book": it went between the two of them. One clause and nothing else, without an hour and without "log it", or a movement could stand behind it. */
export function between(who: string, said: string): boolean {
  const s = plainly(said).replace(/[.!\s]+$/, ''), n = plainly(who).replace(/[^\p{L}\p{M}\p{N} ]/gu, '.'), verb = '(?:gave|sent|returned|handed|lent|brought)';
  return !/[,;:.?\d]| (?:and|then|when|while|at|till|until|after|before|from|with|log|note|track|keep|every|each|always|again) /.test(`${s} `) && new RegExp(`^(?:(?:i )?${verb} ${n} |${n} ${verb} (?:me|us|my|our|back) )`, 'u').test(`${s} `);
}
/** The person who speaks, by a word or by their own name. */
export const oneself = (who: string, me = ''): boolean => /^(?:i|me|my|mine|myself|self|user|main|mera|meri|yo|eu|moi|ich|io|मैं|నేను)$/.test(plainly(who)) || (!!me && [plainly(me), plainly(me).split(' ')[0]].includes(plainly(who)));
/** A figure or a movement of somebody else carries their name, so that nobody reads it as the person's own. "She" names nobody. */
export const titled = (what: string, who: string): string => (plainly(what).includes(plainly(who).split(' ')[0]) || /^(?:s?he|her|hi[ms]|they|them|us(?:ne|ki)|woh?)$/.test(plainly(who)) ? what : `${who} ${what}`.trim());
