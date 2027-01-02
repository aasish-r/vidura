// The mail behind a payment: the sentence of it that is kept, and the whole of it at a tap (one-mail.tsx).
import type { MailOf } from '@vidura/engine';
import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { COPY } from '../copy.ts';

const part = signal<typeof import('./one-mail.tsx') | undefined>(undefined);
export const OpenMail = ({ of }: { of?: MailOf | null }) => {
  useEffect(() => { if (of?.gmail) void import('./one-mail.tsx').then((m) => { part.value = m; }); }, [of?.gmail]);
  const It = part.value?.OpenMail; return of?.gmail && It ? <It of={of} /> : null;
};
export const MailBehind = ({ of }: { of?: MailOf | null }) => (of ? <div class="mail-behind">{of.words && <p dir="auto">{COPY.mailSays(of.words)}</p>}<OpenMail of={of} /></div> : null);
