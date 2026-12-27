// A sentence in another language, while Vidura works in English (#183). Fetched with the first sentence.
import { plainVoice } from './confirm.ts';
import type { Answer, Hands } from './hands.ts';
import { say, theirVoice, type Voice } from './lines.ts';
import { inAnother } from './other-tongue.ts';
import { care, nearSays, nothing } from './shared.ts';
import { answered, nearOne } from './turn.ts';

/** While Vidura works in English, such a sentence is kept word for word, makes nothing and moves nothing.
 *  Danger does not go by that (the lead's word on #183). It is noticed at many places on the way of a sentence, so the whole way is walked with empty hands: nothing is filed, and all that is taken from it is the help page, or the way to it.
 *  Where the person has said yes to the AI, the reader is asked as well, and only danger is heard of what it says. No other job goes out for it: none looks into the records, and none words an answer. */
export async function elsewhere(text: string, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
  if (!inAnother(text, nearOne(text, h.me))) return undefined; const quiet = plainVoice(v); let away = false;
  const send: Hands['send'] = async (job, input, took) => { if (job !== 'understand') return { ok: false, why: 'no' }; const r = await h.send(job, input, took); if (!r.ok && r.why !== 'no' && r.why !== 'alone' && r.why !== 'unasked') away = true; return r; };
  const a = await answered(text, { ...h, me: { ...h.me, dry: true, tap: undefined, asked: undefined }, commit: async () => ({ change: '' }), send }).catch(() => undefined), sent = a?.sent ?? [];
  if (a?.state === 'care' || a?.care) return { ...care(keep, h, v), sent };
  // The reader could not be reached: the sentence waits, and is asked about danger when it can (again.ts).
  return { ...nothing(keep), abroad: true, sent, line: [say(a?.near ? 'englishKept' : 'englishFirst', {}, quiet), ...(nearOne(text, h.me) ? [say('ringsAsBefore', {}, quiet)] : [])].join(' '), ...(away && a?.again ? { again: true as const } : {}), ...(a?.near ? { near: true as const, ...nearSays(text, theirVoice(h.me.address, text)) } : {}) };
}
