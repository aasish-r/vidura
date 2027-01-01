// Which device this is. Only the part that fits is fetched, so a browser never loads the phone's half.
import type { Passkeys, Phone } from './index.ts';
import type { Pressed } from './web.ts';

/** May a passkey be made or asked for here? Only at our own addresses, and on a developer's own machine. The same files can be served from elsewhere, a preview for one, and nobody should learn to
 *  touch the reader there. No list: no build made this page, as in a test. */
export const ours = (host: string, hosts: readonly string[]): boolean => !hosts.length || hosts.includes(host) || host === 'localhost';
const NOWHERE: Passkeys = { create: async () => { throw new Error('not at this address'); }, get: async () => null };
/** `host`: the app's full host name, to which its passkeys belong. On the phone the page's own address is `localhost`, so it has to be told. `hosts`: every address that the app answers at. A page that stands at none of them opens no sheet at all. `speaks`: for a page that rings by itself (open-rings.ts), and `rang` hears what it has rung. `pressed`: the buttons on its notices that wait to be filed. */
export async function phoneHere(host: string, hosts: readonly string[] = [], speaks?: (medicine: boolean) => boolean, rang?: (id: string) => void, pressed?: Pressed): Promise<Phone> {
  const also = hosts.includes(host) ? hosts.filter((h) => h !== host) : [];
  if ('Capacitor' in globalThis) return (await import('./android.ts')).androidPhone(host, undefined, also);
  const web = (await import('./web.ts')).webPhone(host, also, speaks, rang, pressed); return ours(host, hosts) ? web : { ...web, passkeys: NOWHERE };
}
