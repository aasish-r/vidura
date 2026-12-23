// Which device this is. Only the part that fits is fetched, so a browser never loads the phone's half.
import type { Phone } from './index.ts';

/** `host`: the app's full host name, to which its passkeys belong. On the phone the page's own address is `localhost`, so it has to be told. `hosts`: every address that the app answers at. A page that stands at none of them, as in a test, asks for its own passkeys only. */
export async function phoneHere(host: string, hosts: readonly string[] = []): Promise<Phone> {
  const also = hosts.includes(host) ? hosts.filter((h) => h !== host) : [];
  if ('Capacitor' in globalThis) return (await import('./android.ts')).androidPhone(host, undefined, also);
  return (await import('./web.ts')).webPhone(host, also);
}
