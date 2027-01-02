// What the phone makes of a sentence, a Deed, before it becomes records (the engine), and a question to the records. What the AI answers stands in acting.ts.
import type { Clock, Day, Id, Often, Wall } from '@vidura/core';

/** Verbs that write something down, in the order a person would think of them. */
export const WRITES = ['spend', 'receive', 'lend', 'borrow', 'task', 'event', 'move', 'done', 'drop', 'log', 'track', 'goal', 'remember', 'forget', 'correct', 'note', 'words'] as const;
export type Write = (typeof WRITES)[number];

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
  /** Of `words`: a line for the diary, which becomes a note with that tag. `what` is the sentence as it was said, or the part of it. */
  diary?: true;
  /** event, drop: whole days off work, as the AI read it. What stands there is looked at first (ahead.ts). */
  off?: true;
  /** Its hour is certain: every word of it was understood, or it was tapped. Then the answer may promise that it rings. */
  sure?: true;
  do: Write | 'plan_day' | 'plan_week' | 'delete' | 'tag';     // delete: what the bin does, at once and with Undo. No model writes it. tag: see `tag`
  what: string;
  gloss?: string;
  /** tag: this one is put onto the thing, or taken off it. `of`: whom or what it names. `fresh`: nothing had it before. `also`: what else the thing has, and keeps. */
  tag?: { name: string; on: boolean; of?: Id; fresh?: true; also?: string[] };
  who?: Who;
  money?: Money;
  measure?: Measure;
  /** The model says that these were hours of their work (#192). Nothing looks for it in the words. */
  job?: true;
  when: When;
  /** task, correct: the model says that it needs concentration (#191). Nothing looks for it in the words. */
  concentrate?: true;
  work?: Measure;                // task: how long it takes, as it was said. Not the hour it has
  repeat?: 'daily' | 'weekdays' | 'weekly' | 'monthly';
  days?: Often;                 // beside `repeat`: on several days of the week (0 = Sunday), or each so many days, weeks or months. See rhythm.ts
  ahead?: number;                // the person asked to be reminded so many minutes before it. See ahead.ts
  id?: Id;                       // the record it changes: move, done, drop, correct, forget
  on?: { id: Id; name: string }; // spend: the goal, project or piece of work it was for, beside the kind it is of. correct: the plan it goes over to
  /** correct, of a payment that is there already: what it is after all. Only its other side changes, never its account, its sum or its day. `loan`: it was borrowed. `lent`. `back`: it pays back what was owed. `less`: a refund, or somebody's share, so less was spent. `came`: money that came in, such as a gift. `money`: the whole of it, or a part. */
  is?: 'loan' | 'lent' | 'back' | 'less' | 'came';
  as?: 'task' | 'note' | 'part';          // correct: the last thing is a task, a note, or a part of the plan in `on`
  dose?: string;                 // a medicine, by its name. On a log, empty: one of them, and nobody said which
  turn?: { id: Id; at: Wall };   // log of a dose: exactly this one, and its hour
  turns?: Id[];                  // drop or move of something that repeats: exactly these days of it, and no other
  from?: Day;                    // drop, move of something that repeats: from this day on, and not before
  times?: Clock[];               // move: every hour that it has afterwards. drop: only these hours of it
  now?: { name?: string; amount?: string; who?: Who };   // move of a medicine: what it is called from now on, how much of it is taken, and by whom
  needed?: true; /** A medicine of earlier days. It is written down with the days that were said, and never rings. */ past?: true; amount?: string;   // task, a medicine: only when it is needed, so it never rings. How much of it is taken each time
  but?: [Day, Day][];            // something that comes again: not on these days
  note?: string;                 // something that comes again: a reason or a place, in the person's words. It limits nothing
  many?: number;                 // log of a dose: how many of it, where the person said more than one. It stands with the mark
  another?: true;                // log of a dose: one more than the one that is marked already, because the person said so
  replaces?: Id;                 // a payment that comes again: the one on record that it takes the place of
  beside?: true;                 // a second payment of one name: the person said so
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
}
/** A question the phone can put to its own records: what to weigh, or what to look up. */
/** `mine`: the medicines on record that the words name, and nobody else's. Only the rules for reading know that. */
/** `took`: it asks whether a medicine was taken, on these days, or when it was last. */
/** What a question is about, as the model says it (#192). Then nothing looks for it in the words. */
export const WAYS = ['skip', 'move', 'buy', 'go'] as const;
export const ABOUT = ['spent', 'owed', 'dose', 'day', 'free', 'due', 'when', 'last', 'figure', 'open', 'medicines', 'stock', 'came', 'diary'] as const;
export interface Query { /** A choice about something that somebody eats, drinks or takes: only there it is worth saying that no allergy is on record. */ eats?: true; /** choice: what is weighed, and the thing on record that it is about. The model says both (#192). */ way?: (typeof WAYS)[number]; /** Whole days off work are asked about. */ off?: true; of?: Id; about?: (typeof ABOUT)[number]; spent?: { id: Id; name: string }[]; /* asked for what was told for these plans */ mine?: string[]; took?: { days: Day[]; last?: true }; do: 'choice' | 'ask_records' | 'ask_words' | 'ask_known'; what: string; gloss?: string; who?: Who; money?: Money; when: When; said: string; /** choice: how long it takes, as it was said, and that it has a last day and no hour of its own. Then nothing here can weigh it yet (#143). */ work?: Measure; last?: true; /** What the one reader said besides (docs/decisions/283). `weight`: how heavy a choice is. `heart`: what it means to them. `rule`: the sign of a rule of their own that bears on it. `words`: others to search for. */ weight?: string; heart?: string; rule?: string; words?: string[] }
