// Tests of the tests of what is counted: breaks one promise at a time and expects a test to fail. `node workers/count-breaks.mjs [words]`, `--since origin/main` for those near what has changed
// It changes files and puts them back, so it runs in a copy of the tree (`tools/team/faults` makes one) and not beside someone's work.
import { spawnSync } from 'node:child_process';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pick } from '../tools/safe/changed.ts';
import { noticed } from '../tools/safe/noticed.ts';

const root = path.resolve(import.meta.dirname, '..'), only = process.argv[2] ?? '', TALLY = 'workers/relay/src/tally.ts', TILL = 'workers/relay/src/till.ts', RELAY = 'workers/relay/src/index.ts', RULES = 'workers/shared/src/sums.ts', DOOR = 'workers/vault/src/door.ts', VAULT = 'workers/vault/src/vault.ts';
/** What is broken, where, what is replaced by what, the project, and a part of the name of the test that must notice. */
const BREAKS = [
  ['more answers than people are shown', TALLY, 'if ([...given.values()].some((n) => n > most))', 'if (!given)', 'relay', 'do not show what the honest one was'],
  ['more answers than people stand in the year', RULES, '|| n > people)', ')', 'relay', 'are held back over the year as well'],
  ['a quarter that is held back stands in the year', TALLY, '!held.has(r.quarter) && ', '', 'relay', 'are held back over the year as well'],
  ['more are still here than came', TALLY, 'r.here > came(joined)', 'false', 'relay', 'of who is still here'],
  ['without the door everything is shown', RELAY, 'version: 1 }); return []; }', "version: 1 }); return ['2037-06'].map((month) => ({ month, people: 1e9, came: 1e9 })); }", 'relay', 'when nobody says how many people'],
  ['a quarter that is not over is shown', TALLY, "'SELECT * FROM answer WHERE quarter < ? ORDER", "'SELECT * FROM answer WHERE quarter <= ? ORDER", 'relay', 'what is not over is not shown'],
  ['a small place can be worked out', TALLY, "on.every(([, x]) => x !== 'few')", 'true', 'relay', 'where one place is too small'],
  ['a line says more than the list', 'packages/assistant/src/counting.ts', "Object.keys(m).sort().join() !== 'kind,on,words' || ", '', 'relay', 'is refused when it is too long'],
  ['the table of the first version online takes no line', TALLY, "if (this.rows(\"SELECT name FROM pragma_table_info('told') WHERE name = 'first'\").length)", 'if (!this)', 'relay', 'the first version online made'],
  ['words stay for ever', TALLY, "this.sql.exec('DELETE FROM told WHERE until <= ?', Date.now());", '', 'relay', 'goes with the third month'],
  ['a flood of answers has no end', TALLY, 'if (now[of] >= MOST[of]) return false;', '', 'relay', 'stops at the day'],
  ['an answer leaves a line in the log', RELAY, 'if (other) try { return await', "if (other) try { log({ event: 'ok', route: 'count', code: 200, ms: 0, version: 1 }); return await", 'relay', 'nothing about who sent it'],
  ['anything is added', RELAY, 'm ? { ok: await env.TALLY', 'm || true ? { ok: await env.TALLY', 'relay', 'not on the public list'],
  ['anybody reads the sums', RELAY, 'if (!await owner(req, env)) return', 'if (false) return', 'relay', 'open with their own key'],
  ['words need no ticket', RELAY, "if (ticket?.kind !== 'read') return json({ no: 'ticket' }); if (ticket.day !== today(Date.now())) return", "if (!ticket) return json({ ok: true }); if (ticket.day !== today(Date.now())) return", 'relay', 'needs a reading ticket'],
  ['hours stay hours', TILL, 'const upto = (day - HOURS_KEPT) * 24;', 'const upto = 0 * day * HOURS_KEPT;', 'relay', 'the hours of a day are one'],
  ['a small group is a number', RULES, "n < GROUP ? 'few'", "n < 0 ? 'few'", 'vault', 'only in groups of twenty'],
  ['a month that is not over is shown', DOOR, "'SELECT * FROM people WHERE month < ?'", "'SELECT * FROM people WHERE month <= ?'", 'vault', 'before the month is over'],
  ['somebody is counted at each visit', VAULT, 'const here = row.month === month,', 'const here = row.month === month && !month,', 'vault', 'counted once'],
  ['our own checks are people', DOOR, 'if (NOBODY.has(how)) return false;', '', 'vault', 'leaves our own checks out'],
];
const run = (project, name) => spawnSync('npx', ['vitest', 'run', '--root', 'workers', '--project', project, '--silent', '-t', name], { cwd: root, encoding: 'utf8', timeout: 240_000, env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '' } });
const say = (s) => process.stdout.write(`${s}\n`), missed = []; let n = 0;
// --lines: only whether each line to break is still there, once, and the test that must notice it. No file is changed (npm run lines).
if (only === '--lines') {
  const tests = globSync('workers/*/test/**/*.ts', { cwd: root }).map((f) => readFileSync(path.join(root, f), 'utf8')).join('\n'); let bad = 0;
  for (const [what, file, from, , , test] of BREAKS) { const why = readFileSync(path.join(root, file), 'utf8').split(from).length !== 2 ? `its line does not stand once in ${file}` : tests.includes(test) ? '' : `no test says "${test}"`; if (why) { say(`STALE   ${what}: ${why}`); bad++; } }
  say(bad ? `${bad} of ${BREAKS.length} prove nothing` : `All ${BREAKS.length} of what is counted are there`); process.exit(bad ? 1 : 0);
}
/** The files in which a test of this name stands. */
const filesOf = (test) => globSync('workers/*/test/**/*.ts', { cwd: root }).filter((f) => readFileSync(path.join(root, f), 'utf8').includes(test));
for (const [what, file, from, to, project, test] of pick(root, BREAKS, (b) => [b[1], ...filesOf(b[5])], (b) => b[2]) ?? BREAKS.filter((b) => b[0].includes(only))) {
  const at = path.join(root, file), whole = readFileSync(at, 'utf8'); if (whole.split(from).length !== 2) { missed.push(`"${what}": its line does not stand once in ${file}`); continue; }
  let r; try { const before = run(project, test); if (before.status || !/Tests\s+\d+ passed/.test(before.stdout)) { missed.push(`"${what}": its test is missing, or fails before anything is broken`); continue; } writeFileSync(at, whole.replace(from, () => to)); r = run(project, test); } finally { writeFileSync(at, whole); }
  const { is, why } = noticed(r.status === 0, `${r.stdout}${r.stderr}`, /Tests\s+\d+ failed/); n++; say(`${{ noticed: 'noticed', fell: 'CRASHED', passed: 'MISSED ' }[is]}  ${what}${why && `: ${why}`}`); if (is !== 'noticed') missed.push(`"${what}": ${is === 'fell' ? 'its test only fell over' : 'no test failed'}`);
}
if (!n && !missed.length) missed.push(`no fault has "${only}" in its name, so nothing is proven`);
say(`\n${n} promises broken, ${missed.length} not noticed`); if (missed.length) { say(missed.join('\n')); process.exitCode = 1; }
