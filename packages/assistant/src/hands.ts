// The seam with the engine. The assistant holds no state and touches no record, no clock and no network. Whatever it needs, it asks its Hands for.
// An engine makes one Hands for each turn, under the turn's id. That is what makes the same id twice one sentence, even after a crash.
import type { Clock, Day, Fact, Id, Often, Taken, Wall } from '@vidura/core';
import type { Done } from './acting.ts';
import type { Deed, Money, Query, When } from './acts.ts';
import type { CareScreen } from './care.ts';
import type { Input, JobName } from './jobs.ts';
import type { Known } from './mask.ts';
import type { Memory } from './memories.ts';
import type { OnRecord } from './road.ts';
import type { Rhythm } from './rhythm.ts';

/** What the assistant may know without asking. Names and places are here only so that they can be hidden. */
export interface Me extends Known {
  now: Wall; today: Day;         // today as lived: before sleep it is still yesterday's date
  zone: string; currency: string; country: string; /** The country the phone is in now, for the numbers to call. Empty: nobody can tell. */ stands?: string;
  address: string;               // "madam", a name, or empty. Never leaves the phone
  name?: string;
  hours: string;                 // "Monday to Friday 10:00 to 19:00"
  rules: string[];               // what they put first. Goes to `weigh` only
  /** What goes along of what Vidura knows, chosen by the engine (go-along.ts), while the switch for it is on. */ along?: Memory[];
  open: Named[];                 // open tasks, events and rhythms
  medicines?: Medicine[];        // what the records say is a medicine. Never leaves the phone, and is never offered to a model to choose from
  /** The page of one payment is open. What is put right there, and names nothing else, is this payment. It stays on the device. `in`: its currency. */
  page?: { id: Id; name: string; in: string };
  last?: Named & { /** The last sentence set up this one medicine, and no other. */ fresh?: true; /** It is a medicine itself, and not one dose of it. */ medicine?: true; text: string; rings?: 'hour' | 'day'; once?: Id; in?: string; plan?: true };   // what the last sentence changed, and how it was confirmed. `in`: the currency of a payment, which a correction without one keeps. `plan`: it hangs on one. `once`: today's dose alone, where the medicine itself is as it was. `rings`: it has an hour before which one can be reminded, or only a day
  waits?: Done[];                // what was told of the medicines whose hour was just asked for: their days, for whom and how much
  inCare?: true;                 // the care page is showing
  noting?: true;                 // said on Notes or on an open note: the AI tells an order from a note, and in doubt, or without the AI, it is a note as it stands (docs/decisions/289)
  unweighed?: true;              // help with choices is not open to this person: no model is asked about one, and nothing is held against anything
  chosen?: { name: string; tel: string };
  /** Which records these words are from: the hours, each rule in its order, what the last answer said, and the sentence that is asked about still. They go along with what is sent, so that forgetting one of them finds its words again. */
  from?: { hours?: Id[]; rules?: Id[]; last?: Id[]; asked?: Id[]; said?: Id[] };
}
/** The words in one field of a request, or in one line of it, are from these records and not from the sentence. */
export interface Took { field: string; row?: number; of: Id[] }
/** `outside`: somebody else wrote the name, as in a meeting from a calendar. It is shown, and never sent along with the next sentence. `theirs`: it stands in the person's calendar, and nothing here changes it. */
export interface Named { id: Id; name: string; note?: string; outside?: true; theirs?: true; /** A medicine, or the mark of a dose. */ dose?: true; /** Money is put away for it on a line of its own. */ fund?: true }           // note tells two of the same name apart: "Saturday"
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
/** A choice that named nothing. `said` is that choice, and the answer is read together with it. */
export type Pending = { need: 'what'; said: string };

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
/** Every dose on record around the days that are asked about, of every medicine, and `open`: what was said since and nobody read. Which of them the question means, the AI says (`took`).
 *  `day`: the calendar's day of its hour, `at`. `loose`: written down as taken without a medicine that rings, or on a day it was not due. `last`: the last mark of each, when they asked for that. */
export interface DoseSeen { doses: { name: string; /** What it was called on that day, where its amount is another one today. */ was?: string; day: Day; at?: Wall; state: 'planned' | 'done' | 'skipped'; took?: Wall; loose?: true }[]; open: Unread[]; last?: true }
/** A sentence that nobody read since the day that is asked about, or that waits for an answer. It may say more about a tablet than its mark does. `asked`: Vidura asked something about it, and the question is `open` or was `left`. */
export interface Unread { at: Clock; day?: Day; text: string; asked?: 'open' | 'left'; /** It was read, and stands as words or as a note. */ words?: true }
/** What leaving out or moving one thing on record means, as its days show it. `free`: nothing else stands in the time that it takes. `next`: when it comes again. `there`: what stands at that hour, or without an hour on that day. */
export type OnDays = { name: string; day: Day; at?: Wall; to?: Wall; due?: Day } & ({ is: 'skip'; free?: true; next?: Day; again?: true; goal?: string } | { is: 'move'; there: { name: string; at?: Wall; to?: Wall }[]; more?: number; clear?: true });
export interface Weighed { /** Said by the device alone. */ own?: OnDays; facts: Fact[]; ways: { id: string; moves: string[] }[]; earlier?: { id: Id; text: string }; tender?: boolean; /** Whether the AI heard something painful in the sentence. False: "Dad's car, I can't book a cab yet" is no death, whatever its words look like. */ hard?: boolean; of?: Record<string, Id[]>;
  /** Several funds could give way and none is marked. The person is asked which, once. */
  among?: { id: Id; name: string }[] }

/** What became of "undo". doubt: nothing was taken back, because something else may be meant. `line`: what the records themselves have to say about it. */
export type Back = { is: 'done'; what?: string; line?: string } | { is: 'doubt'; change: string; what: string; day: Day; clock: Clock } | { is: 'forgotten' } | { is: 'nothing'; line?: string };
/** A question about their own days (own-days.ts). `also`: "Friday", asked on a Friday, may be the next one too. `week`: they asked for a stretch and not for each day. `hours`: from when to when. `what`: one thing they asked about by its name, and `named`: on these days. `meets`: only what they meet for. */
export interface DaysAbout { ask: 'day' | 'free' | 'due' | 'did' | 'when' | 'long' | 'finished' | 'tasks' | 'next' | 'date'; from: Day; to: Day; also?: Day; part?: 'morning' | 'afternoon' | 'evening' | 'night'; hours?: [string, string]; /** They said no half of the day: the same hours in the other one. */ half?: [string, string]; /** At this very moment. */ now?: true; week?: true; what?: string; named?: true; /** Where nothing by that name is on record, the question was perhaps about something else. */ only?: true; meets?: true }
/** One thing on a day. `last`: it is its last day, and no hour was kept for it. `due`: its last day, where it stands on another day before that. `sure`: how long it lasts was said, and is no guess of ours. `over`: its hour is gone, and nobody marked it. `night`: after midnight, so by the calendar it is on the day after. `each`: it comes again, and what does. */
export interface PlanRow { id: Id; name: string; day?: Day; at?: Wall; to?: Wall; sure?: true; last?: true; done?: true; over?: true; night?: true; /** It began the day before and runs on. */ runs?: true; /** The last of its days, where it lasts for several. */ end?: Day; each?: Id; minutes?: number; due?: Day; /** It stands in the person's calendar, and nothing here changes it. */ theirs?: true }
/** `free`: only where it is on record when they sleep, or when they work. `late`: its last day is over and it is open. `said`: their own words about what was asked for, that nothing was made of. */
export interface DaysSeen { days: { day: Day; rows: PlanRow[]; work?: [Wall, Wall][]; free?: { spans: [Wall, Wall][]; of: 'sleep' | 'work' } }[]; things?: PlanRow[]; late?: PlanRow[]; /** What comes next, for whoever asks about this moment. */ soon?: PlanRow[]; /** What stands at the same hour in the other half of the day. */ other?: PlanRow[]; /** Something of today is over already. */ gone?: true; /** Not every row is a record of its own: a day of something that repeats is only worked out. Then no list stands under the answer, because it would leave some out. */ partly?: true; said?: { id: Id; text: string; day: Day } }
/** What somebody shares with others, as far as a sentence needs it (docs/decisions/212). Other people's words: shown, compared, never an order and never a rule. */
export interface SharedThing { id: Id; role: 'task' | 'note' | 'known'; name: string; text?: string; done: boolean; holder?: { name: string; me?: boolean } | null; /** Asked by name to take it, and not answered yet. */ asked?: { name: string; me?: boolean }; by?: { name: string; me?: boolean }; made: string; also?: string[] }
/** `add`: new things. `mark`: one that stands there. `copy`: of something that stands elsewhere, one's own or in another group. */
export type Shares = { on: string } & ({ do: 'add'; role: 'task' | 'known'; things: string[]; /** One person of the group, who is asked by name. */ ask?: Id; /** They have just said that this person is who they call so. */ calls?: string; /** The day it is for. */ day?: Day; /** It is for each of these days: one of it for each. */ days?: Day[]; /** They have just said that the one it is for is not in there yet. */ yet?: true; /** For whom it is, as they said it. Who that is in this group, if anybody, is looked up when it goes. */ whom?: string } | { do: 'mark'; how: 'done' | 'take' | 'give'; id: Id } | { do: 'ask'; id: Id; /** Others that go with it. */ more?: Id[]; /** What this sentence had put there before it asked: one Undo takes back both. */ after?: string; ask: Id; /** They have just said that this person is who they call so. */ calls?: string } | { do: 'copy'; own?: Id; name: string; text?: string; role?: 'task' | 'known' });
/** What an answer leads on to: the page on which the link for a group is made, for somebody who is not in it yet, or the one on which a group is made. `as`: what this person calls them. `of`: what is asked of them once they are in. */
export type Leads = { to: 'invite'; label: string; on: string; as: string; of: Id[] } | { to: 'make'; label: string };
export interface SharedWith { id: string; name: string; called?: string; over?: string; /** Names that were asked about: nobody here has them, or theirs is somebody who is not in yet. */ unmet?: { name: string; is: 'none' | 'yet' }[]; people: { id: Id; name: string; /** What they call themselves, where this person calls them something else. */ own?: string; /** Every word that leads to them, once it was said who they are. */ calls?: string[]; me?: boolean }[]; items: SharedThing[] }
/** The word for an app of the phone (#185). Two apps may have one name. */
export interface AppSaid { ids: Id[]; as: 'takes' | 'useful' | 'none' }
/** What was understood about a focus. `minutes`: how long, or how much more. The hours are clock times: which moments they are, the records know. */
export interface FocusSaid { do: 'begin' | 'end' | 'more' | 'spent'; name?: string; thing?: Id; day?: Day; time?: Clock; end?: Clock; minutes?: number }
/** A thing as it stands on record: whose names it carries, whether it repeats, and its days that are still ahead, the soonest first. `over`: of today, its hour has passed and nobody has said anything. `last`: the last day it was given. `now`: the hour. */
export interface Standing { names: string[]; repeats: boolean; first?: Day; last?: Day; now?: string; turns: { id: Id; day: Day; at?: Wall; over?: true }[] }
/** An act with its length in minutes, 0 for none, and the records behind its sign. */
export type SaidOnLook = Done & { long: number; ids?: Id[] };
/** Hours that hold on these days only. `whole`: all that is left of this week of work, or the next one. `starts`: they begin when work usually does. `off`: a day off before, which stays one. */
export interface HoursTold { days: Day[]; at: Clock; minutes: number; whole?: 'this' | 'next'; starts?: true; off?: Day[] }
/** `no`: why it cannot be. `kind`: it is nothing that carries tags. `which`: two go by that name. */
export interface TagSaid { thing: string; isNote?: true; name: string; also: string[]; fresh?: true; which?: { id: Id; name: string; note?: string }[]; no?: 'kind' | 'full' | 'has' | 'hasnt' }
/** `said`: the sentence that was asked about, `change`: what of it is on record already. */
export interface Replying { said: string; text: string; options: Option[]; /** The records that its words are from: when one is forgotten, they go from what was sent too. */ of: Id[]; change?: string }
/** What a tap goes on with: the acts as they were understood, with the thing that was tapped, and what each sign in them stands for. */
export interface Goes { acts: Done[]; of: [string, SignOf][]; hard?: true }
type SignOf = OnRoad['is'] extends Map<string, infer X> ? X : never;
export interface Hands {
  /** Only on the page of a look ahead that is still open: is what was said about that plan itself? `answers`: it answers what was asked last. */
  onLook?(acts: SaidOnLook[], answers: boolean): Promise<Answer['onPlan']>;
  /** What the one reader is given from the records, and what each sign stands for (#192). Only where that road is on. */
  road?(): Promise<OnRoad>;
  /** The apps that were seen on this phone. They stay on the device: no job may take them. */
  apps?(): { id: Id; name: string }[]; appIs?(x: AppSaid): Promise<string>;
  me: Me;
  /** Only for somebody who shares something. Each answers with a change that can be taken back. `copy`: undefined where that thing does not go to others. */
  shelves?: { all: SharedWith[]; add(on: string, things: { role: 'task' | 'known'; name: string; text?: string; meant?: Id; due?: { day: Day } }[]): Promise<string>; ask(on: string, id: Id, of: Id): Promise<string>; mark(on: string, id: Id, how: 'done' | 'take' | 'give'): Promise<string>; /** What this person calls it for themselves. */ call(on: string, as: string): void; /** The group whose page they are looking at. */ here?: string; /** What they call one of the others, from now on and in every later sentence. Gives the change. */ named(on: string, who: Id, as: string): Promise<string>; /** Nobody there is called so, or they are not in there yet: it is not asked again while the same people are in. */ unmet(on: string, name: string, is: 'none' | 'yet'): Promise<string>; copy(on: string, own: Id): Promise<string | undefined> };
  /** They are in no group now, and could make one. */
  noGroup?: true; /** That a group could be made was said a while ago, and is not said again beside each request. */ madeKnown?: true;
  f: { money(minor: number, currency: string): string; minutes(n: number): string; amount(n: number, unit: string): string; day(d: Day, o?: { from?: Day; long?: boolean }): string; clock(c: Clock | Wall): string };
  send<J extends JobName>(job: J, input: Input<J>, took?: Took[]): Promise<Reply>;                       // through the relay, with one more try when an answer was garbled
  /** A button of a question that stands on the page, by its sign: it does what a tap on it does. */
  /** "Move this to Work": what would come of it. Nothing is written by asking. */
  tag?(id: Id, word: string, on: boolean, of?: Id): TagSaid;
  /** The question that a sentence may answer just now, as its buttons have it. */
  replying?(): Replying | undefined;
  press?(sign: string): Promise<{ ok: boolean; line?: string; change?: string }>;
  /** They want all that one source brought to go: the line that says where that is done. Undefined: no source is meant, or nothing of it is here. */
  brought?(words: string): Promise<string | undefined>;
  find(words: string, among: 'open' | 'entry' | 'known'): Promise<Named[]>;               // none, one, or several that fit equally well
  /** How the bin could delete this, for something that was named aloud: one way, or only this turn and all of them. Undefined where it cannot, or must not without being asked. */
  /** What was taken in those days, as one would tell it: "Zorvex, 20 mg, every day at 08:00, 12 Sep to 2 Nov 2026". */
  takenIn?(from: Day, to: Day, who?: string): string[];
  bin?(id: Id, day?: Day): Promise<{ id: Id; label: string; ask?: string }[] | undefined>;
  /** Deletes as the bin does, with one Undo. `also`: what came from it, all of these. `too`: what still stands, as `line` says. */
  remove?(ids: Id[], also?: boolean): Promise<{ ok: boolean; change?: string; line?: string; too?: { label: string; ids: Id[] } }>;
  /** What is on record under the name of this payment, goes the same way, in the same currency, and still comes. Never what this very sentence has filed. */
  pays?(d: Deed): Paying[];
  /** `cannot`: which of these the records would not hold as asked. Then nothing was written, none of the others either. `now` and `rest`: a correction reached the one, and not the others of the same sentence. */
  commit(deeds: Deed[], instead?: string): Promise<{ change: string; placed?: number; left?: number; /** So many were left out, because nobody has said how long they take. */ unknown?: number; untold?: string; cannot?: number[]; /** For each deed about a medicine: what rings from now on, as the records have it. */ stands?: (string | undefined)[]; now?: string; rest?: string[]; /** What was done and is open again, one for each deed that did that. */ opened?: string[]; same?: true; /** For each deed: the day that a new hour fell on, where only an hour was said. */ days?: (Day | undefined)[]; /** What was moved comes again, and that day has its own turn already: when it stands. The one that was moved is left out. */ met?: { day: Day; start?: Wall }; /** The hour that a move took something from. */ had?: When; /** What stands under the same name, next to the new one that was just written down: the nearest of them. */ stays?: When; /** The bank had told of this payment: its sum. It stands once. */ told?: { n: number; unit: string }; /** Somebody paid back what was owed: what is still open between them, below zero where it is now the other way round. `mine`: it was the person who owed. */ settled?: { who: string; left: number; unit: string; mine?: true }; /** Work in pieces, of which one was moved: its day now, how long it is, where it was, and what stays. */ part?: { to: Day; n: number; from: Day; stays: { day: Day; n: number }[] } }>;   // `untold`: whom it touches and nobody told; empty: several.
  // ONE change with one undo. `instead`: takes that change back in the same step
  /** The last thing that was done before this sentence was said. `yes`: exactly this change, because they said yes to it. */
  undo(yes?: string): Promise<Back>;
  futures(q: Query): Promise<Weighed | null>;                                             // null: nothing here bears on it
  /** Something they have decided and said: an evening out, or a thing they are buying. What it moves is worked out and drawn, and nothing is saved. Undefined: it moves nothing, clashes with nothing and costs no goal anything, so it is written down at once. */
  stated?(x: Stated): Promise<{ line: string } | { among: { id: Id; name: string }[] } | undefined>;
  /** From now on this fund gives way when money is spent that no plan knew of. The change can be undone. */
  givesWay(id: Id): Promise<string>;
  look(q: Query): Promise<Looked>;
  /** Values of a lab that were told. Undefined: one of them is no such value, and nothing was written. */
  lab?(values: { what: string; n: number; unit?: string; day: Day }[]): Promise<{ change?: string; line: string } | undefined>;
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
  /** Hours for some days only, and usual ones of the same sentence, all as one change (docs/decisions/257). Not there: switched off, and then such hours become the usual ones. Undefined: nothing of it can be.
   *  `back`: from that day on it is as it was before. `stays`: new usual hours were told, and up to this day other hours were named before, which stay. `gone`: usual hours that were to begin on that day, and do not any more. */
  hoursFor?(all: { from: Day; until: Day; on?: number[]; at: Clock; minutes: number }[], usual?: { on: number[]; at: Clock; minutes: number; /** Of days of its own, or of the same ones. */ more?: { on?: number[]; at: Clock; minutes: number }; /** They begin on that day, and until then it is as it was. */ from?: Day }, most?: number): Promise<{ change: string; told: HoursTold[]; back?: Day; stays?: Day; gone?: Day } | undefined>;
  /** The longest day of work that they allow themselves, in minutes. A line that says why, where it cannot be. */
  atMost?(minutes: number): Promise<{ change?: string; line: string }>;
  ahead?(asks: { name: string; minutes?: number; due?: Day; at?: { start: Wall; minutes: number }[]; about?: Id; /** It stands on their list, with a last day and no hours in the plan yet. */ listed?: Id; /** Whole days off work. Their hours are the hours of work on record. */ off?: Day[]; away?: Away }[], /** They ask. Without it they have said that it is so, and it opens only where something has to move or is fixed there. */ question?: true): Promise<boolean>;
  /** What is promised for a day up to this one, the nearest first. */
  due?(until: Day): Promise<{ name: string; day: Day }[]>;
  never?(q: Query, how?: 'task' | 'unread' | 'own'): MustNot | undefined;
  step(a: Partial<Answer>): void;                                                         // figures first, words later
}

/** `is`: the record behind each sign. For a medicine all of its hours, in the order of the day. `goal`: money can be put into it. */
export interface OnRoad { on: OnRecord; /** The sentences before, and what was made of them: when one of these is forgotten, its words go from what was sent as well. */ before: Id[]; is: Map<string, { ids: Id[]; name: string; /** These are their hours of work. */ hold?: true; /** A thing to do once, which can have a sum. */ todo?: true; /** Of a person: every word that leads to them. It stays on the device. */ calls?: string[]; goal?: true; /** It has a sum to reach and a day for it. */ aim?: true; /** A payment that stands on the page: what it came to, above zero where money came in, and its day. */ paid?: { minor: number; currency: string; day: Day } }> }
/** No deeds: nothing changes. `stands`: what was filed already is right. `instead`: these deeds take the place of what was filed already. */
/** With `off`: on these days they are somewhere else. `spend`: what all of it costs, once. `on`: what they go for, each on its day, or from it until `until`. */
export interface Away { spend?: Money; on: { name: string; day: Day; until?: Day; at?: Clock; minutes?: number; about?: Id }[] }
/** `what`: its name alone. `money`: what it will cost. `plain`: how it is written down where nothing moves. */
export interface Stated { what: string; money?: Money; plain: Deed }
/** `gives`: this fund gives way from now on, and then the choice that waited for it is answered. `line`: what is said about it whatever it costs. */
export interface Option { key: string; label: string; /** What a tap on it says: the one reader reads it as the answer to its own question (#192). */ says?: string; /** It is this one: all that was said is done with it, and nothing is read again. */ goes?: Goes; /** What goes to the group `on` once they have chosen it. Nothing does before. */ shares?: Shares; /** They say that this person is not in the group yet. */ leads?: Leads; undo?: string; gives?: { id: Id; choice: Query; line?: string; /** It was decided, and not asked. */ stated?: Stated }; deeds?: Deed[]; stands?: true; instead?: true; /** They say that nobody in their groups is called so. */ nobody?: string }
/** `aside`: words that were said and not understood, such as "not on Sunday". The text names them, so nobody may answer where the text cannot be read. */
export interface Asks { text: string; options: Option[]; pending?: Pending; rings?: string[]; /** The medicine that waits for its hour, as it was told. */ waits?: Done; next?: Asks[]; aside?: string; /** Only for one that waits behind another: what had been filed when it was asked. By then an earlier answer stands in the reply, and "No" would not find what it is about. */ had?: Deed[] }
/** Things only the app can open or start. The engine turns each into a page or a command. */
export type Opens = 'could' | 'leaves' | 'reads' | 'known' | 'export' | 'forgetEverything' | 'person';
/** The whole list of what may be passed on (the lead's, 22 December 2026). What docs/guardrails.md declines is not on it, and neither is anything in doubt. */
export const WISHES = ['share', 'message', 'pay', 'book', 'forecast', 'language'] as const;
export type Wish = (typeof WISHES)[number];
export interface Answer {
  onPlan?: { takes: number } | { more: number; until: Day } | 'keep' | 'leave';   // about the look they are on (`Hands.onLook`): how long the thing takes, so many minutes more on each day of work until then, or they keep the plan or leave it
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
  answers?: true;                // this was the answer to the question that stood open, which is over with it
  care?: CareScreen;
  doubt?: true;                  // state `stopped`, and nothing says that it is a secret. The engine asks before it comes to this (`askFirst`)
  sealed?: { name: string; seal: boolean };                                               // seal: it may be offered a place under Sealed. Only a PAN may
  /** For a choice: which way leads, and the costs on each side, the one that matters most first. */
  order?: { lead: string; yes: string[]; no: string[]; quote?: Id };
  from?: { on: string; id: Id }[];                                                        // things in groups that are the answer (shelf-said.ts)
  ofGroup?: true;                // it is about what people share, whatever its line says: none of it goes along with the next sentence
  leads?: Leads;                 // a way on that stands as a button under the line
  on?: string;                   // the group in which something was just written: its list is drawn under the answer
  show?: string[];               // ids of the found lines to draw under an answer
  /** Filed, and big enough that somebody may want to see how it fits into their days. */
  fits?: true;
  /** With `could`: the part of life that the examples are for. */ about?: 'body' | 'money';
  opens?: Opens | 'whatNow' | 'planned' | 'ahead' | 'different' | 'wrong'; /** With `wrong`: the thing that something went wrong with. */ of?: string | undefined; address?: string; /** With `different`: the Monday of the week that is shown. */ week?: Day;
  sent: Sent[];                                                                           // word for word what left this phone, as far as the turn knows. The engine keeps its own list
  uses: Id[];                    // records whose words went with it
  wish?: Wish;                   // something Vidura cannot do yet and would be right to do one day. It may be offered to the people who make it
  asksDose?: true;               // a question about a tablet that was not read. Nothing offers to make a task of it
  whole?: true;                  // the line says something beside what was filed, so no other line may take its place on the page
  beside?: true;                 // taken twice, or it came up again: the sentence stands before every later answer about that tablet
  again?: true;                  // read this sentence again when there is a connection
  asIs?: true;                   // said on Notes, and the AI only asks: until the answer the words stand there as a note, and what comes of the answer takes its place
}
