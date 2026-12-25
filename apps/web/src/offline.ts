// The app's files on this device: kept for when there is no connection, and exchanged for a newer version when this one can go no further.
import { computed, effect, signal } from '@preact/signals';
import { failed, status } from './engine.ts';
import { settled } from './keep.ts';
import { letIn } from './newer.ts';
import { ownScript } from './trusted.ts';

/** The app on the phone. Its files come with the app, and so does a newer version. */
export const inShell = location.protocol === 'https:' && location.hostname === 'localhost';

/** In a browser the app's files are kept for when there is no connection. The phone's shell has them already. They are for a later day, so
 *  they wait until the records have answered or will not open: until then the line belongs to the first screen. */
export function keepFiles() {
  if (!import.meta.env.PROD || inShell || !('serviceWorker' in navigator)) return;
  const stop = effect(() => {
    if (!failed.value && !status.value?.ready && !status.value?.trouble) return;
    void navigator.serviceWorker.register(ownScript('./sw.js')).catch(() => {});   // refused: the app still works, with a connection
    queueMicrotask(() => { stop(); });
  });
}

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
