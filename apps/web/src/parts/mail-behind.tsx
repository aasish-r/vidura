// The mail behind a payment: the sentence of it that is kept, and a way to the whole of it in Gmail. Nothing of Vidura goes along but the id that Google itself gave that mail.
import type { Asks, MailOf } from '@vidura/engine';
import { COPY } from '../copy.ts';

/** Gmail's own address of one mail. `box` is the address of its mailbox, and Gmail then opens that account where several are signed in. Without it, as for a mail that another device read, Gmail opens the first. On a phone the browser opens it and not the Gmail app, which would show its inbox (Way.kt). */
export const mailAt = (id: string, box?: string): string => `https://mail.google.com/mail/${box ? `?authuser=${encodeURIComponent(box)}` : 'u/0/'}#all/${id}`;
export const OpenMail = ({ of }: { of?: MailOf | null }) => (of?.gmail ? <a class="used" href={mailAt(of.gmail, of.box)} target="_blank" rel="noopener noreferrer">{COPY.openMail}</a> : null);
export const MailBehind = ({ of }: { of?: MailOf | null }) => (of ? <div class="mail-behind">{of.words && <p dir="auto">{COPY.mailSays(of.words)}</p>}<OpenMail of={of} /></div> : null);
/** One line of a question with its mail. The newest shows it at once, and every other when somebody asks. */
export const PaidLine = ({ text, mail, first }: { text: string; mail?: MailOf | null; first?: boolean }) => (
  <li><span dir="auto">{text}</span>{mail && (first ? <MailBehind of={mail} /> : <details class="mail-more"><summary>{COPY.theMail}</summary><MailBehind of={mail} /></details>)}</li>
);
/** Which mail belongs to the first line behind the tap. */
export const restFrom = (asks: Asks): number => asks.shown?.length ?? 1;
