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
  // Notes and You
  ['what is written on Notes goes to a model', 'packages/engine/src/turns.ts', "...(isNoting(here) ? { noting: true as const } : {}),", '', 'you', 'what is written on Notes becomes a note'],
  ['a question on Notes is filed as a note', 'packages/assistant/src/turn.ts', 'if (h.me.noting && !asks(text))', 'if (h.me.noting)', 'you', 'on Notes a question is still a question'],
  ['a note that was cut off is read by a model later', 'packages/engine/src/turns.ts', "...(isNoting(here) ? { here: here as unknown as string } : {})", '', 'you', 'a note is a note wherever'],
  ['what was found is one heap', 'packages/engine/src/answers/said.ts', "rs.filter((r) => kind(r) === k)", "(k === 'record' ? rs : [])", 'you', 'what was found is grouped'],
  ['the sentence behind a line is not found', 'packages/engine/src/look.ts', "found.filter((x) => x.from === 'known').slice(0, 5)", '[]', 'you', 'the sentence a line came from'],
  ['words only are not shown at night', 'packages/engine/src/answers/said.ts', "&& !(r.state === 'done' && !!r.deeds?.length && r.deeds.every((d) => d.do === 'words'))", '', 'you', 'Night shows the words'],
  ['a corrected line takes the old one with it', 'packages/engine/src/commands.ts', 'replaces: t.id', 'replaces: undefined as unknown as string', 'you', 'a corrected line replaces'],
  ['what a forgotten line had replaced stays', 'packages/engine/src/commands.ts', '[...replacedBy(c, id), ...c.s.touching(id)', '[...c.s.touching(id)', 'you', 'forgetting a line takes'],
  ['two calls in thirteen weeks are a habit', 'packages/engine/src/answers/you.ts', 'if (weeks <= WEEKS / 2) continue;', '', 'you', 'about a person'],
  ['a stand-in is shown as a value', 'packages/engine/src/turns.ts', 'text: factIn(c, f)', 'text: f.text', 'you', 'used: the lines stand'],
  ['"not for this" is forgotten', 'packages/engine/src/look.ts', '>= 0.6 * Math.max(ws.length, now.size)', '> 99', 'you', '"right, but not for this"'],
  ['"not for this" holds for every question', 'packages/engine/src/look.ts', '>= 0.6 * Math.max(ws.length, now.size)', '>= 0', 'you', '"right, but not for this"'],
  ['a wrong line is used again', 'packages/engine/src/commands.ts', "[{ ...rest, state: 'dropped', closed: c.now }]), line: L.notUsedAgain", "[{ ...rest }]), line: L.notUsedAgain", 'you', '"this is wrong"'],
  ['mail is offered before its switch', 'packages/engine/src/answers/you.ts', "k !== 'mail' || reads(c, k)", 'true', 'you', 'what cannot be done here'],
  ['a locked copy is claimed when there is none', 'packages/engine/src/lines.ts', "joined ? { id: 'vault' as const", "kind ? { id: 'vault' as const", 'you', 'a locked copy is spoken of only'],
  ['the page does not say that nothing goes', 'packages/engine/src/answers/you.ts', '!!c.joined, c.model)', "!!c.joined, 'yes')", 'you', 'the yes to a model is shown'],
  ['the file for programs leaves the papers out', 'packages/engine/src/book.ts', "for (const t of c.s.things('file')) {", 'for (const t of [] as Thing[]) {', 'you', '"Give me everything"'],
  ['the files of a forgotten note stay', 'packages/engine/src/commands.ts', "(c.s.find(id)!.role === 'note' ? ", '(false ? ', 'you', 'a file handed over on a note'],
  ['what was forgotten is taken for never sent', 'packages/engine/src/commands.ts', "if (went && !c.s.find('reads:went'))", 'if (false)', 'you', 'words that went to a model and were forgotten'],
  ['what goes and what stays is not said first', 'packages/engine/src/answers/said.ts', "line: r.leaving === 'forget' ? L.forgetAll(c.place.kind, !!c.joined, sent) :", 'line:', 'you', '"Forget everything"'],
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
