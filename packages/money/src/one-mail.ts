// One whole mail, to be looked at by the person and by nobody else. It is fetched at a tap, is in no record and on no disk, and is gone when it is closed.
// What comes out is words. No script, no picture, no form and no link of a mail has a way through: `plain` leaves every tag behind, and the page draws the rest as text.
import { type GmailPart, fromGmail, plain } from './mail.ts';
import { header } from './signed.ts';
import { clean } from './text.ts';

export interface OneMail { from: string; on: string; subject: string; lines: string[]; /** It was longer than is shown. */ cut?: true }
/** Google's own numbers of its mails. */
export const IS_ID = /^[0-9a-f]{12,20}$/;
/** What to ask for, below `GMAIL`. The same question as when it was read. */
export const pathOf = (id: string): string => `messages/${id}?format=full&fields=id,payload`;
const MOST = 4000;
/** Nothing, when the answer is about another mail or holds no words. */
export function oneMail(body: unknown, id: string): OneMail | undefined {
  const b = body as { id?: unknown; payload?: GmailPart } | null; if (!b || b.id !== id) return undefined;
  const m = fromGmail({ id, ...(b.payload ? { payload: b.payload } : {}) }), all = plain(m), lines = all.split(' | ').map((x) => x.trim()).filter(Boolean); if (!lines.length) return undefined;
  return { from: clean(header(m, 'from'), 200), on: clean(header(m, 'date'), 60).replace(/(\d\d:\d\d):\d\d.*$/, '$1'), subject: clean(header(m, 'subject'), 300), lines, ...(all.length >= MOST ? { cut: true as const } : {}) };
}
