import type { Id } from '@vidura/core';
import type { Go, Line, Row, Text } from '../api.ts';

/** What is said of a mailbox in which a bank is missing, and what helps, the first way first. */
export interface Missing { line: Line; ways: { key: 'address' | 'paper' | 'say'; text: Text }[] }
/** How it stands with reading bank mail on this device. One source for its row and for the page of money. */
export interface MailNow {
  note: Text; missing?: Missing; /** Mails of the past year were not read yet. */ older?: true;
  /** The last reading did not come to its end: why, and what becomes of it. */ stopped?: Line; /** An account waits for an answer in the bell. */ waits?: Line;
  /** Nobody has said yes to mail on this phone, though it is on: what can be done. */ offer?: Line;
  /** Mails were looked at, and no entry came of it: why. */ nothing?: Line;
  /** The reading under way, by the last piece of it that was kept. */ far?: { read: number; of?: number };
}
/** All that one source brought, and its way out. `source`: the row it stands in; `name` and `note` are for where that source has no row. */
export interface Brought { of: 'health' | 'mail' | 'statement'; source: 'health' | 'mail' | 'files'; name: Text; note: Text; line: Text; label: Text }
export interface YouViews {
  brought: { in: Record<string, never>; out: { rows: Brought[] } };
  you: { in: Record<string, never>; out: { name: Text; address: Text; groups: { title: Text; rows: Row[] }[];
    /** The way out. `say` is the sentence that opens it, from here or from the bar. */
    exits: { id: string; name: Text; note: Text; say: Text }[] } };
  known: { in: { about?: string }; out: { title: Text; note: Text; always: Row; groups: Row[]; rows: Row[]; before: Row[];
    places?: { id: Id; name: Text; ask: Text }[];   // the places they said where they are, each with what is asked before it is forgotten. Never where they are
    kind?: Text;                  // what sort of thing this is about: People
    worked?: Row[];               // what the days show about somebody. Counted each time and never kept, so there is nothing to correct
    all?: Text;                   // "All 14", when there are more than a page shows at first
    foot?: Text } };
  card: { in: Record<string, never>; out: { rows: Row[]; free: number; line: Line; foot: Text } };
  fact: { in: { id: string }; out: { text: Text; about: Text; from: { text: Text; go?: Go }; since: Text; replaces: Row[]; usedIn: Row[]; always: boolean;
    source: Text;                 // You told me
    words: Text;                  // what "Correct it" starts from: `edit` with `name`
    ask: Text; foot: Text } };    // ask: before it is forgotten, because nothing brings it back
  used: { in: { answer: string }; out: { title: Text; left: Text; card: Row[]; groups: { title: Text; rows: (Row & { ways?: { how: 'untrue' | 'not-for-this'; label: Text }[] })[] }[];
    always?: Row;                 // the card, when it went too
    out?: { title: Text; rows: Row[] };   // what is kept and did not go
    when: Text; request?: Text } };   // request: word for word what left the phone
  sealed: { in: Record<string, never>; out: { note: Text; none: Text; rows: { kind: string; name: Text; use: Text; set: boolean; id?: Id;
    /** Two devices sealed one each without knowing of the other. Both are kept until one is chosen (`keys`, step `keep`). The newest first. */ apart?: { key: string; note: Text }[] }[];
    /** Nothing opens these any more, on any device. `keys` can begin afresh (step `afresh`). */ gone?: Line } };   // id: for `forget`, when it is set
  reads: { in: { /** This browser has the extension that counts websites. */ sites?: true }; out: { rows: ({ source: 'calendar' | 'health' | 'mail' | 'screen' | 'files'; name: Text; note: Text; on: boolean; came: boolean; can: boolean; right?: Text; /** A browser read it at Google, and `note` says when. */ google?: true;
    /** Of mail: nobody has said yes or no to it. */ fresh?: true } & Omit<MailNow, 'note'>)[]; line: Line; foot: Text; leaves: Row } };
  /** For the small window of the extension that counts websites (issue 189): the word of each of these, and today's hours of work. */
  sites: { in: { /** As the records name them, without `app:`. */ ids: string[] }; out: { words: Record<string, 'takes' | 'useful' | 'none'>; work: [from: number, to: number][] } };
  leaves: { in: Record<string, never>; out: { title: Text; /** What goes at this moment, before anything else. */ now: Line; /** A browser read a calendar there. The page has the words. */ google?: true; promises: { id: 'vault' | 'model' | 'counts' | 'makers' | 'never'; title: Text; /** All of it, one thing in a line. */ facts: Text[]; /** How it stands now: shown first. */ when?: Text; change?: { on: boolean; label: Text } }[]; foot: Text; log: Row[];
    /** One answer a week. `next`: what goes next, and can be held back. `list`: every question there is, with its kind. */
    counts?: { next?: Row; goes: Text; hold: Text; went: Row[]; list: { title: Text; note: Text; rows: Text[] }[] };
    /** The box for a line to the people who make Vidura. */
    tell?: { title: Text; note: Text; max: number } } };
  recovery: { in: Record<string, never>; out: { state: 'none' | 'kept'; about: Text; note: Text; can: boolean; /** Ask for the last eight letters of the key that was made here (`keys`: `have`, `haveNot`). */ eight?: Text; /** Somebody came in with the key that is to be confirmed. That is asked first (`keys`: `vouch`, or `remove`, which ends the key too). */ came?: { id: string; line: Text }; /** What asking for a key without a lock means for a guest. */ without?: Text;
    /** A key on paper that waits its days. `here`: on this device, where it can be made once it is `ready`. */ asked?: { line: Line; here: boolean; ready: boolean } } };   // can: false before there is a vault to open
  /** Who can open these records. `link`: a second device can be let in now. */
  devices: { in: Record<string, never>; out: { line?: Line; copy: Text; devices: Row[]; ways: Row[]; /** Who came and who went, all of it, also what was taken off the bell. */ told?: (Row & { rows?: Row[] })[]; link: boolean; passkey: boolean; /** Google keeps a key that opens the records. */ google: boolean } };
  device: { in: { id: string }; out: { name: Text; note: Text; thisOne: boolean; is: 'device' | 'passkey' | 'paper' | 'gone'; lost: Text[]; /** It knows the key on paper: asked before it is shut out (`remove`, with `key`). */ key?: Text; /** The number of this device, for a person who has two of one name. Never that of a guest: it is asked for, and has to be read on the other screen. */ number?: Text; /** It is a guest here, and its number says that it is the person's own (`keys`, step `vouch`). */ guest?: Text; /** Why this device cannot shut anybody out yet. */ wait?: Text } };
}
