#!/usr/bin/env node
// breaks.mjs <list.mjs> [words] [--lines] [--at-once N] [--times N] [--seconds N]: breaks one promise at a time and expects its test to notice. For tests that run with `node --test`.
// No file is changed: the fault is put in while Node loads the code. So several run side by side, also beside somebody's work.
//   caught   the named test ran and failed (it says so when no check failed but the test threw)      MISSED   it passed with the promise broken
//   VOID     with the fault in it the file cannot be read, so any test that loads it fails: that proves nothing
//   CRASHED  the test never ran, or ran out of time (180 seconds, or --seconds): that proves nothing
//   CHANCE   with --times: caught in some of the runs and not in others, so its test does not hold the promise
//   STALE    the line to break is not there once, the fault was never loaded, or the test does not pass with nothing broken
// The list: export default [{ what, file, from, to, test, name }], paths from the root of the repository. `name` is a part of the test's name.
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, existsSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

if (process.env.BREAK_ONE) {                                 // inside the test's own process, before the test
  const { url, from, to, seen } = JSON.parse(process.env.BREAK_ONE);
  registerHooks({ load: (u, context, next) => { const got = next(u, context); if (u.split('?')[0] !== url) return got; appendFileSync(seen, 'x'); return { ...got, source: String(got.source).replace(from, () => to) }; } });
} else if (process.env.BREAK_READ) {                         // a process of its own, because Node reads a module without running it only with a flag
  const ways = [(code) => new vm.SourceTextModule(code), (code) => new vm.Script(`(function () {${code}\n})`)], whole = new Map();
  const wrong = (way, file, code) => { try { way(/\.[cm]?ts$/.test(file) ? stripTypeScriptTypes(code) : code); return ''; } catch (e) { return e.message.trim().split('\n')[0] || 'it cannot be read'; } };
  console.log(JSON.stringify(JSON.parse(readFileSync(0, 'utf8')).map(({ file, from, to }) => {
    if (!existsSync(file)) return '';
    const code = readFileSync(file, 'utf8'); if (!whole.has(file)) whole.set(file, ways.find((w) => !wrong(w, file, code)));
    const way = whole.get(file); return way ? wrong(way, file, code.replace(from, () => to)) : '';   // a file that cannot be read even without the fault is not judged here
  })));
} else await main(process.argv.slice(2));

async function main(args) {
  const option = (o, or) => args.includes(o) ? +args.splice(args.indexOf(o), 2)[1] : or, value = option('--at-once', availableParallelism()), times = option('--times', 1), seconds = option('--seconds', 180), quick = args.includes('--lines'), [list, only = ''] = args.filter((x) => !x.startsWith('--'));
  if (!list || ![value, times, seconds].every((n) => n >= 1)) { console.error('breaks.mjs <list.mjs> [words] [--lines] [--at-once N] [--times N] [--seconds N]'); process.exit(2); }
  const all = (await import(pathToFileURL(path.resolve(list)))).default.filter((b) => b.what.includes(only)), dir = mkdtempSync(path.join(tmpdir(), 'breaks-')), healthy = new Map(), count = {};
  // A fault can make a test run for ever. Each test leads a group of its own, and the whole group is ended: at the time limit, and when somebody stops this script. (`kill -9` on this script cannot be answered.)
  const running = new Set(), end = (p) => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* gone already */ } };
  process.on('exit', () => { running.forEach(end); rmSync(dir, { recursive: true, force: true }); });
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));
  if (!all.length) { console.error(`No break is called "${only}", so nothing is proven`); process.exit(2); }

  // A file that is loaded late, by an import inside a test, fails that test under its own name when it cannot be read. So this is asked before, and not seen in the output.
  const reader = spawnSync(process.execPath, ['--experimental-vm-modules', import.meta.filename], { env: { ...process.env, BREAK_READ: '1' }, input: JSON.stringify(all), encoding: 'utf8', maxBuffer: 1e9 });
  if (reader.status !== 0) { console.error(`Whether the faults can be read could not be asked, so nothing is proven\n${reader.stderr}`); process.exit(2); }
  const unread = JSON.parse(reader.stdout);

  const run = (b, i) => new Promise((done) => {
    const seen = path.join(dir, `${i}`), { NODE_TEST_CONTEXT: _, ...env } = process.env, broken = i !== undefined;
    env.NODE_COMPILE_CACHE = path.join(dir, 'compiled');       // what Node made of the files is used again by the next test; it goes by their content, so a broken file is never taken for the whole one
    if (broken) env.BREAK_ONE = JSON.stringify({ url: pathToFileURL(realpathSync(b.file)).href, from: b.from, to: b.to, seen });
    const p = spawn(process.execPath, [...(broken ? ['--import', import.meta.url] : []), '--test-reporter=tap', `--test-name-pattern=${b.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, b.test], { env, detached: true });
    running.add(p); let late = false, out = ''; const timer = setTimeout(() => { late = true; end(p); }, seconds * 1000); p.stdout.on('data', (x) => { out += x; }); p.stderr.on('data', (x) => { out += x; });
    p.on('close', (code) => {
      running.delete(p); clearTimeout(timer);
      const mine = out.split('\n').filter((x) => /^\s*(not )?ok \d+ - /.test(x) && x.includes(b.name) && !/# SKIP/.test(x));
      const how = late ? 'ran out of time' : !mine.length ? 'did not run' : code === 0 ? 'passed' : mine.some((x) => /^\s*not ok/.test(x)) ? 'failed' : 'did not finish';
      done({ how, threw: /name: '(?!AssertionError)\w*Error'/.test(out), loaded: !broken || existsSync(seen), why: out.split('\n').filter((x) => /error/i.test(x)).slice(0, 3).map((x) => `\n           ${x.trim().slice(0, 200)}`).join('') });
    });
  });
  const judge = async (b, i) => {
    const n = existsSync(b.file) ? readFileSync(b.file, 'utf8').split(b.from).length - 1 : 0;
    if (n !== 1) return ['STALE', `the line to break is there ${n} times`];
    if (b.from === b.to) return ['STALE', 'it changes nothing'];
    if (!existsSync(b.test) || (quick && !readFileSync(b.test, 'utf8').includes(b.name))) return ['STALE', 'the name of its test is not in that file'];
    if (unread[i]) return ['VOID', `with the fault its file cannot be read: ${unread[i]}`];
    if (quick) return ['there', ''];
    const k = `${b.test} ${b.name}`; if (!healthy.has(k)) healthy.set(k, run(b));
    const before = await healthy.get(k); if (before.how !== 'passed') return ['STALE', `with nothing broken its test ${before.how}${before.why}`];
    const after = await run(b, i); if (!after.loaded) return ['STALE', 'its test never loads that file'];
    return after.how === 'failed' ? ['caught', after.threw ? `by an error it ran into, not by a check${after.why}` : ''] : after.how === 'passed' ? ['MISSED', ''] : ['CRASHED', `its test ${after.how}${after.why}`];
  };
  const often = async (b, i) => {
    const got = []; for (let t = 0; t < (quick ? 1 : times); t++) { got.push(await judge(b, i)); if (!['caught', 'MISSED'].includes(got[t][0])) return got[t]; }
    const n = got.filter(([w]) => w === 'caught').length; return n && n < got.length ? ['CHANCE', `caught ${n} of ${got.length} times`] : got[0];
  };
  let next = 0; const lane = async () => { while (next < all.length) { const i = next++, [word, more] = await often(all[i], i); count[word] = (count[word] ?? 0) + 1; console.log(`${word.padEnd(8)} ${all[i].what}${more && `: ${more}`}`); } };
  await Promise.all(Array.from({ length: +value }, lane));
  console.log(`${all.length} breaks: ${Object.entries(count).map(([w, n]) => `${n} ${w}`).join(', ')}`);
  process.exitCode = (count.caught ?? 0) + (count.there ?? 0) === all.length ? 0 : 1;
}
