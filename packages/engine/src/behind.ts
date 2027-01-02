// The mail behind a payment: the one sentence of it that is kept in the record, and the id under which Gmail has the whole of it. Nobody knows from memory what 800 rupees in November were.
import type { Happening, Id } from '@vidura/core';
import type { MailOf } from './api.ts';
import type { MailKept } from './bank-mail.ts';
import type { Ctx } from './views/types.ts';

/** Google writes these ids as figures and a to f. Any other id is not one of Gmail's, and then there is nothing to open. */
const GMAIL = /^mail:([0-9a-f]{12,20})$/;
/** Somebody who stopped mail is not asked for a new yes by a button under an old payment: the sentence stays, and there is no mail to open. */
const on = (c: Pick<Ctx, 's'>): boolean => { const t = c.s.find('reads:mail'); return !!t && t.state !== 'dropped'; };
export function mailOf(c: Pick<Ctx, 'mailbox' | 's'>, id: Id, words: string | undefined): MailOf | undefined { const gmail = id.startsWith('mail:') && on(c) ? GMAIL.exec(id)?.[1] : undefined, box = gmail && c.mailbox?.(gmail); return id.startsWith('mail:') && (words || gmail) ? { ...(words ? { words } : {}), ...(gmail ? { gmail } : {}), ...(box ? { box } : {}) } : undefined; }
/** In which mailbox this device found that mail. Nothing where another device read it: its address is not handed on. */
export const boxOf = (boxes: MailKept['boxes'], gmail: string): string | undefined => Object.entries(boxes ?? {}).find(([, ids]) => ids.includes(gmail))?.[0];
/** All mails that told of it. The bank's own word comes before that of a payment app. */
export const mailsOf = (c: Pick<Ctx, 'mailbox' | 's'>, h: Happening | undefined): MailOf[] => [...h?.from ?? []].sort((a, b) => Number(b.as === 'bank mail') - Number(a.as === 'bank mail')).flatMap((s) => mailOf(c, s.id, s.words) ?? []);
