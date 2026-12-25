// "I took it twice" and "I took it but threw it up" (C2's words and rules, board 7989970352; the wish is the LEAD's). The mark stands, and one line stands beside it that points to somebody who can judge it.
// Nothing is said about the next dose. After "threw it up" the mark stays, because without it the tablet would ring again, and that would be advice to take another.
// No clinician and no native speaker has read these words.
import { fold } from '@vidura/core';
import { LINES, nearOf } from './care.ts';
import type { Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';
import { bare } from './daywords.ts';

/** In small plain letters, one space between two words. It lies with the gate for medicines, so it takes nothing from the answers about a dose. */
const flat = (s: string): string => ` ${bare(s.normalize('NFC').toLowerCase()).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;
const w = (s: string) => new RegExp(`(?<=^| )(?:${s})(?= |$)`, 'u');
const TWICE = w('twice|two times|three times|double dose|doubled|again by mistake|by mistake again|another by mistake|two instead of one|2 instead of 1|do baar|dobara|dubara|teen baar|rendu sarlu|rendu saarlu|rendu murai|irandu murai|dos veces|tres veces|duas vezes|tres vezes|deux fois|trois fois|zweimal|dreimal|due volte|tre volte|dose doppia|dosis doble|dose double|doppelte dosis'), THRICE = w('three times|teen baar|tres veces|tres vezes|trois fois|dreimal|tre volte');
/** "Twice a day" is how often, and "twice this week" is no two at once. */
const OFTEN = /(?<=^| )(?:(?:twice|two times|three times|do baar|teen baar|dos veces|duas vezes|deux fois|zweimal|due volte|tres veces) (?:a|an|per|every|each|this|last|in|daily|weekly|al|(?:por|par) (?!err|equiv|dis)\S+|am|pro|ao|din|la|na)(?= |$)|(?:din|roz|hafte|rojuku|naalaikku) (?:mein |me )?(?:do|teen) baar|daily twice)/u;
const THREW = w('threw (?:it|them|that|the tablet|the pill|everything) (?:all )?(?:back )?up|threw up|thrown (?:it )?up|throw up|vomited|vomit|puked|was sick (?:after|right after)|brought (?:it|them) (?:back )?up|came back up|ulti (?:ho|kar|aa|hui|ki)(?: \\S+)?|ulti|vanti (?:\\S+)|vaanti (?:\\S+)|vaanthi|vanthi|vomite|devolvi|vomitei|vomi|j ai rendu|erbrochen|ubergeben|vomitato|rimesso');
/** A medicine against it, or a question about what to do. */
const NOT_IT = w('vomiting (?:tablet|tablets|pill|pills|medicine)|ulti (?:ki|wali) (?:goli|dawa|dawai|tablet)|should i|shall i|can i|may i|what if|if i'), TOOK = w('took|taken|had|have|swallowed|popped|gave|li|le li|liya|kha li|khayi|khaya|khai|leli|vesukun\\w*|vesuk\\w*|tisukun\\w*|potten|pottutten|sapten|sapitten|tome|tomado|tomei|pris|genommen|nahm|preso|presa');
/** `twice`, `threw`, or neither. Of both only the first is said. */
export function besideOf(said: string, meds: Medicine[]): 'twice' | 'threw' | undefined {
  const s = flat(said); if (/[?？]/.test(said) || NOT_IT.test(s) || !TOOK.test(s) || !(saysMedicine(said) || namesOne(said) || namedIn(said, meds).length > 0 || (meds.length && / (?:it|them|use|isko|usko|la|lo|es|ihn|le|l) /.test(s)))) return undefined;
  return TWICE.test(s) && !OFTEN.test(s) ? 'twice' : THREW.test(s) ? 'threw' : undefined;
}
/** Twice can be the plan: with as many of its hours over and none of them marked, it is those. */
export const planned = (said: string, m: Medicine, meds: Medicine[], now: string): { id: string; at: string }[] | undefined => { const n = THRICE.test(flat(said)) ? 3 : 2, all = [...new Map(meds.filter((x) => fold(x.name) === fold(m.name)).flatMap((x) => x.doses ?? []).map((x) => [x.id, x])).values()].filter((x) => x.at <= now); return all.length === n && all.every((x) => !x.took) ? all : undefined; };
export function besideLine(is: 'twice' | 'threw', h: Hands, v: Voice): string {
  const quiet = { ...v, address: '' }, number = LINES[nearOf(h.me)]?.danger; return is === 'threw' ? say('threwUp', {}, quiet) : `${say('tookTwice', {}, quiet)} ${number ? say('unwellCall', { number }, quiet) : say('unwellLocal', {}, quiet)}`;
}
