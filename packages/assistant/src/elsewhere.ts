// A sentence in another language, while Vidura works in English (#183). Fetched with the first sentence.
import { plainVoice } from './confirm.ts';
import type { Answer, Hands } from './hands.ts';
import { say, theirVoice, type Voice } from './lines.ts';
import { inAnother } from './other-tongue.ts';
import { answered, care, nearOne, nearSays, nothing } from './turn.ts';

/** While Vidura works in English, such a sentence is kept word for word, makes nothing and moves nothing, and no model reads it (#183).
 *  Danger does not go by that. It is noticed at many places on the way of a sentence, so the whole way is walked first with empty hands: nothing is filed, and all that is taken from it is the help page, or the way to it.
 *  Only where that way ends beside the page, because a weighty word stands in the sentence, is the reader asked, as before. */
export async function elsewhere(text: string, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
  if (!inAnother(text, nearOne(text, h.me))) return undefined; const quiet = plainVoice(v);
  const walk = (more: Partial<Hands>): Promise<Answer | undefined> => answered(text, { ...h, me: { ...h.me, dry: true, tap: undefined, asked: undefined }, commit: async () => ({ change: '' }), ...more }).catch(() => undefined);
  let a = await walk({ send: async () => ({ ok: false as const, why: 'no' as const }) }); if (a?.near && a.state !== 'care') a = await walk({}) ?? a; const sent = a?.sent ?? [], near = a?.near;
  if (a?.state === 'care' || a?.care) return { ...care(keep, h, v), sent };
  return { ...nothing(keep), abroad: true, sent, line: [say('englishFirst', {}, quiet), ...(nearOne(text, h.me) ? [say('ringsAsBefore', {}, quiet)] : [])].join(' '), ...(near ? { near: true as const, ...nearSays(text, theirVoice(h.me.address, text)) } : {}) };
}
