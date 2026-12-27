// The three shapes a sentence passes through: what the reader wrote (Act), what the phone made of it (Deed), what it became (the engine's records).
import type { Clock, Day, Id, Often, Wall } from '@vidura/core';

/** Verbs that write something down, in the order a person would think of them. */
export const WRITES = ['spend', 'receive', 'lend', 'borrow', 'task', 'event', 'move', 'done', 'drop', 'log', 'track', 'goal', 'remember', 'forget', 'correct', 'note', 'words'] as const;
/** Verbs that ask for something back. */
export const ASKS = ['undo', 'plan_now', 'plan_day', 'plan_week', 'choice', 'ask_records', 'ask_words', 'ask_known', 'help', 'cannot', 'care'] as const;
export const VERBS = [...WRITES, ...ASKS] as const;
export type Write = (typeof WRITES)[number];
export type Verb = (typeof VERBS)[number];
export const isWrite = (v: Verb): v is Write => (WRITES as readonly string[]).includes(v);

/** One act as the model or the on-device reader wrote it. Every field is copied words or a small fixed form. Nothing here is trusted yet. */
export interface Act {
  do: Verb;
  what: string;
  gloss: string;                 // the same in plain English, when it was said in another language
  who: string;
  amount: string;                // copied: "2 x 350", "dhai hazaar". Never worked out by a model
  day: string;
  time: string;
  until: string;
  repeat: string;
  on?: { id: Id; name: string };  // set by code only (for-plan.ts): the plan that this money was for, or `ons`, those among which only the person can tell
  ons?: { id: Id; name: string }[];
  as?: 'task' | 'note' | 'part';           // set by code only (for-plan.ts): what a correction says that the last thing is, or that it is a part of the plan in `on`
  wish?: true;                    // set by code only (for-plan.ts): money that somebody wants to spend, and has not
  offers?: Money[];              // set by code only: what a sum in words may have been, where a word has a slip in it or two readings differ. It is offered, and never filed by itself
}
export const UNSURE = ['none', 'what', 'who', 'when', 'amount', 'meaning'] as const;
export type Unsure = (typeof UNSURE)[number];
/** `unclear`: refused only because of the word "tablet", and nothing says whether that is a medicine or a computer. */
export interface Reading { acts: Act[]; unsure: Unsure; unclear?: true; loose?: { texts: string[]; was: Record<string, string> } }   // loose: numbers that nobody could name, left out of what is filed
export const act = (verb: Verb, more: Partial<Act> = {}): Act => ({ do: verb, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...more });

/** Whole smallest units and an ISO code: 60000 INR is ₹600. */
export interface Money { minor: number; currency: string }
/** A reading of a body or a run. `n` is whole, as the core wants it. Blood pressure has two numbers and only a text. */
export interface Measure { text: string; n?: number; unit?: 'g' | 'm' | 'min' | 'count' | 'tenth' }
export type Part = 'morning' | 'afternoon' | 'evening' | 'night';
export interface When {
  day?: Day;
  week?: Day;                    // the Monday of a week, when no day was named
  month?: string;                // 2027-06
  at?: Clock;
  part?: Part;
  untilDay?: Day;
  untilAt?: Clock;
}
/** No `id`: someone not on the list of people. `unsure`: nothing in the sentence says that it is a person, so it may be a word heard wrongly, and nobody new is made of it. */
export interface Who { name: string; id?: Id; unsure?: true; /** The person who speaks: "No, that is me." */ self?: true }

/** One checked act. The engine turns it into records and has nothing left to parse, guess or add up. */
export interface Deed {
  /** Its hour is certain: every word of it was understood, or it was tapped. Then the answer may promise that it rings. */
  sure?: true;
  do: Write | 'plan_day' | 'plan_week' | 'address' | 'who_is';     // who_is: `who` is somebody on record, and `what` is who that is to them, or empty when they would not say
  what: string;
  gloss?: string;
  who?: Who;
  money?: Money;
  measure?: Measure;
  /** The model says that these were hours of their work (#192). Nothing looks for it in the words. */
  job?: true;
  when: When;
  work?: Measure;                // task: how long it takes, as it was said. Not the hour it has
  repeat?: 'daily' | 'weekdays' | 'weekly' | 'monthly';
  days?: Often;                 // beside `repeat`: on several days of the week (0 = Sunday), or each so many days, weeks or months. See rhythm.ts
  ahead?: number;                // the person asked to be reminded so many minutes before it. See ahead.ts
  id?: Id;                       // the record it changes: move, done, drop, correct, forget
  on?: { id: Id; name: string }; // spend: the goal, project or piece of work it was for, beside the kind it is of (for-plan.ts). correct: the plan it goes over to
  as?: 'task' | 'note' | 'part';          // correct: the last thing is a task, a note, or a part of the plan in `on`
  dose?: string;                 // a medicine, by its name. On a log, empty: one of them, and nobody said which
  turn?: { id: Id; at: Wall };   // log of a dose: exactly this one, and its hour
  turns?: Id[];                  // drop or move of something that repeats: exactly these days of it, and no other
  from?: Day;                    // drop of something that repeats: from this day on, and not before
  off?: { first: Day; last?: Day };   // drop: more than one day goes, and these are the first and the last of them. Without a last one: all that would have come
  /** Drop of a medicine: its doses from this day to the last one, or for good without a last one. `at`: only this hour of it. `says`: the days as they were said back, with the last dose before them and the next one after. */
  pause?: { first: Day; last?: Day; at?: Clock; says?: { first: Day; last?: Day; next?: Day; before?: Day } };
  but?: [Day, Day][];            // something that comes again: not on these days
  note?: string;                 // something that comes again: a reason or a place, in the person's words. It limits nothing
  many?: number;                 // log of a dose: how many of it, where the person said more than one. It stands with the mark
  another?: true;                // log of a dose: one more than the one that is marked already, because the person said so
  replaces?: Id;                 // a medicine at another hour: this hour of it goes. A payment that comes again: the one on record that it takes the place of
  rests?: Clock[];               // with `replaces` or `turn`: its other hours, which ring on, and the line says so
  stays?: Clock;                 // with `replaces`: the new hour is over for today, so today's dose stays at this one, and the line says so
  everyDay?: true;               // a medicine: "every day" stood on the button that was tapped
  beside?: true;                 // a medicine at one more hour, or a second payment of one name: the person said so
  was?: Money;                   // with `replaces`, a payment: what the one on record was when it was asked. Where it is another sum by now, it is asked again
  anyDay?: true;                 // a payment that comes again: nobody said a day, and today stands in for it
  part?: true;                   // borrow: a part of what came in today is theirs. Nothing was borrowed, and the line does not say so
  owes?: true;                   // lend, borrow: somebody owes, and the sentence does not say that money went from one to the other. No account moves for it (docs/decisions/148)
  /** spend, receive: it pays back what was owed, it does not, or the model did not say (#192). Nothing looks for it in the words. */
  back?: 'yes' | 'no' | 'unsaid';
  /** lend, receive: a share of the payment that is named in `what` and was said with it. The payment stays one (#192). */
  share?: true;
  flow?: 'in' | 'out';           // log: this was put into an account or a fund, or taken out of it. It is not what is there now
  left?: true;                   // log of a dose: it was left out, and not taken
  /** task, move: a place may bring its hour forward. The hour is always there, in `when`. `guessed`: nobody said it, so it is Vidura's own. `id`: a place on record; without one it is made. */
  byPlace?: { name: string; id?: Id; on: 'come' | 'go' | 'there'; from?: Wall; guessed?: true; /** The answer asks where it is. That is counted, and done twice at most. */ asks?: true; /** The line with both halves, once the place is known: only the hour is still open in it, as `{time}`. */ says?: string };
  picked?: true;                 // drop or log of a medicine: the person chose it by a button, so which one is not asked again
  all?: true;                    // drop of a medicine: "all of them", every hour it has. Which one is not asked again
  resumes?: true;                // a medicine: what was left out of it and is still to come is due again. Nothing is added
  goesOn?: true;                 // with `resumes`: its last day goes as well, because the person said so
  clause?: string;               // with `left`: the part of the sentence that speaks of this medicine
  heard?: true;                  // read without a model. Shown "as heard" until it is read again
}
/** A question the phone can put to its own records: what to weigh, or what to look up. */
/** `mine`: the medicines on record that the words name, and nobody else's. Only the rules for reading know that. */
/** `took`: it asks whether a medicine was taken, on these days, or when it was last. */
/** What a question is about, as the model says it (#192). Then nothing looks for it in the words. */
export const WAYS = ['skip', 'move', 'buy', 'go'] as const;
export const ABOUT = ['spent', 'owed', 'dose', 'day', 'free', 'due', 'when', 'last', 'figure', 'open', 'medicines', 'stock'] as const;
export interface Query { /** choice: what is weighed, and the thing on record that it is about. The model says both (#192). */ way?: (typeof WAYS)[number]; of?: Id; about?: (typeof ABOUT)[number]; spent?: { id: Id; name: string }[]; /* asked for what was told for these plans */ mine?: string[]; took?: { days: Day[]; last?: true }; do: 'choice' | 'ask_records' | 'ask_words' | 'ask_known'; what: string; gloss?: string; who?: Who; money?: Money; when: When; said: string; /** choice: how long it takes, as it was said, and that it has a last day and no hour of its own. Then nothing here can weigh it yet (#143). */ work?: Measure; last?: true }
