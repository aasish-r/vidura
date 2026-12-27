// The seam with the engine. The assistant holds no state and touches no record, no clock and no network. Whatever it needs, it asks its Hands for.
// An engine makes one Hands for each turn, under the turn's id. That is what makes the same id twice one sentence, even after a crash.
import type { MedicineAct } from './medicine-act.ts';
import type { Beside, Standing } from './right-one.ts';
import type { Clock, Day, Fact, Id, Often, Taken, Wall } from '@vidura/core';
import type { Deed, Money, Query } from './acts.ts';
import type { CareScreen } from './care.ts';
import type { Input, JobName } from './jobs.ts';
import type { Known } from './mask.ts';
import type { Opens } from './reader.ts';
import type { OnRecord } from './road.ts';
import type { Rhythm } from './rhythm.ts';

/** What the assistant may know without asking. Names and places are here only so that they can be hidden. */
export interface Me extends Known {
  /** A time counted from now that stands in this sentence (soon.ts). */
  near?: { minutes: number; what: string; now: boolean; /** Its name may go without the time. */ marked: boolean; /** They asked to be reminded. */ asked: boolean; };
  /** "In 10 minutes" is counted from here, when it was said in the sentence before this one. */
  since?: Wall;
  /** What the last sentence made ring, or where it moved it: "cancel that" and "no, 5 minutes" are about this. */
  reminds?: { id: Id; name: string; at: Wall; /** The sentence it was made of. Its language is the one of the answer. */ said: string; /** The phone holds this ring. Only then may an answer say "still rings". */ rings?: true; /** An appointment does not ring. What comes again is cancelled whole. A medicine is only named: it is stopped by its own rules. */ is?: 'event' | 'again' | 'dose' }[];
  now: Wall; today: Day;         // today as lived: before sleep it is still yesterday's date
  zone: string; currency: string; country: string; /** The country the phone is in now, for the numbers to call. Empty: nobody can tell. */ stands?: string;
  address: string;               // "madam", a name, or empty. Never leaves the phone
  name?: string;
  hours: string;                 // "Monday to Friday 10:00 to 19:00"
  rules: string[];               // what they put first. Goes to `weigh` only
  counts?: (Named & { /** The last sentence began it. */ fresh?: true })[];              // what is being counted for them ("Coffees", "Nights I am up"). Never sent: code only asks whether a sentence mentions one
  own?: string[];                // what they call their accounts, funds, goals and projects. Never sent: code only asks whether a name is one of theirs
  funds?: Named[];               // what they save for ("Trip"), so that the phone itself reads how much is there. Never sent
  accounts?: Named[];            // their accounts at a bank, to ask which one a balance is of. Never sent
  open: Named[];                 // open tasks, events and rhythms
  /** Medicines of which nothing rings any more, stopped or over, and that did not come every day: how often they rang. Never leaves the phone. */
  before?: { name: string; often: Rhythm }[];
  medicines?: Medicine[];        // what the records say is a medicine. Never leaves the phone, and is never offered to a model to choose from
  noMedicines?: true;             // medicines are not open for this person: none is taken in, and none is marked (not-ready.ts)
  plans?: Named[];               // their goals and projects, and work that was taken on, that are not done. Never sent: code asks which one a sum was for
  last?: Named & { /** The last sentence set up this one medicine, and no other. */ fresh?: true; /** It is a medicine itself, and not one dose of it. */ medicine?: true; text: string; rings?: 'hour' | 'day'; once?: Id; in?: string; plan?: true };   // what the last sentence changed, and how it was confirmed. `in`: the currency of a payment, which a correction without one keeps. `plan`: it hangs on one. `once`: today's dose alone, where the medicine itself is as it was. `rings`: it has an hour before which one can be reminded, or only a day
  here?: Named;                  // the record on the screen it was said on
  rest?: true;                   // only what stands beside a thing the phone has declined: no piece of that becomes a task
  /** The question with a yes in it that stands open, with the sentence it was about. `old`: not the last thing that was said. */
  asks?: { yes: Option; no?: Option; said: string; old?: true };
  /** The button of the question that stands open whose words they typed in place of tapping it, with the sentence it was about (#131). */
  tap?: { option: Option; said: string };
  asked?: Pending;               // the last turn asked for one missing thing
  askedChange?: string;          // what that turn had filed already
  tablet?: 'medicine' | 'device';   // what "tablet" is in this sentence, when they were asked
  doseDay?: Day;                 // the day they meant with "did I take it", when they were asked
  inCare?: true;                 // the care page is showing
  looks?: true;                  // said on the page of an open look ahead, where it was asked what else is promised
  dry?: true;                    // walked once with empty hands, to see whether it is about danger (elsewhere in turn.ts)
  whole?: true;                  // how long before was looked at already: the sentence is read as it stands
  reminded?: number;             // they asked to be reminded so many minutes before, and those words were read already (ahead.ts)
  noting?: true;                 // said on Notes or on an open note: it is a note as it stands, and no model reads it
  unweighed?: true;              // help with choices is not open to this person: no model is asked about one, and nothing is held against anything
  chosen?: { name: string; tel: string };
  /** The places they named, and whether this device may know when it is at one: `here`, once it is asked for (`ask`), not (`no`), or never (`cannot`, a page). Names only: where a place is does not come to the assistant. */
  where?: { can: 'here' | 'ask' | 'no' | 'cannot'; all: { id: Id; name: string; known?: true; /** How often they were asked where it is. */ asked?: number }[]; /** When their day usually ends, as their own records have it. */ end?: Clock };
  /** Which records these words are from: the hours, each rule in its order, what the last answer said, and the sentence that is asked about still. They go along with what is sent, so that forgetting one of them finds its words again. */
  from?: { hours?: Id[]; rules?: Id[]; last?: Id[]; asked?: Id[]; said?: Id[] };
}
/** The words in one field of a request, or in one line of it, are from these records and not from the sentence. */
export interface Took { field: string; row?: number; of: Id[] }
/** `outside`: somebody else wrote the name, as in a meeting from a calendar. It is shown, and never sent along with the next sentence. `theirs`: it stands in the person's calendar, and nothing here changes it. */
export interface Named { id: Id; name: string; note?: string; outside?: true; theirs?: true; /** Money is put away for it on a line of its own. */ fund?: true }           // note tells two of the same name apart: "Saturday"
/** A medicine: what repeats, or its line when it is only for when it is needed. `daily`: it has a dose every day, so none of them can go to another day. `over`: its last day has passed, so "my tablet" does not mean it. */
/** `waits`: a dose of today is neither taken nor left out. `due`: its hour has come, so it has just rung or is late. */
/** `says`: what it repeats by, as Health shows it. `at`: the hour it goes on ringing at. Two a day are two of these with one name. */
/** `often`: its days, where they are not simply every day without an end. */
export interface Medicine extends Named { daily?: true; over?: true; waits?: true; due?: true; at?: Clock; says?: string; often?: Rhythm; doses?: Dose[] }
/** A payment that comes again and is on record. `often`: its days, nothing for each day. `next`: the first one of that sum that is still to come. `before`: the ones until then are of another sum, from that day on.
 *  `same`: what was said is what stands there. `keeps`: no other days were said, so its own stay. `first`: from when on the one that was said would count in its place. A month that is paid is not due again. `stays`: something is to be paid before that, and is not touched. */
export interface Paying { id: Id; name: string; money: Money; often: Often; next?: Day; before?: { money: Money; day: Day }; until?: Day; same?: true; keeps?: true; first: Day; stays?: true }
/** One dose of today, with the night that belongs to it. `at`: its hour, `took`: when it was taken. */
export interface Dose { id: Id; at: Wall; took?: Wall }
/** `what`: a choice that named nothing. `said` is that choice, and the answer is read together with it. `when`: it said an hour and nothing else, "every day at 6". */
/** `step`: every so many hours, so the hour of the first one says them all.
 *  `like`: medicines on record whose names are close to this one. Which is meant is asked before anything is filed.
 *  `time`: at what time a medicine is taken. No hour is ever added to one by the phone. `times`: how many were said, as in "twice a day". `every`: no word said a day, so it is every day's and the answer offers the one day. `unsure`: nobody can tell whether it is a medicine, and that is asked next.
 *  `filed`: it stands on the list already and does not ring, so the answer takes its place. `beside`: what else that change holds, and keeps. `days`: for so many days. */
export type Pending = { deed: Deed; need: 'amount' | 'day' | 'who' } | { deed: Deed; need: 'time'; times?: number; step?: number; every?: true; unsure?: true; like?: string[]; often?: string; /** Which day of the month is what is asked. */ month?: true; right?: true; /** The hours that were said back, for an answer that names only the days: "No, every day" (#141). */ at?: Clock[]; rings?: string[]; filed?: true; beside?: Deed[]; days?: number; wished?: Wished } | { need: 'what'; said: string; when?: true; /** "In 10 minutes" was said at this time, and is counted from it. */ since?: Wall } | { need: 'many'; said: string } | /** Is it there now, or over? */ Wished;
/** "I want to track my health", and what of it was chosen (wish.ts). `pick`: the way to begin that was chosen. `had`: one thing stands already, so nothing more is asked after this one. `again`: the answer was not understood once. `at`: an hour was said, and not of what. `asks`: shall Vidura ask for it once a week? The question is open, or it is answered. */
export interface Wished { need: 'wish'; kind: 'health' | 'money' | 'days' | 'trip' | 'life'; pick?: string; had?: string[]; again?: true; at?: string; asks?: 'open' | 'over' }

/** `fast`: more in one minute than anybody says. `unasked`: the person has not been asked yet whether words may go to a model. `no`: they said no. `alone`: this device has no way to one, because it has no invite yet. */
/** `turned`: our server answered and let nobody in. `busy`: the reader has too much to do. `shut`: the device has a connection, as far as it knows, and the server was not reached or let nobody in. */
export type Why = 'offline' | 'shut' | 'turned' | 'busy' | 'late' | 'fast' | 'limit' | 'resting' | 'refused' | 'broken' | 'old' | 'unasked' | 'no' | 'alone';
/** `by`: which model, how hard it thought, and a fingerprint of its instructions, as the relay says. `went`: there is no answer, and the words had left all the same. */
export type Reply = { ok: true; out: unknown; by?: string } | { ok: false; why: Why; went?: true; by?: string };
/** One request that left. `text`: word for word what went. `got`: what came back, as it came, without anything that belongs under the lock. `by`: who wrote that.
 *  `fault`: our own code failed after it, and where. `taken`: the lines that hold words of other records; in `text` those lines are empty. */
export interface Sent { job: JobName; text: string; taken?: Taken[]; got?: string; by?: string; fault?: string }

/** A line the search found. The engine may hand over a whole record: only these four fields are ever read. */
/** `by`: words that are not the person's own, and where they came from: "from Kiran", "shared with them". The model is told, and no line may call them the person's words. */
export interface Found { id: Id; at: Day; from: 'said' | 'note' | 'known' | 'record'; text: string; by?: string; /** The name of an event of the calendar in `text`: the model hears that there is something, and the device puts the name in. */ theirs?: string }
/** One figure the phone worked out. `value` is ready to draw, `kind` is what the model is told of it, `covers` is what it is a figure of. */
export interface Sum { value: string; kind: 'an amount' | 'a count' | 'a length of time' | 'a day' | 'a reading'; covers: string; of?: Id[]; theirs?: string }
/** `look`: no warning was seen, and there is something to look through. */
export interface MustNot { warn: string[]; lifted: string[]; asked: boolean; ids?: Id[]; twins?: { name: string; n: number }; look?: { who?: string; me?: true }; likely?: true; /** It has no word of what was asked: said before the weighing, or (`idle`) only where there is nothing to weigh. */ beside?: 'said' | 'idle'; /** Several were asked about, and of these no warning is on record. */ others?: { who?: string; look: boolean }[]; /** Something that is not shown may speak of an allergy. Then nobody says that nothing was told. */ unsure?: true }
export interface Looked { /** They asked for the day of something by its name, and nothing on record has all of that name. */ noSuch?: true; /** The question was about whole days that are still to come: they are told by code and not from what was found. */ plan?: DaysAbout; found: Found[]; sums: Sum[]; missing: string[]; /** One fact, as two devices corrected it apart. */ apart?: string[]; /** What somebody must not have: all of it. Answered as it is, by code. */ never?: MustNot; /** Warnings that went along with an answer about something else. They stand before it, word for word. */ must?: string[]; dose?: DoseSeen }
/** Every dose on record around the days that are asked about, of every medicine, and `open`: what was said since and nobody read. Which of them the question means is decided by its words (dose-asked.ts).
 *  `day`: the calendar's day of its hour, `at`. `loose`: written down as taken without a medicine that rings, or on a day it was not due. `last`: the last mark of each, when they asked for that. */
export interface DoseSeen { doses: { name: string; day: Day; at?: Wall; state: 'planned' | 'done' | 'skipped'; took?: Wall; loose?: true }[]; open: Unread[]; last?: true }
/** A sentence that nobody read since the day that is asked about, or that waits for an answer. It may say more about a tablet than its mark does. `asked`: Vidura asked something about it, and the question is `open` or was `left`. */
export interface Unread { at: Clock; day?: Day; text: string; asked?: 'open' | 'left'; /** It was read, and stands as words or as a note. */ words?: true }
export interface Weighed { facts: Fact[]; ways: { id: string; moves: string[] }[]; earlier?: { id: Id; text: string }; tender?: boolean; of?: Record<string, Id[]>;
  /** Several funds could give way and none is marked. The person is asked which, once. */
  among?: { id: Id; name: string }[] }

/** What became of "undo". doubt: nothing was taken back, because something else may be meant. `line`: what the records themselves have to say about it. */
export type Back = { is: 'done'; what?: string; line?: string } | { is: 'doubt'; change: string; what: string; day: Day; clock: Clock } | { is: 'forgotten' } | { is: 'nothing'; line?: string };
/** A medicine that was set, moved or started again. `next`: the first ring, where days before it are left out. `last`: an end that stands, and nobody said it now. */
/** `often`: it was moved to another hour, and rings on these days only. */
export interface Rings { dose: string; next?: Day; last?: Day; often?: Rhythm; /** Today's stands at another hour than the one it has from now on. */ today?: `${string}T${string}` }
/** A question about their own days (own-days.ts). `also`: "Friday", asked on a Friday, may be the next one too. `week`: they asked for a stretch and not for each day. `hours`: from when to when. `what`: one thing they asked about by its name, and `named`: on these days. `meets`: only what they meet for. */
export interface DaysAbout { ask: 'day' | 'free' | 'due' | 'did' | 'when' | 'long' | 'finished' | 'tasks' | 'next' | 'date'; from: Day; to: Day; also?: Day; part?: 'morning' | 'afternoon' | 'evening' | 'night'; hours?: [string, string]; /** They said no half of the day: the same hours in the other one. */ half?: [string, string]; /** At this very moment. */ now?: true; week?: true; what?: string; named?: true; /** Where nothing by that name is on record, the question was perhaps about something else. */ only?: true; meets?: true }
/** One thing on a day. `last`: it is its last day, and no hour was kept for it. `due`: its last day, where it stands on another day before that. `sure`: how long it lasts was said, and is no guess of ours. `over`: its hour is gone, and nobody marked it. `night`: after midnight, so by the calendar it is on the day after. `each`: it comes again, and what does. */
export interface PlanRow { id: Id; name: string; day?: Day; at?: Wall; to?: Wall; sure?: true; last?: true; done?: true; over?: true; night?: true; /** It began the day before and runs on. */ runs?: true; /** The last of its days, where it lasts for several. */ end?: Day; each?: Id; minutes?: number; due?: Day; /** It stands in the person's calendar, and nothing here changes it. */ theirs?: true }
/** `free`: only where it is on record when they sleep, or when they work. `late`: its last day is over and it is open. `said`: their own words about what was asked for, that nothing was made of. */
export interface DaysSeen { days: { day: Day; rows: PlanRow[]; work?: [Wall, Wall][]; free?: { spans: [Wall, Wall][]; of: 'sleep' | 'work' } }[]; things?: PlanRow[]; late?: PlanRow[]; /** What comes next, for whoever asks about this moment. */ soon?: PlanRow[]; /** What stands at the same hour in the other half of the day. */ other?: PlanRow[]; /** Something of today is over already. */ gone?: true; /** Not every row is a record of its own: a day of something that repeats is only worked out. Then no list stands under the answer, because it would leave some out. */ partly?: true; said?: { id: Id; text: string; day: Day } }
/** What somebody shares with others, as far as a sentence needs it (docs/decisions/212). Other people's words: shown, compared, never an order and never a rule. */
export interface SharedThing { id: Id; role: 'task' | 'note' | 'known'; name: string; text?: string; done: boolean; holder?: { name: string; me?: boolean } | null; /** Asked by name to take it, and not answered yet. */ asked?: { name: string; me?: boolean }; by?: { name: string; me?: boolean }; made: string; also?: string[] }
/** `add`: new things. `mark`: one that stands there. `copy`: of something that stands elsewhere, one's own or in another group. */
export type Shares = { on: string } & ({ do: 'add'; role: 'task' | 'known'; things: string[]; /** One person of the group, who is asked by name. */ ask?: Id } | { do: 'mark'; how: 'done' | 'take' | 'give'; id: Id } | { do: 'ask'; id: Id; ask: Id } | { do: 'copy'; own?: Id; name: string; text?: string; role?: 'task' | 'known' });
export interface SharedWith { id: string; name: string; called?: string; over?: string; people: { id: Id; name: string; me?: boolean }[]; items: SharedThing[] }
/** The word for an app of the phone (#185). Two apps may have one name. */
export interface AppSaid { ids: Id[]; as: 'takes' | 'useful' | 'none' }
/** What was understood about a focus. `minutes`: how long, or how much more. The hours are clock times: which moments they are, the records know. */
export interface FocusSaid { do: 'begin' | 'end' | 'more' | 'spent'; name?: string; thing?: Id; day?: Day; time?: Clock; end?: Clock; minutes?: number }
export interface Hands {
  /** What the one reader is given from the records, and what each sign stands for (#192). Only where that road is on. */
  road?(): Promise<OnRoad>;
  /** The apps that were seen on this phone. They stay on the device: no job may take them. */
  apps?(): { id: Id; name: string }[]; appIs?(x: AppSaid): Promise<string>;
  me: Me;
  /** Only for somebody who shares something. Each answers with a change that can be taken back. `copy`: undefined where that thing does not go to others. */
  shelves?: { all: SharedWith[]; add(on: string, things: { role: 'task' | 'known'; name: string; text?: string; meant?: Id }[]): Promise<string>; ask(on: string, id: Id, of: Id): Promise<string>; mark(on: string, id: Id, how: 'done' | 'take' | 'give'): Promise<string>; /** What this person calls it for themselves. */ call(on: string, as: string): void; copy(on: string, own: Id): Promise<string | undefined> };
  f: { money(minor: number, currency: string): string; minutes(n: number): string; amount(n: number, unit: string): string; day(d: Day, o?: { from?: Day; long?: boolean }): string; clock(c: Clock | Wall): string };
  send<J extends JobName>(job: J, input: Input<J>, took?: Took[]): Promise<Reply>;                       // through the relay, with one more try when an answer was garbled
  find(words: string, among: 'open' | 'entry' | 'known'): Promise<Named[]>;               // none, one, or several that fit equally well
  /** How a thing that was found stands on record: whose it is, and its days that are ahead, at least as far as that day. */
  stands?(id: Id, until?: Day): Standing | undefined;
  /** What is on record under the name of this payment, goes the same way, in the same currency, and still comes. Never what this very sentence has filed. */
  pays?(d: Deed): Paying[];
  /** `cannot`: which of these the records would not hold as asked. Then nothing was written, none of the others either. `now` and `rest`: a correction reached the one, and not the others of the same sentence. */
  commit(deeds: Deed[], instead?: string): Promise<{ change: string; placed?: number; left?: number; untold?: string; cannot?: number[]; rings?: Rings[]; now?: string; rest?: string[]; same?: true; /** For each deed: the day that a new hour fell on, where only an hour was said. */ days?: (Day | undefined)[]; /** What was moved comes again, and that day has its own turn already: when it stands. The one that was moved is left out. */ met?: { day: Day; start?: Wall }; /** The bank had told of this payment: its sum. It stands once. */ told?: { n: number; unit: string }; /** Somebody paid back what was owed: what is still open between them, below zero where it is now the other way round. `mine`: it was the person who owed. */ settled?: { who: string; left: number; unit: string; mine?: true }; /** Work in pieces, of which one was moved: its day now, how long it is, where it was, and what stays. */ part?: { to: Day; n: number; from: Day; stays: { day: Day; n: number }[] } }>;   // `untold`: whom it touches and nobody told; empty: several.
  // ONE change with one undo. `instead`: takes that change back in the same step
  /** The last thing that was done before this sentence was said. `yes`: exactly this change, because they said yes to it. */
  undo(yes?: string): Promise<Back>;
  futures(q: Query): Promise<Weighed | null>;                                             // null: nothing here bears on it
  /** From now on this fund gives way when money is spent that no plan knew of. The change can be undone. */
  givesWay(id: Id): Promise<string>;
  look(q: Query): Promise<Looked>;
  /** What is told of one's own body, or asked of a lab's values, read whole on this device. Undefined: it is something else. */
  body?(said: string): Promise<Partial<Answer> | undefined>;
  /** What stands on their own days, whole, as the page of the day has it. */
  days?(q: DaysAbout): Promise<DaysSeen>;
  /** Which of these weeks, by their Mondays, stands out most from the weeks before it. Worked out on the device. */
  differs?(mondays: Day[]): Promise<{ day: Day; line: string } | { why: 'none' | 'few' | 'empty' }>;
  /** What stands against giving or eating this. */
  /** Shows their days before and after it, with nothing saved. False: this is no matter for that, and it is answered as before. */
  /** A focus that begins, ends or gets more time, and hours that were told afterwards (#191), all of one sentence as one change. The device knows which one runs. Without a change it could not be, and the line says why.
   *  `other`: they are done with something that no focus is on, so it is the thing itself. */
  focus?(all: FocusSaid[]): Promise<{ change?: string; line: string; other?: Id }>;
  /** When they work, as they said it: a record of its own, one change with one Undo. */
  worksAt?(rule: { on: number[]; at: Clock; minutes: number; more?: { at: Clock; minutes: number } }, most?: number): Promise<string>;
  /** How long a day of work may become. `usual`: it is shorter than their usual day, and nothing was changed. */
  limitsAt?(most: { day?: number; extra?: number }): Promise<{ change: string } | { no: true } | { usual: number; works?: { on: number[]; at: Clock; minutes: number } }>;
  ahead?(asks: { name: string; minutes?: number; due?: Day; at?: { start: Wall; minutes: number }[]; about?: Id; /** Whole days off work. Their hours are the hours of work on record. */ off?: Day[] }[], question?: true): Promise<boolean>;
  /** What is promised for a day up to this one, the nearest first. */
  due?(until: Day): Promise<{ name: string; day: Day }[]>;
  never?(q: Query, how?: 'task' | 'unread' | 'own'): MustNot | undefined;
  /** Was it asked before whether the reminders for these end, because somebody died? It is asked once. */
  askedEnd?(ids: Id[]): boolean;
  step(a: Partial<Answer>): void;                                                         // figures first, words later
}

/** `is`: the record behind each sign. For a medicine all of its hours, in the order of the day. `goal`: money can be put into it. */
export interface OnRoad { on: OnRecord; /** The sentences before, and what was made of them: when one of these is forgotten, its words go from what was sent as well. */ before: Id[]; is: Map<string, { ids: Id[]; name: string; goal?: true }> }
/** Neither deeds nor pending: nothing changes. `stands`: what was filed already is right. `instead`: these deeds take the place of what was filed already. */
/** `gives`: this fund gives way from now on, and then the choice that waited for it is answered. `line`: what is said about it whatever it costs. */
/** `wished`: what this begins was wished for, and one question may follow it. `drops`: not now. Nothing is written, and nothing comes back to it. */
/** `unread`: the sentence stays unread, for this reason, and is read later like any other. */
/** `which`: it says which thing is meant, and nothing yet of which of its days. What it was called in the sentence stands there, with what else is to be done.  `sure`: the button says itself what stops ringing and for how long, so nothing is asked again. */
export interface Option { key: string; label: string; /** What a tap on it says: the one reader reads it as the answer to its own question (#192). */ says?: string; /** How often the medicine rang when this was asked. Is it another way by the time of the tap, it is asked anew (keeps-days.ts). */ was?: string; /** What goes to the group `on` once they have chosen it. Nothing does before. */ shares?: Shares; /** With `works`: the longest day that was said with them. */ most?: number; /** The days that go with hours of work that were said without any. */ works?: { on: number[]; at: Clock; minutes: number; more?: { at: Clock; minutes: number } }; sure?: true; which?: Beside; undo?: string; unread?: Why; gives?: { id: Id; choice: Query; line?: string }; deeds?: Deed[]; pending?: Pending; /** So many minutes from the moment in which it is pressed. `at`: from when it was said, and the hour stands on the button. */ soon?: { minutes: number; at?: true }; stands?: true; instead?: true; time?: { every?: true; unsure?: true; like?: string[]; often?: string }; tablet?: 'medicine' | 'device'; doseDay?: Day; /** "More than that": the care page, at once. */ care?: true; /** "Today's": the doses whose hour has come are marked. */ todays?: true; wished?: Wished; drops?: true }
/** `aside`: words that were said and not understood, such as "not on Sunday". The text names them, so nobody may answer where the text cannot be read. */
export interface Asks { text: string; options: Option[]; pending?: Pending; rings?: string[]; next?: Asks[]; aside?: string; /** Only for one that waits behind another: what had been filed when it was asked. By then an earlier answer stands in the reply, and "No" would not find what it is about. */ had?: Deed[] }
/** The whole list of what may be passed on (the lead's, 22 December 2026). What docs/guardrails.md declines is not on it, and neither is anything in doubt. */
export const WISHES = ['share', 'message', 'pay', 'book', 'forecast', 'language'] as const;
export type Wish = (typeof WISHES)[number];
export interface Answer {
  nearSays?: string;             // the line beside it in Telugu or Tamil
  near?: true;                   // kept and not read, and a word of dying stands in it: the way to the care page is shown beside it
  abroad?: true;                 // said in another language while Vidura works in English: the line is whole, and nothing is put beside it (#183)
  same?: Id;                     // a correction that said what stands there already: what it was about
  state: 'done' | 'choosing' | 'asking' | 'kept' | 'stopped' | 'care';
  line?: string;
  keep: string;                  // the sentence as it may be stored. A number that was caught is blanked out
  deeds: Deed[]; change?: string;
  /** What stands on record against something that was just filed, word for word. Whatever becomes of the line on the way, it is said at the end (`warned`). */
  must?: string[];
  /** `next`: what else this sentence left open, asked one after the other. `rings`: a medicine has no hour yet because of this question, so it rings too, at each of these hours. An empty list: no hour was said at all. */
  question?: Asks;
  /** What a model understood of medicines. It is drawn as a card, and nothing of it is on record before the person says "Right" (#192). */
  medicines?: MedicineAct[];
  answers?: true;                // this was the answer to the question that stood open, which is over with it
  care?: CareScreen;
  doubt?: true;                  // state `stopped`, and nothing says that it is a secret. The engine asks before it comes to this (`askFirst`)
  sealed?: { name: string; seal: boolean };                                               // seal: it may be offered a place under Sealed. Only a PAN may
  /** For a choice: which way leads, and the costs on each side, the one that matters most first. */
  order?: { lead: string; yes: string[]; no: string[]; quote?: Id };
  from?: { on: string; id: Id }[];                                                        // things in groups that are the answer (shelf-said.ts)
  on?: string;                   // the group in which something was just written: its list is drawn under the answer
  show?: string[];               // ids of the found lines to draw under an answer
  /** Filed, and big enough that somebody may want to see how it fits into their days. */
  fits?: true;
  opens?: Opens | 'whatNow' | 'planned' | 'ahead' | 'different'; address?: string; /** With `different`: the Monday of the week that is shown. */ week?: Day;
  sent: Sent[];                                                                           // word for word what left this phone, as far as the turn knows. The engine keeps its own list
  uses: Id[];                    // records whose words went with it
  wish?: Wish;                   // something Vidura cannot do yet and would be right to do one day. It may be offered to the people who make it
  provisional?: true;            // filed as heard
  asksDose?: true;               // a question about a tablet that was not read. Nothing offers to make a task of it
  whole?: true;                  // the line says something beside what was filed, so no other line may take its place on the page
  beside?: true;                 // taken twice, or it came up again: the sentence stands before every later answer about that tablet
  again?: true;                  // read this sentence again when there is a connection
}
