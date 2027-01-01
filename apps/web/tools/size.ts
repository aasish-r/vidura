// What an opening costs in bytes. Three numbers are red when they are over: the first screen's script, the engine before the first day, and all that an opening fetches. Each has about 5% of room.
// What is fetched on demand is printed, and named when it has grown. It holds nothing up: 1 KB there is nothing that anybody feels, and the first release stood still for 76 bytes (1 January 2027; the owner, 27 December: "Speed holds nothing up any more").
// The first screen's script, compressed, without the engine.
// Then the engine, as it is read by its thread and so not compressed: what it loads before the first day, that together with what every opening fetches after it, the reader of PDFs, which is fetched when one is handed over (`e2e/track.spec.ts` holds that), and the number words of India, which are fetched when a sentence needs them (`e2e/early.spec.ts`).
// The service worker keeps all of it for a day with no connection, the reader and the table too: that costs a download in the quiet, and no opening.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 100_000;      // 94.9 KB on 1 January 2027
const dist = path.resolve(import.meta.dirname, '../dist');
type Chunk = { file: string; imports?: string[]; isEntry?: boolean };
const chunks = JSON.parse(readFileSync(path.join(dist, '.vite/manifest.json'), 'utf8')) as Record<string, Chunk>;

const files = new Set<string>();
const add = (name: string) => { const c = chunks[name]; if (files.has(c.file)) return; files.add(c.file); for (const i of c.imports ?? []) add(i); };
add('index.html');
const total = [...files].reduce((n, f) => n + gzipSync(readFileSync(path.join(dist, f)), { level: 9 }).length, 0);

// 699 KB was the engine on the morning of 22 December 2026. Six hours and some hundred languages of word lists later it was 1,152, and the first day took half as long again (decision 073).
const BEFORE = 620_000;      // 591 KB on 1 January 2027
/** What the first day and a sentence need: a part of the next one, and only printed. */
const EVERY = 960_000;
/** All that an opening fetches, the quiet after the first day included.
 * The owner's phone (Pixel 7) took 0.52 s from nothing at 1,473 KB, the middle of eleven, on 25 December 2026. */
const ALL = 1_110_000;      // 1,060 KB on 1 January 2027

interface Part {
  what: string; when: string; is: RegExp; /** In bytes, about so much when somebody looked last. Whoever makes a part grow for a good reason writes the new number here. */ about: number;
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
  { what: 'the reader of PDFs', when: 'when one is handed over', is: /^pdf-(?!thread)/, about: 520_000 },
  { what: 'what asks and files a paper', when: 'when one is handed over or still waits', is: /^papers-/, about: 14_000, without: [BANK] },
  { what: PAPER, when: 'when one is handed over', is: /^paper-rules-/, about: 31_000 },
  { what: 'what a locked paper needs', when: 'when one is locked', is: /^locked-pdf-/, about: 4_000, without: [PAPER] },
  { what: 'how the banks of a country print', when: 'with the row above', is: /^bank-papers-/, about: 12_000, without: [PAPER] },
  { what: 'what is done with a mailbox', when: 'where mail is offered and was read, or is stopped', is: /^bank-mail-/, about: 13_000 },
  { what: 'the rules for a bank mail', when: 'when mails were read', is: /^mail-rules-/, about: 43_500 },
  { what: CHOICE, when: 'when one is asked, or the records are', is: /^speak-/, about: 83_000, without: [PAPER] },
  { what: 'what a written line may not say', when: 'with the row above', is: /^check-/, about: 8_000, bare: true },
  { what: 'our sentences for a careful choice', when: 'when a choice is a careful one', is: /^careful-lines-/, about: 1_500 },
  { what: 'what the phone says about a choice', when: 'with what weighs one', is: /^choice-lines-/, about: 3_500 },
  { what: 'the keys and the ways in', when: 'when one is looked after, or an invite is opened', is: /^keys-/, about: 12_000 },
  { what: 'what is said about a key that nobody confirmed', when: 'when one is confirmed, or a device that came in with one is looked after', is: /^guest-lines-/, about: 2_000 },
  { what: 'locking a key to another holder', when: 'when somebody comes in, or the key changes', is: /^kem-/, about: 40_000 },
  { what: 'week, Track, a line and You', when: 'in the quiet after the first day', is: /^further-/, about: 79_000, quiet: true },
  { what: 'the coach’s step and the renewals', when: 'when they are open for this person (COACH in opens.ts), and then in the quiet', is: /^coaching-/, about: 16_000 },
  { what: 'what looks things up', when: 'in the quiet after the first day', is: /^look-up-/, about: 16_800, quiet: true, without: ["what stands on one's own days"] },
  { what: BANK, when: 'when a paper has told of payments, in the quiet or with the next one that is said', is: /^bank-told-/, about: 13_000, without: [PAPER] },
  { what: 'the reports of labs', when: 'when one is handed over or spoken of', is: /^(?:lab|lab-said|lab-units)-[\w-]{8}\.js$/, about: 51_500, files: 0, without: [PAPER] },
  { what: 'what explains when something went wrong', when: 'when somebody asks', is: /^wrong-/, about: 18_000, files: 0 },
  { what: 'what was different in a week', when: 'when somebody goes back to a week that is over, or asks about one', is: /^different-/, about: 14_500 },
  { what: 'the one road', when: 'when a sentence is said (#192)', is: /^one-road-/, about: 43_500 },
  { what: 'what the one reader is given', when: 'with that', is: /^on-road-/, about: 4_300 },
  { what: 'a question on the one road', when: 'when one is asked there', is: /^road-answers-/, about: 4_000 },
  { what: 'the card of a medicine', when: 'when a sentence speaks of one', is: /^medicine-card-/, about: 26_500, without: [PAPER] },
  { what: "what stands on one's own days", when: 'when somebody asks about them', is: /^own-days-/, about: 9_000, without: [PAPER] },
  { what: 'what is said of a medicine to somebody for whom they are not open', when: 'when they speak of one', is: /^not-ready-/, about: 500, without: [PAPER] },
  { what: 'how long something takes, and its last day', when: 'when a sentence names either', is: /^work-said-/, about: 6_000 },
  { what: 'a look ahead', when: 'when one is opened', is: /^ahead-/, about: 52_000 },
  { what: 'what people share', when: 'after the first day, for somebody who is in a group (docs/decisions/212)', is: /^groups-/, about: 34_500 },
  { what: 'sentences about what is shared', when: 'with the first sentence of somebody who is in a group', is: /^shelf-said-/, about: 12_500 },
  { what: 'when somebody works, said back', when: 'when hours of work are filed', is: /^work-hours-/, about: 1_500 },
  { what: 'the record of the hours of work', when: 'when somebody tells them, or a look ahead is opened', is: /^hours-record-/, about: 3_000 },
  { what: 'what a question is answered with', when: 'when one is asked', is: /^answered-/, about: 5_000, without: [PAPER, CHOICE] },
  { what: 'the way of a file to the server and back', when: 'when there is a file at all', is: /^files-far-/, about: 5_000 },
  { what: 'the page of Time', when: 'when somebody opens it (#185)', is: /^time-page-/, about: 27_000 },
  { what: 'the two futures of a choice', when: 'when one is weighed, or its card is tapped', is: /^choices-/, about: 6_000 },
  { what: 'what the phone tells by itself', when: 'when it hands over a fact', is: /^inbox-/, about: 10_400 },
  { what: 'what rings in a browser that is closed', when: 'once one of somebody’s browsers may ring', is: /^browser-rings-/, about: 5_000 },
  { what: 'a payment that is on record already', when: 'when one that comes again is said', is: /^said-again-/, about: 3_000, without: [PAPER] },
  { what: 'what "undo" means', when: 'when it is said', is: /^take-back-/, about: 3_500 },
  { what: 'how long a task took, and what has gone into a project', when: 'when the page of a goal or project is opened, or the question is answered', is: /^took(?:-told)?-/, about: 10_000 },
  { what: 'deleting by saying it', when: 'when it is said', is: /^off-the-list-/, about: 2_000 }, { what: 'what may be deleted by saying it', when: 'with that', is: /^delete-said-/, about: 1_000 },
  { what: 'taking out what statements brought', when: 'when "Take out" is tapped under them', is: /^paper-out-/, about: 2_500 },
  { what: 'the records of a focus', when: 'when one is begun or ended', is: /^focus-record-/, about: 6_500 },
  { what: 'a focus that is said', when: 'when a sentence begins or ends one, or tells of hours', is: /^focus-told-/, about: 9_500 },
  { what: 'what the phone gets of a focus, and what it says back', when: 'when one runs', is: /^focus-handed-/, about: 9_500 },
  { what: 'what stands on a day of theirs', when: 'when somebody asks for it', is: /^asked-days-/, about: 29_000 },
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

const held: [what: string, is: number, most: number][] = [["the first screen's script", total, LIMIT], ['the engine, before the first day', before, BEFORE], ['all that an opening fetches, the quiet after the first day included', sum(quiet), ALL]];
const told: [what: string, is: number, about: number][] = [['the first day and a sentence, at every opening', sum(always), EVERY], ...parts.map((p): [string, number, number] => [`${p.what}, ${p.when}`, p.bytes, p.about])];
const kb = (n: number) => (n / 1000).toFixed(1).padStart(7);
for (const [what, is, most] of held) console.log(`${kb(is)} KB, at most ${kb(most)}  ${what}`);
for (const [what, is, about] of told) console.log(`${kb(is)} KB,   about ${kb(about)}  ${what}`);
for (const [what, is, about] of told) if (is > about) console.log(`GROWN, and nothing waits for it: ${what}, ${is} bytes and not ${about}`);
// In bytes and by name: "20 KB, of 20 KB" hid 480 of them from two people on 23 December.
const over = held.filter(([, is, most]) => is > most).map(([what, is, most]) => `OVER ITS LIMIT: ${what}, ${is} bytes of ${most}, ${is - most} too many`);
// Nothing of its own: then it is in every opening, and the row says nothing.
const empty = parts.filter((p) => !p.bytes).map((p) => `NOT IN A FILE OF ITS OWN: ${p.what}`);
if (over.length || empty.length) { console.error([...over, ...empty].join('\n')); process.exit(1); }
