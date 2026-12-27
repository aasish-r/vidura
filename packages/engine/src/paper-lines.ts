// What is said while a paper is taken apart, and of what came of it. Fetched with what takes it apart (papers.ts), and not at every opening.
import { inWords, upper } from './format.ts';
import { SEALS } from './lines.ts';

export const PAPER = {
  filed: (n: number, added: number) => `${n} ${n === 1 ? 'entry' : 'entries'}. ${added === n ? (n === 1 ? 'It is new.' : 'All are new.') : added ? `${n - added} ${n - added === 1 ? 'was' : 'were'} here already.` : n === 1 ? 'It was here already.' : 'Every one was here already.'}`,
  corrected: (was: string, now: string) => `You said ${was}. The statement says ${now}, and I count ${now}.`, correctedMany: (n: number) => `I count ${inWords(n)} of them as the statement has them, and not as you said.`,
  gap: (days: string) => `No paper covers ${days}, so a payment may be missing.`,
  unread: (n: number) => `${upper(inWords(n))} ${n === 1 ? 'line' : 'lines'} I could not prove, so I left ${n === 1 ? 'it' : 'them'} out.`,
  here: (month?: string) => month ? `Your statement for ${month} is here.` : 'A statement is here.', shall: 'Shall I file it?',
  already: 'I have this paper already.', nothingKept: 'Then I have kept nothing from it.', noSum: 'This statement does not add up on my reading, so I have kept only the total and the due date.',
  rows: (rows: string[], more: number) => `${rows.length === 1 && !more ? 'This line on it I could not read' : `${upper(inWords(rows.length + more))} lines on it I could not read, such as`}: ${rows.map((r) => `"${r}"`).join(' and ')}.`,
  unreadable: 'I could not read this paper. It is kept as a file.',
  notRead: 'I have kept the file, but I could not read it.',
  again: 'I no longer have that paper open. Hand it over once more.',
  locked: (missing: string[]) => { const names = missing.map((m) => SEALS[m]).filter(Boolean); return `This file is locked, so I have only kept it.${names.length ? ` Banks make the password of facts like these: ${names.join(', ')}. They belong under Sealed.` : ''}`; },
  damaged: 'This file is damaged, so a date on it may be wrong. Shall I file it all the same?', days: (d: string[]) => `Is the first line from ${d.join(' or ')}?`,
  whose: (kind: 'account' | 'card', ends?: string, holder?: string) => `${holder ? `This paper is made out to ${holder}. ` : ''}Is the ${kind}${ends ? ` ending ${ends}` : ''} yours?`,
  which: (kind: 'account' | 'card', ends?: string) => `Which ${kind} is this${ends ? `, ending ${ends}` : ''}?`,
  option: { mine: 'Yes, mine', 'not mine': 'Not mine', new: 'A new one', file: 'File it', leave: 'Leave it' } as Record<string, string>,
  twoBalances: (name: string, day: string) => `Two papers give ${name} a different balance for ${day}. Which one is right?`, thisPaper: (n: string) => `${n}, on this paper`, earlierPaper: (n: string) => `${n}, on the earlier one`,
  /** Kept, and what is in it was not read. That is said, and so is what would have been read. */
  kept: (name: string, is: 'text' | 'picture' | 'file', labs?: true) => `I have kept ${name}. ${is === 'picture' ? 'It is a picture, and I cannot read what is in one.' : 'I could not read what is in it.'} What I can read is ${labs ? 'a lab’s report and ' : ''}a statement of a bank, a card or a payment app${is === 'text' ? '' : ', as a PDF with text in it'}.`,
};
