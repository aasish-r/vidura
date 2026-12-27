// What this device does with a sentence before the AI gets it. It understands nothing: it looks for a secret that must not leave, and what is not kept in plain words.
import type { Day, Wall } from '@vidura/core';
import type { Answer, Hands, Me, Pending } from './hands.ts';
import type { Deed } from './acts.ts';
import { NoTable } from './beside.ts';
import type { Voice } from './lines.ts';
import { dangerAlone } from './no-connection.ts';
import { blank, inDoubt, type Mark, saidAgain, sealed } from './sealed.ts';
import { care } from './shared.ts';

/** Nobody who is in danger waits for the words beside a secret. Every figure in it is hidden then, because nobody can tell yet what it is. */
const early = <T>(text: string, whole: () => T, without: () => T): T => { try { return whole(); } catch (e) { if (e instanceof NoTable && dangerAlone(text)) return without(); throw e; } };
/** The words as they may be kept. */
export const keepable = (text: string, cleared?: string): string => early(text, () => blank(text, cleared), () => text.replace(/\p{N}+/gu, '•••'));
export const secrets = (text: string): ReturnType<typeof sealed> => early(text, () => sealed(text), () => []);
/** What has to be asked before anything else is done with this sentence: "Is there a secret in this?" The words in question are marked. Danger goes first, and what is certain is no question.
 *  `waiting`: what other sentences are being asked about right now. */
export const askFirst = (said: string, me: Me, waiting: readonly Mark[][] = []): Mark[] | undefined => { const text = said.trim(); return !text || me.inCare || dangerAlone(text) ? undefined : inDoubt(text) ?? (sealed(text).length ? undefined : saidAgain(text, waiting)); };
/** The page for somebody in danger, opened by a tap. */
export const carePage = (said: string, h: Hands): Answer => care(blank(said), h, { address: h.me.address, lang: 'en' } as Voice);

const YES = /^(?:(?:yes|yeah|yep|yup|sure|ok(?:ay)?|right|correct|exactly|please|do it|go ahead|haan|haa)[,.! ]*)+$/i, NO = /^(?:no|nope|nah)(?: thanks?| thank you)?[.! ]*$/i;
/** Which question a "yes" is for has to be known before the AI is asked, because it is told that question. */
export const yesOrNo = (text: string): boolean => YES.test(text.trim()) || NO.test(text.trim());
/** The first hour of today that is said and has not come yet, as a clock shows it: a question about the words is not left open past it. */
export function firstHour(said: string, now: string): Wall | undefined {
  const of = [...said.matchAll(/(?<![\d:.,])(\d{1,2})(?::([0-5]\d))?\s?(am|pm|a\.m|p\.m)?(?![\d:]|\p{L})/giu)].flatMap(([, h, m, half]) => { const n = +h % (half ? 12 : 24) + (/^p/i.test(half ?? '') ? 12 : 0); return (half || m) && +h < 24 ? [`${String(n).padStart(2, '0')}:${m ?? '00'}`] : []; });
  return of.map((at) => `${now.slice(0, 10) as Day}T${at}` as Wall).filter((x) => x > now.slice(0, 16)).sort()[0];
}
/** What else the sentence filed. Its other day of every month gets the same hour, or it would never ring (#155). */
export const alsoAt = (p: Extract<Pending, { need: 'time' }>, at: string): Deed[] => (p.beside ?? []).map((b) => (b.repeat === 'monthly' && b.what === p.deed.what && !b.when.at ? { ...b, when: { ...b.when, at: at as NonNullable<Deed['when']['at']> } } : b));
