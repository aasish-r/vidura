// The rules for reading a mailbox, for work with no screen. Bundled into one plain script: Kotlin calls `mailStart`, fetches what it is told to, and hands the answers to `mailNext` until it is done.
// There is no page here, no network and no file, and the time is told by Kotlin. What comes out is what the mails said happened, and no mail.
import { type Asked, gmailReader } from '@vidura/money/gmail';

let r: ReturnType<typeof gmailReader> | undefined;
Object.assign(globalThis, {
  mailStart: (since: string, at = 0) => { r = gmailReader(JSON.parse(since) as { after?: number; have?: string[]; hard?: string[] }); return JSON.stringify(r.start(at)); },
  mailNext: (answers: string, at = 0) => { if (!r) throw new Error('not started'); return JSON.stringify(r.next(JSON.parse(answers) as Asked[], at)); },
  /** Its time is over. What was read until then comes out, and the next reading goes on from there. */
  mailStop: () => { if (!r) throw new Error('not started'); return JSON.stringify(r.stop('time')); },
});
