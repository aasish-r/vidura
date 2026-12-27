// Is Google's calendar offered in this browser? In a file of its own, because the page "What Vidura reads" asks, and the rest (google.ts) is only fetched when somebody goes there.
import { demoAt } from './keep.ts';

const head = demoAt === null && 'document' in globalThis && !('Capacitor' in globalThis) ? document.querySelector<HTMLMetaElement>('meta[name=google-calendar]') : null, at = head?.dataset.at ?? '';
/** Empty: switched off. In the phone's own app the phone reads, and Google comes back to one address of ours and to no other. */
export const client: string = at && at === location.origin ? head!.content : '';
