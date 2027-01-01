// Is somebody signed in here (decision 240)? With Google as the way in nobody gets past the page with the button before that, at whatever address, and nothing on the page acts for them.
// Nothing here is a lock: the records are locked by their keys. It keeps somebody from writing where no other device will ever see it.
import { computed, effect } from '@preact/signals';
import { emptied, status } from './engine.ts';
import { CAME, livesAt, onlyGoogle } from './google-on.ts';

/** Why nobody is in. none: this device belongs to no account. removed: another device shut it out. forgotten: everything was forgotten from another one. key: its own key has gone. */
export type Outside = 'none' | 'removed' | 'forgotten' | 'key';
const NAME = 'signed-in';
/** What was so when the page was open last. Only for the moment before the engine has answered: then somebody who is in sees their page at once, and nobody else sees it at all.
 *  first: they are in, and had said nothing yet, or they come back from Google this very moment. Then their page is not the first thing to stand here: what comes of Google's answer is, or the wordmark while the records open.
 *  The bar stood there for a tenth of a second all the same and was taken away again, on a slow phone for most of a second, and the letters that somebody typed meanwhile went nowhere (1 January 2027). */
const last = ((): string | null => { try { const was = localStorage.getItem(NAME); return was === 'yes' && sessionStorage.getItem(CAME) ? 'first' : was; } catch { return null; } })();
/** `opening`: nobody can say yet. A server that is silent, no connection and a slow start are no reason to send anybody away: who belongs here lies on the device. */
export const who = computed((): 'in' | 'opening' | Outside => {
  const s = status.value;
  // At another address of ours whoever has records goes on with them, and nobody new begins.
  if (livesAt) return !s?.ready || s.opening ? 'opening' : s.start && s.sync === 'none' ? 'none' : 'in';
  if (!onlyGoogle) return 'in';
  if (s?.stopped === 'removed' || s?.stopped === 'forgotten') return s.stopped;
  // Whoever was shut out when the page was open last does not see their day again for the moment until the keys are there.
  if (s && (s.sync !== 'none' || s.opening)) return s.opening && last === 'no' ? 'opening' : 'in';
  if (s?.ready) return s.stopped === 'fault' ? 'key' : 'none';
  return last === 'yes' && !s?.dayAt ? 'in' : 'opening';
});
export const isIn = (): boolean => who.value === 'in';
effect(() => {
  const w = who.value, s = status.value, gone = emptied.value !== undefined; if (!onlyGoogle || (!gone && (w === 'opening' || !s?.ready || s.opening))) return;
  try { if (gone) localStorage.removeItem(NAME); else localStorage.setItem(NAME, w !== 'in' ? 'no' : s?.start ? 'first' : 'yes'); } catch { /* then the first moment is the wordmark */ }
});
