// Is Google's calendar offered in this browser? In a file of its own, because the page "What Vidura reads" asks, and the rest (google.ts) is only fetched when somebody goes there.
import { demoAt } from './keep.ts';

const head = demoAt === null && 'document' in globalThis && !('Capacitor' in globalThis) ? document.querySelector<HTMLMetaElement>('meta[name=google-calendar]') : null, at = head?.dataset.at ?? '';
/** Empty: switched off. In the phone's own app the phone reads, and Google comes back to one address of ours and to no other. */
export const client: string = at && at === location.origin ? head!.content : '';

// ---- the way in (issue 171). Where this is set, Google is the only way in that anybody sees.
const key = demoAt === null && 'document' in globalThis && !('Capacitor' in globalThis) ? document.querySelector<HTMLMetaElement>('meta[name=google-way]') : null, site = key?.dataset.at ?? '';
/** The client id, at the one address that Google comes back to. Empty: switched off, and the ways from before stand there. */
export const way: string = site && site === location.origin ? key!.content : '';
/** Google is the way in, on this device. */
export const onlyGoogle: boolean = !!way;
export const ASKED = 'google-way', CAME = 'google-way-came';
/** The calendar and the way in both come back to /g. Whose answer it is, the question in this window says. */
export function whose(said: string): 'way' | 'calendar' {
  if (!client) return 'way'; if (!way) return 'calendar';
  try { const { state } = JSON.parse(sessionStorage.getItem(ASKED) ?? '{}') as { state?: unknown }; return typeof state === 'string' && state && new URLSearchParams(said).get('state') === state ? 'way' : 'calendar'; } catch { return 'calendar'; }
}
