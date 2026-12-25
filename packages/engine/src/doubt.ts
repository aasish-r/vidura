// "Is there a secret in this?" A sentence in which something may be a PIN or a password, and nothing says so. Nobody but the person can know.
// Until they answer it is no record: it is not sent, not filed, not copied to another device, not searched and not drawn on the day. It lies on this device alone, in its locked database, and opens with the lock that opens what is sealed.
import type { Day, Id, Wall } from '@vidura/core';
import type { Mark } from '@vidura/assistant';
import type { Voice } from '@vidura/assistant/lines';
import type { Open as Opened } from '@vidura/sync';
import type { Go } from './api.ts';

/** `seals`: it is the code of a door or a locker, which has a place under Sealed. The PIN of a card and a password have none. */
/** `again`: by itself it says no secret. It holds words that another question is about. */
export interface Held { id: Id; text: string; day: Day; now: string; voice: Voice; marks: Mark[]; seals?: true; again?: true; here?: Go; /** The first hour that stands in it. Until the answer nothing of the sentence rings, so the question rings then at the latest. */ by?: Wall }
/** What a page may know of one. The words are there only while it is open. */
export type Open = Pick<Held, 'id' | 'day' | 'now' | 'voice' | 'seals' | 'by'> & { marks?: Mark[] };
/** How long the words stay in sight after they were said or opened. The phone may be put down on a table. */
const IN_SIGHT = 5 * 60_000;
export interface Doubts {
  add(h: Held): void;
  get(id: Id): Held | undefined;
  /** In sight now: the person has the words before their eyes, or had a moment ago. Without that, nobody can say that no secret is in them. */
  seen(id: Id): boolean;
  /** Ask for the lock, and show it. `by`: what one touch opened, for this and for nothing else. */
  open(id: Id, by?: Opened): Promise<boolean>;
  /** It has become a record, or is gone. */
  drop(id: Id): void;
  /** The person touched "No, go on". It holds for these very words, on this device, until the sentence has been read. */
  clear(id: Id, text: string): void;
  cleared(id: Id, text: string | undefined): boolean;
  done(id: Id): void;
  /** What the open questions are about. */
  marks(): Mark[][];
  /** For the pages. */
  all(): Open[];
  /** Everything was forgotten. */
  empty(): void;
}
export function doubtsOf(o: { read<T>(k: string): T | undefined; keep(k: string, v: unknown): void; clock(): number; unlock(by?: Opened): Promise<boolean>; changed(): void }): Doubts {
  let held = o.read<Held[]>('doubts') ?? [], free = o.read<{ id: Id; text: string }[]>('cleared') ?? []; const until = new Map<Id, number>();
  // On the disk first: if that refuses, nothing here has changed and the person hears of it.
  const put = (next: Held[]) => { o.keep('doubts', next); held = next; o.changed(); }, free_ = (next: typeof free) => { o.keep('cleared', next); free = next; };
  return {
    add(h) { put([...held.filter((x) => x.id !== h.id), h]); until.set(h.id, o.clock() + IN_SIGHT); o.changed(); },
    get: (id) => held.find((x) => x.id === id), seen: (id) => (until.get(id) ?? 0) > o.clock(),
    async open(id, by) { if (!held.some((x) => x.id === id) || !await o.unlock(by)) return false; until.set(id, o.clock() + IN_SIGHT); o.changed(); return true; },
    drop(id) { until.delete(id); if (held.some((x) => x.id === id)) put(held.filter((x) => x.id !== id)); },
    clear(id, text) { free_([...free.filter((x) => x.id !== id), { id, text }]); }, cleared: (id, text) => text !== undefined && free.some((x) => x.id === id && x.text === text),
    done(id) { if (free.some((x) => x.id === id)) free_(free.filter((x) => x.id !== id)); },
    marks: () => held.map((x) => x.marks),
    all: () => held.map(({ id, day, now, voice, marks, seals, by }) => ({ id, day, now, voice, ...(seals ? { seals } : {}), ...(by ? { by } : {}), ...((until.get(id) ?? 0) > o.clock() ? { marks } : {}) })), empty() { held = []; free = []; until.clear(); },
  };
}
