// Is bank mail offered here? In a file of its own, because the start and the page "What Vidura reads" ask, and the rest (mail.ts, screens/you/mail-row.tsx) is only fetched where it is.
import { demoAt } from './keep.ts';

const head = demoAt === null && 'document' in globalThis ? document.querySelector<HTMLMetaElement>('meta[name=google-mail]') : null, given = head?.content ?? '', at = head?.dataset.at ?? '', shell = 'Capacitor' in globalThis;
/** As with the calendar (google-on.ts): whoever opens /m#try is offered it in this browser before everybody is. It is no secret and protects nothing. */
const TRY = 'mail-try', all = head?.dataset.for === 'all';
const trying = (): boolean => { try { return localStorage.getItem(TRY) === 'yes'; } catch { return false; } };
export const mayTry = (): void => { try { localStorage.setItem(TRY, 'yes'); } catch { /* then it is not offered */ } };
/** The id is there, and this is the address that Google comes back to. In the phone's own app the phone reads, and not the page. */
export const here: string = !shell && at && at === location.origin ? given : '';
/** Empty: switched off, and nothing offers it. */
export const client: string = all || trying() ? here : '';
/** Google comes back to one address and no other. At any other of ours the page says where that is, and offers nothing. */
export const elsewhere: string = !shell && all && given && at && at !== location.origin ? at : '';
/** In the phone's app, once Google knows it. There the phone reads by itself, and the page only shows it. */
export const byPhone = shell && given === 'app';
