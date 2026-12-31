// What one person may take of the AI in a day (docs/decisions/237). The relay asks the model and must not learn for whom. So each ticket carries a
// locked address back to the vault that gave it out: only this Worker can open it, no two are alike, and the relay hands it over with a price and hears yes or no.
import { unb64 } from '@vidura/crypto/server';
import { today } from '@vidura/server';
import type { Env } from './env.ts';

type Bytes = Uint8Array<ArrayBuffer>;
const IV = 12, ID = 32, TAG = 16;
/** Units in a dollar, as the relay counts them. */
export const UNIT = 10_000;

const keys = new Map<string, Promise<CryptoKey>>();
function keyOf(env: Env): Promise<CryptoKey> {
  const secret = unb64(env.ID_KEY); if (secret.length !== 32) throw new Error('secret missing');
  const k = keys.get(env.ID_KEY) ?? crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']).then((m) => crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: new TextEncoder().encode('vidura/1/purse') }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
  keys.set(env.ID_KEY, k); return k;
}
/** `id`: the vault object's own id, as 64 hex digits. */
export async function lockedWay(env: Env, id: string): Promise<Bytes> {
  const iv = crypto.getRandomValues(new Uint8Array(IV)), out = new Uint8Array(IV + ID + TAG); out.set(iv);
  out.set(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(env), Uint8Array.from({ length: ID }, (_, i) => Number.parseInt(id.slice(2 * i, 2 * i + 2), 16)))), IV); return out;
}
/** Null for anything that this Worker did not lock. */
export async function openWay(env: Env, way: Uint8Array): Promise<string | null> {
  if (way.length !== IV + ID + TAG) return null;
  try { return [...new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: way.slice(0, IV) }, await keyOf(env), way.slice(IV)))].map((x) => x.toString(16).padStart(2, '0')).join(''); } catch { return null; }
}

/** What is taken so far, on one day (UTC). */
export interface Taken { day: number; units: number }
/** `worst`: the most that one call can cost. It is held back before the call, so many at once cannot take more than there is. null: not today any more. */
export const take = (had: Taken | undefined, worst: number, most: number, now: number): Taken | null => { const day = today(now), units = (had?.day === day ? had.units : 0) + worst; return units <= most ? { day, units } : null; };
/** What a call did not cost after all. Past midnight there is nothing to give back. */
export const giveBack = (had: Taken | undefined, day: number, units: number): Taken | null => (had?.day === day && units > 0 ? { day, units: Math.max(0, had.units - units) } : null);

/** A number of the settings. Whatever is not a plain number is nothing at all, so a slip closes and does not open. */
export const amount = (setting: string | undefined): number => (/^\d+(?:\.\d+)?$/.test(setting ?? '') ? Number(setting) : 0);
/** The same for how many may come in a day. `none`: as many as like. */
export const howMany = (setting: string | undefined): number => (setting === 'none' ? Number.POSITIVE_INFINITY : /^\d+$/.test(setting ?? '') ? Number(setting) : 0);
