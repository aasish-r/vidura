// Hearing a sentence. The device does it, or nobody does: see `Speech` in packages/phone.
import type { Heard, Trouble } from '@vidura/phone';
import { phone } from '../phone.ts';

export type { Heard, Trouble };
/** Returns the way to stop. The last words may still come after it, and then `ended`, always once. */
export function listen(on: (h: Heard) => void, ended: (why?: Trouble) => void): () => void {
  let stop: (() => void) | undefined, over = false;
  void phone.then((p) => { if (over) ended(); else stop = p.speech.listen(on, ended); });
  return () => { over = true; stop?.(); };
}
export const fetchSpeech = async () => (await phone).speech.fetch();
