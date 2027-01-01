// `@vidura/money/fixtures`: invented papers for the tests of other packages. Node only, and never in the app.
// With this imported, `readPaper` works with `thread: 'here'`.
import '../../src/pdf-thread.ts';
export { accountPdf, appPdf, cardPdf, SHAPES, type Account, type Card, type Tx } from './banks.ts';
export { month, SECRETS } from './month.ts';
export { mail, MAILS, ME, signed } from './mails.ts';
export { COUNTS, playClock, playGmail, playLimit, REFUSED, unitsOf } from './gmail.ts';

/** Any PDF from words that are put somewhere on a page: a letter, or a lab's report. */
export { type Page, type Word, writePdf } from './pdf-writer.ts';
export { BIG, type LabCase, labReport, LABS } from './labs.ts';
export { quietPdf } from './pdf-noise.ts';
export { mailbox } from './mailbox.ts';
