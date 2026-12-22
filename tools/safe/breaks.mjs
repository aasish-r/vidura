// Tests of the tests: takes one protection away at a time and expects its test to fail. `node tools/safe/breaks.mjs`
// It changes files and puts them back, so it runs in CI and not beside someone's work.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
/** What is broken, in which file, what is replaced by what, and the test file that must notice. */
const BREAKS = [
  ['an action goes by its version', '.github/workflows/check.yml', /@[0-9a-f]{40} # v5\.1\.0/, '@v5', 'tools/safe/test/workflows.test.ts'],
  ['the build gets the signing key', '.github/workflows/android.yml', "env: { BUILD_NUMBER: '${{ github.run_number }}' }", "env: { KEY: '${{ secrets.ANDROID_KEYSTORE }}' }", 'tools/safe/test/workflows.test.ts'],
  ['the pictures are drawn with the right to write', '.github/workflows/shots.yml', 'permissions: { contents: read }', 'permissions: { contents: write }', 'tools/safe/test/workflows.test.ts'],
  ['install scripts run', '.npmrc', 'ignore-scripts=true', 'ignore-scripts=false', 'tools/safe/test/packages.test.ts'],
  ['a package has no checksum', 'package-lock.json', /"integrity": "sha512-[^"]+"/, '"integrity": ""', 'tools/safe/test/packages.test.ts'],
  ['a package ships that nobody listed', 'apps/web/shipped.txt', /^pdfjs-dist .*\n/m, '', 'apps/web/test/shipped.test.ts'],
  ['the packages of a worker are not read', 'apps/web/vite.config.ts', 'plugins: () => [packages.worker()]', 'plugins: () => []', 'apps/web/test/shipped.test.ts'],
  ['a script may stand in the page', 'apps/front/policy.ts', "script-src 'self'", "script-src 'self' 'unsafe-inline'", 'apps/front/test/front.test.ts'],
  ['the page may ask for the camera', 'apps/front/policy.ts', "['microphone=(self)'", "['camera=(self)', 'microphone=(self)'", 'apps/front/test/front.test.ts'],
  ['another app sends the page anywhere', 'apps/web/src/opened.ts', "&& (u.pathname === '/i' || u.pathname === '/link')", '', 'apps/web/test/opened.test.ts'],
  ['a line of the message is taken for the place', 'workers/shared/src/log.ts', 'from = head.length + message.length', 'from = stack.indexOf("\\n")', 'workers/shared/test/log.unit.test.ts'],
  ['a line is searched however long it is', 'workers/shared/src/log.ts', /\{1,80\}\\\.\(\?:ts\|js\|mjs\)([\s\S]*?)from \+ 300/, (_, between) => `+\\.(?:ts|js|mjs)${between}stack.length`, 'workers/shared/test/log.unit.test.ts'],
  ['the phone app makes requests past the rules of its page', 'apps/android/app/src/main/assets/capacitor.config.json', '"CapacitorHttp": { "disabled": true }', '"CapacitorHttp": {}', 'apps/android/test/guard.test.ts'],
  ['a page says what a sentence costs us', 'docs/testing.md', '# Where a test runs', '# Where a test runs\n\nA sentence costs $77.', 'tools/safe/test/sums.test.ts'],
  ['a raised number is not noticed', 'tools/safe/back.ts', 'now[i]! > online[i]!', 'false', 'tools/safe/test/back.test.ts'],
  ['a preview that nobody could count is none', 'workers/usage.ts', '!answer.success || !Array.isArray(answer.result)', '!Array.isArray(answer.result)', 'workers/shared/test/usage.unit.test.ts'],
];
const say = (s) => process.stdout.write(`${s}\n`), run = (test) => spawnSync('node', ['--test', test], { cwd: root, encoding: 'utf8' });
for (const test of new Set(BREAKS.map((b) => b[4]))) if (run(test).status) { say(`${test} fails before anything is broken.`); process.exit(1); }
let missed = 0;
for (const [what, file, from, to, test] of BREAKS) {
  const at = path.join(root, file), whole = readFileSync(at, 'utf8'), broken = whole.replace(from, typeof to === 'string' ? () => to : to);
  if (broken === whole) { missed++; say(`STALE    ${what}: ${file} no longer holds what it breaks`); continue; }
  let r; try { writeFileSync(at, broken); r = run(test); } finally { writeFileSync(at, whole); }
  if (!r.status) missed++;
  say(`${r.status ? 'noticed ' : 'MISSED  '} ${what}`);
}
process.exit(missed ? 1 : 0);
