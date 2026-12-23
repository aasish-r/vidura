// The first screen's script, compressed, without the engine. The limit is 90 KB.
// Then the engine, as it is read by its thread and so not compressed: what it loads before the first day, that together with what every opening fetches after it, the reader of PDFs, which is fetched when one is handed over (`e2e/track.spec.ts` holds that), and the number words of India, which are fetched when a sentence needs them (`e2e/early.spec.ts`).
// The service worker keeps all of it for a day with no connection, the reader and the table too: that costs a download in the quiet, and no opening.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 90_000;
const dist = path.resolve(import.meta.dirname, '../dist');
type Chunk = { file: string; imports?: string[]; isEntry?: boolean };
const chunks = JSON.parse(readFileSync(path.join(dist, '.vite/manifest.json'), 'utf8')) as Record<string, Chunk>;

const files = new Set<string>();
const add = (name: string) => { const c = chunks[name]; if (files.has(c.file)) return; files.add(c.file); for (const i of c.imports ?? []) add(i); };
add('index.html');
const total = [...files].reduce((n, f) => n + gzipSync(readFileSync(path.join(dist, f)), { level: 9 }).length, 0);
console.log(`First screen's script: ${(total / 1000).toFixed(1)} KB compressed, of ${LIMIT / 1000} KB`);

// 699 KB was the engine on the morning of 22 December 2026. Six hours and some hundred languages of word lists later it was 1,152, and the first day took half as long again (decision 073).
const BEFORE = 700_000, EVERY = 1_480_000, READER = 520_000, TABLE = 20_000, GATE = 40_000, PAPER = 40_000, SPEAK = 75_000, FIVE = 45_000, UNDERSTOOD = 50_000, FURTHER = 65_000, LOOK = 15_000, ASKED = 30_000, assets = path.join(dist, 'assets'), size = (f: string) => statSync(path.join(assets, f)).size;
const engine = readdirSync(assets).filter((f) => /^worker-.*\.js$/.test(f)).sort((a, b) => size(b) - size(a))[0]; if (!engine) throw new Error('the engine is not in this build');
const NEEDS = /(?:from|import)\s*["'`]\.\/([\w.-]+\.js)["'`]/g, ASKS = /import\s*\(\s*["'`]\.\/([\w.-]+\.js)["'`]/g, isReader = (f: string) => /^pdf-(?!thread)/.test(f), isPaper = (f: string) => /^paper-rules-/.test(f), isTable = (f: string) => /^india-/.test(f), isGate = (f: string) => /^(?:gate|days-said)-/.test(f), isSpeak = (f: string) => /^speak-/.test(f), isFive = (f: string) => /^five-/.test(f), isFurther = (f: string) => /^further-/.test(f), isLook = (f: string) => /^look-up-/.test(f), isUnderstood = (f: string) => /^understood-/.test(f), isAsked = (f: string) => /^dose-asked-/.test(f);
/** Every file that `from` needs, itself included. `later`: also the ones it fetches only when they are asked for, but for the reader, the rules for a paper, the table and the gate. A file that needs one of them outright brings it in here, where it counts. */
const closure = (from: string, later: boolean): Set<string> => {
  const all = new Set<string>(), look = (f: string) => { if (all.has(f)) return; all.add(f); const s = readFileSync(path.join(assets, f), 'utf8'); for (const m of s.matchAll(NEEDS)) look(m[1]); if (later) for (const m of s.matchAll(ASKS)) if (isReader(m[1])) readers.add(m[1]); else if (isPaper(m[1])) papers.add(m[1]); else if (isTable(m[1])) tables.add(m[1]); else if (isGate(m[1])) gates.add(m[1]); else if (isSpeak(m[1])) speaks.add(m[1]); else if (isFive(m[1])) fives.add(m[1]); else if (isFurther(m[1])) furthers.add(m[1]); else if (isLook(m[1])) looks.add(m[1]); else if (isUnderstood(m[1])) understoods.add(m[1]); else if (isAsked(m[1])) askeds.add(m[1]); else look(m[1]); }; look(from); return all;
};
const readers = new Set<string>(), papers = new Set<string>(), tables = new Set<string>(), gates = new Set<string>(), speaks = new Set<string>(), fives = new Set<string>(), furthers = new Set<string>(), looks = new Set<string>(), understoods = new Set<string>(), askeds = new Set<string>(), sum = (files: Iterable<string>) => [...files].reduce((n, f) => n + size(f), 0), kb = (n: number) => Math.round(n / 1000);
const before = sum(closure(engine, false)), always = closure(engine, true), every = sum(always); if (papers.size !== 1) throw new Error(`the rules for a paper are ${papers.size} files here, and not one`); if (tables.size !== 1) throw new Error(`the number words of India are ${tables.size} files here, and not one`); if (gates.size !== 2) throw new Error(`the gate for medicines is ${gates.size} files here, and not two`);
const table = sum([...tables].filter((f) => !always.has(f)));
const gate = sum([...gates].filter((f) => !always.has(f)));
// What weighs a choice, or tells from the records: fetched when one of the two is asked.
if (speaks.size !== 1) throw new Error(`what weighs a choice is ${speaks.size} files here, and not one`);
const speak = sum([...closure([...speaks][0], true)].filter((f) => !always.has(f) && !papers.has(f) && !gates.has(f)));
// The sentences in five languages: fetched when one of the five is spoken.
if (fives.size !== 1) throw new Error(`the sentences in five languages are ${fives.size} files here, and not one`);
const five = sum([...closure([...fives][0], true)].filter((f) => !always.has(f)));
// Week, Track, a line's own page and You: fetched when the first of them is opened.
if (furthers.size !== 1) throw new Error(`the further pages are ${furthers.size} files here, and not one`);
const further = sum([...closure([...furthers][0], true)].filter((f) => !always.has(f)));
// A question about the records: fetched when one is asked.
if (looks.size !== 1) throw new Error(`what looks things up is ${looks.size} files here, and not one`);
const lookUp = sum([...closure([...looks][0], true)].filter((f) => !always.has(f)));
// What is done with a model's reading: fetched while one reads.
if (understoods.size !== 1) throw new Error(`what follows a model's answer is ${understoods.size} files here, and not one`);
const understood = sum([...closure([...understoods][0], true)].filter((f) => !always.has(f) && !papers.has(f) && !gates.has(f) && !askeds.has(f)));
// Whether a tablet was taken: fetched for somebody with a medicine on record, or when one is asked about.
if (askeds.size !== 1) throw new Error(`the answers about a dose are ${askeds.size} files here, and not one`);
const asked = sum([...closure([...askeds][0], true)].filter((f) => !always.has(f) && !papers.has(f) && !gates.has(f)));
// The reader of PDFs is asked for by those rules, so it is found on the way through them.
const paper = sum([...closure([...papers][0], true)].filter((f) => !always.has(f))); if (readers.size !== 1) throw new Error(`the reader of PDFs is ${readers.size} files here, and not one`);
const reader = sum([...closure([...readers][0], true)].filter((f) => !always.has(f)));
console.log(`The engine before the first day: ${kb(before)} KB, of ${kb(BEFORE)} KB. With what every opening fetches after it: ${kb(every)} KB, of ${kb(EVERY)} KB. The reader, when a PDF is handed over: ${kb(reader)} KB, of ${kb(READER)} KB. The rules for a paper: ${kb(paper)} KB, of ${kb(PAPER)} KB. The number words of India, when a sentence needs them: ${kb(table)} KB, of ${kb(TABLE)} KB. The gate for a medicine, when one is spoken of: ${kb(gate)} KB, of ${kb(GATE)} KB. What weighs a choice, when one is asked: ${kb(speak)} KB, of ${kb(SPEAK)} KB. The sentences in five languages, when one of them is spoken: ${kb(five)} KB, of ${kb(FIVE)} KB. Week, Track and You, when one of them is opened: ${kb(further)} KB, of ${kb(FURTHER)} KB. What looks things up, when a question is asked: ${kb(lookUp)} KB, of ${kb(LOOK)} KB. What is done with a model's reading, while one reads: ${kb(understood)} KB, of ${kb(UNDERSTOOD)} KB. The answers about a dose, with a medicine on record: ${kb(asked)} KB, of ${kb(ASKED)} KB`);
// In bytes and by name: "20 KB, of 20 KB" hid 480 of them from two people on 23 December.
const over = Object.entries({ "the first screen's script": [total, LIMIT], 'before the first day': [before, BEFORE], 'every opening': [every, EVERY], 'the reader of PDFs': [reader, READER], 'the rules for a paper': [paper, PAPER], 'the number words of India': [table, TABLE], 'the gate for a medicine': [gate, GATE], 'what weighs a choice': [speak, SPEAK], 'the sentences in five languages': [five, FIVE], 'week, Track and You': [further, FURTHER], 'what looks things up': [lookUp, LOOK], "what is done with a model's reading": [understood, UNDERSTOOD], 'the answers about a dose': [asked, ASKED] }).filter(([, [is, most]]) => is > most).map(([name, [is, most]]) => `OVER ITS LIMIT: ${name}, ${is} bytes of ${most}, ${is - most} too many`);
if (over.length || !table || !speak) { console.error(over.join('\n') || 'The number words of India, or what weighs a choice, are not in a file of their own.'); process.exit(1); }
