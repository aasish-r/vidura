import type { Id } from '@vidura/core';
import type { Asks, Go, Line, Row, Text } from '../api.ts';

/** What is said of a mailbox in which a bank is missing, and what helps, the first way first. */
export interface Missing { line: Line; ways: { key: 'address' | 'paper' | 'say'; text: Text }[] }
/** How it stands with reading bank mail on this device. One source for its row and for the page of money. */
export interface MailAt { /** On the page of an account. The answer is `paper`, for `mail`. */ rows: { key: string; option: string; text: Text; label: Text }[] }
export interface MailNow {
  note: Text; missing?: Missing; /** Mails of the past year were not read yet. */ older?: true;
  /** The last reading did not come to its end: why, and what becomes of it. */ stopped?: Line; /** Payments wait for an answer about their account: the question, in one line. `asked`: that it stands under the bell, for a page without it. */ waits?: Line; asked?: Line; /** Accounts that were added in the last days, each with its own page. */ made?: { text: Line; accounts: { id: string; name: Text }[] }; /** Mails that are left out, because the person said that the account is not theirs. The answer is `paper`, with the key. */ outs?: { key: string; text: Text; label: Text }[]; /** That question, as it stands under the bell too. The answer is `paper`. */ asks?: Asks;
  /** Nobody has said yes to mail on this phone, though it is on: what can be done. */ offer?: Line;
  /** Mails were looked at, and no entry came of it: why. */ nothing?: Line;
  /** The reader has learned and looks at every mail once more, or did in the last days: how many more entries there are. */ news?: Line;
  /** The reading under way, by the last piece of it that was kept. */ far?: { read: number; of?: number };
}
/** All that one source brought, and its way out. `source`: the row it stands in; `name` and `note` are for where that source has no row. */
export interface Brought { of: 'health' | 'mail' | 'statement'; source: 'health' | 'mail' | 'files'; name: Text; note: Text; line: Text; label: Text }
export interface YouViews {
  brought: { in: Record<string, never>; out: { rows: Brought[] } };
  you: { in: Record<string, never>; out: { name: Text; address: Text; groups: { title: Text; rows: Row[] }[];
    /** The way out. `say` is the sentence that opens it, from here or from the bar. */
    exits: { id: string; name: Text; note: Text; say: Text }[] } };
  card: { in: Record<string, never>; out: { rows: Row[]; free: number; line: Line; foot: Text } };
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
  leaves: { in: Record<string, never>; out: { title: Text; /** What goes at this moment, before anything else. */ now: Line; promises: { id: 'model' | 'vault' | 'google' | 'makers' | 'counts' | 'never'; title: Text; /** Two short sentences at most. The long form is the page about privacy. */ facts: Text[]; /** How it stands now: shown first. */ when?: Text; change?: { on: boolean; label: Text } }[]; log: Row[];
    /** One answer a week. `next`: what goes next, and can be held back. `list`: every question there is, with its kind. */
    counts?: { next?: Row; goes: Text; hold: Text; went: Row[]; list: { title: Text; note: Text; rows: Text[] }[] };
    /** The box for a line to the people who make Vidura. */
    tell?: { title: Text; note: Text; max: number } } };
  /** Who can open these records. `ways`: Google's key, and what an account from before Google still has. */
  devices: { in: Record<string, never>; out: { line?: Line; copy: Text; devices: Row[]; ways: Row[]; /** Who came and who went, all of it, also what was taken off the bell. */ told?: (Row & { rows?: Row[] })[]; /** Google keeps a key that opens the records. */ google: boolean } };
  device: { in: { id: string }; out: { name: Text; note: Text; thisOne: boolean; is: 'device' | 'passkey' | 'paper' | 'gone'; lost: Text[]; /** It knows the key on paper: asked before it is shut out (`remove`, with `key`). */ key?: Text; /** The number of this device, for a person who has two of one name. Never that of a guest: it is asked for, and has to be read on the other screen. */ number?: Text; /** It is a guest here, and that is said. */ guest?: Text; /** Why this device cannot shut anybody out yet. */ wait?: Text } };
}
