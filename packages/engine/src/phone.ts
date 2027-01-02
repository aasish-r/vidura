// What a phone hands in and takes out. The same shapes as in packages/phone, which imports nothing and which this package does not need:
// a browser has no inbox. If the two ever differ, the line that joins them in the app does not compile.
import type { Watched } from './news.ts';

export type Bytes = Uint8Array<ArrayBuffer>;
/** One reading of a mailbox. `from`: when it began. `end`: none is no reading at all, because nobody has said yes to mail on this phone; ended is the end of a yes that was given on it. What stands in `facts` is @vidura/money's. */
export interface MailBody { from: number; facts: unknown[]; seen: string[]; opened: number; others: number; /** How their bank writes the person's own name. */ name?: string; /** The address of this mailbox. It stays on this device: in no record, no log and nothing that is sent. */ me?: string; wrote?: Record<string, { name: string; n: number }>; end: 'all' | 'later' | 'ended' | 'none'; /** The last one was a moment ago, so nothing was asked. It says nothing about the mailbox. */ skipped?: true; /** There is more, and the same reading goes on. */ more?: true; /** What stopped it before the end. */ why?: 'limit' | 'line' | 'time' | 'leave' | 'no' | 'some' | 'search'; /** Ids that did not come although the others did. */ failed?: string[]; /** Whose mail Google would not search for, each from when on, in seconds. */ left?: Record<string, number>; /** How many mails were looked at, and how many there are. */ read?: number; of?: number; /** What Google said instead of an answer: its status, its word and how often. */ said?: Record<string, number>; /** A stretch of the past that began here, in seconds. */ back?: number }
export interface Stretch { from: number; to: number }
export type CalendarEvent = { id: string; title: string; place?: string; calendar: string; /** An invitation that nobody has answered. */ open?: true } & ({ from: number; to: number } | { day: string; last: string });
export type What =
  | { source: 'reminder'; kind: 'answered'; body: { entry: string; about?: string; button: string; /** It was put off: when it rings again, and every minute at which it has rung for this. */ then?: number; rang?: number[] } }
  | { source: 'share'; kind: 'text'; body: { text: string } }
  | { source: 'share'; kind: 'file'; body: { name: string; type: string; size: number } }
  // From here on a fact is all its source says about a stretch of time. What it leaves out is not there any more, or is not known.
  | { source: 'calendar'; kind: 'events'; body: Stretch & { events: CalendarEvent[]; /** Read by a browser from Google, and not by the phone. */ by?: 'google'; /** There was more than was taken. */ cut?: true } }
  | { source: 'sleep'; kind: 'nights'; body: Stretch & { nights: { from: number; to: number; asleep: number }[] } }
  | { source: 'steps'; kind: 'days'; body: Stretch & { days: { day: string; steps: number }[] } }
  | { source: 'weight'; kind: 'readings'; body: Stretch & { readings: { at: number; grams: number }[] } }
  | { source: 'cycle'; kind: 'days'; body: Stretch & { days: string[] } }
  | { source: 'exercise'; kind: 'sessions'; body: Stretch & { sessions: { from: number; to: number; what: string; title?: string }[] } }
  /** What bank mails said, read on this device. The mails are not in it. */
  | { source: 'mail'; kind: 'read'; body: MailBody }
  // During a focus (#191): what pulled somebody into an app, if they said so, and "I am done" on the notice.
  | { source: 'focus'; kind: 'pulled'; body: { focus: string; app: string; why?: string; own?: string; went?: 'back' | 'open' } }
  | { source: 'focus'; kind: 'done'; body: { focus: string; away?: number } }
  | { source: 'focus'; kind: 'away'; body: { focus: string; away: number } }
  // Begun in the extension, where no page of ours was open. `focus`: "focus:" and letters by chance.
  | { source: 'focus'; kind: 'begun'; body: { focus: string; about?: string; until?: number } }
  | { source: 'screen'; kind: 'day'; body: { day: string; minutes: number; whole: boolean; apps: { id: string; name: string; /** What Android itself calls it: social, game, video and so on. Absent where it says nothing. */ kind?: string; minutes: number; /** When it was in front. */ at: [from: number, to: number][] }[] } }
  | { source: 'screen'; kind: 'sites'; body: { computer: string; day: string; apps: { id: string; name: string; kind?: string; minutes: number; at: [from: number, to: number][] }[] } };
/** `at`: when it happened, which may be long before it is filed. */
export type Fact = { id: string; at: number } & What;

/** A focus that runs, for the phone and the extension, every word ready to show (focus-handed.ts). The same shape as `Focusing` in packages/phone, where each field is explained. Milliseconds. */
export interface Focusing {
  id: string; from: number; until?: number; last: number;
  apps: { id: string; name: string; ask: string; open: string; free: string }[];
  about: string; left: string; why: { key: string; label: string; needs?: true }[]; own: string; back: string; running: string; locked: string; done: string;
}
/** One ring, with its words ready to show. An answer to it ends every other ring with the same `about`. */
export interface Entry {
  id: string; at: number; until: number; exact: boolean; soft?: true; quiet?: true; about?: string; title: string; body?: string; locked: string;
  buttons: { key: string; label: string; open?: string; whileLocked?: true; closes?: true; again?: Again }[]; go?: string;
  /** `<about>/<button>`: silent until that button was pressed on this phone, and then from its next minute on. So an answer on a locked phone rings also while the app stays closed. */
  after?: string;
  /** Only this device knows of it, so it stands beside whatever list another device left. */
  own?: true;
}
/** When a button makes it ring again, once, on this device and by itself. One of `in` (so many minutes from the press), `at` (this moment) and `tomorrow` (at this clock time on the day after, and before four in the morning it is still the evening before).
 *  `last`: not after this. When it would be later, nothing happens and the notice stays. `stays`: only the ring goes, and nothing is filed: the hour of a tablet is never moved by it. `locked`: what a locked screen says then, without the minute that has gone by. `bare`: its `body` was that minute, and goes too. */
export interface Again { in?: number; at?: number; tomorrow?: string; last?: number; stays?: true; locked?: string; bare?: true }
/** A circle on the ground that the phone watches while the app is closed. It stands only as long as an `Early` needs it, and the list replaces the last one whole. `net`: the Wi-Fi there, a second sign of being back.
 *  Private: not in a log, a notice or an error, and not kept by the phone longer than the agenda that names it. */
export interface Circle { id: string; lat: number; lon: number; metres: number; net?: string }
/** What may bring a ring forward: this entry, shown at once with these words, and never a second one beside it. The hour of the entry stands whatever becomes of the circle.
 *  come: on coming in after having been away. go: on leaving. there: on being there. `from`: not before this moment. `evening`: the words said since when, so a Wi-Fi that was gone for long after that may count as having been out. */
export interface Early { entry: string; circle: string; on: 'come' | 'go' | 'there'; from: number; evening?: true; title: string; body: string }
/** Everything that is to ring from now on. `over`: things that need no answer any more. `rang`: of all that rang since then, only what is in `entries` or in `open` still stands. */
export interface Agenda { entries: Entry[]; over: string[]; rang: { since: number; open: string[]; /** For a tablet that is still to be taken: after this moment a ring of it that was put off does not come any more, because the next one is near. */ last?: Record<string, number> }; /** The newest change of each device that this list knows of. */ seen?: Record<string, string>; /** Left out: no place is watched, and the phone takes every circle away. */ places?: { circles: Circle[]; early: Early[] }; /** Left out: none runs, and the phone looks at no app. */ focus?: Focusing }

export interface Desk {
  /** File these. Answers with the ids that are on disk now. A fact that was seen before counts as filed. `bytes` fetches a shared file. */
  take(facts: Fact[], bytes: (id: string) => Promise<Bytes | null>): Promise<string[]>;
  /** Drawn soon, and again whenever what is to ring has changed. */
  agenda(draw: (a: Agenda) => void): () => void;
  /** What a phone looks for while the app is closed: the groups this person is in (docs/decisions/218). Drawn as soon as that is known, and again when it changes. */
  news?(draw: (all: Watched[]) => void): () => void;
}
