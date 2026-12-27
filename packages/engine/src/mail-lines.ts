// What Vidura says about reading bank mail. Fetched with bank-mail.ts, and not at every opening.
import { inWords, upper } from './format.ts';

export const M = {
  filed: (added: number, here: number, unread: number, apart: number) => [added ? `${added} ${added === 1 ? 'entry' : 'entries'} from your mail.` : '', here ? `${upper(inWords(here))} ${here === 1 ? 'was' : 'were'} here already.` : '',
    unread ? `${upper(inWords(unread))} ${unread === 1 ? 'mail' : 'mails'} from your bank I could not read for certain, so I left ${unread === 1 ? 'it' : 'them'} out.` : '', apart ? `${upper(inWords(apart))} ${apart === 1 ? 'payment is' : 'payments are'} told by an app alone, and I wait for the bank’s word.` : ''].filter(Boolean).join(' '),
  nothingNew: 'Nothing new from your bank.', asks: 'One account I do not know yet. I ask about it under the bell.', later: 'Google gave no more for now. The rest comes with the next reading.',
  wrote: (bank: string) => `${bank || 'A bank'} wrote to you.`, notYours: 'Then nothing of it counts.',
  stopped: 'I no longer read your mail.', whatOf: 'What shall become of the entries I read there?', keepThem: 'Keep them', takeOut: 'Take them out', tookOut: (n: number) => `${n} ${n === 1 ? 'entry is' : 'entries are'} out. What a statement or you yourself told stays. If I read your mail again later, these do not come back. A statement can bring them.`,
  ended: (when: string) => `Mail stopped ${when}.`, endedHow: 'Google no longer lets me read it. That happens after a new password, for one. You can connect it again under “What Vidura reads”.', endedOk: 'Good to know',
  readOn: (n: number, when: string) => `${n} ${n === 1 ? 'entry' : 'entries'}, last read ${when}`, lastRead: (when: string) => `Last read ${when}. Nothing from your bank yet`, endedNote: (when: string) => `Stopped ${when}. Connect it again`,
};
