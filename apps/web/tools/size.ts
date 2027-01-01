// The first screen's script, compressed, without the engine. The limit is below.
// Then the engine, as it is read by its thread and so not compressed: what it loads before the first day, that together with what every opening fetches after it, the reader of PDFs, which is fetched when one is handed over (`e2e/track.spec.ts` holds that), and the number words of India, which are fetched when a sentence needs them (`e2e/early.spec.ts`).
// The service worker keeps all of it for a day with no connection, the reader and the table too: that costs a download in the quiet, and no opening.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 96_600;   // 400 bytes more since 1 January 2027: a task and a reminder can be snoozed where they stand and on their notice, and the phone is told of each ring how late it may come again (docs/decisions/254). 200 bytes more since 1 January 2027: the bin that shows on each row that it can be deleted, on the first day too (docs/decisions/243). Half a KB more since 1 January 2027: a page that sees whether somebody has touched it, and counts what is still being written, so that the newest version can come by itself and nobody loses anything (docs/decisions/251). What decides about that comes after the first day. Half a KB for the question that is asked once more, until everybody has answered it (#192), and one for what somebody reads who is not signed in: it has to be there before anything else is (decision 240). One more for the line about the phone app: what it says is fetched only where there is one (decision 239). One and a half for "Delete" with its line and its Undo on two lists and two pages (decision 243): fetched at the press it saved 0.1. And half a one for what rang in this browser and what the phone was handed, which has to be noted when it happens (docs/decisions/242). One more for whoever comes by the link: the first page, the link to a group that waits, and the row that shares it (decision 244).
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
const BEFORE = 598_500;      // 6.5 KB more since 1 January 2027: a task and a reminder can be snoozed where they stand and on their notice, and the phone is told of each ring how late it may come again (docs/decisions/254). One KB more since 1 January 2027: several mends came in side by side and were 76 bytes over together, none of them by itself; the first day opens as fast as before (`start.mjs`). One KB more since 31 December: what asks whether one of somebody's phones hears of other devices (248) has to be there from the start, and the rest of it is fetched. 700 until 27 December 2026. The lists below came down to what they hold on the same day, with a little room (E4).
/** What the first day and a sentence need. */
const EVERY = 966_500;      // 6.5 KB more since 1 January 2027: a task and a reminder can be snoozed where they stand and on their notice, and the phone is told of each ring how late it may come again (docs/decisions/254). 596 less on 27 December 2026: the old reading of sentences has left, and one small file finds the secrets (#192).
/** All that an opening fetches, the quiet after the first day included.
 * The owner's phone (Pixel 7) took 0.52 s from nothing at 1,473 KB, the middle of eleven, on 25 December 2026. */
const ALL = 1_067_500;      // 6.5 KB more since 1 January 2027: a task and a reminder can be snoozed where they stand and on their notice, and the phone is told of each ring how late it may come again (docs/decisions/254). One KB more since 1 January 2027: what was deleted by saying it is one answer with one Undo, and its sentence goes when the thirty days are over, unless it warned of something (docs/decisions/243). `main` had 403 bytes left. What decides what may go, and asks which, is fetched when somebody says it. 596 less on 27 December 2026, for the same.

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
const BANK = 'what is asked and said of payments that the bank told of', PAPER = 'the rules for a paper', CHOICE = 'what weighs a choice';
/** Files that are fetched only when somebody needs them. A new one is a new row. */
const PARTS: Part[] = [
  { what: 'the reader of PDFs', when: 'when one is handed over', is: /^pdf-(?!thread)/, most: 520_000 },
  { what: 'what asks and files a paper', when: 'when one is handed over or still waits', is: /^papers-/, most: 14_000, without: [BANK] },
  { what: PAPER, when: 'when one is handed over', is: /^paper-rules-/, most: 31_000 },
  { what: 'what a locked paper needs', when: 'when one is locked', is: /^locked-pdf-/, most: 4_000, without: [PAPER] },
  { what: 'how the banks of a country print', when: 'with the row above', is: /^bank-papers-/, most: 12_000, without: [PAPER] },
  // 33 KB of the rules are the files that a statement needs too. The size counts them for whoever has read no statement yet.
  { what: 'what is done with a mailbox', when: 'where mail is offered and was read, or is stopped', is: /^bank-mail-/, most: 13_500 },   // Half a KB more for how far a reading is and why it stopped, said on the page of money too. 1 KB more since a long reading is kept in pieces that are said and undone as one, and says what stopped it (docs/decisions/170)
  { what: 'the rules for a bank mail', when: 'when mails were read', is: /^mail-rules-/, most: 43_500 },   // half a KB more for the words of Google's that the log may hold
  { what: CHOICE, when: 'when one is asked, or the records are', is: /^speak-/, most: 83_000, without: [PAPER] },
  { what: 'what a written line may not say', when: 'with the row above', is: /^check-/, most: 8_000, bare: true },
  { what: 'our sentences for a careful choice', when: 'when a choice is a careful one', is: /^careful-lines-/, most: 1_500 },
  { what: 'what the phone says about a choice', when: 'with what weighs one', is: /^choice-lines-/, most: 3_500 },
  { what: 'the keys and the ways in', when: 'when one is looked after, or an invite is opened', is: /^keys-/, most: 12_000 },
  { what: 'what is said about a key that nobody confirmed', when: 'when one is confirmed, or a device that came in with one is looked after', is: /^guest-lines-/, most: 2_000 },
  { what: 'locking a key to another holder', when: 'when somebody comes in, or the key changes', is: /^kem-/, most: 40_000 },
  // A loan of 5 KB from the lead, 25 December: 18 KB leave every opening for it. It was to go back to 68 with the ledger and the body out of Track (issue 142); they left, and the frames, the past and the hours of a project took their place.
  // 74 and not 73 since 27 December 2026: a file is opened, seen and saved on a line's own page too (#127).
  { what: 'week, Track, a line and You', when: 'in the quiet after the first day', is: /^further-/, most: 79_000, quiet: true },
  { what: 'the coach’s step and the renewals', when: 'when they are open for this person (COACH in opens.ts), and then in the quiet', is: /^coaching-/, most: 16_000 },
  { what: 'what looks things up', when: 'in the quiet after the first day', is: /^look-up-/, most: 16_800, quiet: true, without: ["what stands on one's own days"] },
  { what: BANK, when: 'when a paper has told of payments, in the quiet or with the next one that is said', is: /^bank-told-/, most: 13_000, without: [PAPER] },
  { what: 'the reports of labs', when: 'when one is handed over or spoken of', is: /^(?:lab|lab-said|lab-units)-[\w-]{8}\.js$/, most: 51_500, files: 0, without: [PAPER] },
  { what: 'what explains when something went wrong', when: 'when somebody asks', is: /^wrong-/, most: 18_000, files: 0 },
  { what: 'what was different in a week', when: 'when somebody goes back to a week that is over, or asks about one', is: /^different-/, most: 14_500 },
  { what: 'the one road', when: 'when a sentence is said (#192)', is: /^one-road-/, most: 43_500 },   // 3 KB more since it keeps the longest day of work, compares a sum with the sentence and says where it stopped reading; the four rows that grew hold what every opening had fetched before the old reading left; an opening is 470 KB lighter for it (#192)
  { what: 'what the one reader is given', when: 'with that', is: /^on-road-/, most: 4_400 },   // a plan that is on the screen is told as one
  { what: 'deleting by saying it', when: 'when it is said', is: /^off-the-list-/, most: 2_000 }, { what: 'what may be deleted by saying it', when: 'with that', is: /^delete-said-/, most: 1_000 },
  { what: 'a question on the one road', when: 'when one is asked there', is: /^road-answers-/, most: 4_000 },
  { what: 'the card of a medicine', when: 'when a sentence speaks of one', is: /^medicine-card-/, most: 26_500, without: [PAPER] },
  { what: "what stands on one's own days", when: 'when somebody asks about them', is: /^own-days-/, most: 9_000, without: [PAPER] },
  { what: 'what is said of a medicine to somebody for whom they are not open', when: 'when they speak of one', is: /^not-ready-/, most: 500, without: [PAPER] },
  { what: 'how long something takes, and its last day', when: 'when a sentence names either', is: /^work-said-/, most: 6_000 },
  { what: 'a look ahead', when: 'when one is opened', is: /^ahead-/, most: 52_000 },
  { what: 'what people share', when: 'after the first day, for somebody who is in a group (docs/decisions/212)', is: /^groups-/, most: 34_500 },   // 1.7 KB more since what a group's copy brings is looked at more strictly before it is taken: that is a protection, and it stays. 3.4 KB more since each person has a key of their own there (docs/decisions/238), and 0.3 since a group comes to all devices of the one who made it
  { what: 'sentences about what is shared', when: 'with the first sentence of somebody who is in a group', is: /^shelf-said-/, most: 12_500 },   // half a KB more since a name that nobody there has is asked about once (docs/decisions/231)
  { what: 'when somebody works, said back', when: 'when hours of work are filed', is: /^work-hours-/, most: 1_500 },
  { what: 'the record of the hours of work', when: 'when somebody tells them, or a look ahead is opened', is: /^hours-record-/, most: 3_000 },
  { what: 'what a question is answered with', when: 'when one is asked', is: /^answered-/, most: 5_000, without: [PAPER, CHOICE] },
  { what: 'the way of a file to the server and back', when: 'when there is a file at all', is: /^files-far-/, most: 5_000 },
  { what: 'the page of Time', when: 'when somebody opens it (#185)', is: /^time-page-/, most: 27_000 },   // half of it is its own. The rest it shares with the apps of a day and a week that is over: since today stands on it, it reads what the phone says as the records do (docs/decisions/236)
  { what: 'the two futures of a choice', when: 'when one is weighed, or its card is tapped', is: /^choices-/, most: 6_000 },
  { what: 'what the phone tells by itself', when: 'when it hands over a fact', is: /^inbox-/, most: 10_400 },   // 400 bytes more since a picture can be shared (docs/decisions/232)
  { what: 'what rings in a browser that is closed', when: 'once one of somebody’s browsers may ring', is: /^browser-rings-/, most: 5_000 },
  { what: 'a payment that is on record already', when: 'when one that comes again is said', is: /^said-again-/, most: 3_000, without: [PAPER] },
  { what: 'what "undo" means', when: 'when it is said', is: /^take-back-/, most: 3_500 },
  { what: 'how long a task took, and what has gone into a project', when: 'when the page of a goal or project is opened, or the question is answered', is: /^took(?:-told)?-/, most: 10_000 },
  { what: 'taking out what statements brought', when: 'when "Take out" is tapped under them', is: /^paper-out-/, most: 2_500 },
  { what: 'the records of a focus', when: 'when one is begun or ended', is: /^focus-record-/, most: 6_500 },
  { what: 'a focus that is said', when: 'when a sentence begins or ends one, or tells of hours', is: /^focus-told-/, most: 9_500 },
  { what: 'what the phone gets of a focus, and what it says back', when: 'when one runs', is: /^focus-handed-/, most: 9_500 },
  { what: 'what stands on a day of theirs', when: 'when somebody asks for it', is: /^asked-days-/, most: 29_000 },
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
