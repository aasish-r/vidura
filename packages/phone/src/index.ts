// Everything Vidura asks of the device it runs on, behind one interface. The engine and the screens know only this file.
// `web.ts` is what a browser can do, `android.ts` is the Kotlin shell. Where a device cannot do a thing it says `cannot`:
// it never pretends, and it never falls back in silence to something that sends more away.
//
// The other side of `android.ts` moves facts and rings bells. It holds no rule about a person's life: what a fact means,
// what rings and in which words is decided by the core. Facts come in through the inbox, and the agenda goes out.
//
// This package imports nothing.

export type Bytes = Uint8Array<ArrayBuffer>;

/** Where the person's yes stands. ask: not asked yet. no: they said no, and only the device's own settings can change it now.
 *  cannot: nothing here can do it, and no yes will change that. */
export type Leave = 'yes' | 'ask' | 'no' | 'cannot';

export interface Phone {
  readonly kind: 'web' | 'android';
  /** The one call to make first. Everything the page needs before its first records, in one crossing. */
  start(): Promise<Start>;
  /** Told while the app is open: it was opened again in some way, or facts are waiting. Returns the way to stop. */
  on(tell: (n: Nudge) => void): () => void;
  /** Left out in a browser. What a browser keeps, and where, is the engine's work (packages/engine/src/browser.ts). */
  readonly keys?: Keys;
  readonly passkeys: Passkeys;
  /** Left out in a browser: there the whole page goes to Google and comes back. */
  readonly google?: Drawer;
  /** In a browser it speaks only while the page is open. */
  readonly news?: News;
  readonly inbox: Inbox;
  readonly reminders: Reminders;
  /** Being told of a place while the app is closed. Left out where that cannot be: then the hour of a reminder counts. */
  readonly places?: Places;
  /** Asking what pulled somebody into an app during a focus they started. Left out where nobody can see which app is in front. */
  readonly focus?: Focus;
  readonly sources: Sources;
  readonly speech: Speech;
  /** Which app this is: a newer one has a higher number. Left out in a browser, whose page is always the newest. */
  number?(): Promise<number>;
  /** Puts a secret on the clipboard. On the phone no preview shows it, and it is taken off again after a minute, once Vidura is looked at. A browser can do neither. */
  copy(secret: string): Promise<void>;
  /** Opens the phone's own sheet for sharing with one sentence and one link, and whoever holds the phone picks where they go. false: there is no such sheet here. What was picked is not told, and nobody asks. */
  share(words: string, url: string): Promise<boolean>;
  /** The "Say it" tile among the phone's quick settings. ask: it could be there and is not. */
  tile(): Promise<Exclude<Leave, 'no'>>;
  /** Shows the phone's own question about it. Once, and only after a yes to ours. */
  offerTile(): Promise<'added' | 'no' | 'cannot'>;
  /** Puts a file where the person says, through the device's own sheet. closed: they closed the sheet. full: no room for all of it. stopped: they stopped it. half: it did not get there, and the place did not let the rest be taken away.
   *  After anything but 'saved' and 'half' nothing of it is left there. `on`: so many bytes are there. */
  save(file: { name: string; type: string; bytes: Bytes }, watch?: { on(done: number): void; stop: AbortSignal }): Promise<Saved>;
  /** The page of the device's settings where a no can be turned round. */
  settings(of: 'app' | 'reminders' | 'health' | 'screen' | 'over' | 'links'): Promise<void>;
  /** The last step of "Forget everything", after the engine's own. On the phone Android empties the app and closes it, so this never answers there. */
  forget(): Promise<void>;
}

/** cannot: this device has no such sheet, and a browser keeps a download by itself. */
export type Saved = 'saved' | 'closed' | 'full' | 'stopped' | 'failed' | 'half' | 'cannot';
/** database: the key of the encrypted database. Left out where the engine keeps its own, as in a browser. */
export interface Start { opened: Opened; facts: number; database?: Bytes }
/** How the app came to be open. listen: from the tile, and the microphone is already on. care: somebody wrote words during a focus that nobody should be left alone with. `go` is the agenda's own word, handed back. */
export type Opened = { by: 'person' } | { by: 'listen' } | { by: 'reminder'; entry: string; go?: string } | { by: 'share' } | { by: 'care'; words: string } | { by: 'link'; url: string };
export type Nudge = { is: 'opened'; opened: Opened } | { is: 'facts' };

// ---- keys ----

/** `Seeds` in @vidura/sync, for a phone. `save` of the sealed seed asks for a fingerprint and throws when the person says no. */
export interface Keys {
  /** 'sealed' asks for a fingerprint, every time. null: there is none here. Throws `cancelled` when the person said no, and anything else when a seed is here and its lock no longer opens. Neither is ever the same as "none here". */
  load(which: 'vault' | 'sealed'): Promise<Bytes | null>;
  save(which: 'vault' | 'sealed', seed: Bytes): Promise<void>;
  /** The phone's own lock, asked now: a finger, a face or its code. none: the phone itself says that no lock is set up on it. Whatever is unclear is a no. */
  prove(why?: 'ways' | 'forget'): Promise<'yes' | 'no' | 'none'>;
  /** Can this device keep something behind a fingerprint? ask: it could, once a fingerprint is added in its settings. */
  canSeal(): Promise<Leave>;
}

/** The two values a passkey turns into secrets. From @vidura/crypto, which owns them. */
export interface PrfInput { vault: Bytes; sealed: Bytes }
export interface PasskeyAnswer { credential: Bytes; host: string; vault: Bytes; /** true: it is on this device and nowhere else. false: its keeper has a second copy. Missing: the keeper did not say. */ stays?: boolean; prf?: { vault: Bytes; sealed: Bytes } }
/** The same shape as `Passkeys` in @vidura/crypto. No part of the answer is ever sent anywhere: the `prf` values open the vault. */
export interface Passkeys {
  /** `prf` is missing when the password manager gave none. Then the passkey opens nothing, and the app must say so. Throws when none was made, also when the person cancelled. */
  create(vault: Bytes, input: PrfInput): Promise<PasskeyAnswer>;
  /** null: the person cancelled, or has none. `coming`: somebody comes in, and nobody knows yet at which address of ours their passkey was made. */
  get(input: PrfInput, coming?: boolean): Promise<PasskeyAnswer | null>;
}

/** The hidden folder that Google Drive keeps for Vidura in the person's own account (docs/decisions/208, 247). What stands in our file is for the caller to know.
 *  Everything but `ask` throws with a `code`: 'offline', 'leave' (ask again), 'gone', or 'failed'. A folder that could not be read is never an empty one. */
export interface Drawer {
  /** Google's own page, in the phone's browser, which asks for the account every time. `quiet`: in the same tap as a moment ago, so nobody is asked twice. no: closed or refused. link: the phone would not bring the answer to this app, so nobody was sent away; `settings('links')` is where that is changed. failed: Google said neither yes nor no. cannot: this phone has no browser. */
  ask(quiet?: true): Promise<{ is: 'yes' | 'no' | 'link' | 'failed' | 'cannot' }>;
  /** Our files in there, the oldest first. */
  list(): Promise<string[]>;
  read(id: string): Promise<string>;
  /** A new file beside any other, with JSON in it. Answers with its id. */
  write(text: string): Promise<string>;
  /** Also fine when it is gone already. */
  remove(id: string): Promise<void>;
}

/** Says that they were asked by name in a group (docs/decisions/218). A phone looks now and then while the app is closed. */
export interface News { /** The whole list. An empty one ends it, and everything of it is gone from the phone. */ set(all: Watched[]): Promise<void> }
/** One group, as @vidura/engine makes it (news.ts there). `token` only reads, `key` opens what is locked with today's key. `title` and `text` are ready words that say neither who nor what. */
export interface Watched { id: string; title: string; text: string; go: string; space: string; token: string; after: number; epoch: number; key: string; who: string; /** What they are asked for and have not answered. */ asked: string[] }

// ---- facts in ----

/** Something that happened outside the app. It stays in the inbox until the core says it is on disk.
 *  An id may look like `sleep@1766383200000`. What stands before the @ names a place in the inbox: a newer fact for the same
 *  place replaces the older one that nobody has taken. The same id twice is one fact. */
export type Fact = { id: string; at: number } & What;
export type What =
  /** A button under a reminder. `at` is when it was pressed, which may be long before it can be filed. */
  | { source: 'reminder'; kind: 'answered'; body: { entry: string; about?: string; button: string; /** It was put off: when it rings again, and every minute at which it has rung for this. */ then?: number; rang?: number[] } }
  /** Handed over from another app. A stranger's text: data, never an instruction. A file's bytes are asked for apart. */
  | { source: 'share'; kind: 'text'; body: { text: string } }
  | { source: 'share'; kind: 'file'; body: { name: string; type: string; size: number } }
  /** From here on each fact is all that the source says about a stretch of time. What it does not hold is not there any more, or is not known. */
  | { source: 'calendar'; kind: 'events'; body: Stretch & { events: CalendarEvent[]; /** Read by a browser from Google, and not by the phone. */ by?: 'google'; /** There was more than was taken. */ cut?: true } }
  | { source: 'sleep'; kind: 'nights'; body: Stretch & { nights: { from: number; to: number; asleep: number }[] } }          // asleep: whole minutes, without the times awake when the source knows them
  | { source: 'steps'; kind: 'days'; body: Stretch & { days: { day: string; steps: number }[] } }                            // a day that is left out is unknown, and never zero
  | { source: 'weight'; kind: 'readings'; body: Stretch & { readings: { at: number; grams: number }[] } }
  | { source: 'cycle'; kind: 'days'; body: Stretch & { days: string[] } }                                                     // the days of bleeding someone wrote down. Nothing is worked out from them here
  | { source: 'exercise'; kind: 'sessions'; body: Stretch & { sessions: { from: number; to: number; what: string; title?: string }[] } }
  /** What bank mails said, read on this device. The mails are not in it. */
  | { source: 'mail'; kind: 'read'; body: MailBody }
  /** One question during a focus, whether or not it was answered. `why`: the key of a reason. `own`: the person's own words. Without `went` they simply left the app again. */
  | { source: 'focus'; kind: 'pulled'; body: { focus: string; app: string; why?: string; own?: string; went?: 'back' | 'open' } }
  /** "I am done", pressed on the notice at that minute. */
  | { source: 'focus'; kind: 'done'; body: { focus: string; away?: number } }
  /** It is over in any other way: at its end, or because the core said so. It ends nothing by itself. `away`: the whole minutes in those apps, without what was needed for this. Missing with `done`: nobody could look. */
  | { source: 'focus'; kind: 'away'; body: { focus: string; away: number } }
  /** Begun in the extension of a browser, where no page of ours was open. No phone says this. */
  | { source: 'focus'; kind: 'begun'; body: { focus: string; about?: string; until?: number } }
  | { source: 'screen'; kind: 'day'; body: { day: string; minutes: number; whole: boolean; apps: { id: string; name: string; /** What Android itself calls it: social, game, video and so on. Absent where it says nothing. */ kind?: string; minutes: number; /** When it was in front. */ at: [from: number, to: number][] }[] } }   // whole: the phone still knew the full day
  /** One whole day of one computer, as the extension of the browser counted it (issue 189). A site that has an app is that app (site-apps.ts). Names of sites and hours, never an address. A day with none of them is not handed over. */
  | { source: 'screen'; kind: 'sites'; body: { computer: string; day: string; apps: { id: string; name: string; kind?: string; minutes: number; at: [from: number, to: number][] }[] } };
/** One reading of a mailbox. `from`: when it began. `end`: none is no reading at all, because nobody has said yes to mail on this phone; ended is the end of a yes that was given on it. What stands in `facts` is the reader's own (packages/money), and nobody here looks into it. */
export interface MailBody { from: number; facts: unknown[]; seen: string[]; opened: number; others: number; /** Which banks have written at all, by their id on our list. */ wrote?: Record<string, { name: string; n: number }>; end: 'all' | 'later' | 'ended' | 'none'; /** The last one was a moment ago, so nothing was asked. It says nothing about the mailbox. */ skipped?: true; /** There is more than one reading takes. */ more?: true; /** What stopped it before the end. */ why?: 'limit' | 'line' | 'time' | 'leave' | 'no' | 'some' | 'search'; /** Ids that did not come although the others did. */ failed?: string[]; /** Whose mail Google would not search for, each from when on, in seconds. */ left?: Record<string, number>; /** How many mails were looked at, and how many there are. */ read?: number; of?: number; /** What Google said instead of an answer: its status, its word and how often. */ said?: Record<string, number> }
export interface Stretch { from: number; to: number }
/** day: an event for whole days, and then `to` is its last day. Text in it was written by whoever sent the invitation. */
export type CalendarEvent = { id: string; title: string; place?: string; calendar: string; /** An invitation that nobody has answered. */ open?: true } & ({ from: number; to: number } | { day: string; last: string });

export interface Inbox {
  /** Oldest first. They are still there afterwards: a crash before they are filed loses nothing. */
  take(): Promise<Fact[]>;
  /** These are in the records, on disk. */
  done(ids: string[]): Promise<void>;
  /** The bytes of a shared file, for as long as its fact is not done. */
  bytes(id: string): Promise<Bytes | null>;
}

// ---- what rings, out ----

/** One ring. The words are ready to show; the phone changes nothing in them. */
export interface Entry {
  id: string;                    // the same id is the same ring, however often the agenda is written
  at: number; until: number;     // after `until` it is not shown any more, for example when the phone was off. Milliseconds
  exact: boolean;                // to the minute: every hour that the person gave. Only what Vidura thought of by itself may be up to an hour late, and saves the battery
  soft?: true;                   // a thing on the list, and no medicine. Both ring like a gentle alarm (docs/decisions/253); the phone has a setting of its own for each
  quiet?: true;                  // to the minute, and only with the phone's short sound: a question that waits, at an hour that nobody gave. What is not exact is never more than that either
  about?: string;                // what it is about. One answer to a ring ends every other ring about the same thing, at once and without opening the records
  title: string; body?: string;  // shown on an open phone. If the person lets the phone show everything while locked, it shows this there too: put nothing in it that must never be seen
  locked: string;                // all that a locked screen may show: "Tablet, 08:00". Never an illness, an amount or a form of address
  buttons: { key: string; label: string; open?: string; whileLocked?: true; closes?: true; /** Pressed, it rings again later. */ again?: Again }[];   // open: what it says on an open phone, where it may name whose tablet it is. label: everywhere else, and never a name. whileLocked: may be pressed without unlocking. For "Taken", and for the hour of a medicine that is asked without its name. For nothing that reveals or changes more. closes: it only takes this notice away; nothing is filed, and the next ring about the same thing still comes
  go?: string;
  /** `<about>/<button>`: silent until that button was pressed on this phone, and then from its next minute on. So an answer on a locked phone rings also while the app stays closed. */
  after?: string;                   // handed back when the person taps it: a place in the app, as JSON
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
/** Everything that is to ring from now on. It replaces the last one whole. Write it far ahead: when the app is not opened, nobody writes the next one.
 *  over: things that need no answer any more. A ring about one of them is taken off the screen.
 *  rang: of all that rang since then, only the ids in `entries` and in `open` still stand. The notice of any other goes: what was undone or deleted leaves nothing behind that could be named in `over`. */
export interface Agenda { entries: Entry[]; over: string[]; rang?: { since: number; open: string[]; /** For a tablet that is still to be taken: after this moment a ring of it that was put off does not come any more, because the next one is near. */ last?: Record<string, number> }; /** The newest change of each device that this list knows of. Of two lists, this one and one that another device left, the phone keeps the one that knows more. */ seen?: Record<string, string>; /** Left out: no place is watched, and the phone takes every circle away. */ places?: { circles: Circle[]; early: Early[] }; /** Left out: none runs, and the phone looks at no app. */ focus?: Focusing }

export interface Reminders {
  /** exact: false means "around eight", and the app should say so. */
  leave(): Promise<{ ring: Leave; exact: boolean }>;
  /** Shows the system's question. Ask after a sentence that has a time in it, never at the first start. */
  ask(): Promise<{ ring: Leave; exact: boolean }>;
  set(agenda: Agenda): Promise<void>;
  /** What rang and when, what could not be shown, which button was pressed and when the phone was switched on: minutes, kinds and the names of the rings, for fourteen days at most. Asked for when somebody says that a reminder did not come, and never before. Left out in a browser. */
  notes?(): Promise<unknown[]>;
  /** Only a browser has it: the ring to try it has come from its maker. Asked for before it is sent. */
  came?(): Promise<void>;
  /** Only a browser has these: a page that is closed cannot ring, so its maker wakes it. `reach`: where it is reached, for the server with this key; null when it may not or cannot. `reached`: the same, if that was done already. */
  reach?(key: Bytes): Promise<Reached | null>; reached?(): Promise<Reached | null>;
  /** Only a phone has this: what locks a list for it, and where Google wakes it to look whether another device changed something. An empty `url`: Google does not, and it looks by itself. */
  place?(): Promise<Reached>;
  /** Only a phone has this: with this token it fetches what was left for it, now and then and whenever it is woken. null ends it, and its key goes. */
  look?(token: string | null): Promise<void>;
}
/** Where somebody is, for "remind me when I get home". The circles themselves go out with the agenda. */
export interface Places {
  /** yes: all the time and precisely. Anything less notices nothing while the app is closed, and is no yes. */
  leave(): Promise<Leave>;
  /** The phone's own questions, after our reason was read: here, and then all the time. */
  ask(): Promise<Leave>;
  /** Where the phone is at this moment, in hundred-thousandths of a degree. null: it does not know, or not surely enough. Never to be shown, logged or sent. */
  now(): Promise<{ lat: number; lon: number } | null>;
}
/** A focus that runs. Every word in it is ready to show; the phone changes nothing, and puts only the minutes in `left`. */
export interface Focusing {
  id: string;                       // the same id is the same focus, and what was answered in it still holds, also when its end has moved
  from: number; until?: number; last: number;     // until: left out where nobody said an end, and then no minutes are shown. last: the phone stops looking then by itself, whatever happens. Milliseconds
  apps: { id: string; name: string; ask: string; open: string; free: string }[];      // the apps that take their time. ask: "What pulled you here?" open: "Open X for 5 min". free: "Open X"
  about: string; left: string;      // "Meridian deck", "{n} minutes to go"
  why: { key: string; label: string; needs?: true }[];      // needs: with this answer nothing more is asked about that app until the focus ends
  own: string; back: string;        // "Or in your own words", "Back to the deck"
  running: string; locked: string; done: string;            // the quiet notice; all that a locked phone shows of it, without a name; "I am done"
}
/** It looks which app is in front only while a focus runs, locks nobody out, and asks nothing when anything goes wrong. */
export interface Focus {
  /** see: which app is in front. Without it nothing is asked. over: the question may stand over that app. Without it a notice asks the same. Each is a page of the phone's settings, `settings('screen')` and `settings('over')`. */
  leave(): Promise<{ see: Leave; over: Leave }>;
  /** The focus as it is now, or null when there is none. It comes with the agenda (join.ts), as often as that is written. After a yes in the settings the phone begins to look by itself. */
  set(now: Focusing | null): Promise<void>;
}
/** `url`: at the browser's maker. `key`, `auth`: what a text is locked with, so that only this browser opens it. */
export interface Reached { url: string; key: Bytes; auth: Bytes }

// ---- what the phone already knows ----

export type SourceName = 'calendar' | 'sleep' | 'steps' | 'weight' | 'cycle' | 'exercise' | 'screen' | 'mail';
export const SOURCES: readonly SourceName[] = ['calendar', 'sleep', 'steps', 'weight', 'cycle', 'exercise', 'screen', 'mail'];
/** What came of reading a source. had: something was read. empty: it may be read, and nothing is there. refused: the leave is given and the phone hands nothing over all the same.
 *  failed: it could not be read just now. The rest is the leave itself. Only `had` may be called connected. */
export type SourceState = 'had' | 'empty' | 'refused' | 'failed' | Exclude<Leave, 'yes'>;
/** What became of Google's page for mail. closed: shut, or a no: the phone cannot tell them apart. unticked: gone through without the box for mail. cannot: Google does not know this app. failed: no answer. */
export type MailAsked = 'yes' | 'closed' | 'unticked' | 'cannot' | 'failed';
export interface Sources {
  /** `names`: the person wants these now. Mail alone needs it: Google is asked about it only for somebody who wants it read. */
  leave(names?: SourceName[]): Promise<Record<SourceName, Leave>>;
  /** Ask for what the person just spoke of and nothing beside it. For `screen` this opens a page of the settings, and the answer comes with the next `leave`. */
  ask(names: SourceName[]): Promise<Record<SourceName, Leave> & { mailAsked?: MailAsked }>;
  /** Read now. The facts are to be handed on like those from the inbox. refused: the phone's own service said no to these, which it may also do while `leave` says yes. */
  /** `anew`: the records know of no mail that was read, so what the phone remembers of the mailbox is from before a stop. */
  read(names: SourceName[], days?: number, asked?: boolean, anew?: boolean): Promise<{ facts: Fact[]; refused: SourceName[]; /** It may be read, and there is nothing new. */ none?: SourceName[] }>;
  /** A stretch of the past year of the mailbox, as the core asked for it: `since` and the answer are JSON, `MailBody`. No body: no line, or no leave. Left out where the page reads mail itself. */
  past?(since: string): Promise<{ body?: string }>;
  /** What the phone may read by itself while the app is closed. The whole list each time; empty is none. */
  follow(names: SourceName[]): Promise<{ mailGone?: boolean } | void>;   // mailGone: mail was taken off the list, and whether Google says that the leave is gone
}

// ---- hearing ----

/** refused: no leave to use the microphone. none: this device cannot turn speech into words by itself. other: not in the person's first language, but in another one they
 *  speak. Then nobody listens until they say what they want: one language taken for another gives nonsense that looks right. fetch: it could, once a language is
 *  fetched, and the person should be asked. fetching: that is under way. failed: it broke off for some
 *  other reason, and the person should hear that and not wait. Nothing said at all is no trouble. */
export type Trouble = 'refused' | 'none' | 'other' | 'fetch' | 'fetching' | 'failed';
export interface Heard { words: string; final: boolean }
/** Tags such as "te-IN". `here`: heard now. `could`: once it is fetched. `mine`: what is listened for, and what the phone does not know may stand in it too. */
export interface Languages { here: string[]; could: string[]; mine: string[] }
/** Speech becomes words on the device or not at all. */
export interface Speech {
  /** `hints`: names of her people, goals and projects. They stay on the device. */
  listen(on: (h: Heard) => void, ended: (why?: Trouble) => void, hints?: string[]): () => void;
  /** Fetch the language, after the person said yes. true: it is there now. */
  fetch(): Promise<boolean>;
  /** What this phone can turn into words by itself, as it says so. undefined: it cannot say, or there is nothing to choose. */
  languages(): Promise<Languages | undefined>;
  /** The languages the person speaks, the main one first. They stay on this phone. Empty: those of the phone's own settings. */
  speaks(all: string[]): Promise<void>;
}
