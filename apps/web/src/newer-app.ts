// In the phone app: is there a newer one? Once a day it asks our own site for one number, and says nothing about itself. A newer one is said on the day once, and then stands under You until it is installed. Android installs it, with the person's own tap (docs/decisions/239).
import { signal } from '@preact/signals';
import { phone } from './phone.ts';

declare const __HOSTS__: string[];
const DAY = 86_400_000, NEWEST = 'app-newest', ASKED = 'app-asked', TOLD = 'app-told';
const read = (name: string): number => { try { return Number(localStorage.getItem(name)) || 0; } catch { return 0; } };
const write = (name: string, n: number): boolean => { try { localStorage.setItem(name, String(n)); return true; } catch { return false; } };

/** Where a tap leads. The address stays the same from version to version. Android opens it in the browser, because the app answers only to the links of an invite, a device and a group. */
export const FROM = `https://${__HOSTS__[0]}/vidura.apk`;
/** There is a newer app than this one. */
export const newer = signal(false);
/** And it was not said yet. It is true until the app is opened anew, so that the line does not go while somebody reads it. */
export const fresh = signal(false);
/** It stands on the screen now, so it is said. Where that cannot be written down it is not said at all, or it would come at every opening. */
export const told = (): void => { if (!write(TOLD, read(NEWEST))) fresh.value = false; };

/** `clock` for the tests. What the site answers is believed only as a number: it opens nothing and installs nothing. */
export async function lookForNewer(clock = Date.now()): Promise<void> {
  const mine = await (await phone).number?.().catch(() => 0); if (!mine) return;
  const say = () => { const newest = read(NEWEST); newer.value = newest > mine; if (newer.value && read(TOLD) < newest) fresh.value = true; };
  say(); const last = read(ASKED); if (last <= clock && clock - last < DAY) return;
  try {
    const a = await fetch(`https://${__HOSTS__[0]}/phone-app.json`, { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' }), { number } = await a.json() as { number?: unknown };
    if (!a.ok || !Number.isSafeInteger(number)) return;
    write(NEWEST, number as number); write(ASKED, clock); say();
  } catch { /* without a connection it is asked at the next opening */ }
}
