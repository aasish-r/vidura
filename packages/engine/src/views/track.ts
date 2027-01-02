import type { FileState } from '../files.ts';
import type { Asks, Go, Line, MailOf, Row, Text } from '../api.ts';
import type { Way } from '../deleting.ts';
import type { CalendarLine } from './day.ts';

/** A question about everybody who is paid under one name. The answer goes back with `paper`. `skip`: what the way past it is called, with the option `skip`. `now`: an answer stands, and this leads to the question again. */
export interface NameNow { asks: Asks; skip?: { label: Text; note: Text }; /** On the page of a payment: the answer may be for this one alone. `note` stands in the place of what is said of all of them. `before` is put before the option. */ one?: { label: Text; note: Text; before: string }; now?: { text: Text; label: Text } }
export type Page = 'goals' | 'money' | 'body' | 'time';
/** A dated thing on a line. `y` is where the line stands then, and is absent when it had no figure. `text` is the whole of it in words; `when`, `name` and `note` are the same in the parts that are drawn. */
export interface Mark { x: number; text: Text; y?: number; when?: Text; name?: Text; note?: Text; ahead?: true; plan?: true; strong?: true }   // ahead: it is still to come. plan: a step that is in play
/**
 * Points for one line. x is time, from 0 (past edge) to 1 (future edge); y is the value, 0 to 1. A gap starts a new stroke.
 * `gaps`: where the line is broken, and since when. `blocks`: days with a beginning and no height, such as a cycle; those ahead are only "your usual".
 * `ends`: what the path comes to after the drawn stretch. `said`: the whole line in words, for someone who does not see it.
 */
export interface Drawing {
  lived: { x: number; y: number; at: Text; value: Text }[][]; path?: { x: number; y: number }[]; now: number;
  target?: { x: number; y: number; text: Text; value?: Text; amount?: Text; day?: Text; full?: Text };          // text: 3h a day · 31 Jan. value: 3h. amount: 3h a day. day: 31 Jan. full: the amount unshortened, with the day
  months: { x: number; text: Text }[]; marks: Mark[]; gaps?: { from: number; to: number; text: Text; said: Text }[]; blocks?: { x: number; text: Text; ahead?: true }[]; years?: true; ends?: Text[]; said?: Text;
  band?: { from: number; to: number; text: Text };                                                              // a lab's own range, behind the line. No colour of a warning, and no word about it
}
export interface Bar { label: Text; share: number; text: Text; unseen?: true; /** Their free time, drawn quieter than the hours of work and of the night. */ free?: true }                                 // unseen: the part of a whole that nobody saw
/** `of`: the amount aimed for, after the figure. `aim`: the target and its day. `weeks`: the last twelve weeks of something that is counted; `before`: nobody was counting yet. */
export interface Card { id: string; name: Text; value: Text; note?: Text; drawing?: Drawing; bars?: Bar[]; go: Go; /** Nothing stands on it yet. */ empty?: true; of?: Text; aim?: Text; weeks?: { is: 'noted' | 'none' | 'before'; text: Text }[]; months?: Text[] }

/** What an hour of the week was. `takes`, `useful`, `sleep` and `exercise` were seen. `usual`: only their usual hours of work, and never counted as known. */
export type WeekKind = 'takes' | 'useful' | 'sleep' | 'exercise' | 'told' | 'usual';
/** On Time the hours of sleep have a place and no figure, so they are not read as unknown (docs/decisions/236). */
export type HourKind = Exclude<WeekKind, 'sleep'> | 'asleep';
/** Seven days as strips, each from 0 to 1 of its own hours. What is in no part of it nobody knows. */
export interface DayStrip<K = WeekKind> { day: string; name: Text; parts: { from: number; to: number; is: K }[]; said: Text }
export interface WeekDays { line: Line; days: DayStrip<HourKind>[]; kinds: { is: HourKind | 'unknown'; label: Text; /** Absent for the time asleep. */ text?: Text }[] }
/** One question about hours nobody knows. `usual`: they are usually work, and a yes is enough. `start`: how a sentence about them could begin. */
export interface Gap { day: string; from: string; to: string; usual: boolean; text: Text; start: Text }
export type AppIs = 'takes' | 'useful' | 'none';
/** Today until now. `lived`: how much of the day is over, from 0 to 1. `now`: the word over the line; absent after midnight, when the whole day is over. What is in no part of it nobody knows. */
export interface TimeToday { title: Text; until: Text; lived: number; now?: Text; said: Text; parts: { from: number; to: number; is: TodayKind }[]; rows: { is: TodayKind; name: Text; note?: Text; /** Absent for the time asleep. */ text?: Text }[] }
export type TodayKind = 'asleep' | 'deep' | 'meetings' | 'other' | 'takes' | 'useful' | 'unknown';
/** Six whole weeks. A row without `weeks` has too little to be drawn, and `note` says what there is. No rows at all: nothing has a whole week yet. */
export interface TimeWeeks { title: Text; note: Text; rows: { id: 'deep' | 'takes'; name: Text; right?: Text; go?: Go; note?: Text; weeks: { date: Text; share: number; text?: Text; missing?: true; /** How many days were seen, where it was not each of them. */ days?: Text; said: Text }[] }[]; axis: Text[] }
/** The page of Time: today, then the weeks, and two ways further down. */
export interface TimePage {
  line: Line; today: TimeToday; /** Why nothing of today's apps stands here, where the days before have them. */ later?: Text; weeks: TimeWeeks;
  ways: { week: { name: Text; note: Text }; /** Once an app was seen. */ apps?: Text };
  /** The last two weeks of focus, once there was one. `try` goes back with `focus` and `try` or `notNow`. */ focus?: import('../focus-weeks.ts').FocusWeeks;
  /** Why nothing is seen of the phone. `ask`: a button leads to Android's own page. */
  phone?: { line: Text; ask?: true };
}
/** One tap below it: the seven days up to yesterday, by their hours. */
export interface TimeWeek {
  title: Text; /** Which days all of it is about. */ span: Text;
  line: Line; /** What the hours of work were made of, for whoever follows a part of them. */ work?: { title: Text; bars: Bar[] };
  /** The apps with their words. `first`: they have not looked at our guesses yet. */
  pick?: { first?: true; note: Text; rows: { id: string; name: Text; time: Text; as: AppIs }[]; right: Text };
  took?: { title: Text; value: Text; days: { name: Text; share: number; text: Text; missing?: true }[]; apps: Bar[] };
  when?: { title: Text; bars: Bar[] }; useful?: { title: Text; value: Text; note: Text };
  week: WeekDays; gap?: Gap; calendar?: CalendarLine; /** They left it three times, and are not asked any more until they say so. */ quiet?: true;
}
/** A file of its own (answers/time-page.ts). */
export interface TimeViews { time: { in: { /** This browser has the extension that counts websites (#189): is it connected? */ sites?: 'on' | 'ask' }; out: TimePage }; timeWeek: { in: Record<string, never>; out: TimeWeek } }
/** What a phone knew before Vidura was there (#186). `ask`: whether it is to be brought in. Without it the past is here: where it came from, and the way out, stand under "What Vidura reads" (brought.ts). */
export interface Past { of: 'health' | 'statement'; ask?: { title: Text; text: Text; /** Absent: there is nothing to do on this device. */ yes?: Text; no: Text; /** Where the yes leads, when nothing can be read here. */ go?: Go } }
/** One medicine on that page. `later`: what holds from a later day on. `before`: how it was taken earlier, each with its dates. `words`: their own about it. */
export interface Med { id: string; name: Text; dose: true; amount?: Text; often: Text; since: Text; later?: Text; before?: Text[]; words?: Text; go: Go }
/** A payment in a list. */
export type EntryRow = Row & { /** The sentence of the bank's mail that it was read from. */ why?: Text; /** That mail itself. */ mail?: MailOf; asks?: { text: Text; options: { key: string; label: Text }[]; /** It is asked whether this payment is right. The answer is `check`. */ check?: true } };
export interface TrackViews {
  /** Without a page: the first that has a card. `page` says which it is, and `pages` which have one. */
  track: { in: { page?: Page }; out: { /** Of money: the one name worth a question. */ name?: NameNow; page?: Page; pages?: Page[]; line?: Line; groups: { name?: Text; go?: Go; cards: Card[] }[]; rows: Row[]; coming: Row[]; /** Of Body alone: those of today. */ medicines?: Row[]; past?: Past; /** Of money: where it went lately, and the newest payments. */ went?: { title: Text; bars: Bar[]; note?: Text }; last?: { title: Text; rows: EntryRow[] }; /** What labs measured, on a scale of time of its own. */ labs?: { cards: Card[]; row?: Row }; /** The months and now, for lanes that nobody has filled. */ frame: Drawing; /** What the questions of "Track something" need: the unit of a weight, and the sign of the money. */ asks: { weight: 'kg' | 'lb'; money: Text; /** The next eighteen, for "by when". */ months: Text[] } } };
  goal: { in: { id: string }; out: { /** Asked once, of the last bigger task that was ticked off. The answer is `took`. */ took?: import('../took.ts').TookAsk; title: Text; kind?: Text; line?: Line; cards: Card[]; todo: Row[]; given: Row[]; notes: Row[]; /** What Vidura knows about it. */ memories?: import('./notes.ts').Memories; /** What will stand in a part that has nothing yet. */ yet?: { cards?: Text; todo?: Text; given?: Text };
    /** Does this goal's fund give way to other spending? `button`: put it in that place, with `edit` and `givesWay`. */
    giving?: { id: string; text: Text; button?: Text } } };
  line: { in: { id: string }; out: { /** Of a payment: what its name was sorted under, or the question. */ name?: NameNow; title: Text; dose?: true; testing?: Line; parent?: { name: Text; go: Go }; text: Text; note?: Text; drawing?: Drawing; list: { when: Text; value: Text }[]; asks?: Row[]; links?: Row[]; /** A payment: deleted at once, with Undo, as a task is. */ del?: Way[]; /** It can be forgotten here, with this question first. */ forget?: { id: string; ask: Text };
    /** The values of a lab: of one test by their days, or of one report by their names. `open`: the paper itself, with the command of that name. */
    values?: Row[]; open?: { id: string; name: Text; /** The paper's own name: `name` is what the button says. */ called: Text; type: string; where?: FileState };
    /** A medicine: its doses of today, and what it repeats by, each of which can be stopped. */
    doses?: Row[]; /** Taken when it is needed: `tick` with its id says that it was taken now. */ needed?: Text; hours?: { id: string; name: Text; stop: Text }[];
    /** Of a payment: the mails that told of it. */ mails?: MailOf[];
    /** An account that mails tell of: what is counted there, and the way out. */ mailed?: import('./you.ts').MailAt;
    step?: { text: Text; before: Text; since: Text; line: Line; id: string; buttons: { key: string; label: Text }[]; /** Not said yet for today: the evening's question can be answered here as well. */ today?: { text: Text; options: { key: string; label: Text }[] } };
    /** Something to try, for the one line that gets a step, or in the place of one that did not do it. The answer goes to `answer`: `take:` with the name, `own:` with their words, `rest`. */
    offer?: { id: string; line: Line; ideas: { key: string; name: Text; why: Text }[]; take: Text; own: { label: Text; button: Text }; rest?: Text };
    broke?: { title: Text; rows: Row[]; bars?: Bar[] }; kinds?: Bar[]; kindsTitle?: Text } };
  /** `asks` on a row: what kind it was is not known. The answer is `edit` with `into`, by the option's key. `uncovered`: days that no statement covers. */
  entries: { in: { line?: string; month?: string }; out: { title: Text; month?: Text; line?: Line; groups: { title: Text; rows: EntryRow[] }[]; months: { key: string; label: Text }[]; before?: Row; after?: Row; uncovered?: Text; foot?: Text; examples?: Text[] } };
  haveOwe: { in: Record<string, never>; out: { day?: Text; have: Row[]; owe: Row[]; free?: { text: Text; note: Text }; foot?: Text; examples?: Text[] } };
  /** Every medicine of one person, now and earlier. `warn`: what they must not have, in the words it was told in. `others`: each other person, behind a tap. */
  medicines: { in: { about?: string }; out: { title: Text; name?: Text; now: Med[]; earlier: Med[]; warn: Row[]; others: Row[]; line?: Line; foot?: Text } };
  health: { in: Record<string, never>; out: { name?: Text; about: Row[]; medicines: Row[]; papers: Row[]; coming: Row[]; line?: Line; examples?: Text[] } };
}
