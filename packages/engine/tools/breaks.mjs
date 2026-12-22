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
