// Tests of the tests: breaks one promise of the engine at a time and expects the test that guards it to fail. `node packages/engine/tools/breaks.mjs [words]`
// It changes files and puts them back, so it runs in CI and not beside someone's work.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..'), only = process.argv[2] ?? '';
/** What is broken, in which file, what is replaced by what, and the test (its file, a part of its name) that must notice. */
const BREAKS = [
  ['words leave before a yes', 'packages/engine/src/host.ts', "m === 'yes' ? o.relay!(job, input)", "m !== 'no' ? o.relay!(job, input)", 'yes', 'before a yes nothing leaves'],
  ['words leave after a no', 'packages/engine/src/host.ts', "m === 'yes' ? o.relay!(job, input)", "m !== 'ask' ? o.relay!(job, input)", 'yes', 'a no is a no'],
  ['older words go with a later yes', 'packages/engine/src/turns.ts', 'filter((x) => waits(x) && !isHeld(x))) { const h = get(id); if (!h || !waits(h) || isHeld(h)) continue;', 'filter((x) => waits(x))) { const h = get(id); if (!h || !waits(h)) continue;', 'yes', 'words from before a yes'],
  ['what waited for the yes is not read', 'packages/engine/src/host.ts', 'turns.answered(cmd.on); readWaiting(); }', 'turns.answered(cmd.on); }', 'yes', 'is read at once after it'],
  ['a missing way is called a question', 'packages/engine/src/host.ts', "...(m === 'alone' ? {} : { model: m })", "model: m === 'alone' ? 'ask' as const : m", 'yes', 'with no way to a model'],
  ['what was read alone is called a guess', 'packages/assistant/src/turn.ts', "(got.why === 'unasked' || got.why === 'no' || got.why === 'alone')", 'false', 'yes', 'what the device can read alone'],
  ['a new person is not asked how to be addressed', 'packages/engine/src/host.ts', "'say' as const : 'hello' as const", "'say' as const : undefined", 'yes', 'the first minute'],
  // Track
  ['a gap is told by the calendar and not by the line', 'packages/engine/src/answers/drawing.ts', 'usual * 3)', '0)', 'track', 'a gap is told by the line'],
  ['a line is joined across days without data', 'packages/engine/src/answers/drawing.ts', 'const cut = new Set(holes.flatMap(', 'const cut = new Set([].flatMap(', 'track', 'five days that nobody measured'],
  ['a line that stopped runs on to now', 'packages/engine/src/answers/drawing.ts', 'if (end && open) gaps.push(', 'if (false) gaps.push(', 'track', 'a line that stopped'],
  ['marks lie on each other', 'packages/engine/src/answers/drawing.ts', 'x(m.day) - x(g[0].day) < near', 'false', 'track', 'marks that would lie'],
  ['weeks before the first one count as none', 'packages/engine/src/answers/track.ts', 'w < first ? \'before\' as const : ', '', 'track', 'something counted has twelve weeks'],
  ['an irregular cycle is foretold', 'packages/engine/src/answers/track.ts', 'gaps.length >= 3 && gaps.every((g) => Math.abs(g - usual) <= 3)', 'gaps.length >= 3', 'track', 'the cycle ahead'],
  ['one entry is drawn as a line', 'packages/engine/src/answers/track.ts', 'drawing = entries < 3 ? undefined : spendingDrawing(c)', 'drawing = spendingDrawing(c)', 'track', 'the first money entry'],
  ['Track opens on an empty page', 'packages/engine/src/answers/track.ts', 'page ?? pages[0] ?? \'goals\'', 'page ?? \'goals\'', 'track', 'Track opens on the first page'],
  ['a medicine for when it is needed waits every day', 'packages/engine/src/answers/track.ts', 'const loose = today.length ? doses', 'const loose = true ? doses', 'track', 'Body: medicines of today'],
  ['every unsorted payment asks at once', 'packages/engine/src/answers/line.ts', 'if (h.id === ask && options.length)', 'if (loose(h) && options.length)', 'track', 'one payment at a time'],
  ['days between two papers are not named', 'packages/engine/src/answers/covered.ts', 'if (p.from > at && !p.loose) out.push(', 'if (false) out.push(', 'papers', 'which days no statement covers'],
  ['days after the last paper are not named', 'packages/engine/src/answers/covered.ts', 'if (at <= until && !next?.loose) out.push(', 'if (false) out.push(', 'papers', 'which days no statement covers'],
  ['work hours of a past day look like a plan', 'packages/engine/src/answers/week.ts', '|| (hold && span(h.when, c.w.zone)![0] <= c.w.now)', '', 'track', 'work hours that have begun'],
  ['a fund has another figure on Money', 'packages/engine/src/answers/track.ts', 'value, note: k.value', 'value, note: value', 'rules', 'a deposit ticked before its day'],
  ['a goal counts more than its entries', 'packages/engine/src/answers/line.ts', 'c.f.money(all.money.n, unit)}', 'c.f.money(all.money.n + 100, unit)}', 'rules', 'a deposit ticked before its day'],
  ['the page says that it reads mail', 'packages/engine/src/lines.ts', 'From your statements and what you said, read on this device', 'Read on this device from your mail and statements', 'track', 'where its entries come from'],
  ['what is put away climbs like a balance', 'packages/engine/src/answers/track.ts', 'draw(c, t, over, { points, span: 1, marks: dueOn(c, t, over.to) })', 'draw(c, t, over, { marks: dueOn(c, t, over.to) })', 'rules', 'a deposit ticked before its day'],
  ['a weight nobody asked about is spoken of', 'packages/engine/src/answers/track.ts', "t.via === 'said' && t.line!.unit !== 'cycle'", "t.line!.unit !== 'cycle'", 'track', 'about a weight nobody asked'],
  ['a deposit slopes in from the day before', 'packages/engine/src/answers/drawing.ts', '...(steps && moved ? [{ ...p, v: all[i - 1].v }] : [])', '', 'track', 'one straight step'],
  ['a goal years away is cut at six months', 'packages/engine/src/answers/line.ts', 'return d ? { ...k, drawing: d } : k;', 'return k;', 'track', 'years away is drawn whole'],
  ['a payment to come is called paid', 'packages/engine/src/answers/line.ts', "h.state === 'planned' ? L.toPay(n) : L.paidOff(n)", 'L.paidOff(n)', 'track', 'still to come is not called paid'],
];

const passes = (file, guard) => { try { execFileSync('node', ['--test', '--test-name-pattern', guard, `packages/engine/test/${file}.test.ts`], { cwd: root, stdio: 'pipe', encoding: 'utf8' }); return true; } catch { return false; } };
let missed = 0;
const all = BREAKS.filter((b) => b[0].includes(only));
for (const [what, name, from, to, file, guard] of all) {
  const at = path.join(root, name), was = readFileSync(at, 'utf8');
  if (was.split(from).length !== 2) { console.log(`STALE   ${what}: the line to break is there ${was.split(from).length - 1} times`); missed++; continue; }
  // A test that fails by itself would seem to notice everything.
  if (!readFileSync(path.join(root, `packages/engine/test/${file}.test.ts`), 'utf8').includes(guard) || !passes(file, guard)) { console.log(`STALE   ${what}: its test is not there, or fails with nothing broken`); missed++; continue; }
  writeFileSync(at, was.replace(from, () => to));
  try { const noticed = !passes(file, guard); console.log(`${noticed ? 'caught ' : 'MISSED '} ${what}`); if (!noticed) missed++; } finally { writeFileSync(at, was); }
}
console.log(missed ? `${missed} of ${all.length} went unnoticed` : `All ${all.length} were noticed`);
process.exit(missed ? 1 : 0);
