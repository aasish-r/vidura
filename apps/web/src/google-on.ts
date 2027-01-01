// Is Google's calendar offered in this browser? In a file of its own, because the page "What Vidura reads" asks, and the rest (google.ts) is only fetched when somebody goes there.
import { signal } from '@preact/signals';
import { demoAt } from './keep.ts';

const inApp = 'Capacitor' in globalThis, meta = (name: string) => (demoAt === null && 'document' in globalThis ? document.querySelector<HTMLMetaElement>(`meta[name=google-${name}]`) : null);
const head = inApp ? null : meta('calendar'), at = head?.dataset.at ?? '';
/** Whoever opens /calendar#try is offered it in this browser before everybody is. It is no secret and protects nothing: it only keeps a first try from being shown to people who did not ask for it. */
const TRY = 'google-try';
const trying = (): boolean => { try { return localStorage.getItem(TRY) === 'yes'; } catch { return false; } };
export const mayTry = (): void => { try { localStorage.setItem(TRY, 'yes'); } catch { /* then it is not offered */ } };
/** The id is there, and Google comes back to one address of ours and to no other. In the phone's own app the phone reads. */
export const given: string = at && at === location.origin ? head!.content : '';
/** Empty: nothing offers it. */
export const client: string = head?.dataset.for === 'all' || trying() ? given : '';
/** What a reading came to waits here for the page after it. Asked before google.ts is fetched, which nobody else needs. */
export const SAID = 'google-came';
export const saidWaits = (): boolean => { try { return !!client && !!sessionStorage.getItem(SAID); } catch { return false; } };
/** This page came back from Google and is about to be loaded afresh. It offers nothing, and what is to be said is for the page after it. */
export const passing = signal(false);

// ---- the way in (issue 171). Where this is set, Google is the only way in that anybody sees.
/** The app's own trials on an emulator, where no Google is, begin with the ways from before. It is said on the device itself, opens nothing and protects nothing: the locks of those ways are what they were. */
const asBefore = (): boolean => { try { return localStorage.getItem('ways-before') === 'yes'; } catch { return false; } };
const key = meta('way');
export const site: string = key?.dataset.at ?? '';
/** The client id, at the one address that Google comes back to. In the phone's app Google's own sheet asks and no address is needed: there it only says that this is the way in. Empty: switched off, and the ways from before stand there. */
export const way: string = site && (inApp ? !asBefore() : site === location.origin) ? key!.content : '';
/** The one address that Google comes back to, where this is another one of ours. Nobody begins here: what they write would reach no other device (decision 240). Empty anywhere else, and in the phone's app. */
export const livesAt: string = !inApp && key?.content && site && site !== location.origin ? site : '';
/** Google is the way in, on this device. */
export const onlyGoogle: boolean = !!way;
/** The pages of the ways from before: a key on paper, a code between two devices, "I have used Vidura before". Where Google is the way in no address opens them. */
export const SHUT: readonly string[] = ['recovery', 'link', 'enter'];
export const ASKED = 'google-way', CAME = 'google-way-came';

// ---- the mail of banks (issue 78). The rest of it (mail.ts, screens/you/mail-row.tsx) is only fetched where it is.
const mail = meta('mail'), mailId = mail?.content ?? '', mailAt = mail?.dataset.at ?? '', hereToo = 'location' in globalThis && mailAt === location.origin;
/** Empty: switched off, or not the address that Google comes back to, and nothing offers it. In the phone's own app the phone reads, and not the page. */
export const mailClient: string = !inApp && mailAt && hereToo ? mailId : '';
/** Google comes back to one address and no other. At any other of ours the page says where that is, and offers nothing. */
export const elsewhere: string = !inApp && mailId && !hereToo ? mailAt : '';
/** Where mail can be read when this page or this app cannot. */
export const mailSite: string = mailId ? mailAt : '';
/** In the phone's app, once Google knows it. There the phone reads by itself, and the page only shows it. */
export const byPhone = inApp && mailId === 'app';
