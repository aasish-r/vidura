// What Vidura says about reading bank mail. Fetched with bank-mail.ts, and not at every opening.
import { inWords, upper } from './format.ts';

/** "HDFC, ICICI and SBI". */
const inList = (all: string[], last = 'and'): string => all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} ${last} ${all.at(-1)}`;

export const M = {
  filed: (added: number, here: number, unread: number, apart: number, by: [string, number][] = []) => [added ? `${added} ${added === 1 ? 'entry' : 'entries'} from your mail.` : '', here ? `${upper(inWords(here))} ${here === 1 ? 'was' : 'were'} here already.` : '',
    unread && by.length === 1 && by[0][0] && by[0][1] === unread ? `${upper(inWords(unread))} ${unread === 1 ? 'mail' : 'mails'} from ${by[0][0]} I could not read for certain, so I left ${unread === 1 ? 'it' : 'them'} out.` : unread ? `${upper(inWords(unread))} ${unread === 1 ? 'mail' : 'mails'} from your bank${by.length > 1 && by.every(([x]) => x) ? 's' : ''} I could not read for certain, so I left ${unread === 1 ? 'it' : 'them'} out${by.length > 1 && by.every(([x]) => x) ? `: ${by.map(([x, n]) => `${n} from ${x}`).join(', ')}` : ''}.` : '', apart ? `${upper(inWords(apart))} ${apart === 1 ? 'payment is' : 'payments are'} told by an app alone, and I wait for the bank’s word.` : ''].filter(Boolean).join(' '),
  theyWrote: (banks: string[]) => `${inList(banks)} wrote to you.`, noneFrom: (banks: string[]) => `I found no mail from ${inList(banks, 'or')}.`, none: 'I found no mail from a bank, a card or a payment app in the last 90 days.', elsewhere: 'Some of a bank’s mail is here, but it was written to another address, so I left it closed.',
  giveAddress: (banks: string[]) => `A bank writes only to an address that it has. Give ${banks.length ? inList(banks) : 'your bank'} your Gmail address, in its app, on its website or at a branch. If there is a switch for alerts by email, turn it on.`,
  orPaper: 'Until then, hand over a statement. It has every payment of its days.', orSay: 'Or tell me a payment when you make it, for example “Paid 600 for dinner”.',
  nothingNew: 'Nothing new from your bank.', asks: 'One account I do not know yet. I ask about it under the bell.', later: 'Google gave no more for now. The rest comes with the next reading.',
  nothingOlder: 'I found nothing more from your bank in the past year.', restLater: 'I have not read the whole year yet. The rest comes when you ask for it again.',
  wrote: (bank: string) => `${bank || 'A bank'} wrote to you.`, notYours: 'Then nothing of it counts.',
  stopped: 'I no longer read your mail.', whatOf: 'What shall become of the entries I read there?', keepThem: 'Keep them', takeOut: 'Take them out', tookOut: (n: number) => `${n} ${n === 1 ? 'entry is' : 'entries are'} out. What a statement or you yourself told stays. If I read your mail again later, these do not come back. A statement can bring them.`,
  ended: (when: string) => `Mail stopped ${when}.`, endedHow: 'Google no longer lets me read it. That happens after a new password, for one. You can connect it again under “What Vidura reads”.', endedOk: 'Good to know',
  readOn: (n: number, when: string) => `${n} ${n === 1 ? 'entry' : 'entries'}, last read ${when}`, lastRead: (when: string) => `Last read ${when}. Nothing from your bank yet`, lastSeen: (when: string) => `Last read ${when}. No payment found yet`, endedNote: (when: string) => `Stopped ${when}. Connect it again`,
};
