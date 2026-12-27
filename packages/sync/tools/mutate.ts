// Break each rule on purpose and see a test fail. `node packages/sync/tools/mutate.ts`, or with part of a rule's name to run some. `--since origin/main`: those near what has changed.
// No file is touched: the broken line is put in while the tests load it. SHARE=0/4 runs a quarter of them, as CI does.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import * as fc from 'fast-check';
import { fileURLToPath } from 'node:url';
import { pick } from '../../../tools/safe/changed.ts';
import { MUTANTS, SUITES } from './mutants.ts';

const root = new URL('../../../', import.meta.url), broken = process.env.MUTANT;
if (broken !== undefined) {
  // Loaded into a test run, before the tests.
  const x = MUTANTS[Number(broken)], url = new URL(x.file, root).href; fc.configureGlobal({ endOnFailure: true });
  registerHooks({ load(at, context, next) { const r = next(at, context); return at === url ? { ...r, source: String(r.source).replace(x.find, () => x.put) } : r; } });
} else if (process.argv[2] === '--lines') {
  // Only whether each line stands once. No test runs (npm run lines).
  const bad = MUTANTS.filter((x) => readFileSync(new URL(x.file, root), 'utf8').split(x.find).length !== 2); for (const x of bad) console.log(`STALE   ${x.rule}: its line does not stand once in ${x.file}`);
  console.log(bad.length ? `${bad.length} of ${MUTANTS.length} prove nothing` : `All ${MUTANTS.length} of syncing are there`); process.exit(bad.length ? 1 : 0);
} else {
  // A broken rule can make a test run for ever, and the test is a child of the process we start. So the whole group is ended, in time and when this script is stopped: what stayed behind grew to 10 GB.
  const LIMIT = 240_000, groups = new Set<number>(), end = (pid: number) => { try { process.kill(-pid, 'SIGKILL'); } catch { /* it has ended */ } };
  process.on('exit', () => { for (const pid of groups) end(pid); }); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(s, () => process.exit(1));
  const tried = (i: number, tests: string) => new Promise<{ stdout: string; late: boolean }>((yes, no) => {
    const p = spawn(process.execPath, ['--import', import.meta.url, '--test', '--test-reporter=tap', tests], { cwd: root, env: { RUNS: '60', ...process.env, MUTANT: String(i) }, detached: true, stdio: ['ignore', 'pipe', 'ignore'] }), pid = p.pid; let stdout = '', late = false;
    if (pid === undefined) { p.on('error', no); return; }
    groups.add(pid); const limit = setTimeout(() => { late = true; end(pid); }, LIMIT); p.stdout.setEncoding('utf8').on('data', (x: string) => { stdout += x; });
    p.on('close', () => { clearTimeout(limit); end(pid); groups.delete(pid); yes({ stdout, late }); });
  });
  const near = pick(fileURLToPath(root), MUTANTS, (x) => [x.file, SUITES[x.tests]], (x) => x.find), only = near ? '' : process.argv[2] ?? '', [share, of] = (process.env.SHARE ?? '0/1').split('/').map(Number), missed: string[] = []; let run = 0;
  for (const [i, x] of MUTANTS.entries()) {
    if (near ? !near.includes(x) || near.indexOf(x) % of !== share : !`${x.rule} ${x.file}`.includes(only) || i % of !== share) continue;
    const times = readFileSync(new URL(x.file, root), 'utf8').split(x.find).length - 1;
    if (times !== 1) { missed.push(`"${x.rule}": its line stands ${times} times in ${x.file}`); console.log(`? ${x.rule}`); continue; }
    const r = await tried(i, SUITES[x.tests]);
    const by = /^not ok \d+ - (.*)$/m.exec(r.stdout)?.[1] ?? (r.late ? 'a test that never ended' : undefined), loads = /^# pass (?!0)/m.test(r.stdout) || r.late; run++;       // a file that does not even load proves nothing
    if (by && loads) console.log(`caught  ${x.rule}\n          by: ${by}`); else { missed.push(`"${x.rule}": ${by ? 'nothing ran' : 'no test failed'}`); console.log(`MISSED  ${x.rule}`); }
  }
  if (!run && !missed.length) { missed.push(`no rule has "${only}" in its name or file, so nothing is proven`); console.log('\n0 rules broken'); } else console.log(`\n${run} rules broken, ${run - missed.length} caught`);
  if (missed.length) { console.log(missed.join('\n')); process.exitCode = 1; }
}
