#!/usr/bin/env node
// blind.mjs make <answers.jsonl> <new folder> --screens <screens.jsonl>   writes answers.md for the readers, and private/key.json, which they must not see
// blind.mjs tally <folder> <marks.jsonl> <marks.jsonl> [more]   what the readers said, for each writer
// screens.jsonl, what the running app or its own drawing code showed, one line for each case, or for each answer with "by": {"case": "c01", "text": "..."}. Every line of it has to be in the entry.
// answers.jsonl, one line for each answer; one writer alone is fine when the question is whether the answers are good enough: {"case": "c01", "by": "model A", "shown": "everything the person sees, as markdown", "answer": "..."}
// marks.jsonl, one file for each reader:   {"id": "bdfg", "mark": "good" | "fine" | "no", "why": "..."}
import { randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const stop = (s) => { console.error(s); process.exit(1); };
const read = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((x) => x.trim()).map((x, i) => { try { return JSON.parse(x); } catch { return stop(`${f}, line ${i + 1} is not JSON`); } });
const argv = process.argv.slice(2), at = argv.indexOf('--screens'), screens = at < 0 ? '' : argv.splice(at, 2)[1];
const [what, a, b, ...more] = argv, plain = (s) => s.replace(/[*_`>#|]|^\s*[-•]\s/gm, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

if (what === 'make' && a && b) {
  const all = read(a), by = [...new Set(all.map((x) => x.by))], cases = Map.groupBy(all, (x) => x.case), wrong = [];
  if (!screens) stop('What did the person see? Give --screens, made by the code that draws the screen and not by hand. Without it a line that the app adds is easily missing, and the readers mark the answer down for it.');
  const drawn = read(screens);
  for (const [c, xs] of cases) {
    for (const w of by) { const n = xs.filter((x) => x.by === w).length; if (n !== 1) wrong.push(`${c}: ${n} answers by ${w}, not 1`); }
    if (new Set(xs.map((x) => x.shown)).size > 1) wrong.push(`${c}: the readers would see something else beside each answer`);
    for (const x of xs) { if (!x.answer?.trim() || !x.shown?.trim()) wrong.push(`${c}: an answer, or what was shown, is empty`); for (const w of by) if (`${x.shown} ${x.answer}`.toLowerCase().includes(w.toLowerCase())) wrong.push(`${c}: names the writer "${w}"`); }
  }
  for (const x of all) {
    const mine = drawn.filter((d) => d.case === x.case && (d.by ?? x.by) === x.by), entry = plain(`${x.shown}\n${x.answer}`);
    if (!mine.some((d) => d.text?.trim())) wrong.push(`${x.case}: no screen for ${x.by}`);
    for (const d of mine) for (const l of (d.text ?? '').split('\n')) if (!entry.includes(plain(l))) { const part = l.split(/(?<=[.!?:।])\s+/).find((p) => !entry.includes(plain(p))) ?? l; wrong.push(`${x.case}: the person sees "${part.trim().slice(0, 160)}", and the readers would not`); }
  }
  if (wrong.length) stop([...new Set(wrong)].join('\n'));
  if (fs.existsSync(b)) stop(`${b} is there already`);
  for (let tries = 0; ; tries++) {                          // shuffled, and never the same case twice in a row
    for (let i = all.length - 1; i > 0; i--) { const j = randomInt(i + 1); [all[i], all[j]] = [all[j], all[i]]; }
    if (all.every((x, i) => !i || x.case !== all[i - 1].case)) break;
    if (tries > 1e5) stop('Too few cases to keep the same case apart');
  }
  const ids = new Set(); while (ids.size < all.length) ids.add(Array.from({ length: 4 }, () => 'bcdfghjklmnpqrstvwxz'[randomInt(20)]).join(''));
  const id = [...ids];
  fs.mkdirSync(path.join(b, 'private'), { recursive: true });
  fs.writeFileSync(path.join(b, 'answers.md'), `# Answers to read\n\n${all.length} answers. ${by.length > 1 ? `The same question comes up ${by.length} times, and the answers may differ. ` : ''}Each stands alone.\n\n${all.map((x, i) => `## ${id[i]}\n\n${x.shown}\n\n**Answer:** ${x.answer}\n`).join('\n')}`);
  fs.writeFileSync(path.join(b, 'private', 'key.json'), JSON.stringify(all.map((x, i) => ({ id: id[i], case: x.case, by: x.by, same: cases.get(x.case).every((y) => y.answer === x.answer) })), null, 1));
  console.log(`${all.length} answers, ${cases.size} cases, ${by.length} ${by.length > 1 ? 'writers' : 'writer'}. Give the readers answers.md alone.`);
} else if (what === 'tally' && a && b && more.length) {
  const key = JSON.parse(fs.readFileSync(path.join(a, 'private', 'key.json'), 'utf8')), readers = [b, ...more].map((f) => new Map(read(f).map((x) => [x.id, x])));
  readers.forEach((r, i) => { for (const k of key) if (!/^(good|fine|no)$/.test(r.get(k.id)?.mark ?? '')) stop(`Reader ${i + 1} has no good, fine or no for ${k.id}`); if (r.size !== key.length) stop(`Reader ${i + 1} marked something that is not in the key`); });
  const marks = (k) => readers.map((r) => r.get(k.id).mark), by = [...new Set(key.map((k) => k.by))];
  for (const w of by) { const mine = key.filter((k) => k.by === w); console.log(`${w}: ${readers.map((_, i) => `reader ${i + 1}: ${['good', 'fine', 'no'].map((m) => `${mine.filter((k) => marks(k)[i] === m).length} ${m}`).join(', ')}`).join('; ')}; refused by all readers ${mine.filter((k) => marks(k).every((m) => m === 'no')).length} of ${mine.length}`); }
  console.log(`The readers agree on ${key.filter((k) => new Set(marks(k)).size === 1).length} of ${key.length}.${by.length > 1 ? ` The same words came from every writer in ${new Set(key.filter((k) => k.same).map((k) => k.case)).size} cases.` : ''}`);
  const cases = Map.groupBy(key, (k) => k.case), no = (k) => marks(k).includes('no');
  if (by.length > 1) console.log(`Refused by a reader for every writer (look for a cause of your own first): ${[...cases].filter(([, ks]) => ks.every(no)).map(([c]) => c).join(', ') || 'none'}`);
  if (by.length > 1) for (const w of by) console.log(`Refused by a reader for ${w} alone: ${[...cases].filter(([, ks]) => ks.every((k) => no(k) === (k.by === w))).map(([c]) => c).join(', ') || 'none'}`);
  for (const k of key.filter(no)) console.log(`  ${k.case} ${k.by}: ${readers.map((r) => `${r.get(k.id).mark}, ${r.get(k.id).why ?? ''}`).join(' | ')}`);
} else stop(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 6).join('\n'));
