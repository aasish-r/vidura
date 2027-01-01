// Apart from bank-mail.ts, which is fetched with its rules: the page that explains what went wrong asks the same.
import type { MailKept } from './bank-mail.ts';

/** An end that stands where nothing was ever read is no end. Until 1 January 2027 a phone wrote one down when mail was switched on and nobody had said yes to it there. Such a line comes right when it is read. */
export const mended = (k: MailKept): MailKept => { if (!k.ended || k.after !== undefined || k.part !== undefined || k.looked || k.have.length) return k; const { ended: _, ...rest } = k; return { ...rest, none: true }; };
