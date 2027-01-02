// Money and papers. Two halves: reading a stranger's file or mail into facts, and turning facts into records for one change.
// Nothing here writes, waits for a screen or speaks: the engine commits the records and the assistant finds the words.
export { digitsOf, estimate, isCurrency, parseMinor, type Money, type Rates } from './money.ts';
export { LINES, type Kind, type LineId, type Pack, type SaidPack, type Secret } from './pack.ts';
export * as packs from './packs/index.ts';
export * as saidPacks from './packs/said.ts';
export type { Secrets } from './passwords.ts';
export { LIMITS, type Thread } from './pdf.ts';
export { pdfThread } from './thread.ts';
export { idOf, readPaper, type ReadWith } from './read.ts';
export type { Due, Line, Paper, Statement } from './statement.ts';
export type { Known, PaperKnown } from './draft.ts';
export { empty, propose, type Answers, type Filing, type Need } from './file.ts';
export { closes, explain, parted } from './explain.ts';
export { gaveBack, owedBy, lastTime, past, share, sort, sharedOut } from './categories.ts';
export { askedOn, doubt, TAP, teach, type Doubt } from './teach.ts';
export { UNSORTED } from './unsorted.ts';
export { answerName, askName, type NameAsk, named, nameOn, type Said, type Sorted, sortNames } from './names.ts';
export { byHand, byName, isPayee, PAYEE, saidName } from './payee-id.ts';
/** For a payment that was said: the same lines and the same shops as one that was read. */
export { balanceOf, Draft, moves } from './draft.ts';
export { commitTo, repeats, type Repeat } from './ahead.ts';
export { banksIn, sendersOf } from './posts.ts';
export { fromGmail, readMail, type Mail, type MailFact } from './mail.ts';
export { type Asked, GMAIL, gmailReader, LEAVE, type Pace, pace, readBox, type ReadBox as MailBox, type Told as MailTold } from './gmail.ts';
export { proposeMail, type MailFiling, type MailWith } from './mail-file.ts';
export { isPlace, notBill } from './own.ts';
export { called, type Loose } from './whose.ts';
