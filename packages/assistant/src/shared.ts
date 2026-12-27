// What every answer needs, whoever understood the sentence: the only door out, the page for somebody in danger, what is said when nothing could be read, and what somebody must not have.
// It reads no sentence.
import { instant, wallAt } from '@vidura/core';
import { abroad, KINDS } from './abroad.ts';
import { INDIC, type IndicLine, isIndic } from './care-words.ts';
import { careScreen, nearOf, pageOf } from './care.ts';
import { cap, plainVoice } from './confirm.ts';
import { neverSent } from './guard.ts';
import type { Answer, Hands, MustNot, Reply, Took, Why } from './hands.ts';
import { type Input, type JobName, written } from './jobs.ts';
import { count, onlyEnglish, say, setChoice, theirVoice, type Voice } from './lines.ts';
import { inDoubt, leaks, secret, type SealedKind } from './mask.ts';
import { pageIn } from './signs.ts';
import type { Send } from './speak.ts';
import { english } from './tongues.ts';

export const speak = async () => { const [words, own] = await Promise.all([import('./speak.ts'), import('./choice-lines.ts')]); setChoice(own.CHOICE, own.CHOICE_FIVE); words.setCosts(own.COSTS); return words; };

/** A PAN opens papers here, and a door, a locker or a bike has a code that somebody has to look up. Only these may be offered a place under Sealed. The PIN of a card, a password and a code that works once are blanked and kept nowhere. */
export const SEALED: Record<SealedKind, { en: string; hi: string; seal: boolean }> = {
  pan: { en: 'a PAN', hi: 'PAN', seal: true }, card: { en: 'a card number', hi: 'card number', seal: false }, aadhaar: { en: 'an Aadhaar number', hi: 'Aadhaar number', seal: false },
  tax: { en: 'a tax number', hi: 'tax number', seal: false }, code: { en: 'a code or a PIN', hi: 'code ya PIN', seal: false }, password: { en: 'a password', hi: 'password', seal: false },
  lock: { en: 'the code of a lock', hi: 'taale ka code', seal: true },
  passport: { en: 'a passport number', hi: 'passport number', seal: false }, voter: { en: 'a voter ID number', hi: 'voter ID number', seal: false }, gst: { en: 'a GST number', hi: 'GST number', seal: false },
};
/** "A code or a PIN", in the language of the sentence. */
export const secretKind = (v: Voice): string => abroad(KINDS, 'code', v.other) ?? (v.lang === 'hi' ? SEALED.code.hi : SEALED.code.en);
export const nothing = (keep: string): Answer => ({ state: 'kept', keep, deeds: [], sent: [], uses: [] });
/** What is under the lock is not sent and not kept, and that is said. */
export function secretStop(text: string, h: Hands, v: Voice, keep: string): Answer {
  const caught = secret(text, h.me.cleared)[0], quiet = plainVoice(v);
  const k = SEALED[caught.kind], kind = abroad(KINDS, caught.kind, v.other) ?? (v.lang === 'hi' ? k.hi : k.en);
  return { ...nothing(keep), state: 'stopped', line: [say(k.seal ? 'sealedCaught' : 'secretCaught', { kind }, quiet), ...(caught.kind === 'code' || caught.kind === 'password' ? [say('sayAgain', {}, quiet)] : [])].join(' '), sealed: { name: kind, seal: k.seal }, ...(inDoubt(text) ? { doubt: true as const } : {}) };
}
/** The fields that hold the sentence itself. It is read together with the one before when that asked for a word. */
export const OWN = ['said', 'choice', 'question', 'words'];
/** The only door out. It reads the finished request once more, and writes down what went. */
export function sender(h: Hands, sent: Answer['sent']): (job: JobName, input: Input, took?: Took[]) => Promise<Reply | { ok: false; why: 'leak' }> {
  return async (job, input, took = []) => { const text = written(job, input), asked = h.me.from?.said; if (leaks(text, h.me).length || neverSent(text)) return { ok: false, why: 'leak' }; const r = await h.send(job, input, [...took, ...(asked ? OWN.map((field) => ({ field, of: asked })) : [])]); if (r.ok || r.went || r.why === 'broken' || r.why === 'refused' || r.why === 'late') sent.push({ job, text }); return r; };
}
export const forWords = (h: Hands, sent: Answer['sent']): Send => async (job, input, took) => { const r = await sender(h, sent)(job, input, took); return r.ok ? r : { ok: false, why: r.why === 'leak' ? 'broken' : r.why }; };
/** Why a sentence that is kept is not read yet, in one line. */
export function without(why: Why, h: Hands, v: Voice): string {
  const quiet = plainVoice(v);
  switch (why) {
    case 'offline': return say('offline', {}, quiet);
    case 'turned': return say('turned', {}, quiet);
    case 'busy': return say('busy', {}, quiet);
    case 'shut': return say('shut', {}, quiet);
    case 'late': return say('slow', {}, quiet);
    case 'fast': return say('tooFast', {}, quiet);
    case 'limit': return say('readingsUsed', { time: fresh(h) }, quiet);
    case 'resting': return say('resting', {}, quiet);
    case 'old': return say('tooOld', {}, quiet);
    case 'broken': return say('failed', {}, quiet);
    case 'refused': return say('notMine', {}, quiet);
    case 'unasked': return say('unasked', {}, quiet);
    case 'no': case 'alone': return say('notReadHere', {}, quiet);
  }
}
/** The day's allowance is counted from midnight UTC. In India that is half past five in the morning. */
export const fresh = (h: Hands) => h.f.clock(wallAt((Math.floor(instant(h.me.now, h.me.zone) / 864e5) + 1) * 864e5, h.me.zone));
/** The language of the care page is that of the word that opened it, also where the sentence as a whole was read as another. */
export const pageFor = (text: string, v: Voice) => pageIn(text, (v.lang === 'hi' ? 'hi' : v.other ?? 'en') as Parameters<typeof pageIn>[1], v.reads);
export const voiceOf = (text: string, v: Voice): Voice => { const p = pageFor(text, v); return p === 'hi' ? { address: v.address, lang: 'hi' } : p === 'en' || isIndic(p) ? { address: v.address, lang: 'en' } : { address: v.address, lang: 'en', other: p }; };
/** The quiet line in Telugu or Tamil. The others are in lines.ts, which the page itself has. */
export const nearSays = (text: string, v: Voice): Pick<Answer, 'nearSays'> => { const p = pageFor(text, v); return isIndic(p) ? { nearSays: INDIC[p].near } : {}; };
export const onPage = (k: IndicLine, line: string, text: string, v: Voice): string => { const p = pageFor(text, v); return isIndic(p) ? INDIC[p][k] : line; };
export function care(keep: string, h: Hands, said: Voice): Answer {
  const v = english.only ? theirVoice(h.me.address, keep) : said;      // in their own language, whatever else is answered in English
  const at = nearOf(h.me);
  return { ...nothing(keep), state: 'care', line: say('care', {}, plainVoice(voiceOf(keep, v))), ...pageOf(careScreen(at, h.me.chosen), at, pageFor(keep, v)) };
}
/** Every line there is, the warnings first. Where none was seen, it is said that these words are not all there are, and there is something to look through. "Not told" only where nothing could mean them. */
export function neverLine(n: MustNot, v: Voice): string {
  const { warn, lifted, asked, twins, look, others } = n, told = (others ?? []).filter((o) => o.who), names = told.filter((o) => o.look).map((o) => cap(o.who!)).join(', '), one = (o: { who?: string; me?: true; look: boolean }): string => (o.look ? (o.me ? say('noneSeenYou', {}, v) : o.who ? say('noneSeen', { who: cap(o.who) }, v) : say('noneSeenBare', {}, v)) : others ? o.who ? say('noAllergyToldOf', { who: cap(o.who) }, v) : say('noAllergyToldYou', {}, v) : say('noAllergyTold', {}, v)), all = (x: string[]) => x.map((t) => `“${t}”`).join(', ');
  return [!others && !warn.length && !lifted.length && !(n.unsure && !look) ? one({ ...look, look: !!look }) : '', warn.length ? say('mustNot', { facts: all(warn) }, v) : '', lifted.length ? say(warn.length ? 'mustNotAlso' : 'mustNot', { facts: all(lifted) }, v) : '',
    twins ? say('twoCalled', { n: count(twins.n, v.other ?? v.lang).toLowerCase(), name: twins.name }, v) : '', asked ? say('bellAsks', {}, v) : '', ...told.filter((o) => !o.look && !n.unsure).map(one), ...(others ?? []).filter((o) => !o.who && (o.look || !n.unsure)).map((o) => one({ ...o, me: true })), n.unsure ? say('allergyUnsure', {}, v) : '', names ? one({ who: names, look: true }) : '', onlyEnglish(v)].filter(Boolean).join(' ');
}
