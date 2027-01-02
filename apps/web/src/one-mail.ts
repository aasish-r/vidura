// A mail that somebody looks at, in the browser and in the phone's app. It lives in this signal and nowhere else: not in the records, not in storage, not in the address, and no question to the AI has it.
import { signal } from '@preact/signals';
import { type OneMail, oneMail } from '@vidura/money/one-mail';
import type { MailOf } from '@vidura/engine';
import { byPhone, mailClient } from './google-on.ts';
import { phone } from './phone.ts';

export type Look = { id: string } & ({ is: 'here'; mail: OneMail } | { is: 'asks' | 'leave' | 'no' | 'gone' | 'line' | 'empty' });
export const looking = signal<Look | undefined>(undefined);
/** Can this device fetch one? An app from before this cannot, and there the link stays. */
export const canLook = async (): Promise<boolean> => !!mailClient || (byPhone && !!(await phone).sources.one);
let leaves: (() => void) | undefined;
/** In a browser closing it loads the page afresh, because only that takes its right to speak to Gmail away. */
export const close = (): void => { looking.value = undefined; leaves?.(); };

function came(id: string, status: number, body: unknown): void {
  if (looking.value?.id !== id) return;                                     // closed, or another one was opened meanwhile
  const mail = status === 200 ? oneMail(body, id) : undefined;
  looking.value = mail ? { id, is: 'here', mail } : { id, is: status === 200 ? 'empty' : status === 404 ? 'gone' : status === 401 || status === 403 ? 'leave' : 'line' };
}
export const fromPage = async (id: string, status: number, body: unknown, after: () => void): Promise<void> => { leaves = after; came(id, status, body); };

/** A tap on "Open the mail". */
export async function look(of: MailOf): Promise<void> {
  const id = of.gmail!; looking.value = { id, is: 'asks' };
  if (!byPhone) { const { toOne } = await import('./mail.ts'); await toOne({ id, hash: location.hash || '#/', quiet: true, ...(of.box ? { box: of.box } : {}) }); return; }
  try { const a = await (await phone).sources.one!(id); if (a.leave) { looking.value = { id, is: 'leave' }; return; } came(id, a.status ?? 0, a.body === undefined ? undefined : JSON.parse(a.body) as unknown); } catch { came(id, 0, undefined); }
}
/** Google's page, and then the mail by itself. */
export async function askAndLook(of: MailOf): Promise<void> {
  if (!byPhone) { const { toOne } = await import('./mail.ts'); await toOne({ id: of.gmail!, hash: location.hash || '#/', ...(of.box ? { box: of.box } : {}) }); return; }
  const a = await (await phone).sources.ask(['mail']); if (a.mail === 'yes') await look(of); else looking.value = { id: of.gmail!, is: 'no' };
}

const NOT = 'mail-not-opened';
/** In a browser a no of Google's comes to a page that is loaded afresh. Only the number of the mail goes along, and for one page. */
export const notOpened = (id: string): void => { try { sessionStorage.setItem(NOT, id); } catch { /* then it is not said */ } };
try { const id = sessionStorage.getItem(NOT); if (id) { sessionStorage.removeItem(NOT); looking.value = { id, is: 'no' }; } } catch { /* nothing to say */ }
