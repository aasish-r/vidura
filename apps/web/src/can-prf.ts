// What this page can do with a fingerprint, before anybody is asked for one.
import { ours } from '@vidura/phone/here';
declare const __HOSTS__: string[];
export const shell = 'Capacitor' in globalThis;
/** And of the two phones, an iPhone. */
export const iphone = shell && (globalThis as unknown as { Capacitor: { getPlatform?(): string } }).Capacitor.getPlatform?.() === 'ios';
/** Can a passkey made here open the records? A browser that has passkeys and says that it makes no secrets with them counts as no. */
export async function canPrf(): Promise<boolean> {
  const P = (globalThis as { PublicKeyCredential?: { getClientCapabilities?: () => Promise<Record<string, boolean>> } }).PublicKeyCredential;
  if (!P) return false;
  if (!ours(location.hostname, typeof __HOSTS__ === 'undefined' ? [] : __HOSTS__)) return false;
  const can = await P.getClientCapabilities?.().catch(() => undefined);
  return can?.['extension:prf'] !== false;
}
