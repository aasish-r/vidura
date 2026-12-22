// Hearing a sentence. The device does it, or nobody does: see `Speech` in packages/phone.
import type { Heard, Trouble } from '@vidura/phone';
import { phone } from '../phone.ts';

export type { Heard, Trouble };
/** Whether this device could turn speech into words when it was last tried. A browser without the call for it cannot, and that is known before the first tap: an iPhone opens its keyboard only in the tap itself. */
let none = !('Capacitor' in globalThis) && !(globalThis as { SpeechRecognition?: { available?: unknown } }).SpeechRecognition?.available;
export const cannotHear = () => none;
/** Returns the way to stop. The last words may still come after it, and then `ended`, always once. */
export function listen(on: (h: Heard) => void, ended: (why?: Trouble) => void): () => void {
  let stop: (() => void) | undefined, over = false;
  void phone.then((p) => { if (over) ended(); else stop = p.speech.listen(on, (why) => { none = why === 'none'; ended(why); }); });
  return () => { over = true; stop?.(); };
}
/** Apple's keyboard is not known to hear these (docs/decisions/130). Nobody is sent to a microphone that cannot hear them. */
const NOT_ON_APPLE = /^(te|ta|kn|ml|mr|bn|gu|pa)\b/i;
export const keyboardMayHear = (n: { userAgent: string; maxTouchPoints: number; language: string }) => !((/iPhone|iPad|iPod/.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1)) && NOT_ON_APPLE.test(n.language));
export const fetchSpeech = async () => (await phone).speech.fetch();
