// The rules for reading a mailbox, for work with no screen. Bundled into one plain script: Kotlin calls `mailStart`, fetches what it is told to, and hands the answers to `mailNext` until it is done.
// There is no page here, no network, no clock and no file. What comes out is what the mails said happened, and no mail.
import { type Asked, gmailReader } from '@vidura/money/gmail';

let r: ReturnType<typeof gmailReader> | undefined;
Object.assign(globalThis, {
  mailStart: (since: string) => { r = gmailReader(JSON.parse(since) as { after?: number; have?: string[] }); return JSON.stringify(r.start()); },
  mailNext: (answers: string) => { if (!r) throw new Error('not started'); return JSON.stringify(r.next(JSON.parse(answers) as Asked[])); },
});
