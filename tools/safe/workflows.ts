// The rules for everything that runs in GitHub Actions. A workflow that breaks one fails `npm run check`.

/** The jobs that may hold a secret, and which. A new line here is a decision, so say in the commit why the job needs it. */
export const SECRETS: Record<string, string[]> = {
  'deploy.yml/deploy': ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'],
  // It puts the page that is online there once more, with the phone app in it or without it.
  'android.yml/offer': ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'],
  'look.yml/look': ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_READ_TOKEN'],
  'usage.yml/usage': ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_READ_TOKEN'],
  'android.yml/release': ['ANDROID_KEYSTORE', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS'],
  'paid.yml/ask': ['ANTHROPIC_API_KEY', 'DEEPSEEK_API_KEY', 'GEMINI_API_KEY'],
};
/** The GitHub environment that holds the secrets of each job, and says from which branch they may be taken. What stands in the workflow itself says nothing: a branch can change it. */
export const PLACES: Record<string, string> = { 'look.yml/look': 'reading', 'usage.yml/usage': 'reading', 'deploy.yml/deploy': 'production', 'android.yml/offer': 'production', 'android.yml/release': 'signing', 'paid.yml/ask': 'paid-tests' };
/** The jobs that ask for more than to read the code, and for what. `seen` reads which runs were green and nothing else. `keep`, `tidy` and `bring` run nothing but git and gh, `scan` hands in what a scan found. */
export const RIGHTS: Record<string, string> = { 'seen.yml/look': '{ actions: read }', ...Object.fromEntries(['check', 'web', 'engine', 'android', 'sync', 'evals'].map((f) => [`${f}.yml/seen`, '{ contents: read, actions: read }'])), 'shots.yml/keep': '{ contents: write }', 'bring.yml/bring': '{ contents: write, actions: read }', ...Object.fromEntries(['release', 'page', 'offer'].map((j) => [`android.yml/${j}`, '{ contents: read, actions: read }'])), 'android.yml/keep': '{ contents: write, actions: read }', 'android.yml/unsay': '{ contents: write, actions: read }', 'tidy.yml/tidy': '{ contents: write }', 'codeql.yml/scan': '{ contents: read, security-events: write }' };
/** Jobs that wait for a yes look themselves whether somebody gave it: an environment that asks nobody lets every run through without a word. */
export const ASKED: Record<string, string> = { 'android.yml/release': 'signing', 'android.yml/offer': 'production' };
/** What has to be green before a job with a secret, word for word. GitHub passes over a job whose forerunner was passed over, so these say it themselves, and then nothing else holds them back. */
export const AFTER: Record<string, string> = {
  'deploy.yml/deploy': "!cancelled() && github.ref == 'refs/heads/main' && needs.build.result == 'success' && (needs.green.result == 'success' && needs.green.outputs.green == 'yes' || needs.check.result == 'success')",
  'deploy.yml/live': "!cancelled() && needs.deploy.result == 'success' && inputs.what == 'go'",
  'android.yml/release': "!cancelled() && needs.build.result == 'success' && needs.tests.result == 'success' && (needs.green.result == 'success' && needs.green.outputs.green == 'yes' || needs.check.result == 'success') && github.ref == 'refs/heads/main' && inputs.release",
  'android.yml/page': "!cancelled() && needs.release.result == 'success' && github.ref == 'refs/heads/main' || !cancelled() && inputs.release && inputs.app && (inputs.app != 'none' || needs.unsay.result == 'success') && github.ref == 'refs/heads/main'",
  'android.yml/offer': "!cancelled() && needs.page.result == 'success' && github.ref == 'refs/heads/main'",
  'android.yml/keep': "!cancelled() && needs.offer.result == 'success' && inputs.app != 'none' && github.ref == 'refs/heads/main'",
  'android.yml/unsay': "!cancelled() && needs.seen.outputs.green != 'yes' && inputs.release && inputs.app == 'none' && github.ref == 'refs/heads/main'",
};
/** What `npx` may start: programs that package-lock.json holds, so that nothing is fetched by name. */
const PROGRAMS = ['playwright', 'vite', 'wrangler'];
/** Beside a secret no build and no test runs: they bring in many packages, and each could read what the job holds. */
const BUSY = /\bnpm (run|test|exec)\b|\bnpx (vite|playwright)\b|gradlew|--test\b/;

/** Branches that hold no code and stay: each belongs to one standing role. */
const NOTEBOOKS = ['architect', 'security', 'unblock'];

interface Job { name: string; text: string }
const code = (yaml: string) => yaml.split('\n').map((l) => l.replace(/(^|\s)#.*$/, '')).join('\n');

/** Each job, and what stands before the first one. */
function parts(yaml: string): { head: string; jobs: Job[] } {
  const [head, body = ''] = yaml.split(/^jobs:[ \t]*$/m);
  const jobs = body.split(/^(?= {2}[\w-]+:[ \t]*$)/m).slice(1).map((text) => ({ name: /[\w-]+/.exec(text)![0], text }));
  return { head, jobs };
}
/** The text of every `run`, on one line or on many. */
function runs(yaml: string): string[] {
  const lines = yaml.split('\n'), out: string[] = [];
  lines.forEach((l, i) => {
    const m = /^(\s*(?:- )?)run:\s*(.*)$/.exec(l); if (!m) return;
    if (!/^[|>]/.test(m[2])) { out.push(m[2]); return; }
    let to = i + 1; while (to < lines.length && (!lines[to].trim() || /^\s*/.exec(lines[to])![0].length > m[1].length)) to++;
    out.push(lines.slice(i + 1, to).join('\n'));
  });
  return out;
}

/** The jobs that put a page online, as `offer.sh alone` looks for them: the line with the job's name, where it has one, and the `if` that its look may have. */
const PUTS: Record<string, [string, string]> = { 'deploy.yml/deploy': ['', "        if: inputs.what == 'go'\n"], 'android.yml/offer': ['    name: Offer it to people (second click)', ''] };
const ENV = "        env: { GH_TOKEN: '${{ github.token }}', REPO: '${{ github.repository }}' }\n";

/** What is wrong with one file, in words. Empty when all is well. `name` is the file's name without its folder. */
export function faults(name: string, yaml: string): string[] {
  const bad: string[] = [], text = code(yaml), action = !/^jobs:/m.test(text), { head, jobs } = parts(text);
  const say = (what: string, where = '') => bad.push(`${name}${where && `/${where}`}: ${what}`);

  for (const [, what, note] of yaml.matchAll(/^[^#\n]*\buses:\s*(\S+)([^\n]*)$/gm)) {
    if (what.startsWith('./')) continue;
    if (!/^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/.test(what)) say(`${what} is not named by its full commit`);
    else if (!/^ # v\d+\.\d+\.\d+$/.test(note)) say(`${what} does not say its version`);
  }
  for (const r of runs(text)) {
    for (const [cmd] of r.matchAll(/\bnpm (ci|i|install|add)\b[^\n;&|]*/g)) if (!/^npm ci( .*)? --ignore-scripts( |$)/.test(cmd) && cmd.trim() !== 'npm ci --ignore-scripts') say(`"${cmd.trim()}" is not "npm ci --ignore-scripts"`);
    for (const [, program] of r.matchAll(/\bnpx\s+(\S+)/g)) if (!PROGRAMS.includes(program)) say(`npx ${program} may fetch a program that package-lock.json does not hold`);
    if (/\bnpm exec\b|\b(pnpm|yarn|bunx?) /.test(r)) say('packages come only through npm ci');
    if (/\$\{\{[^}]*\b(github\.event|github\.head_ref|github\.ref_name|inputs)\b/.test(r) && !action) say('text from outside stands inside a command. Hand it over in env');
  }
  // Every team pushes to main. A run there that the next push cuts off never ends, and nobody learns whether main is sound.
  if (/^\s+push:/m.test(head) && /^concurrency:.*cancel-in-progress: *['"]?true\b/m.test(head)) say("is cut off on main by the next push. Say cancel-in-progress: \"${{ github.ref != 'refs/heads/main' }}\"");
  // A branch comes and goes, and a rule that names it goes on without a word: a run on `main` was cut off by every push, because the rule that spares a run named two branches that were gone.
  // `six/` is no branch but how tools/team/six names the one it makes for a commit.
  const named = [...text.matchAll(/\bref_name\s*[!=]=\s*'([^']+)'|(?<![\w/])(?:refs\/(?:heads|remotes\/origin)|origin)\/([\w./*-]+)|(?<=[\s|'"[,])((?:build|trial)\/[\w-]+)(?=[|)'",\]])/g)].map((m) => m[1] ?? m[2] ?? m[3]).concat([...text.matchAll(/\bbranches:\s*\[([^\]]*)\]/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, ''))));
  for (const b of new Set(named)) if (b && b !== 'main' && b !== 'six/' && !b.includes('*') && !NOTEBOOKS.includes(b)) say(`names the branch ${b}. Only main and the notebooks stay`);
  // What stands in a cache of main is read by every branch, so one workflow fills it, on main, and everybody else only reads. The one exception is the key that test builds are signed with.
  if (name !== 'caches.yml') for (const step of text.split(/^(?=\s+- )/m)) if (/uses: actions\/cache(\/save)?@/.test(step) && !/key: android-test-key-1\b/.test(step)) say('fills a cache, which only caches.yml may do');
  if (/^[^\n]*(^|[\s{,])cache:/m.test(text)) say('lets a setup action fill a cache, which only caches.yml may do');
  if (action) return bad;

  if (/\b(pull_request_target|workflow_run|issue_comment)\b/.test(head)) say('starts with our rights for somebody else\'s code or words');
  if (!/^permissions:\s*\{ contents: read \}\s*$/m.test(head)) say('does not begin with permissions: { contents: read }');
  if (/\bsecrets\b/.test(head)) say('a secret stands above the jobs, where every step gets it');
  if (name === 'caches.yml') for (const { name: job, text: t } of jobs) if (!/^ {4}if: github\.ref == 'refs\/heads\/main'$/m.test(t)) say('may fill a cache from another branch than main', job);
  for (const { name: job, text: t } of jobs) {
    const key = `${name}/${job}`, asks = [...t.matchAll(/^\s+permissions:\s*(.*?)\s*$/gm)].map((m) => m[1]), writes = RIGHTS[key]?.includes('contents: write');
    if (AFTER[key] && /^ {4}if: \$\{\{ (.*) \}\}$/m.exec(t)?.[1] !== AFTER[key]) say('does not wait for what has to be green before it', job);
// Word for word, so that no `if` and no `continue-on-error` lets it pass.
    if (ASKED[key]) { const at = t.indexOf(`\n      - name: Somebody had to say yes\n        run: apps/android/offer.sh asked ${ASKED[key]}\n${ENV}      - `); if (/^ {4}environment: (\S+)$/m.exec(t)?.[1] !== ASKED[key] || at < 0 || at > t.search(/\bsecrets\./) || /continue-on-error/.test(t)) say(`does not wait for the approval of ${ASKED[key]}`, job); }
    // Whatever puts a page online looks whether somebody else does, as the very last thing before it. Another name, and the other one would not see it.
    if (/\bsecrets\.CLOUDFLARE_API_TOKEN\b/.test(t)) { const [called, when] = PUTS[key] ?? ['?', '']; if ((/^ {4}name: .*$/m.exec(t)?.[0] ?? '') !== called || /continue-on-error/.test(t) || !t.replace(/^\s*\n/gm, '').split(`      - name: Nobody else is putting something online\n${when}        run: apps/android/offer.sh alone\n${ENV}`)[1]?.split(/^ {6}- /m)[1]?.includes('node workers/online.ts')) say('puts something online and does not look whether another run does', job); }
    if (asks.some((a) => a !== RIGHTS[key])) say('asks for more rights', job);
    if (writes && runs(t).some((r) => /\b(npm|npx|node)\b/.test(r))) say('may write, and runs more than git', job);
    if (!writes) for (const part of t.split(/^(?=\s+- )/m)) if (/uses: actions\/checkout@/.test(part) && !/persist-credentials: false/.test(part)) say('leaves the token of the run on the disk', job);
    if (/\bsecrets\b(?!\.\w)|\bsecrets: inherit\b/.test(t)) say('takes secrets without naming them', job);
    const held = [...new Set([...t.matchAll(/\bsecrets\.(\w+)/g)].map((m) => m[1]))], may = SECRETS[key] ?? [];
    for (const s of held) if (!may.includes(s)) say(`${s} is not on the list for this job`, job);
    if (!held.length) continue;
    if (!PLACES[key] || /^ {4}environment: (\S+)$/m.exec(t)?.[1] !== PLACES[key]) say(`takes a secret from outside the environment ${PLACES[key] ?? 'that PLACES names'}`, job);
    if (/^ {4}env:.*\bsecrets\b|^ {4}env:\s*$(\n {6,}.*)*\bsecrets\b/m.test(t)) say('a secret is given to the whole job, and not to the step that needs it', job);
    if (runs(t).some((r) => BUSY.test(r))) say('builds or tests beside a secret', job);
    if (runs(t).some((r) => /\$\{\{[^}]*\bsecrets\b/.test(r))) say('a secret stands inside a command. Hand it over in env', job);
    if (/uses: (actions\/cache|\.\/\.github\/actions\/(packages|gradle|browsers)|\S+@\S+)/.test(t.replace(/uses: actions\/(checkout|setup-node|download-artifact|upload-artifact)@\S+/g, '')) || /\bcache:/.test(t)) say('uses a cache or a foreign action beside a secret', job);
  }
  return bad;
}
