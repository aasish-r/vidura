// Ties a phone to the engine: facts in, agenda out. Either side may be a stand-in in a test.
import type { Agenda, Bytes, Fact, Phone } from './index.ts';

/** What the engine offers to a phone. */
export interface Desk {
  /** File these. Answers with the ids that are on disk now, in one finished write each or all together. A fact seen before counts as filed.
   *  `bytes` fetches a shared file. */
  take(facts: Fact[], bytes: (id: string) => Promise<Bytes | null>): Promise<string[]>;
  /** Drawn now, and again whenever what is to ring has changed. */
  agenda(draw: (a: Agenda) => void): () => void;
}

/** Starts at once. Returns the way to stop. */
export function join(phone: Phone, desk: Desk): () => void {
  let busy = false, again = false, over = false;
  // One at a time, so a fact is never handed over twice while the first time is still being written.
  const empty = async () => {
    if (busy) { again = true; return; }
    busy = true;
    try {
      do {
        again = false;
        const waiting = await phone.inbox.take();
        if (over || !waiting.length) continue;
        const filed = await desk.take(waiting, (id) => phone.inbox.bytes(id));
        if (filed.length) await phone.inbox.done(filed);
      } while (again && !over);
    } catch { /* they are still in the inbox, and are tried again at the next nudge */ } finally { busy = false; }
  };
  const quiet = phone.on((n) => { if (n.is === 'facts') void empty(); });
  void empty();
  let next: Agenda | undefined, writing = false;
  const stop = desk.agenda((a) => {
    next = a;
    if (writing) return;
    writing = true;
    void (async () => {
      while (next && !over) { const now = next; next = undefined; await phone.reminders.set(now).catch(() => {}); }
      writing = false;
    })();
  });
  return () => { over = true; quiet(); stop(); };
}
