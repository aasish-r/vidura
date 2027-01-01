// What Vidura says about reading bank mail. Fetched with bank-mail.ts, and not at every opening.
import { inWords, upper } from './format.ts';

/** "HDFC, ICICI and SBI". */
const inList = (all: string[], last = 'and'): string => all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} ${last} ${all.at(-1)}`;

/** Only where there was a leave on this device. Google does not say why it ended, so a new password is one reason among others. */
const ENDED = 'Google no longer lets me read it here. Google does not say why: a new password can be the reason, or a leave that was taken back there.';

export const M = {
  filed: (added: number, here: number, unread: number, apart: number, by: [string, number][] = []) => [added ? `${added} ${added === 1 ? 'entry' : 'entries'} from your mail.` : '', here ? `${upper(inWords(here))} ${here === 1 ? 'was' : 'were'} here already.` : '',
    unread && by.length === 1 && by[0][0] && by[0][1] === unread ? `${upper(inWords(unread))} ${unread === 1 ? 'mail' : 'mails'} from ${by[0][0]} I could not read for certain, so I left ${unread === 1 ? 'it' : 'them'} out.` : unread ? `${upper(inWords(unread))} ${unread === 1 ? 'mail' : 'mails'} from your bank${by.length > 1 && by.every(([x]) => x) ? 's' : ''} I could not read for certain, so I left ${unread === 1 ? 'it' : 'them'} out${by.length > 1 && by.every(([x]) => x) ? `: ${by.map(([x, n]) => `${n} from ${x}`).join(', ')}` : ''}.` : '', apart ? `${upper(inWords(apart))} ${apart === 1 ? 'payment is' : 'payments are'} told by an app alone, and I wait for the bank’s word.` : ''].filter(Boolean).join(' '),
  theyWrote: (banks: string[]) => `${inList(banks)} wrote to you.`, noneFrom: (banks: string[]) => `I found no mail from ${inList(banks, 'or')}.`, none: 'I found no mail from a bank, a card or a payment app in the last 90 days.', elsewhere: 'Some of a bank’s mail is here, but it was written to another address, so I left it closed.',
  giveAddress: (banks: string[]) => `A bank writes only to an address that it has. Give ${banks.length ? inList(banks) : 'your bank'} your Gmail address, in its app, on its website or at a branch. If there is a switch for alerts by email, turn it on.`,
  orPaper: 'Until then, hand over a statement. It has every payment of its days.', orSay: 'Or tell me a payment when you make it, for example “Paid 600 for dinner”.',
  nothingNew: 'Nothing new from your bank.', asks: 'One account I do not know yet. I ask about it under the bell.', toTheEnd: 'I have read to the end.',
  /** Why a reading stopped before the end. Each is true of that one reason only. */
  stop: { limit: 'Google’s limit stopped me before the end. It lets me go on after a while.', line: 'The line to Google broke before the end.', time: 'I have not come to the end yet.', leave: 'Google’s leave ran out before the end.', no: 'Google does not let me read this mailbox now.', some: 'Google did not hand over a few of the mails. I ask for them once more.' },
  kept: 'What I read is kept.', goesOn: 'What I read is kept, and the next reading goes on from there.',
  nothingOlder: 'I found nothing more from your bank in the past year.', restLater: 'I have not read the whole year yet. The rest comes when you ask for it again.',
  wrote: (bank: string) => `${bank || 'A bank'} wrote to you.`, notYours: 'Then nothing of it counts.',
  stopped: 'I no longer read your mail, here or on your other devices.', whatOf: 'What shall become of the entries I read there?', keepThem: 'Keep them', takeOut: 'Take them out', tookOut: (n: number) => `${n} ${n === 1 ? 'entry is' : 'entries are'} out. What a statement or you yourself told stays. If I read your mail again later, these do not come back. A statement can bring them.`,
  ended: (when: string) => `Mail stopped on this phone ${when}.`, endedWhy: ENDED, endedHow: `${ENDED} You can connect it again under “What Vidura reads”.`, endedOk: 'Good to know',
  noneNote: 'Not connected on this phone yet', offer: (too: boolean) => `I can read your bank’s mail on this phone${too ? ' too' : ''}. Google asks you once for that, and then I read it here by myself.`,
  partNote: (n: number, when: string) => `${n ? `${n} ${n === 1 ? 'entry' : 'entries'}, last` : 'Last'} read ${when}, and not to the end yet`,
  readOn: (n: number, when: string) => `${n} ${n === 1 ? 'entry' : 'entries'}, last read ${when}`, lastRead: (when: string) => `Last read ${when}. Nothing from your bank yet`, lastSeen: (when: string) => `Last read ${when}. No payment found yet`, endedNote: (when: string) => `Stopped ${when}. Connect it again`,
};
