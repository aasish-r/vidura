// The first screen's script, compressed, without the engine. The limit is 90 KB.
// Then the engine, as it is read by its thread and so not compressed: what it loads before the first day, that together with what every opening fetches after it, the reader of PDFs, which is fetched when one is handed over (`e2e/track.spec.ts` holds that), and the number words of India, which are fetched when a sentence needs them (`e2e/early.spec.ts`).
// The service worker keeps all of it for a day with no connection, the reader and the table too: that costs a download in the quiet, and no opening.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 90_500;   // Half a KB for the question that is asked once more, until everybody has answered it (#192).
const dist = path.resolve(import.meta.dirname, '../dist');
type Chunk = { file: string; imports?: string[]; isEntry?: boolean };
const chunks = JSON.parse(readFileSync(path.join(dist, '.vite/manifest.json'), 'utf8')) as Record<string, Chunk>;

const files = new Set<string>();
const add = (name: string) => { const c = chunks[name]; if (files.has(c.file)) return; files.add(c.file); for (const i of c.imports ?? []) add(i); };
add('index.html');
const total = [...files].reduce((n, f) => n + gzipSync(readFileSync(path.join(dist, f)), { level: 9 }).length, 0);
console.log(`First screen's script: ${(total / 1000).toFixed(1)} KB compressed, of ${LIMIT / 1000} KB`);

// What the engine loads: every number of its own stands in one row of one of the two tables, so that two branches that add a file do not meet in the same line.
// 699 KB was the engine on the morning of 22 December 2026. Six hours and some hundred languages of word lists later it was 1,152, and the first day took half as long again (decision 073).
const BEFORE = 700_000;
/** What the first day and a sentence need. */
const EVERY = 1_556_000;      // 1 more on 27 December for the past year of bank mail on Money (#186), until the old reading has left (#192). 3 more on 27 December for one dose that two devices told (#194, C2), until the old reading has left (#192). 48 less on 27 December, the 9 for the card of a focus (#191) among them: the sentences in six other languages have left (#192), and with them the loan for #183. Before that 2 more for the switch to the one road, until the old road is out (#192). 4 more, 1 of it for the card of a medicine, until the medicine files are out (#192). 5 more on 27 December, by the lead's word, until the other languages have left `main` (#183): then it goes back to 1,580 or lower. Before that 71 less on 27 December: three files had no row below and counted for everybody, though no opening fetches them. With them went what only they brought along, so some rows below are a little larger. It had been raised eight times in two days, a few KB for each join. What needs more room now finds it, and says so here.
/** All that an opening fetches, the quiet after the first day included.
 * Raised by 160 KB on 25 December, with the owner's phone in hand (Pixel 7: 0.52 s from nothing, the middle of eleven, at 1,473 KB), so that ten finished pieces of work can come together in `main`.
 * It is a loan: when they are in, the phone is asked again and both go back to 1,480 and 1,560. Not raised once more. */
const ALL = 1_656_000;      // 1 more on 27 December for the same. 3 more on 27 December for one dose that two devices told (#194, C2), until the old reading has left (#192). 2 more on 27 December, until the old reading has left (#192): a focus that is said and what is left of a project met here, 55 bytes over. 46 less on 27 December, for the same reason. Before that 2 more for the switch to the one road, until the old road is out (#192). 6 more, 1 of it for the card of a medicine; the rest came with main (#192). 3 more on 27 December for the question about the past on three pages of Track (#186), until the other languages have left (#183). 6 more on 27 December for the frames of Track (#184), until the other languages have left (#183). The same 5 more, with the first day that is counted in it, for the same time and reason: then back to 1,665 or lower. Before that 75 less on 27 December, for the same reason as above. The pages about money and the body are in it.

interface Part {
  what: string; when: string; is: RegExp; most: number;
  /** How many files it is. One, when nothing stands here; 0: one or more. */
  files?: number;
  /** Only the files themselves count here, and not what they need besides. */
  bare?: true;
  /** Parts that have their own row and are not counted twice. Whatever every opening fetches is left out of all of them. */
  without?: string[];
  /** Fetched at every opening after all, in the quiet after the first day. */
  quiet?: true;
}
const LAST = 'something to do and its last day, read by the phone alone';
const BOX = 'a strip of tablets that has run out', PLANS = 'money for a plan, and which plan', BANK = 'what is asked and said of payments that the bank told of', PAPER = 'the rules for a paper', WISH = 'what a wish needs', GATE = 'the gate for a medicine', DOSE = 'the answers about a dose', MEANT = 'which medicine is meant', SILENT = 'how a tablet rings that is not changed', RIGHT = 'which thing is meant, and which of its days', NAMELESS = 'the words that name nothing', CHOICE = 'what weighs a choice', OWES = 'who owes whom';
/** Files that are fetched only when somebody needs them. A new one is a new row. */
const PARTS: Part[] = [
  { what: 'the reader of PDFs', when: 'when one is handed over', is: /^pdf-(?!thread)/, most: 520_000 },
  { what: 'what asks and files a paper', when: 'when one is handed over or still waits', is: /^papers-/, most: 15_000, without: [BANK] },
  { what: PAPER, when: 'when one is handed over', is: /^paper-rules-/, most: 40_000 },
  { what: 'what a locked paper needs', when: 'when one is locked', is: /^locked-pdf-/, most: 5_000, without: [PAPER] },
  { what: 'how the banks of a country print', when: 'with the row above', is: /^bank-papers-/, most: 12_000, without: [PAPER] },
  // 33 KB of the rules are the files that a statement needs too. The size counts them for whoever has read no statement yet.
  { what: 'what is done with a mailbox', when: 'where mail is offered and was read, or is stopped', is: /^bank-mail-/, most: 12_000 },
  { what: 'the rules for a bank mail', when: 'when mails were read', is: /^mail-rules-/, most: 42_000 },
  { what: 'the number words of India', when: 'when a sentence needs them', is: /^india-/, most: 20_000, bare: true },
  { what: 'the words beside a secret', when: 'when one is named', is: /^beside-a-secret-/, most: 40_000, bare: true },
  { what: 'what cannot be read beside a secret', when: 'with the row above', is: /^unread-/, most: 6_000, bare: true },
  { what: 'the names a secret has besides PIN and password', when: 'when a sentence may hold one', is: /^by-another-name-/, most: 18_000, bare: true },
  { what: GATE, when: 'when one is spoken of', is: /^(?:gate|days-said)-/, most: 49_000, files: 2, bare: true },
  { what: CHOICE, when: 'when one is asked, or the records are', is: /^speak-/, most: 80_000, without: [PAPER, GATE, NAMELESS] },
  { what: 'what a written line may not say', when: 'with the row above', is: /^check-/, most: 16_000, bare: true },
  { what: 'our sentences for a careful choice', when: 'when a choice is a careful one', is: /^careful-lines-/, most: 12_000 },
  { what: 'what the phone says about a choice, in seven languages', when: 'with what weighs one', is: /^choice-lines-/, most: 16_000 },
  { what: 'the keys and the ways in', when: 'when one is looked after, or an invite is opened', is: /^keys-/, most: 11_500 },
  { what: 'what is said about a key that nobody confirmed', when: 'when one is confirmed, or a device that came in with one is looked after', is: /^guest-lines-/, most: 3_000 },
  { what: 'locking a key to another holder', when: 'when somebody comes in, or the key changes', is: /^kem-/, most: 40_000 },
  // A loan of 5 KB from the lead, 25 December: 18 KB leave every opening for it. It goes back to 68 or lower with the ledger and the body out of Track (issue 142).
  // 74 and not 73 since 27 December 2026: a file is opened, seen and saved on a line's own page too (#127).
  { what: 'week, Track, a line and You', when: 'in the quiet after the first day', is: /^further-/, most: 79_000, quiet: true },
  { what: 'the coach’s step and the renewals', when: 'when they are open for this person (COACH in opens.ts), and then in the quiet', is: /^coaching-/, most: 16_000 },
  { what: 'what looks things up', when: 'in the quiet after the first day', is: /^look-up-/, most: 15_300, quiet: true, without: ["what stands on one's own days"] },
  // Half a KB more, and as much for a tablet among several things: the whole pack at once, and one of two hours that ends (#167). Neither is in the first download.
  { what: "what is done with a model's reading", when: 'while one reads', is: /^understood-/, most: 67_000, without: [PAPER, GATE, DOSE, OWES] },
  { what: 'what a reader left out', when: 'when it has read something that comes again', is: /^left-behind-/, most: 8_000, without: [GATE] },
  { what: OWES, when: 'when a debt is said, or a line gets a sum', is: /^shares-/, most: 6_000 },
  { what: PLANS, when: 'when money is spoken of', is: /^for-plan-/, most: 10_000, without: [GATE] },
  { what: 'two tablets in one breath', when: 'when a model has read a sentence with a tablet in it', is: /^pills-apart-/, most: 5_000, bare: true },
  { what: 'what a reader left out of a sentence with a figure', when: 'when a model has read one', is: /^left-out-/, most: 7_000, without: [GATE] },
  { what: BANK, when: 'when a paper has told of payments, in the quiet or with the next one that is said', is: /^bank-told-/, most: 13_000, without: [PAPER, GATE] },
  { what: 'whose words are whose', when: 'when several things are said in one breath', is: /^own-words-/, most: 5_000, without: [GATE] },
  { what: 'two days in one sentence, and the day of the month', when: 'when a sentence names two days or two hours, or a day of the month is asked for', is: /^each-day-/, most: 12_000, without: [PAPER, GATE] },
  { what: 'a medicine and an hour, taken apart', when: 'with the gate, when a medicine is spoken of', is: /^dose-said-/, most: 24_000, without: [PAPER, GATE] },
  { what: 'a tablet that is wanted beside a no', when: 'when a medicine is refused and nothing would ring', is: /^beside-a-no-/, most: 5_000, without: [PAPER, GATE] },
  { what: 'a tablet was taken and none is on record', when: 'when that is said without a model', is: /^none-yet-/, most: 3_000 },
  { what: 'that a tablet was taken, in plain words', when: 'with a medicine on record', is: /^said-taken-/, most: 7_000, without: [PAPER, GATE] },
  { what: WISH, when: 'with the first sentence', is: /^wish-(?!end-)/, most: 50_000, files: 2 },
  { what: 'a wish that ends a longer sentence', when: 'when a sentence has more than one part', is: /^wish-end-/, most: 3_000, without: [WISH] },
  { what: 'the reports of labs', when: 'when one is handed over or spoken of', is: /^(?:lab|lab-said|lab-units)-[\w-]{8}\.js$/, most: 68_000, files: 0, without: [PAPER, GATE, WISH] },
  { what: "all of today's tablets", when: 'when that is the answer to the question', is: /^todays-/, most: 3_000, without: [PAPER, GATE, DOSE, 'which dose of today is meant'] },
  { what: 'a sentence that waited', when: 'when it is read once more', is: /^again-/, most: 4_000, without: [PAPER, GATE, DOSE] },
  { what: 'what was different in a week', when: 'when somebody goes back to a week that is over, or asks about one', is: /^different-/, most: 15_000 },
  { what: 'which week a question means', when: 'when a sentence may ask about a week that is over', is: /^week-asked-/, most: 4_000 },
  { what: 'the appointment on the help page', when: 'when the sentence that opened it names a day', is: /^appointment-/, most: 4_000, without: [PAPER, GATE, DOSE, 'a task made of a sentence'] },
  { what: 'a task made of a sentence', when: 'when somebody asks for that', is: /^as-task-/, most: 3_000, without: [PAPER, GATE, DOSE] },
  { what: DOSE, when: 'with a medicine on record, or when one is asked about', is: /^dose-asked-/, most: 32_500, without: [PAPER, GATE] },
  // If one of these two does not come, nothing is stopped or moved and it rings on. The answers about a dose are there already: they come with every sentence once a medicine is on record.
  { what: MEANT, when: 'before a medicine is stopped, moved or marked', is: /^who-meant-/, most: 10_000, without: [PAPER, GATE, DOSE] },
  { what: 'the one road', when: 'when a sentence is said (#192)', is: /^one-road-/, most: 29_500, without: [] },   // 7 more for what it shares with the old reading, until that has left (#192), and 1 for a focus that is said (#191)
  { what: 'what the one reader is given', when: 'with that', is: /^on-road-/, most: 4_000, without: [] },
  { what: 'a question on the one road', when: 'when one is asked there', is: /^road-answers-/, most: 4_000, without: [] },
  { what: 'the card of a medicine', when: 'when a sentence speaks of one', is: /^medicine-card-/, most: 17_500, without: [PAPER, GATE, DOSE] },
  { what: 'which dose of today is meant', when: 'before one is marked', is: /^dose-turn-/, most: 5_000, without: [PAPER, GATE, DOSE] },
  { what: "what stands on one's own days", when: 'when somebody asks about them', is: /^own-days-/, most: 9_000, without: [PAPER, GATE, DOSE] },
  // One KB more, and one for the gate: two days in seven languages, a reason without a comma, and the last day of a tablet that begins (#167). Neither is in the first download.
  { what: 'what stops a medicine', when: 'when somebody stops one or leaves a dose out', is: /^stops-/, most: 28_000, without: [PAPER, GATE, DOSE, MEANT, SILENT, RIGHT] },
  // A mark needs none of it, so it does not come with the row above.
  { what: 'whose tablet it is after all', when: 'right after one was set up', is: /^whose-now-/, most: 8_000, without: [PAPER, GATE, DOSE, MEANT] },
  { what: SILENT, when: 'when one is moved, stopped or begun again', is: /^silent-/, most: 4_000, without: [PAPER, GATE, DOSE, MEANT] },
  { what: 'what is said of a medicine to somebody for whom they are not open', when: 'when they speak of one', is: /^not-ready-/, most: 6_000, without: [PAPER, GATE, DOSE] },
  { what: 'what was told of a medicine that rings', when: 'when one on record is told of', is: /^still-rings-/, most: 5_000, without: [PAPER, GATE, DOSE, MEANT, SILENT, BOX] },
  { what: RIGHT, when: 'when one is moved, ended or put right, or comes again', is: /^right-one-/, most: 20_000, without: [PAPER, GATE] },
  { what: 'the days that are ended or moved', when: 'with the row above, when a thing was found', is: /^which-days-/, most: 8_000, without: [PAPER, GATE, RIGHT] },
  { what: 'the reading of a place', when: 'when a sentence names one', is: /^by-place-turn-/, most: 25_000, without: [PAPER, GATE] },
  { what: NAMELESS, when: 'when an amount is asked about, or a choice is', is: /^nameless-/, most: 14_000 },
  { what: 'how long something takes, and its last day', when: 'when a sentence names either', is: /^work-said-/, most: 9_000 },
  { what: 'whether a sentence is in another language', when: 'with the first sentence', is: /^(?:other-tongue|elsewhere)-/, most: 47_000, files: 0 },
  { what: BOX, when: 'with a medicine on record', is: /^empty-box-/, most: 9_000, without: [GATE] },
  { what: 'a reminder so long before something', when: 'when a sentence has a word for "before"', is: /^hour-before-/, most: 25_000, without: [GATE] },
  { what: 'a look ahead, in seven languages', when: 'when one is opened', is: /^ahead-/, most: 114_000 },
  { what: 'what people share', when: 'after the first day, for somebody who is in a group (docs/decisions/212). It is switched off', is: /^groups-/, most: 34_000 },
  { what: 'sentences about what is shared', when: 'with the first sentence of somebody who is in a group', is: /^shelf-said-/, most: 16_000 },
  { what: 'when somebody works, in their own words', when: 'when a sentence names work and two hours', is: /^work-hours-/, most: 7_000 },
  { what: 'the record of the hours of work', when: 'when somebody tells them, or a look ahead is opened', is: /^hours-record-/, most: 3_000 },
  { what: 'what a question is answered with', when: 'when one is asked', is: /^answered-/, most: 8_000, without: [PAPER, GATE, DOSE, NAMELESS, CHOICE, PLANS] },
  { what: 'the way of a file to the server and back', when: 'when there is a file at all', is: /^files-far-/, most: 6_000 },
  { what: 'the page of Time', when: 'when somebody opens it (#185)', is: /^time-page-/, most: 16_000 },
  { what: 'the two futures of a choice', when: 'when one is weighed, or its card is tapped', is: /^choices-/, most: 8_000 },
  { what: 'what the phone tells by itself', when: 'when it hands over a fact', is: /^inbox-/, most: 10_000 },
  { what: 'what rings in a browser that is closed', when: 'once one of somebody’s browsers may ring', is: /^browser-rings-/, most: 5_000 },
  { what: 'a payment that is on record already', when: 'when one that comes again is said', is: /^said-again-/, most: 5_000, without: [PAPER, GATE] },
  { what: LAST, when: 'when a sentence says a day', is: /^last-day-/, most: 13_000 },
  { what: 'the day of a reminder, read by the phone alone', when: 'when its words are not the plain ones', is: /^when-timed-/, most: 11_000, without: [PAPER, GATE, LAST] },
  { what: 'what "undo" means', when: 'when it is said', is: /^take-back-/, most: 5_000 },
  { what: 'more words of five languages', when: 'when a sentence looks like one of the five', is: /^more-words-/, most: 9_000 },
  { what: 'questions about Vidura itself, and who has not paid', when: 'when a sentence may ask one', is: /^asked-of-me-/, most: 12_000, without: [GATE] },
  { what: 'whether somebody is to be in the app too', when: 'when a sentence may ask for that', is: /^together-/, most: 7_000, without: [GATE] },
  { what: 'on which day something was paid', when: 'when a payment may name one', is: /^paid-day-/, most: 6_000, without: [GATE] },
  { what: 'a bill among many, something half paid, and the rest', when: 'when a sentence has such words', is: /^misread-/, most: 8_000, without: [PAPER, GATE] },
  { what: 'how much is in a fund', when: 'when somebody has one and says a figure', is: /^fund-said-/, most: 4_000, bare: true },
  { what: 'how long a task took, and what has gone into a project', when: 'when the page of a goal or project is opened, or the question is answered', is: /^took(?:-told)?-/, most: 10_000 },
  { what: 'taking out what statements brought', when: 'when "Take out" is tapped under them', is: /^paper-out-/, most: 4_000 },
  { what: 'the records of a focus', when: 'when one is begun or ended', is: /^focus-record-/, most: 6_500 },
  { what: 'a focus that is said', when: 'when a sentence begins or ends one, or tells of hours', is: /^focus-told-/, most: 9_500 },
  { what: 'what the phone gets of a focus, and what it says back', when: 'when one runs', is: /^focus-handed-/, most: 9_500 },
  { what: 'nights that somebody counts', when: 'when somebody counts the nights they are up', is: /^nights-told-/, most: 12_000, bare: true },
  { what: 'what is counted for somebody', when: 'when a sentence asks for a count, or something is being counted', is: /^count-said-/, most: 25_000, without: [PAPER, GATE] },
  { what: 'several things in one breath, and an errand', when: 'when a sentence nobody read sounds like one', is: /^first-said-/, most: 11_000, without: [PAPER, GATE] },
  { what: 'something moved, called off or put on the list, and what was spent', when: 'when a sentence sounds like one', is: /^plain-asks-/, most: 15_000, without: [PAPER, GATE] },
  // Until 27 December these three had no row, and counted as if every opening needed them. No opening fetches them, and no plain sentence: looked at in the app, with "Lunch 400", "Dentist tomorrow at 4 pm", a reminder, a payment, a first tablet and "Good morning". Where a model reads, the second comes with what is done with its reading, and is counted there.
  { what: 'what stands on a day of theirs', when: 'when somebody asks for it', is: /^asked-days-/, most: 45_000, without: [GATE] },
  { what: 'a tablet among several things', when: 'when several things are said and one is a tablet, or is refused', is: /^one-take-/, most: 14_000, without: [GATE, DOSE] },
  { what: 'somebody wants no reminder', when: 'when that is said', is: /^not-remind-/, most: 3_000, without: [GATE] },
  { what: 'the English ways to say a day', when: 'when a sentence may hold one', is: /^day-phrases-/, most: 15_000, without: [PAPER, GATE] },
  { what: 'a day that is typed', when: 'when a day was asked', is: /^day-typed-/, most: 2_000, without: [PAPER, GATE] },
  { what: 'whether a number was money', when: 'when a sentence nobody read has one', is: /^was-spent-/, most: 2_000 },
  { what: 'a time counted from now, and what is said right after a reminder', when: 'when minutes, hours or a reminder are spoken of', is: /^from-now-turn-/, most: 35_000, without: [PAPER, GATE] },
  { what: 'the days of a medicine that is not every day’s', when: 'when an hour is said for one', is: /^keeps-days-/, most: 10_000, without: [PAPER, GATE, DOSE, MEANT, SILENT] },
];

const assets = path.join(dist, 'assets'), size = (f: string) => statSync(path.join(assets, f)).size, sum = (files: Iterable<string>) => [...files].reduce((n, f) => n + size(f), 0);
const engine = readdirSync(assets).filter((f) => /^worker-.*\.js$/.test(f)).sort((a, b) => size(b) - size(a))[0]; if (!engine) throw new Error('the engine is not in this build');
const NEEDS = /(?:from|import)\s*["'`]\.\/([\w.-]+\.js)["'`]/g, ASKS = /import\s*\(\s*["'`]\.\/([\w.-]+\.js)["'`]/g;
/** The files of each part, found on the way: the reader of PDFs is asked for by the rules for a paper, and so on. */
const found = new Map(PARTS.map((p) => [p.what, new Set<string>()]));
/** Every file that `from` needs, itself included. `later`: also the ones it fetches only when they are asked for, but for those with a row of their own. A file that needs one of them outright brings it in here, where it counts. */
const closure = (from: string, later: boolean): Set<string> => {
  const all = new Set<string>(), look = (f: string) => {
    if (all.has(f)) return; all.add(f); const s = readFileSync(path.join(assets, f), 'utf8'); for (const m of s.matchAll(NEEDS)) look(m[1]);
    if (later) for (const m of s.matchAll(ASKS)) { const own = PARTS.find((p) => p.is.test(m[1])); if (own) found.get(own.what)!.add(m[1]); else look(m[1]); }
  };
  look(from); return all;
};
const before = sum(closure(engine, false)), always = closure(engine, true), brought = new Map<string, Set<string>>();
// Until nobody brings a new one: a part may ask for another part.
for (let n = -1, now = 0; n !== now;) { n = now; for (const p of PARTS) brought.set(p.what, new Set([...found.get(p.what)!].flatMap((f) => (p.bare ? [f] : [...closure(f, true)])))); now = [...found.values()].reduce((k, x) => k + x.size, 0); }
for (const p of PARTS) { const n = found.get(p.what)!.size, right = p.files ?? 1; if (right ? n !== right : !n) throw new Error(`${p.what}: ${n} files here, and not ${right || 'one or more'}`); }
const parts = PARTS.map((p) => { const not = new Set([...always, ...(p.without ?? []).flatMap((w) => [...found.get(w)!])]); return { ...p, bytes: sum([...brought.get(p.what)!].filter((f) => !not.has(f))) }; });
const quiet = new Set([...always, ...PARTS.filter((p) => p.quiet).flatMap((p) => [...brought.get(p.what)!])]);

const rows: [what: string, when: string, is: number, most: number][] = [
  ['the engine', 'before the first day', before, BEFORE], ['the first day and a sentence', 'at every opening', sum(always), EVERY], ['all that an opening fetches', 'the quiet after the first day included', sum(quiet), ALL],
  ...parts.map((p): [string, string, number, number] => [p.what, p.when, p.bytes, p.most]),
];
for (const [what, when, is, most] of rows) console.log(`${String(Math.round(is / 1000)).padStart(5)} KB of ${String(most / 1000).padStart(5)}  ${what}, ${when}`);
// In bytes and by name: "20 KB, of 20 KB" hid 480 of them from two people on 23 December.
const over = [["the first screen's script", '', total, LIMIT] as const, ...rows].filter(([, , is, most]) => is > most).map(([what, , is, most]) => `OVER ITS LIMIT: ${what}, ${is} bytes of ${most}, ${is - most} too many`);
// Nothing of its own: then it is in every opening, and the row says nothing.
const empty = parts.filter((p) => !p.bytes).map((p) => `NOT IN A FILE OF ITS OWN: ${p.what}`);
if (over.length || empty.length) { console.error([...over, ...empty].join('\n')); process.exit(1); }
