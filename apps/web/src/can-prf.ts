// What this page can do with a fingerprint, before anybody is asked for one.
export const shell = 'Capacitor' in globalThis;
/** Can a passkey made here open the records? A browser that has passkeys and says that it makes no secrets with them counts as no. */
export async function canPrf(): Promise<boolean> {
  const P = (globalThis as { PublicKeyCredential?: { getClientCapabilities?: () => Promise<Record<string, boolean>> } }).PublicKeyCredential;
  if (!P) return false;
  const can = await P.getClientCapabilities?.().catch(() => undefined);
  return can?.['extension:prf'] !== false;
}
