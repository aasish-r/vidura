// Which device this is. Only the part that fits is fetched, so a browser never loads the phone's half.
import type { Phone } from './index.ts';

/** `host`: the app's full host name, to which its passkeys belong. On the phone the page's own address is `localhost`, so it has to be told. */
export async function phoneHere(host: string): Promise<Phone> {
  if ('Capacitor' in globalThis) return (await import('./android.ts')).androidPhone(host);
  return (await import('./web.ts')).webPhone(host);
}
