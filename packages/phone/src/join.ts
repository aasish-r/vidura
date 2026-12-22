// Ties a phone to the engine: facts in, agenda out. Either side may be a stand-in in a test.
import type { Agenda, Bytes, Fact, Phone, SourceName } from './index.ts';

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

/** Keeps the phone reading what the person switched on, and nothing else. Call what it returns with the whole list, each time the list is drawn.
 *  The first list is what was on already: it is read, and nobody is asked. A source that is new after that was switched on just now, so then the phone may ask. */
export function reader(phone: Phone, take: (facts: Fact[]) => Promise<unknown>): (names: SourceName[]) => Promise<void> {
  let last: string[] | undefined, after: Promise<void> = Promise.resolve();
  const now = async (names: SourceName[]) => {
    const before = last; last = names;
    if (before && names.join() === before.join()) return;
    const fresh = before ? names.filter((n) => !before.includes(n)) : [];
    if (fresh.length) await phone.sources.ask(fresh);
    await phone.sources.follow(names);
    const facts = names.length ? await phone.sources.read(names) : [];
    if (facts.length) await take(facts);
  };
  return (names) => (after = after.then(() => now(names)).catch(() => {}));      // what could not be read is not known, and is read again when the app opens
}
