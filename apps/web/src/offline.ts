// The app's files on this device: kept for when there is no connection, and exchanged for a newer version when this one can go no further.
import { computed, effect, signal } from '@preact/signals';
import type { FunctionComponent } from 'preact';
import { failed, status } from './engine.ts';
import { settled } from './keep.ts';
import { letIn } from './newer.ts';
import { ownScript } from './trusted.ts';

/** The app on the phone. Its files come with the app, and so does a newer version. */
export const inShell = location.protocol === 'https:' && location.hostname === 'localhost';

/** What tells this window of a newer version. In the moment in which a newer one takes over, the file for it can be refused. Without it this window would never hear of any, so it is asked for again until it comes. */
const follows = (again = 1000): void => { void import('./newest.tsx').then((n) => { n.follow(navigator.serviceWorker); }, () => { setTimeout(follows, again, Math.min(again * 2, 60_000)); }); };
/** In a browser the app's files are kept for when there is no connection. The phone's shell has them already. They are for a later day, so
 *  they wait until the records have answered or will not open: until then the line belongs to the first screen. */
export function keepFiles() {
  if (!import.meta.env.PROD || inShell || !('serviceWorker' in navigator)) return;
  const stop = effect(() => {
    if (!failed.value && !status.value?.ready && !status.value?.trouble) return;
    void navigator.serviceWorker.register(ownScript('./sw.js')).then(() => { follows(); }).catch(() => {});   // refused: the app still works, with a connection
    queueMicrotask(() => { stop(); });
  });
}

/** When the page last came to the front, until somebody touches it. Counted from the first moment on; what a browser itself says of that is true after a mere reload too. */
export const front: { came?: number } = { came: performance.now() };
for (const x of ['pointerdown', 'keydown', 'wheel', 'input']) globalThis.addEventListener?.(x, () => { delete front.came; }, { capture: true, passive: true });
globalThis.document?.addEventListener('visibilitychange', () => { if (!document.hidden) front.came = performance.now(); });

/** The one line that says that a newer version is here, while it cannot come by itself (newest.tsx). */
export const newerLine = signal<FunctionComponent | undefined>(undefined);

/** The server turned a step about keys away, because this version is too old for it. */
export const turnedAway = signal(false);
/** This window can go no further: a later version wrote the records, or the vault wants one. */
export const tooOld = computed(() => turnedAway.value || status.value?.trouble === 'newer' || status.value?.stopped === 'update');
// "Load the page again" is then true whichever way somebody does it. This window stays as it is until they do.
effect(() => { if (tooOld.value && !inShell) void letIn(navigator.serviceWorker); });

/** After a mistake of ours: the newest version if it can be had, otherwise this one from its beginning. */
export async function loadAnew(): Promise<void> {
  if (await loadNewest().catch(() => false)) return;
  await settled();
  location.reload();
}

/** Opens this window again as the newest version. What was half typed is put away first and comes back with the page. false: the newer one cannot be fetched now. */
export async function loadNewest(): Promise<boolean> {
  if (await letIn(navigator.serviceWorker) === 'away') return false;
  await settled();
  location.reload();
  return true;
}
