// The whole contract between a screen and the engine. A screen watches views, sends commands and says sentences.
// It never computes a total, a date, a sentence or a cost: if it needs one, the view gives it.
import type { Typed } from '@vidura/assistant/typed';

export type { Typed } from '@vidura/assistant/typed';
import type { Way } from './deleting.ts';
import type { SnoozeKey, SnoozeWay } from './snooze.ts';
import type { FileState } from './files.ts';
import type { KeyBack, KeyStep } from './keys.ts';
import type { Desk, MailBody } from './phone.ts';
import type { Clock, Day, Id } from '@vidura/core';
import type { Views } from './views/index.ts';
import type { Offer } from './views/first.ts';
import type { Drawing } from './views/track.ts';
import type { GroupBack, GroupFrom, GroupStep } from './views/groups.ts';

export type { Device, Offer } from './views/first.ts';
export type { Fix, Wrong } from './views/wrong.ts';
export type { Drawing } from './views/track.ts';
export type { KeyBack, KeyStep } from './keys.ts';
export type { GroupAsks, GroupBack, GroupFace, GroupFrom, GroupPoint, GroupRow, GroupStep } from './views/groups.ts';

export type ViewName = keyof Views;
export type In<K extends ViewName> = Views[K]['in'];
export type Out<K extends ViewName> = Views[K]['out'];

/** Text ready to draw. Numbers, dates and money are already written the way this person reads them. */
export type Text = string;
/** Vidura speaking. Drawn in Newsreader italic. The address, if any, is already in it. */
export type Line = string;

/** Where a tap leads. A screen turns it into a link and never builds a path itself. */
export type Go =
  | { to: 'day'; day: Day } | { to: 'week'; day: Day } | { to: 'night'; day: Day } | { to: 'words'; day: Day } | { to: 'said'; id: Id } | { to: 'turn'; id: Id } | { to: 'care' }
  | { to: 'tasks'; filter?: string } | { to: 'task'; id: Id; turn?: Id }   // turn: which day of something that repeats it was opened from
  // `add`: "What would you like to keep an eye on?", or the one question about what was tapped there. What is said from there is read by the device alone.
  | { to: 'track'; page?: 'goals' | 'money' | 'body' | 'time'; add?: 'new' | 'goal' | 'weight' | 'sleep' | 'spending' | 'savings' | 'exercise' | 'headaches' | 'apps' | 'week' } | { to: 'goal'; id: Id } | { to: 'line'; id: Id } | { to: 'entries'; line?: Id; month?: string } | { to: 'haveOwe' } | { to: 'health' } | { to: 'medicines'; /** Somebody else's. */ about?: Id }
  | { to: 'notes'; filter?: string } | { to: 'note'; id: Id } | { to: 'bell' }
  | { to: 'you' } | { to: 'person'; id: Id } | { to: 'card' } | { to: 'used'; answer: Id } | { to: 'sealed' } | { to: 'reads' } | { to: 'leaves' }
  | { to: 'devices' } | { to: 'device'; id: string }
  | { to: 'groups' } | { to: 'group'; id: string } | { to: 'groupInvite'; id: string; /** The sentence that named somebody who is not in it yet. */ turn?: Id } | { to: 'groupOut'; id: string; who: string } | { to: 'join'; /** A link they said yes to already (`coming` in the list of groups). */ on?: string };   // link: let another device in, or come in from one. enter: "I have used Vidura before"

/** One row that stands for a record, wherever it is listed. */
export interface Row {
  id: Id; name: Text; note?: Text; right?: Text; go?: Go;
  tone?: 'plain' | 'done' | 'attention' | 'plan' | 'unknown' | 'theirs';   // theirs: it stands in the person's calendar, and Vidura only shows it. unknown: not marked, not seen, no data. Never drawn as zero
  tags?: Text[];                                                 // on the page of tasks: its tags, without the one the page is open on and the goal it stands under
  under?: Text;                                                  // the title of an invitation that nobody has answered: a stranger's words, shown after a tap
  tick?: 'open' | 'done';                                        // present only when it can be ticked
  of?: Id;                                                       // that very turn, for a row that stands for something that repeats: `tick` is sent with it
  mark?: Text;                                                   // the word on that control, where it is not a plain ring: "Taken". On a row of tone 'plan' it is said before its hour, and quietly
  time?: { from: Clock; to?: Clock };
  lead?: Text;                                                   // a day in front, where a clock would stand: 2 May
  dose?: true;                                                   // it says something about a medicine, so its words are drawn as plainly as any on the page
  opens?: string;                                                // a file, and what kind: a tap opens it (`open`), and `where` says where its bytes lie
  where?: FileState;
  del?: Way[];                                                   // it can be deleted where it stands: send `delete` with the id of the way. More than one is asked first
  snooze?: SnoozeWay[];                                           // it has come, or is for today, and can be put off where it stands: send `snooze` with the id of the row and the key. `another`: its page, where it is moved
  strong?: true;                                                 // the one that matters most. One a day at most
}

/** A day as one thin bar, from waking to waking. Shares are parts of the whole; the screen only draws them. */
export interface Strip { parts: { kind: 'sleep' | 'own' | 'work' | 'free'; share: number }[]; spoken: Text }

export interface Cost { text: Text; kind: 'money' | 'sleep' | 'moved' | 'skipped' | 'shorter' | 'late' | 'clash' | 'unplaced' | 'without' }
export interface FutureCard {
  key: string;                    // send it back with `choose`
  label: Text; fits: boolean;
  when?: Text;                    // the stretch the rows are about: Tonight
  day: Row[];                     // how the stretch of day it touches would look
  costs: Cost[];                  // drawn after "What changes". Empty means that nothing changes that we can see
  lines: { id: Id; name: Text; before: Text; after: Text; drawing?: Drawing }[];   // drawing: a short stretch of the line, bent or whole
  strip?: Strip;                  // the day it changes most, when that says more than words
  next?: Text;                    // what happens next if it is chosen: "Nothing to do. It renews itself." Or what is not known about it: whether the money is there
  button: Text;
}

/** What comes back from a sentence. It arrives in steps under one id: `reading`, then the figures, then the wording. */
export interface Turn {
  id: Id; said: Text; at: Text;   // at: when it was said, ready to draw. Thursday, 16:42
  state: 'reading' | 'done' | 'choosing' | 'asking' | 'kept' | 'stopped' | 'care';
  line?: Line;                    // Vidura's one or two sentences
  testing?: Line;                 // it is about a medicine, and medicines are still being tested
  became: Row[];                  // the records this sentence made or changed
  change?: string;                // for `undo`. One sentence, one undo
  futures?: FutureCard[];         // state `choosing`
  gives?: Line;                   // which fund gives way was just answered: it holds from now on, and `change` takes it back
  stated?: true;                  // they have decided it: the first is the plan with it, and the second the day as it is now
  another?: true;                 // there is another way to show: `choose` with the key `another` draws a new pair in place
  question?: { text: Line; options: { key: string; label: Text }[] };   // state `asking`: something could not be resolved
  /** Its question offers `here`, "I am there now". The page says `why`, asks the phone for leave and for one position, and answers with `placeIs`. A no leaves the hour as it stands. */
  where?: { place: Id; why: Line };
  lists?: { title: Text; rows: Row[] }[];                               // answers from records
  foot?: Text;                    // where it looked, and what of it went to the model
  could?: { title: Text; say: Text[] }[];                               // "What can you do?": sentences to try. A tap puts one in the bar, and sends nothing
  leaving?: 'forget';             // the way out. The page shows the buttons for `forgetEverything`, which is asked here and nowhere else
  /** What the answer rests on. `rows`: each opens where it can be put right. `left`: what stayed behind because they asked for that, and never which. `go`: all that went, word for word. */
  used?: { count: number; go: Go; rows?: Row[]; title?: Text; left?: Text };
  /** The view that is this answer's page, when rows are not enough. The screen watches it under Vidura's line. */
  shows?: { view: 'changed' | 'planned'; in: { change: string } } | { view: 'whatNow'; in: Record<string, never> } | { view: 'ahead'; in: { turn: Id } } | { view: 'group'; in: { id: string } } | { view: 'different'; in: { day: Day } };
  /** The answer is from what people share: whose words, and from which group. Drawn under the line. */
  from?: GroupFrom[];
  /** A button under the line that opens a page: "Invite her", "Make a group". Nothing has happened before that, and Vidura sends nothing. */
  leads?: { go: Go; label: Text };
  /** Filed, and its days can be looked at. Send `choose` with the key `fit`. */
  fits?: Text;
  /** How long a task will take, asked once and beside the answer. Send `takes`. */
  takes?: import('./takes.ts').TakesAsk;
  /** They said that something went wrong: the explanation stands under the line (the view `wrong`). `of`: the thing they named. */
  wrong?: { of?: Id };
  go?: Go;                        // the page a sentence asked for: "what do you know about me"
  quote?: { intro: Text; words: Text; go?: Go };                        // the person's own words after the last choice like this one
  /** Said in a bad moment: it stands in no list, and its page is there only while it is open. The page says when it is left: `putAway`. */
  apart?: true;
  care?: { stay: Text; /** One tap closes the page. */ close?: Text; /** Only where no emergency number is known: to call the local one. */ danger?: Text; /** Each is a large button: the line to talk to, and the emergency number. */ calls: { name: Text; tel: string; note?: Text; /** What stands on the button, where it is not English. */ say?: Text }[]; foot?: Text };   // state `care`: who to call. Fixed words, never from a model
  mayRing?: true;                 // the question about the hour of a medicine is to ring here. A device that cannot ring says so under it
  ringsOff?: true;                // the line says that notifications are off on this phone. The way to its settings belongs under it
  unread?: 'unasked' | 'held';    // kept, and not read. unasked: with `Status.model` at `ask`, the question whether words may go to a model stands under it. held: they said no, or there is no way to a model yet. Then `choose` with the key `task` makes it a task
  /** `unread` is `unasked`: the question before any words go to a model, wholly in the language of the sentence. `yes` and `no` answer it with `connect`. */
  mayGo?: { ask: Line; what: Line; gets: Line; who: Line; more: Text; without: Line; yes: Text; no: Text };
  /** `unread` is `held`: what still helps. `task`: the button for `choose` with the key `task`, where the words may be something to do. */
  alone?: { task?: Text };
  /** No button for `task` under it: it asked about a tablet. */
  noTask?: true;
  first?: { title: Text; foot: Text };                                  // the first sentence that became something, on its day: its rows say where each thing went
  /** State `stopped`, and nobody can say whether it holds a secret: the person is asked. `question` offers `go` and `seal`. With `marks`: their sentence, and which words are meant. Without: it is locked, `said` is empty, and `question` offers `show`, which may need the finger.
   *  This is no record yet, and its words are in no other view, no notice and no list. */
  doubt?: { marks?: { text: Text; is?: true }[] };
  sealedKind?: Text;              // state `stopped`: what kind of number was caught. Never the number. `question` then offers `seal` and `forget`; the engine holds the number until one is chosen
}

/** Everything a person can do without saying it. Each is one change with one undo, and answers with a `Done`. */
export type Command =
  | { do: 'undo'; change: string }
  | { do: 'choose'; turn: Id; key: string }                      // a future, or an option of a question
  | { do: 'tick'; id: Id; done: boolean }
  | { do: 'stop'; id: Id }                                       // something that repeats ends here. What was done stays
  | { do: 'place'; ids: Id[] | 'all'; from: Day; to: Day }       // plan these
  | { do: 'move'; id: Id; day: Day | null; at?: Clock }          // null: no day
  | { do: 'snooze'; id: Id; to: SnoozeKey; turn?: Id }           // put off, by a way that the view gave (`snooze`). Of what repeats only this turn goes, of an appointment only its reminder
  | { do: 'clear'; day: Day }                                    // take everything off a day. Medicines stay, and so do sleep and payments
  | { do: 'tag'; id: Id; name: string; on: boolean; of?: Id }    // a tag of a note or a task. `of`: whom or what it names. Without it a name that two have comes back as `which`
  | { do: 'memory'; id: Id; how: 'right' | 'wrong' | 'quiet' | 'loud' }   // something Vidura knows: it is so, it is not so, do not bring it up, you may again
  | { do: 'dismiss'; keys: string[] }                             // off the bell, by the keys that stood beside them in the view, so that nothing goes that was not shown. One Undo for all. The thing itself stays as it is
  | { do: 'edit'; id: Id; set: Record<string, unknown> }         // only fields the view marked as editable
  /** Something in a group (views/groups.ts). `edit` takes `set`. What was forgotten there is gone for everybody, and has no Undo. */
  | { do: 'shared'; group: string; id: string; how: 'done' | 'open' | 'take' | 'give' | 'forget' | 'edit'; set?: { name?: string; text?: string } }
  | { do: 'personName'; group: string; who: string; as: string }  // my own name for one of the others: "sister". They never hear it either
  | { do: 'groupName'; group: string; as: string }               // my own name for it, which the others never hear. Empty takes it away
  | { do: 'letGo'; group: string }                               // a group that is over goes from this device and from my own records
  | { do: 'forget'; id: Id }                                     // for good, on every device
  /** At once, on every device, with Undo. `id`: as the view gave it (`del`). `also`: what the answer named under `too`, and then `id` says nothing. */
  | { do: 'delete'; id: Id; also?: Id[] }
  | { do: 'check'; id: Id; right: boolean }                     // a payment that a mail most likely told of: it is so, or it goes, with Undo
  | { do: 'answer'; id: Id; key: string }                        // a question in the bell
  | { do: 'always'; id: Id; on: boolean }                        // on the card that goes with every answer
  | { do: 'wrong'; answer: Id; id: Id; how: 'untrue' | 'not-for-this' }
  | { do: 'write'; id?: Id; text: string; goal?: Id | null }     // a note
  | { do: 'pin'; answer: Id; page: 'goals' | 'money' | 'body' | 'time' }
  | { do: 'seal'; kind: string; value: string; over?: true }     // there is room for one of each kind. `over`: yes, take the place of the one that is there
  | { do: 'limits'; day?: number; extra?: number }                // the longest day of work, and the most on top of a usual one, in minutes. Refused, with a line, where it cannot be
  | { do: 'address'; as: string }                                // sir, madam, a name, or empty for none
  | { do: 'file'; name: string; type: string; bytes: Uint8Array; here?: Go }  // `here`: on a note it is put with that note, and a picture handed over on Notes becomes one. Elsewhere: a statement, a photo, a paper. A statement is read, and may come back with `asks`
  | { do: 'open'; id: Id }                                       // the file itself, as it was handed over. It comes back as `file`
  | { do: 'read'; id: Id }                                       // read a file that is kept already, such as one shared from another app
  | { do: 'paper'; paper: Id; key: string; option: string }      // the answer to `asks`. The next question, or what was filed, comes back
  | { do: 'connect'; source: 'calendar' | 'health' | 'mail' | 'screen' | 'model' | 'counts'; on: boolean }   // counts: whether this device may answer a question about how Vidura is used, once a week at most. model: whether words may go to one. Nothing goes before a yes
  /** One reading of the mailbox, from the page that did it. Without `read` the answer is `since`: where the next one begins. A long one comes in pieces with one `from`, and each is kept when it comes: all but the last say `more`. `older`: a stretch of the year before instead, and no `since` when all of it was read. */
  | { do: 'mail'; read?: MailBody; older?: true; /** Only to know what was read. No reading begins with it. */ look?: true }
  | { do: 'gap'; how: 'yes' | 'leave' | 'else' | 'ask'; day?: Day; from?: Clock; to?: Clock }     // the one question about hours nobody knows. `else`: they say it themselves. `ask`: ask me again
  | { do: 'focus'; id: Id; at?: Clock; how: 'done' | 'more' | 'still' | 'stopped' | 'start' | 'leave' | 'try' | 'notNow' }      // `start` and `leave`: the offer at the hour of a task, with the id of what stands there, and `start` with the id of a task. `at`: when they stopped, in their own hour. `try` and `notNow`: the one thing to try, with its own. Else the card of a focus that runs, or that nobody ended (#191). `stopped`: at the hour its question names
  | { do: 'takes'; id: Id; minutes: number; plan?: { from: Day; to: Day } }   // how long a task will take, as `takes` of an answer asks. 0: skipped, and not asked again. `plan`: it is placed there
  | { do: 'took'; id: Id; minutes: number }                    // how long a task took that was ticked off (#144). 0: skipped, and not asked again
  | { do: 'appsRight' }                                          // our guesses about the apps were looked at, and stand
  | { do: 'appWord'; id: Id; as: 'takes' | 'useful' | 'none' }     // what the time in an app of the phone is to them (#185)
  | { do: 'takeOut'; of: 'health' | 'statement' | 'mail' }     // what a phone, statements or mails brought goes again, and the phone's source is off. What they said or changed stays
  | { do: 'greet'; said: string }                                // the answer to "How should I address you?" in their own words. ok: false when it is no answer to that: then it is a sentence
  | { do: 'mistake'; at: string; made: string; what: string }   // a mistake of the page's own: the hour, the version, its kind and place (src/fault.ts). It stays on this device
  /** This browser may ring. Without `at`: the key it needs first, in `Done.key`. `at`: where it is reached, said each time the page opens. null: it may not any more. `page`: the address of the app, for a tap on a ring. */
  | { do: 'ringHere'; at?: { url: string; key: Uint8Array; auth: Uint8Array } | null; page?: string }
  | { do: 'handed' }                                           // the phone has the agenda that was drawn last. Noted in the diary of this device (diary.ts), and nowhere else
  | { do: 'mailFailed' }                                       // the phone could not read the mailbox at all. As `handed`
  | { do: 'lookNow' }                                           // copy, and read what waits, without waiting for the next minute
  | { do: 'ringing'; ring: 'yes' | 'ask' | 'no' }                // may this device ring? The page asks the phone or the browser and says it here. It is no record and is not kept
  | { do: 'placing'; where: 'yes' | 'ask' | 'no' | 'cannot' }    // may this phone know where it is while the app is closed? As `ringing`: said by the page, and no record
  | { do: 'placeIs'; id: Id; spot: { lat: number; lon: number; net?: string } }   // "I am there now": where a place is, in hundred-thousandths of a degree. The answer never repeats it
  | { do: 'offered'; key: Offer['key']; how: 'seen' | 'taken' | 'no'; turn?: Id }   // what became of an offer. `turn`: the answer it stood under, for a wish. Seen on two days, or answered, it does not come back
  | { do: 'holdBack' }                                           // the answer that would go next stays here
  /** A line to the people who make Vidura. Without `sure` nothing goes: `shown` is what would. With it, exactly these words go. */
  | { do: 'tell'; kind: 'wish' | 'word'; words: string; sure?: true }
  | { do: 'putAway'; turn: Id }                                  // the page of an answer with `apart` was left. Nobody comes back to it
  | { do: 'sayAgain'; id: Id }                                   // a sentence that Vidura could not use is about to be said once more: this one is read no more by itself
  | { do: 'readOlder' }                                          // the sentences of `Status.older`
  | { do: 'leaveHere'; without?: true; still?: string }                      // this device alone lets go of everything. Not while it is the only way in, and not before all of it is in the locked copy
  | { do: 'forgetEverything'; sure: true; again?: true };        // the first time it only answers `again`: one sentence, to be asked in a place of its own. Then with `again: true`

export interface Done { ok: boolean; /** Of `ringHere`. */ key?: Uint8Array; /** Of `ringHere` on a phone: with this it looks while the app is closed. It only reads. */ token?: string; change?: string; line?: Line; go?: Go; file?: { name: string; type: string; bytes: Uint8Array }; asks?: Asks;
  which?: { id: Id; name: Text; note?: Text }[];                 // for `tag`: more than one has that name. `line` asks, and the one that is meant is sent again with `of`
  what?: Text;                                                   // what an undo took back: its name, and how many more there were
  since?: { after?: number; before?: number; have: string[]; hard?: string[]; /** Whose mail Google would not search for, each from when on, in seconds. */ left?: Record<string, number> };   // for `mail`. hard: what Google did not hand over the last time
  more?: true;                                                   // for `mail`: the year before has another stretch
  kept?: Id;                                                     // the file that was kept as it is, and not read
  still?: string;                                                // `leaveHere`: the records stay on these devices alone, and the line names them. Ask, and send it again with this
  too?: { label: Text; ids: Id[] };                              // `forget` and `delete`: what the person said about it, or what came from it, still stands, as `line` says. One button, and each of these goes as well: by `forget`, or by `delete` with `also`
  files?: true;                                                  // `leaveHere`: files lie on this device alone, and nothing was changed. Ask, and send it again with `without`
  taken?: true;                                                  // one of this kind is sealed already, and nothing was changed. `line` says so. Ask, and send it again with `over`
  shown?: Text;                                                  // for `tell`: the words as they would go. The person may change them
  again?: Line;                                                  // nothing was done yet: ask this, and send the command again with `again: true`
  need?: 'finger' }                                              // open the lock with `keys` (step `finger`), and send the same command again
/** What a paper cannot say by itself: whose account, which one, which way round the days are, whether a damaged file counts, which of two balances is right. Nothing is written before the answer. */
/** The mail that a payment was read from: the sentence that is kept of it, and its id where it lies in Gmail. `box`: the address of that mailbox, where this device has read it. It tells Google which account is meant when the mail is opened, and goes nowhere else. */
export interface MailOf { words?: Text; gmail?: string; box?: string }
export interface Asks { paper: Id; key: string; text: Line; options: { key: string; label: Text }[];
  /** The records that it is about, where there are any, so that an answer in somebody's own words finds them. */
  of?: Id[];
  /** `title`: where it is asked on a page that has none for it. What it is about, some lines of it, and all others behind a tap. `note`: how long the answer holds, and where it can be changed. */
  title?: Text; shown?: Text[]; rest?: { label: Text; rows: Text[] }; note?: Text;
  /** The mail behind each line of `shown` and then of `rest`, in their order, and nothing where a line has none. Without `shown` the first is that of the payment the question speaks of. */
  mails?: (MailOf | null)[];
  /** What was read, before any of it counts. `edit`: the figure, to be put right: send `paper` with the row's key and the figure, or `out` to leave it out. `mark`: the lab marked it. */
  rows?: { key: string; name: Text; value: Text; note?: Text; mark?: Text; own?: true; left?: true; edit?: string; unit?: Text }[];
  finger?: true }                                                // open the lock with `keys` (step `finger`) before `open` is sent

export interface Status {
  ready: boolean; first: boolean;                                // first: nothing has ever been said here
  sync: 'none' | 'synced' | 'waiting' | 'resting' | 'offline'; waiting: number; lastSynced?: Text;
  goOn?: true;                     // `stopped` is one place that can be left out: `keys` goes on without it (step `goOn`)
  stopped?: 'full' | 'lone' | 'copy' | 'update' | 'removed' | 'forgotten' | 'fault' | 'broken';   // sync has stopped, and waiting will not help. full: the vault is full. lone: a copy of the only device, which has to sign in with Google first. copy: a copy of another device, and `keys` lets it go on as one of its own (step `renew`). update: a newer Vidura is needed. removed: this device was taken out. forgotten: everything was forgotten from another device. fault: something does not add up, and `keys` can look once more (step `again`). broken: one piece of the copy does not open, and `keys` can go on without it (step `goOn`)
  copy?: Text;                                                   // one ready sentence about the locked copy on the server. Absent in a window that can have none
  lock?: 'here' | 'passkey' | 'paper' | 'none';                  // what opens sealed facts on this device. here: the device asks for the finger by itself. The next two: the page asks, and hands it over with `keys`
  asked?: Line;                                                  // a new key on paper was asked for somewhere without a lock. Said at each opening until it is made or stopped (`keys`, step `stop`)
  alone?: true;                                                  // nothing but this one device opens the records: no key at Google and no second device
  only?: true;                                                   // no other device holds the records, as far as this one has heard: nothing can be marked anywhere else
  model?: 'ask' | 'yes' | 'no';                                  // may words go to a model? ask: nobody has been asked. Absent while there is no way to one, because then there is nothing to ask
  tells?: true;                   // there is a way to the people who make Vidura: the answer to "Tell us what went wrong"
  older?: Line;                                                  // after a yes: sentences from before it wait, and are read only with `readOlder`
  start?: 'hello' | 'say';                                       // the first minute. hello: nobody has said how to be addressed. say: that is answered, and nothing has been said yet
  opening?: true;                                                // this device has a place in a vault, which is not open yet: `sync` says 'none' only for now, and nobody is asked to come in
  forgets?: true;                                                // this window keeps nothing after it closes
  trouble?: 'broken' | 'lost' | 'unreadable' | 'newer' | 'elsewhere' | 'forgetting' | 'held' | 'silent';   // silent: the browser does not answer about its own store, and is asked again.  broken: the worker did not load, so nothing works until the page is opened again. lost: this device had records and they are not here now. unreadable: they are here and will not open. newer: a later Vidura wrote them. elsewhere: open in another tab, and still waiting for it. forgetting: everything is being forgotten, here or in another window. held: a window has not let go yet, and the wiping waits for it
  moment: Text;                                                  // now, ready to draw: Thursday, 16:40
  bell: number; address: string; initial: string; locale: string; dayAt: Day;
}

/** `take` and `agenda` are for the phone: facts in, reminders out. See phone.ts. */
export interface Engine extends Desk {
  /** Draw now, and again whenever the answer changes. Returns the way to stop. `failed`: a mistake of ours keeps this from being drawn. The next `draw` says that it is over. */
  watch<K extends ViewName>(view: K, input: In<K>, draw: (out: Out<K>) => void, failed?: () => void): () => void;
  once<K extends ViewName>(view: K, input: In<K>): Promise<Out<K>>;
  run(c: Command): Promise<Done>;
  /** Everything about keys. Never through a view or a command: a page keeps what those give back. */
  keys(s: KeyStep): Promise<KeyBack>;
  /** Who comes into a group and who goes. As `keys`: a link and digits are for the eyes once. */
  groups(s: GroupStep): Promise<GroupBack>;
  /** `here`: the screen it was said on, so "move it to Friday" knows what "it" is.
   *  `id`: made by the screen and used as the turn's id. The same id twice is one sentence, so a screen may send again after a crash.
   *  `typed`: what stood in the fields of a form. It is filed as that, on this device, also after a no to the AI. */
  say(text: string, here?: Go, onStep?: (t: Turn) => void, id?: Id, typed?: Typed): Promise<Turn>;
  status(draw: (s: Status) => void, failed?: () => void): () => void;
}
