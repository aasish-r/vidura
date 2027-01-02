// The model of a life: thing, happening, effect. Nothing here imports anything.
// Every field below is ONE register for sync: it is written whole, and the last writer wins.
// That is why `when`, `effects`, `target`, `rule` and `due` are objects and not loose columns:
// two phones moving one task at once must not end with the day of one and the hour of the other.
//
// A new field for a person's own words has a name that ends in `Words` (see `isWords`).
// What a later version adds here is read by an older one, which may be the phone that rings. So a new meaning is either harmless
// when it is ignored, or the record is marked with a higher `format`. Two things follow. A new meaning gets a field of its own and not
// a place inside `when`, `rule` or `effects`: an older version writes those whole, and what it does not know in them is lost. And a
// medicine that is marked does not ring on the older phone, so a second dose is a second routine, which every version can read.

export type Id = string;
export type Day = string;        // '2026-12-17', the day as lived: a film ending at 00:40 belongs to the day it began
export type Wall = string;       // '2026-12-17T19:30', clock time, no offset
export type Clock = string;      // '19:30'
export type Unit = 'min' | 'm' | 'g' | 'count' | (string & {}); // always whole numbers. Money: the ISO code, and n counts its smallest unit (INR: paise)

export interface Source {
  id: Id; as: 'statement' | 'bank mail' | 'app' | 'shop mail' | 'said' | 'note' | 'device' | 'helper' | 'lab';   // app: a payment app's own statement
  n?: number; unit?: Unit;       // the amount this one gave, and its currency when that is not the record's own: then the record holds an estimate
  ref?: string; words?: string;  // the bank's number for it, and the words as printed. A stranger's text: shown, compared, never sent to a model
  at?: string;                   // the day this one gives for a payment that was made, and the minute if it prints one: "2026-12-16 14:05". A mail that only announces a payment has none
  maybe?: true;                  // it is most likely so, and somebody has to look (docs/decisions/266). Gone with their yes. An older version shows the payment without the question
}

/** On every record. Who raised it, how it came, and who may see it. */
export interface Base {
  id: Id;
  by: Id;                        // person, helper, or 'vidura'
  onBehalfOf?: Id;               // the person a helper or a keeper acts for
  via: 'said' | 'read' | 'measured' | 'worked' | 'sent';
  from?: Source[];               // every witness: the sentence, the mail, the statement line. Joining two records joins these
  copyOf?: Id;                   // on a private record only: the shared record that says the same to the others
  with?: Id;                     // one record, one audience: a person or a group. Absent = only me
  about?: Id;                    // the person or subject it is about, when that is not me
  sealed?: true;                 // the value lives in the lock; this record holds a stand-in
  made?: Wall;                   // when it was written down, by the person's clock. A field and not worked out from stamps, because a snapshot keeps only the newest stamp
  format?: number;               // absent = 1. Set higher only where an older version would do harm by not understanding: it then leaves the whole record alone (docs/decisions/064)
  gone?: true;                   // its making was undone. Forgetting is another act: see Store.forget
  deleted?: true;                // a person deleted it. It stands beside `gone`, which an older version reads: no word or tick from a device that had not heard of it brings it back, and after the days of an Undo it is forgotten (docs/decisions/243)
}

export type Role =
  | 'person' | 'group' | 'helper' | 'place' | 'service'      // who and where
  | 'goal' | 'project' | 'task' | 'rhythm'          // what there is to do
  | 'line'                                                   // what is measured (accounts, funds, categories too)
  | 'question' | 'card' | 'known' | 'note' | 'file';         // what is asked, kept and known. 'known': something under the lock, or told to a group. What Vidura knows of a person is a note with the tag Memory

export interface Window { on?: number[]; from: Clock; to: Clock; zone?: string }   // on: 0 = Sunday … 6 = Saturday; zone: whose clock (a call home, a shop)
export interface Rule {                                             // the part of RFC 5545 a life needs
  freq: 'day' | 'week' | 'month'; every?: number; on?: number[]; monthDay?: number; // 31 = last day
  from: Day; until?: Day; at?: Clock; minutes?: number; zone?: string;
}
export interface Target { value: number; by: Day; since: Day; start?: number } // since/start: where the person stood when they set it. No start: nobody said, and the first reading is where it begins

export interface Thing extends Base {
  role: Role;
  name: string;
  text?: string;
  parent?: Id;                   // the goal or project it is part of, or the note a file hangs on
  tagWords?: string[];           // note, task or routine: the person's own tags. One that is called like a goal links to it, and what has "Work" may lie in the hours of work (tags.ts, docs/decisions/233)
  linkWords?: Id[];              // the tags that name somebody or something on record: a person, a goal, a project, a note. The id and not the name, so that two Ashas and a new name are no trouble (docs/decisions/260). `Words` at the end, so that what two devices put on apart is kept, also by an older version
  callWords?: string[];          // person: what else I call them, and what they call themselves in a group: "mom", "Divya". Theirs never to see (docs/decisions/289)
  state?: 'open' | 'done' | 'dropped' | 'waiting';
  closed?: Wall;                 // when it was done or dropped. With `made`, it says how big the pile was on any day
  // doing
  due?: { day: Day; at?: Clock };         // a real deadline from outside. A day you merely picked is a happening
  minutes?: number;
  guessed?: string[];            // fields Vidura filled in by itself, never how long something takes (docs/decisions/234). A screen does not show a guess as something the person said
  needs?: {                      // where it can go
    windows?: Window[]; notBefore?: Wall; after?: Id; energy?: 'deep' | 'light'; place?: Id;
  };
  concentrate?: true;            // task: it needs somebody's concentration, as the AI read it or because they began a focus on it. Missing is not known, and then no focus is offered (docs/decisions/241)
  afar?: boolean;                // can it be done while they are somewhere else? They said so on a look ahead. Missing is not known, and then it is asked and left where it stands
  give?: 'fixed' | 'move' | 'skip' | 'squeeze' | 'hold';  // what a clash may do to it. squeeze: down to leastMinutes. hold: the hours of work, free to what has the tag Work
  forDays?: Id;                  // hours of work (`hold`) for some days only: on the days of their rule they stand in place of the usual ones, which are not touched. The sentence that said so: two stretches of one sentence belong together. Marked with format 3, because an older version would lay them beside the usual ones (docs/decisions/257)
  leastMinutes?: number;
  sameDay?: true;                // may move within its day only: a meal
  rule?: Rule;
  ahead?: number;                // rhythm: as on a happening, for each of its days
  does?: Effect[];               // rhythm: what each occurrence does (rent, a monthly deposit). task: what doing it does (a bill)
  holder?: Id | null;            // null = shared, nobody has it yet
  members?: Id[];                // group only
  serves?: Id;                   // the line a step is for, the goal a deposit is for, the line this one breaks into
  replaces?: Id;                 // the earlier step, known line or rhythm it took over from
  // measuring
  line?: { unit: Unit; shape: 'level' | 'sum' | 'mean' | 'max'; kind?: 'account' | 'loan' | 'fund' | 'spend' | 'income' | 'time' | 'body'; start?: number };
  decimals?: number;             // how many digits of this line's figures stand behind the point: the values of a lab. A field of its own, because an older version writes `line` whole (docs/decisions/162)
  ends?: string[];               // account or card: the last digits its papers print, so that a statement finds it. Never more than four each, never sent to a model
  target?: Target;
  wanted?: number;               // fund or line: how much it is to hold, while nobody has said by when. With its day it becomes `target`
  takesSpare?: true;             // unplanned spending comes out of this fund's next deposit
  page?: 'goals' | 'money' | 'body' | 'time';
  ask?: Ask;                     // card: the question it answers afresh each time
  file?: { type: string; size: number };   // file: what kind of paper. Its bytes live apart, under the same id
  cloud?: true;                  // file: every part of it lies at the server, locked. Said by the device that sent the last one, so that each device knows it, also without a connection (decision 191)
  locked?: string;               // on a sealed record: the value under its second lock, base64url. No list, search, export or model ever gets it
  // a place
  spot?: Spot;                   // where it is, once the person has said "I am there now". Without it the hour alone counts
  asked?: number;                // a place: how often they were asked where it is. Twice at most, whatever they answered. A task: 1, they skipped the question how long it takes, and it does not come back
  // knowing and asking
  always?: true;                 // goes with every answer; twenty at most
  quiet?: true;                  // memory: not to be brought up. It goes along with no answer and no request. Marked with format 4, because an older version would send it. Never on one that warns (docs/decisions/260)
  own?: true;                    // memory: in the person's own words, because they wrote or changed it. Vidura changes it no more
  right?: true;                  // memory that Vidura concluded: the person said that it is so
  question?: { kind: string; ways: Proposal[]; of?: Id; expires?: Wall; guess?: string; right?: boolean; answer?: string;
    /** Vidura answered it by itself, after a yes to that. Answered by the person all the same: they took it back. */ auto?: true; /** Asked although Vidura need not. */ checked?: true;
    yesOf?: Id[] };              // everyone whose yes it needs. Each yes is a happening (act 'answer') by that person
}

export interface When { day: Day; start?: Wall; minutes?: number; zone?: string } // no zone = wherever I am
export interface Move { from: When; at: Wall; by: Id }

export interface Happening extends Base {
  act: 'do' | 'said' | 'comment' | 'answer' | 'reading';
  thing?: Id;                    // what it is an occurrence of, or hangs on
  slot?: Day;                    // rhythm occurrence: the day the rule gave it, even after it is moved
  text?: string;                 // word for word
  when: When;
  state: 'planned' | 'done' | 'skipped';   // planned and already past = not marked, which is unknown. skipped = someone said it did not happen
  give?: Thing['give'];
  moves?: Move[];
  /** That it was done, and when. A field of its own, so that a plan from a device that had not heard of it cannot take it back: see `standsAs`. Only the store writes it. */
  did?: When;
  /** How many minutes it was given after it had been made, 0 for none: also of its own, or a longer dentist would undo one that was moved elsewhere. */
  lasts?: number;
  ahead?: number;                // so many minutes before it the person wants to be reminded. Absent: nobody asked. It moves with it
  /** Its reminder was put off: the one that would come at `of` comes at `to`. It counts only while `of` is still that minute, so a thing that is moved has its reminder as it was asked for. An older version rings as before. */
  later?: { of: Wall; to: Wall };
  told?: { to: Id; text: string }[];  // the exact words a helper or a person was given. [] = nothing was told; absent = unknown
  instead?: Id;                  // the happening that pushed it, or that was chosen over it
  reply?: Record<string, unknown>;  // said: what was answered, as it was shown. An answer opened again later says what it said then
  seed?: string;                 // said: by chance, and what the ids of the records it makes are worked out from. It goes with the sentence, and then those ids say nothing
  /** said: what left for it, from each device, and what came back. See taken.ts. */
  [sent: `sent_${string}`]: unknown;
  /** reading: one value of a lab's report, as the lab printed it. The figure itself is the effect. It is marked with format 2, because an older version knows no unit with a point in it (docs/decisions/162). */
  lab?: LabValue;
  /** A place that may bring its hour forward, and never puts it off: `when.start` stands behind it and rings by itself, so an older version that does not know this
   *  field rings by the hour. Not looked at by `sound`: a place that cannot be read may cost the place and never the reminder. Read it with `byPlace` in places.ts. */
  byPlace?: ByPlace;
  /** These were hours of their work, as the model said when it read the sentence (docs/decisions/219). Absent: nobody said. An older version counts them as told and no more. */
  job?: true;
  /** said: a memory that it stood on was not to be brought up, and was deleted. It is not brought up either (docs/decisions/260). Marked with format 4. */
  quiet?: true;
  /** A day of the phone's apps (docs/decisions/219): which one was open when, to five minutes. The sums are the effects; this is only for drawing the day. An older version draws none. */
  spells?: { thing: Id; at: Clock; minutes: number }[];
  /** A stretch that somebody gives to one thing, from the minute they began it (focus.ts, docs/decisions/222). Planned while it runs, done with its real minutes once it is over. Before that it counts nothing, here and in an older version. */
  focus?: Focused;
  /** reading: an app or a site that was opened while a focus ran, and what they said to it. Without `why` and without words it was not answered, which is no reason. */
  pull?: Pull;
  pullWords?: string;            // why, in their own words
  effects: Effect[];
}
/** `block`: what stood in the day at that hour, for the same thing. The focus stands in its place, so that nothing is there twice. `away`: minutes of it in apps that take their time. Missing is not known. */
/** `still`: they were asked about one without an end, and said at that hour that they are still on it. `art`: what stands before its name in a sentence. */
export interface Focused { block?: Id; away?: number; still?: Wall; art?: 'the' | 'your' }
/** `app`: an app of theirs, or a site that is the same as one. `why`: one of our four. `went`: which way they went. */
export interface Pull { focus: Id; app: Id; why?: 'stuck' | 'habit' | 'break' | 'need'; went?: 'back' | 'open' }
/** `test`: our own short name for what was measured. `word`: a result in words, or one with "<" before it, which is no point on a line. `unit`: as it is shown. `range`: the lab's own, as printed; `lo` and `hi` in the unit of the effect. `out`: outside it, by the lab's own figures or mark. `crit`: the lab marks it as critical, in its own words, on `page`. `dated`: the day is the one of the report, because no other was printed. */
export interface LabValue { test: string; name: string; decimals?: number; word?: string; unit?: string; range?: string; lo?: number; hi?: number; out?: 'above' | 'below' | 'marked'; crit?: string; page?: number; dated?: 'reported' }
/** come: on coming in after having been away. go: on leaving. there: on being there. Where the place is stands in the place and nowhere else.
 *  `from`: not before this clock time, so many days before the day of the hour. Counted from the hour, because whoever moves the hour, an older version too, knows nothing of this field.
 *  It is always written: the minute it was said when nothing else was. `said`: the words gave it, as "after dinner" does.
 *  `phone`: the tag of the one phone that watches the place, where it was said. The hour rings on every phone, whatever stands here. */
export interface ByPlace { place: Id; on: 'come' | 'go' | 'there'; from: { at: Clock; back: number; said?: true }; phone?: string }
/** Where a place is, in hundred-thousandths of a degree, about a metre. Never in a request, a log, a notice or an error.
 *  `net`: the name of the Wi-Fi there, when they agreed to go by it too. One fact, written whole: apart, two devices could end with the new house and the old one's network. */
export interface Spot { lat: number; lon: number; net?: string }

/** What one happening does to one thing. Stored inside its happening, projected to its own table for reading. */
export interface Effect {
  thing: Id;
  kind: 'moves'                  // a conserved amount: per unit, all of these in one happening sum to zero
      | 'serves'                 // the same amount seen from a goal; never more than what moved or the time it took
      | 'reads'                  // a measurement: 64.1 kg, 5.2 km, 440 min asleep
      | 'uses';                  // an answer used this known line, record or sentence
  n?: number;                    // integer, signed
  unit?: Unit;
}

export type Rec = Thing | Happening;
export const isThing = (r: Rec): r is Thing => 'role' in r;

export interface Ask { of: 'count' | 'sum' | 'level'; thing: Id; per: 'day' | 'week' | 'month'; from?: Day }

/** Fields that hold a person's own words. When two devices wrote different ones, both are kept (R1); every other field is last writer wins. */
/** `locked` is what a person sealed: nobody can compare two of them without the lock, so two that were sealed apart both stand until the person has chosen. */
export const WORDS = new Set(['name', 'text', 'told', 'locked']);
/** A field that a later version adds for a person's own words has a name that ends in `Words`. So the first release merges it the same way, and two devices never differ over it. */
export const isWords = (f: string): boolean => WORDS.has(f) || f.endsWith('Words');

/** What the language model may hand the core. It names things; it never does arithmetic or picks a slot. */
export interface Proposal {
  label: string;
  add?: { name: string; when?: When; minutes?: number; /** Nobody said how long: so much is kept clear while it is weighed, and it is written nowhere. */ room?: number; travel?: number; spend?: number; unit?: Unit; into?: Id;   // unit: the currency of `spend` and `earn`, when it is not rupees
    from?: Id; windows?: Window[]; allDay?: true; earn?: { n: number; fund: Id; from?: Id } }[];                   // earn: money it would bring, and the fund that is for
  move?: { id: Id; to: When }[];
  drop?: Id[];                   // planned happenings that will not happen
  deposit?: { id: Id; n: number }[];   // [] = take it from no fund
  trip?: { zone: string; from: Day; to: Day };
}

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === 'string', num: Check = (v) => Number.isFinite(v), aDay: Check = (v) => { if (typeof v !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) return false; if (v[8] < '3' && (v[8] !== '2' || v[9] !== '9')) return true; const t = Date.parse(v); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v; };
/** Ten years are 3,650 days and a day has 1,440 minutes, and fifty thousand records name them again and again. What was right once is not taken apart a second time. What was wrong is never kept. */
const known = (is: Check, most: number): Check => { const had = new Set<unknown>(); return (v) => { if (had.has(v)) return true; if (!is(v)) return false; if (had.size < most) had.add(v); return true; }; };
const day = known(aDay, 10_000), clock = known((v) => typeof v === 'string' && /^([01]\d|2[0-4]):[0-5]\d$/.test(v), 1500), wall: Check = (v) => typeof v === 'string' && v[10] === 'T' && day(v.slice(0, 10)) && clock(v.slice(11, 16));
const list = (of: Check): Check => (v) => Array.isArray(v) && v.every(of);
/** `must` are there, `may` can be left out. A field this version does not know says nothing against a record. Every record is looked at each time the app starts, so these are plain loops. */
const like = (must: Record<string, Check>, may: Record<string, Check> = {}): Check => {
  const m = Object.keys(must), mf = Object.values(must), of = new Map(Object.entries(may));
  return (v) => {
    if (!v || typeof v !== 'object') return false; const o = v as Record<string, unknown>;
    for (let i = 0; i < m.length; i++) if (!mf[i](o[m[i]])) return false;
    // What can be left out nearly always is, so the record is asked what it has, and not twenty times what it has not.
    if (of.size) for (const f in o) { const is = of.get(f), x = o[f]; if (is && x !== undefined && !is(x)) return false; }
    return true;
  };
};
const when = like({ day }, { start: wall, minutes: num, zone: str }), effects = list(like({ thing: str, kind: str }, { n: num, unit: str })), base = { format: num, from: list(like({ id: str })), made: wall, with: str, about: str };
const aThing = like({ id: str, role: str, name: str }, { ...base, text: str, parent: str, tagWords: list(str), linkWords: list(str), callWords: list(str), state: str, closed: wall, due: like({ day }, { at: clock }), minutes: num, wanted: num, guessed: list(str), leastMinutes: num, decimals: num, does: effects, members: list(str), serves: str, replaces: str, forDays: str, ends: list(str),
  needs: like({}, { windows: list(like({ from: clock, to: clock }, { on: list(num) })), notBefore: wall, after: str, place: str }), rule: like({ freq: (v) => v === 'day' || v === 'week' || v === 'month', from: day }, { every: (v) => num(v) && (v as number) >= 1, on: list(num), monthDay: num, until: day, at: clock, minutes: num }),
  line: like({ unit: str, shape: str }, { start: num }), target: like({ value: num, by: day, since: day }, { start: num }), ask: like({ of: str, thing: str, per: str }), file: like({ type: str, size: num }), question: like({ kind: str, ways: list(like({ label: str })) }, { expires: wall, guess: str }) });
const aHappening = like({ id: str, act: str, state: str, when, effects }, { ...base, thing: str, slot: day, text: str, instead: str, spells: list(like({ thing: str, at: str, minutes: num })), moves: list(like({ from: when, at: wall })), did: when, lasts: num, told: list(like({ to: str, text: str })), reply: like({}), focus: like({}, { block: str, away: num, still: wall, art: str }), pull: like({ focus: str, app: str }, { why: str, went: str }), pullWords: str, lab: like({ test: str, name: str }, { word: str, unit: str, range: str, lo: num, hi: num, decimals: num }) });
/** The newest `format` this version understands. 2: a figure with a point in it (`decimals`), on the values of a lab's report and on their lines. 3: hours of work for some days only (`forDays`). 4: a memory that is not to be brought up (`quiet`). */
export const FORMAT = 4;
/** A newer Vidura wrote it, and says that this one would misread it. It is kept as it is until this one is updated. */
export const tooNew = (r: Rec): boolean => typeof r.format === 'number' && r.format > FORMAT;
/** Can this record be read at all? A newer version, a bad paper or half a transfer can leave one that is not the shape every page relies on. */
export const sound = (r: Rec): boolean => !tooNew(r) && (isThing(r) ? aThing(r) : aHappening(r));

/** The tag of what Vidura knows. Its word never changes. A note that has it may go along with an answer, and no other note does (docs/decisions/259). */
export const MEMORY = 'Memory';
export type Memory = Thing & { role: 'note' };
const isMem = (w: unknown): boolean => typeof w === 'string' && w.trim().toLowerCase() === 'memory';
/** Something that Vidura knows: a note with the tag Memory. What is under the lock is none, and neither is what a group was told. */
export const isMemory = (t: Rec | undefined): t is Memory => !!t && isThing(t) && t.role === 'note' && !t.sealed && !t.with && !!t.tagWords?.some(isMem);
/** One that Vidura wrote down, about somebody or something. A note of the person's own with the tag has no `about`, and stays among their notes. */
export const keptForThem = (t: Rec | undefined): t is Memory => isMemory(t) && t.about !== undefined;
/** What kind it is in the words of a page: a memory is told apart from a note. */
export const kindName = (t: Thing): string => (keptForThem(t) ? 'known' : t.role);
/** Until January 2027 such a line had a role of its own, `known`. One that was written so stands as what it is now, and is never written over for that: who it is about, and since when, is read from its stamps. */
const oldLine = (r: Thing): boolean => r.role === 'known' && !r.sealed && !r.with;
const asNote = (r: Thing): Thing => ({ ...r, role: 'note', tagWords: Array.isArray(r.tagWords) && r.tagWords.some(isMem) ? r.tagWords : [MEMORY, ...Array.isArray(r.tagWords) ? r.tagWords : []] });

const alike = (a: When | undefined, b: When | undefined): boolean => a?.day === b?.day && a?.start === b?.start && a?.zone === b?.zone;
/** What a happening says, from what was written on it. Two devices may have written before they met: one that it was done, or how long it is, the other that it is moved. What was done was done, whatever anybody planned. */
export function standsAs(r: Rec): Rec {
  if (isThing(r)) return oldLine(r) ? asNote(r) : r; if (r.did === undefined && r.lasts === undefined) return r;
  // Done when it was planned, as nearly everything of past years: nothing to work out, whether or not `did` can be read.
  if (r.lasts === undefined && r.state === 'done' && r.did && typeof r.did === 'object' && alike(r.did, r.when) && r.did.minutes === r.when?.minutes) return r;
  const { minutes, ...at } = r.when ?? {}, long = num(r.lasts) ? r.lasts || undefined : minutes, mine = when(r.did) ? r.did! : undefined, now = mine ?? (r.lasts === undefined ? r.when : { ...at, ...(long ? { minutes: long } : {}) } as When);
  return (mine && r.state !== 'done') || (now && (!alike(now, r.when) || now.minutes !== minutes)) ? { ...r, ...(mine ? { state: 'done' as const } : {}), when: now } : r;
}
/** How that is written: `next` as somebody wants it to be, `was` as it lies there. Only what they changed. */
export function writtenAs(next: Rec, was: Rec | undefined): Rec {
  if (isThing(next)) {
    if (!was || !isThing(was) || !oldLine(was) || next.role !== 'note' || !next.tagWords?.some(isMem)) return next;
    const { tagWords, ...own } = next, had = was.tagWords ?? [], same = asNote(was).tagWords!.join('\n') === tagWords.join('\n'); return { ...own, role: 'known', ...(same ? had.length ? { tagWords: had } : {} : { tagWords }) };
  }
  if (next.act !== 'do') return next;
  const { did: _, lasts: __, ...r } = next, old = was && !isThing(was) ? was : undefined, seen = old && standsAs(old) as Happening, same = alike(r.when, seen?.when), long = r.when?.minutes !== seen?.when?.minutes;
  return { ...r, when: old && same ? old.when : r.when, ...(old && long ? { lasts: r.when.minutes ?? 0 } : old?.lasts === undefined ? {} : { lasts: old.lasts }), ...(r.state === 'done' ? { did: r.when } : {}) };
}

/** The rules a single record must keep. Returns what is wrong, in words. */
/** `latest`: the last day on which something can have happened: today, and one more for time zones. */
export function wrong(r: Rec, get: (id: Id) => Rec | undefined, latest?: Day): string[] {
  const out: string[] = [];
  // A shared record may point only at what its readers can also see: people, and records with the same audience.
  if (r.with) for (const id of [...(isThing(r) ? [] : [r.thing, r.instead, ...r.effects.map((e) => e.thing)]), r.copyOf]) { const t = id && get(id); if (t && !(isThing(t) && ['person', 'group', 'helper'].includes(t.role)) && t.with !== r.with) out.push(`shared, but points at ${id}, which the others cannot see`); }
  if (r.with && r.copyOf) out.push('a shared record must not name its private twin');
  if (!r.by) out.push('no one raised it');
  if (r.with) { const w = get(r.with); if (!w || !isThing(w) || !['person', 'group', 'helper'].includes(w.role)) out.push('shared with something that is not a person, group or helper'); }
  if (isThing(r)) {
    if (r.role === 'known' && !r.about) out.push('a known line must be about something');
    if (r.sealed && /\d{3,}/.test((r.text ?? '') + r.name)) out.push('a sealed value is showing');
    if (r.target && !r.line) out.push('a target needs a line');
    if (r.role === 'rhythm' && !r.rule) out.push('a rhythm needs a rule');
    if (r.holder && !r.with) out.push('only a shared thing has a holder');
    for (let p = r.parent, seen = new Set([r.id]); p; ) {
      if (seen.has(p)) { out.push('parents go in a circle'); break; }
      seen.add(p); const q = get(p); p = q && isThing(q) ? q.parent : undefined;
    }
    return out;
  }
  if (latest && r.state === 'done' && r.when.day > latest) out.push('it is done on a day that has not come');
  const sums = new Map<Unit, { net: number; into: number; serves: Map<Id, number> }>();
  for (const e of r.effects) {
    if (e.n !== undefined && !Number.isInteger(e.n)) out.push(`effect on ${e.thing} is not a whole number`);
    if (e.kind === 'uses') continue;
    if (e.n === undefined || !e.unit) { out.push(`effect on ${e.thing} has no amount or unit`); continue; }
    const s = sums.get(e.unit) ?? { net: 0, into: 0, serves: new Map() };
    if (e.kind === 'moves') { s.net += e.n; if (e.n > 0) s.into += e.n; }
    if (e.kind === 'serves') s.serves.set(e.thing, (s.serves.get(e.thing) ?? 0) + e.n);
    sums.set(e.unit, s);
  }
  for (const [u, s] of sums) {
    if (s.net !== 0) out.push(`${u} does not balance: ${s.net}`);
    const cap = u === 'min' ? (r.when.minutes ?? 0) : s.into;
    for (const [t, n] of s.serves) if (n > cap) out.push(`${t} is given ${n} ${u}, more than the ${cap} there was`);
  }
  if (r.when.minutes !== undefined && r.when.minutes < 0) out.push('it ends before it starts');
  return out;
}
