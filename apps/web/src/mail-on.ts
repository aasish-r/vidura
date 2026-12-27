// Is bank mail offered here? In a file of its own, because the start and the page "What Vidura reads" ask, and the rest (mail.ts, screens/you/mail-row.tsx) is only fetched where it is.
import { demoAt } from './keep.ts';

const head = demoAt === null && 'document' in globalThis ? document.querySelector<HTMLMetaElement>('meta[name=google-mail]') : null, given = head?.content ?? '', at = head?.dataset.at ?? '', shell = 'Capacitor' in globalThis;
/** Empty: switched off, and nothing offers it. In the phone's own app the phone reads, and not the page. */
export const client: string = !shell && at && at === location.origin ? given : '';
/** Google comes back to one address and no other. At any other of ours the page says where that is, and offers nothing. */
export const elsewhere: string = !shell && given && at && at !== location.origin ? at : '';
/** In the phone's app, once Google knows it. There the phone reads by itself, and the page only shows it. */
export const byPhone = shell && given === 'app';
