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

/** Can a passkey made here open the records? undefined: not known yet. A browser that has passkeys and cannot make secrets with them counts as no. */
export const passkeys = signal<boolean | undefined>(undefined);
/** What a passkey has to be asked. Fetched before the tap, because the browser opens its sheet only right after one. */
let ask: KeyBack['ask'];
export async function getReady() {
  const [{ ask: got }, can] = await Promise.all([step({ step: 'ask' }), shell || canPrf()]);
  ask = got; passkeys.value = onlyGoogle ? !!(await held()) : can && !!got;
}

type Answer = NonNullable<Extract<KeyStep, { step: 'finger' }>['with']>;
/** Hands the passkey's answer to one step. Its secrets are emptied here as soon as the worker has them. */
async function hand(a: Answer | null, to: (a: Answer) => KeyStep): Promise<KeyBack> {
  if (!a) return { ok: false, line: COPY.keys.nothing };
  try { return await step(to(a)); } finally { a.prf?.vault.fill(0); a.prf?.sealed.fill(0); }
}
/** Somebody tapped "I have used Vidura before". The page for coming in asks for the finger by itself then, once. */
export const comingIn = signal(false);
/** What is said on the day after somebody has come in. It goes with the first step away from there. */
export const cameBack = signal('');
/** That sentence says that the records are still to come. As soon as they are here it says so (issue 182). */
export const comes = signal(false);
/** Only straight from a tap. */
export async function touch(to: (a: Answer) => KeyStep, coming?: true): Promise<KeyBack> {
  // The key that Google keeps lies on this device too, so nobody is asked for anything.
  if (onlyGoogle) { const k = await held(); return k ? hand(await touched(k) as Answer, to) : { ok: false, need: 'finger' }; }
  if (!ask) { await getReady(); if (!ask) return { ok: false, line: COPY.keys.moved }; }
  const { input } = ask;
  return hand(await (await phone).passkeys.get(input as PrfInput, coming).catch(() => null) as Answer | null, to);
}
/** `goOn`: the code of the device that waits for this lock. The touch that makes it lets that one in too. */
export async function makePasskey(opened?: true, goOn?: string): Promise<KeyBack> {
  if (!ask?.user) await getReady();
  if (!ask?.user) return { ok: false, line: COPY.keys.moved };
  // The lock first, and then the passkey: one that is made and not let in would lie about in the person's list for nothing.
  if (ask.first && !opened) return { ok: false, need: 'finger' };
  const { user, input } = ask;
  return hand(await (await phone).passkeys.create(user as PrfInput['vault'], input as PrfInput).catch(() => null) as Answer | null, (made) => ({ step: 'passkey', made, ...(goOn ? { goOn } : {}) }));
}

