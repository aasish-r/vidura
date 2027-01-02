// The mail behind a payment: the one sentence of it that is kept in the record, and the id under which Gmail has the whole of it. Nobody knows from memory what 800 rupees in November were.
import type { Happening, Id } from '@vidura/core';
import type { MailOf } from './api.ts';

/** Google writes these ids as figures and a to f. Any other id is not one of Gmail's, and then there is nothing to open. */
const GMAIL = /^mail:([0-9a-f]{12,20})$/;
export function mailOf(id: Id, words: string | undefined): MailOf | undefined { const gmail = id.startsWith('mail:') ? GMAIL.exec(id)?.[1] : undefined; return id.startsWith('mail:') && (words || gmail) ? { ...(words ? { words } : {}), ...(gmail ? { gmail } : {}) } : undefined; }
/** All mails that told of it. The bank's own word comes before that of a payment app. */
export const mailsOf = (h: Happening | undefined): MailOf[] => [...h?.from ?? []].sort((a, b) => Number(b.as === 'bank mail') - Number(a.as === 'bank mail')).flatMap((s) => mailOf(s.id, s.words) ?? []);
