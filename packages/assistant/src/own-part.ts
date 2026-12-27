// Which part of a sentence refuses a medicine. "No Metformin tomorrow, I have a scan on Friday": the day of the scan is no day of the tablet (#167).
// It comes with what stops a medicine. No native speaker has read these words.
import type { Day } from '@vidura/core';
import { placesIn } from './days-said.ts';
import { bare } from './daywords.ts';
import type { Medicine } from './hands.ts';
import { namedIn } from './medicine.ts';

/** Ends it, leaves it out, or neither. */
export const ENDS = /(?<!\p{L})(?:stop\w*|quit|end|ends|no more|never|not any ?more|discontinue\w*|pause|hold|suspend|band|bandh|roko|rok|aapu|aapeyi|aapey|niruth\w*|nirutt\w*|ఆపు|ఆపెయ్యి|நிறுத்து|बंद|रोको|deja|dejar|para|parar|suspende|arr[eê]te\w*|stoppe\w*|absetzen|setze?|pausier\w*|smett\w*|sospend\w*|interromp\w*)(?!\p{L}|\p{M})/iu;
export const LEAVES = /(?<!\p{L})(?:no|not|skip|leave out|without|dont|don't|do not|nahi+n?|mat|chh?od\w*|vaddu|vendam|वद्दु|नहीं|मत|వద్దు|வேண்டாம்|sin|sem|sans|pas|ohne|kein\w*|nicht|senza|niente|nessun\w*|non|salta\w*|pula\w*|saute\w*)(?!\p{L}|\p{M})/iu;
const REASON = /[,;.!]+|(?<!\p{L})(?:because|since|kyu?nki|kyuki|क्योंकि|weil|denn|wegen|porque|parce que|perch[eé])(?!\p{L})/giu;
/** "No Metformin tomorrow and Wednesday I have a scan": nobody typed the comma. Where the reason begins, its own verb stands. */
const SO_I = /(?<=\S )(?=(?:i (?:have|am|need|must|will|do)|i['’]?(?:m|ve|ll)|(?:my|the|there) (?:\p{L}+ )?(?:is|are|has)|(?:ich|wir) (?:habe|haben|bin|muss|sind)|(?:yo )?tengo|(?:eu )?tenho|(?:io )?(?:ho|devo)|j['’]ai|je (?:suis|dois)|mujhe|mera|meri) )/iu;
const JOINS = /^(?:and|aur|y|e|et|und|to|till|until|through|bis|a|al|ate|au|se)$/;
/** Where the comma would stand. Not between "on Wednesday" and "I have a scan", nor behind two days that nothing joins: one of them may be the day of the scan. */
function parted(said: string, today: Day): string {
  const at = said.search(REASON) >= 0 ? -1 : said.search(SO_I); if (at < 0) return said; const front = said.slice(0, at), { places } = placesIn(front, today), low = (front.normalize('NFC').match(/[\p{L}\p{M}]+|\d+/gu) ?? []).map(bare), last = [...places].sort((a, b) => a.i - b.i).at(-1);
  return last && last.end === low.length - 1 && (/^(?:on|at|am|el|il|le|na|no)$/.test(low[last.i - 1] ?? '') || (places.length > 1 && !JOINS.test(low[last.i - 1] ?? ''))) ? said : `${front}, ${said.slice(at)}`;
}
/** The part of the sentence that refuses this medicine, and nothing beside it: the day of the scan and the day of another medicine stand in other parts. Undefined where none of it stands apart. Another medicine that is named in it is a word nobody understood, so no day is offered. */
export function ownPart(raw: string, m: Medicine, today: Day): string | undefined {
  const parts = parted(raw, today).split(REASON).map((x) => x.trim()).filter(Boolean), of = parts.filter((x) => namedIn(x, [m]).length); if (parts.length < 2 || of.length !== 1 || !(ENDS.test(of[0]) || LEAVES.test(of[0]))) return undefined;
  return of[0];
}
