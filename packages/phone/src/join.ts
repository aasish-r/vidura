// Ties a phone to the engine: facts in, agenda out. Either side may be a stand-in in a test.
import type { Agenda, Bytes, Fact, MailAsked, Phone, SourceName, SourceState, Watched } from './index.ts';

/** What the engine offers to a phone. */
export interface Desk {
  /** File these. Answers with the ids that are on disk now, in one finished write each or all together. A fact seen before counts as filed.
   *  `bytes` fetches a shared file. */
  take(facts: Fact[], bytes: (id: string) => Promise<Bytes | null>): Promise<string[]>;
  /** Drawn now, and again whenever what is to ring has changed. */
  agenda(draw: (a: Agenda) => void): () => void;
  /** The phone has the agenda that was drawn last. */
  handed?(): void;
  /** What to look for while the app is closed. The whole list each time, and an empty one ends it. */
  news?(draw: (all: Watched[]) => void): () => void;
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
      while (next && !over) { const { focus, ...rings } = next; next = undefined; await phone.reminders.set(rings).then(() => { desk.handed?.(); }).catch(() => {}); await phone.focus?.set(focus ?? null).catch(() => { /* then nothing is asked, and the hours ring all the same */ }); }
      writing = false;
    })();
  });
  const deaf = phone.news && desk.news?.((all) => { void phone.news!.set(all).catch(() => { /* with the next one. Until then the phone looks as before, or not at all */ }); });
  return () => { over = true; quiet(); stop(); deaf?.(); };
}

/** Whether a fact holds anything. An empty one says that the source was read and nothing was there. */
const holds = (f: Fact): boolean => {
  switch (f.source) {
    case 'calendar': return f.body.events.length > 0; case 'sleep': return f.body.nights.length > 0; case 'weight': return f.body.readings.length > 0;
    case 'steps': case 'cycle': return f.body.days.length > 0; case 'exercise': return f.body.sessions.length > 0;
    // Without a leave nothing was read, and what counts is the leave itself: else the way to Google's page would never be offered again.
    case 'mail': return f.body.end !== 'none' && (f.body.end !== 'ended' || !!f.body.why); default: return true;
  }
};
export interface Reader {
  /** The whole list of what is switched on, each time it is drawn. */
  list(names: SourceName[]): Promise<void>;
  /** Reads what is on once more: the person may have been in the phone's settings meanwhile. */
  again(asked?: boolean): Promise<void>;
  /** Shows the phone's own question for these, and reads. */
  ask(names: SourceName[]): Promise<void>;
}
/** Keeps the phone reading what the person switched on, and nothing else.
 *  The first list is what was on already: it is read, and nobody is asked. A source that is new after that was switched on just now, so then the phone may ask.
 *  `mailAsked`: what became of Google's page for mail, before anything is read.
 *  `tell`: what came of each. That something is switched on says nothing about it. */
export function reader(phone: Phone, take: (facts: Fact[]) => Promise<unknown>, tell: (states: Partial<Record<SourceName, SourceState>>) => void = () => {}, mailGone: (gone: boolean) => void = () => {}, mailAsked: (how: MailAsked) => Promise<unknown> | void = () => {}): Reader {
  let last: SourceName[] | undefined, after: Promise<void> = Promise.resolve();
  let states: Partial<Record<SourceName, SourceState>> = {};
  // The first ninety days of a mailbox take minutes, and nothing else waits for them.
  const read = async (names: SourceName[], asked = false) => { states = {}; const rest = names.filter((n) => n !== 'mail'); if (rest.length || !names.length) await some(rest); if (names.includes('mail')) await some(['mail'], asked); };
  const some = async (names: SourceName[], asked = false) => {
    if (!names.length) { tell({}); return; }
    try {
      const { facts, refused, none } = await phone.sources.read(names, undefined, asked), leave = await phone.sources.leave();
      if (facts.length) await take(facts);
      states = { ...states, ...Object.fromEntries(names.map((n): [SourceName, SourceState] => {
        const got = facts.filter((f) => f.source === n), may = leave[n];
        return [n, got.some(holds) ? 'had' : may !== 'yes' ? may : got.length || none?.includes(n) ? 'empty' : refused.includes(n) ? 'refused' : 'failed'];
      })) }; tell(states);
    } catch (e) { states = { ...states, ...Object.fromEntries(names.map((n) => [n, 'failed'])) }; tell(states); throw e; }
  };
  const asks = async (names: SourceName[]) => { const { mailAsked: how } = await phone.sources.ask(names); if (how) await mailAsked(how); };
  const now = async (names: SourceName[]) => {
    const before = last; last = names;
    if (before && names.join() === before.join()) return;
    const fresh = before ? names.filter((n) => !before.includes(n)) : [];
    if (fresh.length) await asks(fresh);
    const left = await phone.sources.follow(names); if (left?.mailGone !== undefined) mailGone(left.mailGone); await read(names, fresh.includes('mail'));
  };
  const next = (work: () => Promise<void>) => (after = after.then(work).catch(() => {}));      // what could not be read is not known, and is read again when the app opens
  return { list: (names) => next(() => now(names)), again: (asked) => next(() => read(last ?? [], asked)), ask: (names) => next(async () => { await asks(names); await read(last ?? [], names.includes('mail')); }) };
}
