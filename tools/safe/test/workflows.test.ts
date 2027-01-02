import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { KINDS } from '../../team/six.ts';
import { JOBS } from '../green.ts';
import { faults } from '../workflows.ts';

const root = path.resolve(import.meta.dirname, '../../../.github');
const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => /\.ya?ml$/.test(f));
const read = (name: string) => readFileSync(path.join(root, 'workflows', name), 'utf8');

test('every workflow keeps the rules', () => {
  assert.ok(files.length > 8);
  assert.deepEqual(files.flatMap((f) => faults(path.basename(f), readFileSync(path.join(root, f), 'utf8'))), []);
});

test('the hourly tidying leaves every branch that is kept, also when all of it is in main', () => { const spared = /case "\$name" in ([^)]*)\) continue/.exec(read('tidy.yml'))?.[1].split('|') ?? []; for (const b of ['kept/*', 'main']) assert.ok(spared.includes(b), b); });
test('a folder is no branch', () => assert.deepEqual(faults('check.yml', read('check.yml').replace('npm run types', 'npm run types && ls build/outputs apps/build/x ./build/y')), []));

const CHECKOUT = /uses: actions\/checkout@\S+ # \S+/;
/** What is done to which file, and the words of the fault that must be found. */
const SPOILED: [string, string, string | RegExp, string, RegExp][] = [
  ['an action by its version', 'check.yml', CHECKOUT, 'uses: actions/checkout@v5', /not named by its full commit/],
  ['an action by a branch', 'check.yml', CHECKOUT, 'uses: actions/checkout@main', /not named by its full commit/],
  ['an action by half a commit', 'check.yml', CHECKOUT, 'uses: actions/checkout@fbc6f39', /not named by its full commit/],
  ['an image by its name', 'check.yml', CHECKOUT, 'uses: docker://node:24', /not named by its full commit/],
  ['a run on main that the next push cuts off', 'codeql.yml', /cancel-in-progress: "[^"]+"/, 'cancel-in-progress: true', /cut off on main/],
  ['a branch that will be gone', 'web.yml', "github.ref != 'refs/heads/main'", "github.ref_name == 'build/first'", /names the branch build\/first/],
  ['a branch that will be gone, in a push', 'codeql.yml', 'branches: [main]', 'branches: [main, step9]', /names the branch step9/],
  ['a branch that will be gone, in a command', 'check.yml', 'npm run types', 'npm run types && git merge-base origin/next HEAD', /names the branch next/],
  ['a branch that will be gone, in a choice', 'check.yml', 'npm run types', 'case "$B" in build/first|build/ui) npm run types ;; esac', /names the branch build\/ui/],
  ['a commit without a version', 'check.yml', / # v[\d.]+/, '', /does not say its version/],
  ['install scripts', 'deploy.yml', 'npm ci --ignore-scripts', 'npm ci', /is not "npm ci --ignore-scripts"/],
  ['a package outside the lock', 'deploy.yml', 'npm ci --ignore-scripts', 'npm ci --ignore-scripts && npm install --no-save left-pad', /npm install/],
  ['a program fetched by name', 'check.yml', 'npm run types', 'npx --yes left-pad', /npx --yes/],
  ['no rights named', 'check.yml', 'permissions: { contents: read }\n', '', /does not begin with permissions/],
  ['all rights', 'check.yml', '{ contents: read }', 'write-all', /does not begin with permissions/],
  ['more rights in a job', 'check.yml', '    timeout-minutes: 15', '    permissions: { contents: write }', /asks for more rights/],
  ['a scan that may write code', 'codeql.yml', 'security-events: write', 'security-events: write, contents: write', /asks for more rights/],
  ['the token stays', 'check.yml', /\n +with: \{ persist-credentials: false \}/, '', /leaves the token/],
  ['a pull request from outside with our rights', 'check.yml', '  pull_request:', '  pull_request_target:', /somebody else's code/],
  ['words from outside in a command', 'check.yml', 'npm run types', 'echo "${{ github.event.head_commit.message }}"', /text from outside/],
  ['a new secret', 'check.yml', 'npm run types', "npm run types\n        env: { KEY: '${{ secrets.OWNER_KEY }}' }", /not on the list/],
  ['a secret of another job', 'deploy.yml', 'secrets.CLOUDFLARE_API_TOKEN', 'secrets.ANDROID_KEYSTORE', /not on the list/],
  ['the look at the live site holds the key of the owner again', 'deploy.yml', "env: { ADDRESS: '${{ matrix.address }}' }", "env: { ADDRESS: '${{ matrix.address }}', OWNER_KEY: '${{ secrets.OWNER_KEY }}' }", /not on the list/],
  ['a version goes online and nobody is asked', 'deploy.yml', '    environment: production\n', '', /outside the environment production/],
  ['a secret for a whole job', 'usage.yml', '    timeout-minutes: 5', "    timeout-minutes: 5\n    env: { T: '${{ secrets.CLOUDFLARE_READ_TOKEN }}' }", /to the whole job/],
  ['a secret for every job', 'usage.yml', 'jobs:', "env: { T: '${{ secrets.CLOUDFLARE_READ_TOKEN }}' }\njobs:", /above the jobs/],
  ['a secret in a command', 'usage.yml', 'node workers/usage.ts', "echo ${{ secrets.CLOUDFLARE_READ_TOKEN }}", /inside a command/],
  ['all secrets at once', 'usage.yml', '${{ secrets.CLOUDFLARE_READ_TOKEN }}', '${{ toJSON(secrets) }}', /without naming them/],
  ['the tests beside a secret', 'usage.yml', '      - run: node workers', '      - run: npm run check\n      - run: node workers', /builds or tests beside a secret/],
  ['a secret of the whole repository', 'usage.yml', '    environment: reading\n', '', /outside the environment reading/],
  ['a secret from another environment', 'look.yml', 'environment: reading', 'environment: production', /outside the environment reading/],
  ['a cache beside a secret', 'usage.yml', '{ node-version: 24 }', '{ node-version: 24, cache: npm }', /cache/],
  ['a cache beside a secret, through an action of ours', 'usage.yml', '      - run: node workers', '      - uses: ./.github/actions/packages\n      - run: node workers', /cache/],
  ['a cache filled by a branch', 'check.yml', '      - run: npm run types', '      - uses: actions/cache/save@0057852bfaa89a56745cba8c7296529d2fc39830 # v4.3.0\n        with: { path: ~/.npm, key: npm-1 }\n      - run: npm run types', /only caches\.yml may do/],
  ['a cache filled at the end by itself', 'android.yml', 'key: android-test-key-1', 'key: npm-1', /only caches\.yml may do/],
  ['a cache filled by a setup action', 'deploy.yml', '{ node-version: 24 }', '{ node-version: 24, cache: npm }', /lets a setup action fill a cache/],
  ['caches filled from any branch', 'caches.yml', "    if: github.ref == 'refs/heads/main'\n", '', /another branch than main/],
  ['an app that is signed and nobody is asked', 'android.yml', '    environment: signing\n', '', /release: does not wait for the approval of signing/],
  ['an app that is offered and nobody is asked', 'android.yml', '    environment: production\n', '', /offer: does not wait for the approval of production/],
  ['nobody looks whether somebody said yes before signing', 'android.yml', 'run: apps/android/offer.sh asked signing', "run: 'true'", /does not wait for the approval of signing/],
  ['nobody looks whether somebody said yes before the offer', 'android.yml', 'run: apps/android/offer.sh asked production', "run: 'true'", /does not wait for the approval of production/],
  ['the look for the yes is switched off', 'android.yml', '        run: apps/android/offer.sh asked production', '        if: false\n        run: apps/android/offer.sh asked production', /does not wait for the approval of production/],
  ['the look for the yes may fail', 'android.yml', '    environment: signing\n', '    environment: signing\n    continue-on-error: true\n', /does not wait for the approval of signing/],
  ['an offer and a Deploy at once', 'deploy.yml', 'run: apps/android/offer.sh alone', "run: 'true'", /does not look whether another run does/],
  ['two offers at once', 'android.yml', /run: apps\/android\/offer\.sh alone/, "run: 'true'", /offer: puts something online and does not look whether another run does/],
  ['the look at the others is switched off', 'android.yml', '        run: apps/android/offer.sh alone', '        if: false\n        run: apps/android/offer.sh alone', /offer: puts something online and does not look/],
  ['the offer is called otherwise, and the look does not see it', 'android.yml', 'name: Offer it to people (second click)', 'name: Offer it', /offer: puts something online and does not look/],
  ['Deploy is called otherwise, and the look does not see it', 'deploy.yml', '  deploy:\n', '  deploy:\n    name: Put it online\n', /deploy: puts something online and does not look/],
  ['an app is taken away and main still names it', 'android.yml', "|| needs.unsay.result == 'success'", "|| needs.unsay.result != 'success'", /does not wait for what has to be green/],
  ['an app is offered although its page was not right', 'android.yml', "needs.page.result == 'success'", "needs.page.result != 'failure'", /does not wait for what has to be green/],
  ['an app is written down that is not online', 'android.yml', "needs.offer.result == 'success'", "needs.offer.result != 'failure'", /does not wait for what has to be green/],
  ['the whole page is built beside the token', 'android.yml', 'npm ci --ignore-scripts && git worktree add', 'npm ci --ignore-scripts && npm run build && git worktree add', /builds or tests beside a secret/],
  ['a version that nobody has checked goes online', 'deploy.yml', " || needs.check.result == 'success')", " || needs.check.result != 'failure')", /does not wait for what has to be green/],
  ['a version goes online whatever the check says', 'deploy.yml', /\n {4}if: \$\{\{ !cancelled\(\) && github\.ref == 'refs\/heads\/main' && needs\.build[^\n]*/, '', /does not wait for what has to be green/],
  ['another branch goes online', 'deploy.yml', "github.ref == 'refs/heads/main' && needs.build", 'needs.build', /does not wait for what has to be green/],
  ['the live site is walked through although nothing went online', 'deploy.yml', "needs.deploy.result == 'success'", "needs.deploy.result != 'failure'", /does not wait for what has to be green/],
  ['an app is signed while its tests are red', 'android.yml', " && needs.tests.result == 'success'", '', /does not wait for what has to be green/],
  ['an app is signed that nobody has checked', 'android.yml', " || needs.check.result == 'success')", " || needs.check.result != 'failure')", /does not wait for what has to be green/],
  ['a program of ours beside the right to publish', 'android.yml', 'apps/android/offer.sh keep', 'node apps/android/build.ts && apps/android/offer.sh keep', /more than git/],
  ['a build beside the right to write', 'shots.yml', '      - name: Keep the new', '      - run: node tools/shots/render.mjs\n      - name: Keep the new', /more than git/],
];
for (const [what, file, from, to, found] of SPOILED) test(`it is found: ${what}`, () => {
  const spoiled = read(file).replace(from, () => to);
  assert.notEqual(spoiled, read(file), 'there is nothing left to spoil');
  assert.match(faults(file, spoiled).join('\n'), found);
});

test('each of the six kinds starts when it is asked for, for a commit that the lead names, and never at a push', () => { for (const f of KINDS) { const on = read(f).split(/^on:$/m)[1].split(/^\w/m)[0]; assert.match(on, /^ {2}workflow_dispatch:/m, f); assert.doesNotMatch(on, /^ {2}push:/m, f); } });
test('every run on main first looks whether its commit was tested already, and each says which file it is', () => {
  // The check starts at no push at all any more, and Deploy asks for its result in a stricter way (green.ts).
  for (const f of KINDS.filter((k) => k !== 'check.yml')) { const y = read(f); assert.match(y, new RegExp(`uses: \\./\\.github/workflows/seen\\.yml\\n    with: \\{ file: ${f.replace('.', '\\.')} \\}`), f);
    const jobs = y.split(/^jobs:$/m)[1].split(/^(?= {2}[\w-]+:)/m).slice(1).filter((j) => !j.startsWith('  seen:')); assert.ok(jobs.length > 0);
    // A job that waits for nothing has to ask, or it would run all the same.
    for (const j of jobs) if (!/^ {4}needs: /m.test(j)) assert.match(j, /^ {4}if: \$\{\{ inputs\.others \}\}$/m, `${f}: ${j.slice(0, 40)}`); else { assert.match(j, /^ {4}if: \$\{\{ !cancelled\(\) && needs\./m, `${f}: ${j.slice(0, 40)} is passed over in silence when "seen" is`); assert.match(j, /^ {4}needs: \[?seen/m.test(j) ? /needs\.seen\.outputs\.green != 'yes'/ : /needs\.\w+\.(result == 'success'|outputs\.\w+ [!=]= 'yes')/, `${f}: ${j.slice(0, 40)}`); } }
});
test("Safari's engine, Firefox and the Mac run only when somebody asks", () => {
  for (const f of KINDS) for (const job of read(f).split(/^jobs:$/m)[1].split(/^(?= {2}[\w-]+:)/m)) for (const l of job.split('\n').map((x) => x.replace(/(^|\s)#.*$/, ''))) {
    // What stands behind the switch is taken away. What is left runs always.
    const always = l.replace(/inputs\.(?:safari|others) && '[^']*'/g, '').replace(/\$\{SAFARI:\+[^}]*\}/g, ''); if (!/^ {4}if: \$\{\{ inputs\.others \}\}$/m.test(job)) assert.doesNotMatch(always, /webkit|firefox|runs-on: macos/i, `${f}: ${l.trim()}`);
  }
  assert.match(read('web.yml'), /safari: \{[^\n]*default: false/); assert.match(read('engine.yml'), /others: \{[^\n]*default: false/);
});
test('the jobs of the check that Deploy asks for by name are all that there are', () => {
  const jobs = read('check.yml').split(/^jobs:$/m)[1].split(/^(?= {2}[\w-]+:$)/m).slice(1).flatMap((j) => { const name = /[\w-]+/.exec(j)![0], shares = /matrix: \{ share: \[([^\]]*)\] \}/.exec(j)?.[1].split(',').map((s) => s.trim()); assert.equal(/matrix:/.test(j), !!shares, name); return shares ? shares.map((s) => `${name} (${s})`) : [name]; });
  assert.deepEqual(jobs.sort(), [...JOBS].sort());
  for (const [job, from] of [['tests', 1], ['guards', 0]] as const) { const s = JOBS.filter((j) => j.startsWith(`${job} (`)).map((j) => /\((\d+)\/(\d+)\)/.exec(j)!.slice(1).map(Number)); assert.deepEqual(s, s.map((_, i) => [i + from, s.length]), `${job}: a share is missing`); }
  assert.doesNotMatch(read('deploy.yml'), /continue-on-error/); assert.doesNotMatch(read('check.yml'), /continue-on-error/);
});
