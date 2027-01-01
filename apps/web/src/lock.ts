// The page's side of the keys. The engine's worker holds them; a page is needed only because a browser shows its passkey sheet to a page,
// right after a tap. What the passkey gave goes to the worker at once, and the page's own copy is emptied.
import { signal } from '@preact/signals';
import type { KeyBack, KeyStep } from '@vidura/engine';
import type { Start } from '@vidura/engine/client';
import type { PrfInput } from '@vidura/phone';
import { COPY } from './copy.ts';
import { canPrf, shell } from './can-prf.ts';
import { deviceName } from './device-name.ts';
import { engine, status } from './engine.ts';
import { held, touched } from './google-key.ts';
import { onlyGoogle } from './google-on.ts';
import { demoAt } from './keep.ts';
import { turnedAway } from './offline.ts';
import { phone } from './phone.ts';

declare const __HOSTS__: string[];
export { shell };

/** The way to a vault. Someone else's life has none. */
export const joins = (): Start['joins'] => demoAt !== null ? undefined
  : shell ? { base: `https://${__HOSTS__[0]}`, host: __HOSTS__[0], name: 'Vidura on Android', keeps: true } : { base: location.origin, host: location.hostname, name: deviceName(navigator.userAgent) };

export const step = async (s: KeyStep): Promise<KeyBack> => {
  const back = await (await engine).keys(s).catch((): KeyBack => ({ ok: false, line: COPY.keys.moved }));
  if (back.outdated) turnedAway.value = true;
  return back;
};

/** Is there a lock here that could open? undefined: not known yet. With Google: its key lies on this device. */
export const passkeys = signal<boolean | undefined>(undefined);
/** These records are from before Google and have a lock of their own, a fingerprint or a key on paper. It still opens what it opened, on a device that is in, and nowhere else (decision 260). */
export const older = signal(false);
/** What a passkey has to be asked. Fetched before the tap, because the browser opens its sheet only right after one. */
let ask: KeyBack['ask'];
export async function getReady() {
  const [{ ask: got }, can] = await Promise.all([step({ step: 'ask' }), shell || canPrf()]);
  ask = got; older.value = !!got?.user && !got.has && (!!got.first || !onlyGoogle); passkeys.value = onlyGoogle && !older.value ? !!(await held()) : can && !!got;
}

/** The same for whoever has to know it now, and not only for what is drawn. */
export const isOlder = async (): Promise<boolean> => { if (!ask) await getReady(); return older.value; };

type Answer = NonNullable<Extract<KeyStep, { step: 'finger' }>['with']>;
/** Hands the passkey's answer to one step. Its secrets are emptied here as soon as the worker has them. */
async function hand(a: Answer | null, to: (a: Answer) => KeyStep): Promise<KeyBack> {
  if (!a) return { ok: false, line: COPY.keys.nothing };
  try { return await step(to(a)); } finally { a.prf?.vault.fill(0); a.prf?.sealed.fill(0); }
}
/** What is said on the day after somebody has come in. It goes with the first step away from there. */
export const cameBack = signal('');
/** That sentence says that the records are still to come. As soon as they are here it says so (issue 182). */
export const comes = signal(false);
/** Only straight from a tap. */
export async function touch(to: (a: Answer) => KeyStep): Promise<KeyBack> {
  // The key that Google keeps lies on this device too, so nobody is asked for anything.
  if (onlyGoogle && !older.value) { const k = await held(); return k ? hand(await touched(k) as Answer, to) : { ok: false, need: 'finger' }; }
  if (!ask) { await getReady(); if (!ask) return { ok: false, line: COPY.keys.moved }; }
  const { input } = ask;
  return hand(await (await phone).passkeys.get(input as PrfInput).catch(() => null) as Answer | null, to);
}
