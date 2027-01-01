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
  /** Most likely a payment: it stands among the entries, and somebody has to look. */
  payment: 'A payment', likely: 'I read this in your bank’s mail and am not certain. Is it right?', more: (n: number) => `${n} more after this one.`, right: 'Yes', wrong: 'No, take it out', check: (n: number) => `${n === 1 ? 'One of them is' : `${n} of them are`} only likely: please check ${n === 1 ? 'it' : 'them'} among the entries.`,
  nothingNew: 'Nothing new from your bank.', asks: 'One account I do not know yet. I ask about it under the bell.',
  /** Payments that were found and count as soon as it is known whose account that is. */
  found: (n: number) => `${n} ${n === 1 ? 'payment' : 'payments'} found`, wait: (n: number, more: boolean) => `One account I do not know yet, and ${n}${more ? ' more' : ''} ${n === 1 ? 'payment waits' : 'payments wait'} for it.`, toTheEnd: 'I have read to the end.',
  /** Why a reading stopped before the end. Each is true of that one reason only. */
  stop: { limit: 'Google’s limit stopped me before the end. It lets me go on after a while.', line: 'The line to Google broke before the end.', time: 'I have not come to the end yet.', leave: 'Google’s leave ran out before the end.', no: 'Google does not let me read this mailbox now.', some: 'Google did not hand over a few of the mails. I ask for them once more.', search: 'Google refused every search for your bank’s mail, so I could not look for new ones.' },
  /** Part of the mailbox was not looked at. That is said as long as it is so. */
  notSought: (banks: string[]) => `Google refused my search for mail from ${banks.length > 4 ? `${banks.slice(0, 3).join(', ')} and ${banks.length - 3} others` : inList(banks)}, so I may not have all of it.`, askAgain: 'Everything else was read. I ask for the rest with the next reading.',
/** What became of the mails, in numbers that add up. `opened`: from a bank, a card or a payment app, left out where nobody counted them. */
  nothingBecause: (n: { seen: number; opened?: number; out: number; here: number; unread: number; apart: number; others: number }) => {
    const of = (x: number, one: string, many: string) => (x > 0 ? `${x} ${x === 1 ? one : many}` : ''), known = n.out + n.here + n.apart, counted = n.opened !== undefined, silent = (n.opened ?? 0) - n.unread - known, rest = n.seen - n.others - (n.opened ?? n.unread + known);
    return [`I looked at ${n.seen} ${n.seen === 1 ? 'mail' : 'mails'} and made no new entry.`, counted ? `${n.opened} ${n.opened === 1 ? 'was' : 'were'} from a bank, a card or a payment app${n.opened ? `: ${Math.max(0, n.opened! - n.unread)} understood, ${n.unread} not` : ''}.` : of(n.unread, 'from your bank I could not read for certain.', 'from your bank I could not read for certain.'),
      of(n.out, 'tells of an entry that was taken out before. It does not come back from mail, but a statement can bring it.', 'tell of entries that were taken out before. These do not come back from mail, but a statement can bring them.'), of(n.here, 'tells of an entry that is here already.', 'tell of entries that are here already.'), of(n.apart, 'is from a payment app alone, and I wait for the bank’s word.', 'are from a payment app alone, and I wait for the bank’s word.'), counted ? of(silent, 'told of no payment that was made.', 'told of no payment that was made.') : '',
      of(n.others, 'was written to another address, so I left it closed.', 'were written to another address, so I left them closed.'), counted ? of(rest, 'was a code, or not proven to come from a bank, so I left it closed.', 'were codes, or not proven to come from a bank, so I left them closed.') : rest > 0 ? `What became of ${rest === n.seen ? 'them' : `the other ${rest}`} I did not count then.` : ''].filter(Boolean).join(' ');
  },
  /** The reader has learned, and everything is looked at once more by itself. */
  looksAgain: 'I can read more of your bank’s mail now. The next reading looks at all of it once more.', better: (n: number) => `I can read more of your bank’s mail now, so I looked at all of it once more: ${n ? `${n} new ${n === 1 ? 'entry' : 'entries'}` : 'no new entry'}.`,
  kept: 'What I read is kept.', goesOn: 'What I read is kept, and the next reading goes on from there.',
  nothingOlder: 'I found nothing more from your bank in the past year.', restLater: 'I have not read the whole year yet. The rest comes when you ask for it again.',
  wrote: (bank: string) => `${bank || 'A bank'} wrote to you.`, notYours: 'Then nothing of it counts.',
  stopped: 'I no longer read your mail, here or on your other devices.', whatOf: 'What shall become of the entries I read there?', keepThem: 'Keep them', takeOut: 'Take them out', tookOut: (n: number) => `${n} ${n === 1 ? 'entry is' : 'entries are'} out. What a statement or you yourself told stays. If I read your mail again later, these do not come back. A statement can bring them.`,
  ended: (when: string) => `Mail stopped on this phone ${when}.`, endedWhy: ENDED, endedHow: `${ENDED} You can connect it again under “What Vidura reads”.`, endedOk: 'Good to know',
  noneNote: 'Not connected on this phone yet', offer: (too: boolean) => `I can read your bank’s mail on this phone${too ? ' too' : ''}. Google asks you once for that, and then I read it here by myself.`,
  partNote: (n: number, when: string) => `${n ? `${n} ${n === 1 ? 'entry' : 'entries'}, last` : 'Last'} read ${when}, and not to the end yet`,
  readOn: (n: number, when: string) => `${n} ${n === 1 ? 'entry' : 'entries'}, last read ${when}`, lastRead: (when: string) => `Last read ${when}. Nothing from your bank yet`, lastSeen: (when: string) => `Last read ${when}. No payment found yet`, endedNote: (when: string) => `Stopped ${when}. Connect it again`,
};
