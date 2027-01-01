// How it stands with reading mail in this window, and what came of it: for the row of "What Vidura reads", for the page of money, and for whoever wants to load the page afresh.
// In a file of its own, because the phone's side says it too and needs nothing else of mail.ts.
import { signal } from '@preact/signals';

export const came = signal<{ line: string; change?: string; revoke?: true } | undefined>(undefined);
/** Mail is being read, by this page or by the phone. Nothing may load the page afresh meanwhile: in a browser the leave would be gone with it. */
export const reading = signal(false);
/** How many mails were looked at, and how many there are once that is known. A page that reads says it. */
export const far = signal<{ read: number; of?: number } | undefined>(undefined);
