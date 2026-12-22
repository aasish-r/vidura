#!/usr/bin/env node
// breaks.mjs <list.mjs> [words] [--lines] [--at-once N]: breaks one promise at a time and expects its test to notice. For tests that run with `node --test`.
// No file is changed: the fault is put in while Node loads the code. So several run side by side, also beside somebody's work.
//   caught   the named test ran and failed (it says so when no check failed but the test threw)      MISSED   it passed with the promise broken
//   CRASHED  the test never ran, or ran out of time: that proves nothing
//   STALE    the line to break is not there once, the fault was never loaded, or the test does not pass with nothing broken
// The list: export default [{ what, file, from, to, test, name }], paths from the root of the repository. `name` is a part of the test's name.
import { spawn } from 'node:child_process';
import { appendFileSync, mkdtempSync, existsSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

if (process.env.BREAK_ONE) {                                 // inside the test's own process, before the test
  const { url, from, to, seen } = JSON.parse(process.env.BREAK_ONE);
  registerHooks({ load: (u, context, next) => { const got = next(u, context); if (u.split('?')[0] !== url) return got; appendFileSync(seen, 'x'); return { ...got, source: String(got.source).replace(from, () => to) }; } });
} else await main(process.argv.slice(2));

async function main(args) {
  const value = args.includes('--at-once') ? args.splice(args.indexOf('--at-once'), 2)[1] : availableParallelism(), quick = args.includes('--lines'), [list, only = ''] = args.filter((x) => !x.startsWith('--'));
  if (!list || !(value >= 1)) { console.error('breaks.mjs <list.mjs> [words] [--lines] [--at-once N]'); process.exit(2); }
  const all = (await import(pathToFileURL(path.resolve(list)))).default.filter((b) => b.what.includes(only)), dir = mkdtempSync(path.join(tmpdir(), 'breaks-')), healthy = new Map(), count = {};
  process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
  if (!all.length) { console.error(`No break is called "${only}", so nothing is proven`); process.exit(2); }

  const run = (b, i) => new Promise((done) => {
    const seen = path.join(dir, `${i}`), { NODE_TEST_CONTEXT: _, ...env } = process.env, broken = i !== undefined;
    if (broken) env.BREAK_ONE = JSON.stringify({ url: pathToFileURL(realpathSync(b.file)).href, from: b.from, to: b.to, seen });
    const p = spawn(process.execPath, [...(broken ? ['--import', import.meta.url] : []), '--test', '--test-reporter=tap', `--test-name-pattern=${b.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, b.test], { env, timeout: 180_000 });
    let out = ''; p.stdout.on('data', (x) => { out += x; }); p.stderr.on('data', (x) => { out += x; });
    p.on('close', (code, signal) => {
      const mine = out.split('\n').filter((x) => /^\s*(not )?ok \d+ - /.test(x) && x.includes(b.name) && !/# SKIP/.test(x));
      const how = !mine.length ? 'did not run' : code === 0 ? 'passed' : signal ? 'ran out of time' : mine.some((x) => /^\s*not ok/.test(x)) ? 'failed' : 'did not finish';
      done({ how, threw: /name: '(?!AssertionError)\w*Error'/.test(out), loaded: !broken || existsSync(seen), why: out.split('\n').filter((x) => /error/i.test(x)).slice(0, 3).map((x) => `\n           ${x.trim().slice(0, 200)}`).join('') });
    });
  });
  const judge = async (b, i) => {
    const n = existsSync(b.file) ? readFileSync(b.file, 'utf8').split(b.from).length - 1 : 0;
    if (n !== 1) return ['STALE', `the line to break is there ${n} times`];
    if (b.from === b.to) return ['STALE', 'it changes nothing'];
    if (!existsSync(b.test) || (quick && !readFileSync(b.test, 'utf8').includes(b.name))) return ['STALE', 'its test is not there'];
    if (quick) return ['there', ''];
    const k = `${b.test} ${b.name}`; if (!healthy.has(k)) healthy.set(k, run(b));
    const before = await healthy.get(k); if (before.how !== 'passed') return ['STALE', `with nothing broken its test ${before.how}${before.why}`];
    const after = await run(b, i); if (!after.loaded) return ['STALE', 'its test never loads that file'];
    return after.how === 'failed' ? ['caught', after.threw ? `by an error it ran into, not by a check${after.why}` : ''] : after.how === 'passed' ? ['MISSED', ''] : ['CRASHED', `its test ${after.how}${after.why}`];
  };
  let next = 0; const lane = async () => { while (next < all.length) { const i = next++, [word, more] = await judge(all[i], i); count[word] = (count[word] ?? 0) + 1; console.log(`${word.padEnd(8)} ${all[i].what}${more && `: ${more}`}`); } };
  await Promise.all(Array.from({ length: +value }, lane));
  console.log(`${all.length} breaks: ${Object.entries(count).map(([w, n]) => `${n} ${w}`).join(', ')}`);
  process.exitCode = (count.caught ?? 0) + (count.there ?? 0) === all.length ? 0 : 1;
}
