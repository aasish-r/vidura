// Tests of the tests: takes one protection away at a time and expects its test to fail. `node tools/safe/breaks.mjs`
// It breaks copies, several side by side, and changes no file here. Words of a fault's name run only those: `node tools/safe/breaks.mjs 'the switch'`.
import { execFile, execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { pick } from './changed.ts';
import { noticed } from './noticed.ts';

const root = path.resolve(import.meta.dirname, '../..');
/** What is broken, in which file, what is replaced by what, the test file that must notice, and where that file takes long a part of the test's name. */
const BREAKS = [
  ['a share of the orders that failed is passed over', 'tools/safe/lives.ts', 'return all.every(Boolean) ? 0 : 1;', 'return all.some(Boolean) ? 0 : 1;', 'tools/safe/test/lives.test.ts', 'each share is played once'],
  ['a line of code behind two slashes is not seen', 'tools/safe/slashes.ts', "if (/[;}]$/.test(tail) &&", 'if (false &&', 'tools/safe/test/slashes.test.ts', 'code behind a remark'],
  ['an entry of a list behind two slashes is not seen', 'tools/safe/slashes.ts', 'if (/^[[{(].*,$/.test(tail) &&', 'if (false &&', 'tools/safe/test/slashes.test.ts', 'code behind a remark'],
  ['a test goes by the clock on the wall and nobody says so', 'tools/safe/clocks.ts', 'CLOCK.test(text', 'false && CLOCK.test(text', 'tools/safe/test/clocks.test.ts', 'a clock without a reason'],
  ['a clock with its reason above it is refused all the same', 'tools/safe/clocks.ts', " && !REASON.test(all[i - 1] ?? '')", '', 'tools/safe/test/clocks.test.ts', 'a clock with a reason'],
  ['a short piece is measured by one step of the clock', 'tools/safe/own-time.ts', 'while (used < long)', 'while (!n)', 'tools/safe/test/clocks.test.ts', 'shorter than a step'],
  ['the time of the slow first calls is counted in', 'tools/safe/own-time.ts', 'Math.min(best, used / n)', 'used / n + (best === Infinity ? 0 : best)', 'tools/safe/test/clocks.test.ts', 'quickest round'],
  ['a life that failed is counted as a good one', 'tools/safe/lives.ts', "return n('fail') || (code && n('tests')) ? 'failed' :", 'return', 'tools/safe/test/lives.test.ts', 'no good lives'],
  ['dice that were never thrown make a green run', 'tools/safe/lives.ts', 'return bad || !n.size ? 1 : 0;', 'return 0;', 'tools/safe/test/lives.test.ts', 'makes the run red'],
  ['a join goes in with planted faults nobody has played', 'tools/team/push.ts', 'if (open.length) stop(4,', 'if (open.length > 99) stop(4,', 'tools/team/test/faults.test.ts', 'what touches the app is refused'],
  ['green for another commit is green for this one', 'tools/team/faults.ts', '&& l.commit === commit && older(', '&& older(', 'tools/team/test/faults.test.ts', 'what touches the app is refused'],
  ['a red list is written down as green', 'tools/team/faults.ts', 'list: list.name, green: ok,', 'list: list.name, green: true,', 'tools/team/test/faults.test.ts', 'an unnoticed fault keeps the join out'],
  ['main is pushed over by somebody who has not taken it in', 'tools/team/push.ts', "if (!run('git', 'merge-base', '--is-ancestor', 'FETCH_HEAD', 'HEAD').ok)", 'if (false)', 'tools/team/test/push.test.ts', 'never over what somebody else pushed'],
  ['the careful ones alone are written down as all', 'tools/team/faults.ts', '!(all && l.careful) && ', '', 'tools/team/test/faults.test.ts', 'the careful ones alone are not all'],
  ['the faults about medicines hold no push', 'tools/safe/changed.ts', 'strict dose doses', 'strict', 'tools/team/test/faults.test.ts', 'danger, medicines, keys'],
  ['a line that was changed does not bring its planted fault', 'tools/safe/changed.ts', 'f.parts.some(([a, b]) => from <= b && to >= a)', 'false', 'tools/safe/test/close.test.ts', 'when its line was changed'],
  ['a planted fault whose line is gone counts as far away', 'tools/safe/changed.ts', 'if (at < 0) return true;', 'if (at < 0) return false;', 'tools/safe/test/close.test.ts', 'what cannot be told'],
  ['green a few commits ago counts, whatever has come since', 'tools/team/faults.ts', 'before(list)?.n === 0', '!!before(list)', 'tools/team/test/faults.test.ts', 'what touches the app is refused'],
  ['a red run is gone on from', 'tools/team/faults.ts', 'lines.filter((l) => l.green && l.list', 'lines.filter((l) => l.list', 'tools/team/test/faults.test.ts', 'a red run is nothing to go on from'],
  ['what came since a green run is counted and not played', 'tools/team/faults.ts', "'--since', since ?? base,", "'--since', base,", 'tools/team/test/faults.test.ts', 'only what has come near since is played'],
  ['every planted fault holds a push again', 'tools/team/faults.ts', "...(all ? [] : ['--careful']), '--count')", "'--count')", 'tools/team/test/faults.test.ts', 'about something else holds no push'],
  ['a branch that is never to be deleted is tidied away', '.github/workflows/tidy.yml', 'in kept/*|main|', 'in main|', 'tools/safe/test/workflows.test.ts'],
  ['the whole of Android runs at every join again', '.github/workflows/android.yml', '\non:\n', '\non:\n  push: { branches: [main] }\n', 'tools/safe/test/workflows.test.ts'],
  ["Safari's engine runs though nobody asked", '.github/workflows/engine.yml', String.raw`|| '[\"chromium\"]')`, String.raw`|| '[\"chromium\",\"webkit\"]')`, 'tools/safe/test/workflows.test.ts', 'only when somebody asks'],
  ['a join goes in with a red lint', 'tools/team/join', 'wait $lint || red=1', 'wait $lint', 'tools/team/test/faults.test.ts', 'one command takes main in'],
  ['tests that are named to a join are passed over without a word', 'tools/team/join', '[ $# = 0 ] ||', 'true ||', 'tools/team/test/faults.test.ts', 'one command takes main in'],
  ['a test that ran out of time has noticed its fault', 'tools/safe/noticed.ts', "all.find((l) => l.startsWith('AssertionError') || !FELL.test(l))", 'all[0]', 'tools/safe/test/noticed.test.ts', 'are no notice'],
  ['what a server says is taken for the reason of a red test', 'tools/safe/noticed.ts', 'text.slice(Math.max(0, from))', 'text', 'tools/safe/test/noticed.test.ts', 'says to the console'],
  ['a list that ended early counts as played', 'tools/team/faults.ts', 'code === 0 && played >= n', 'code === 0', 'tools/team/test/faults.test.ts', 'a list that ends early'],
  ['a list that cannot count has no faults', 'tools/team/faults.ts', "throw new Error(`${list.script} does not say", "return { list, n: 0 }; if (!list) throw new Error(`${list.script} does not say", 'tools/team/test/faults.test.ts', 'one that cannot count stops the push'],
  ['a check of another branch lets a version go online', 'tools/safe/green.ts', " && (r.head_branch === 'main' || r.head_branch === `six/${sha.slice(0, 10)}`)", '', 'tools/safe/test/green.test.ts', 'it does not count'],
  ['a check of another commit lets a version go online', 'tools/safe/green.ts', 'r.head_sha === sha && ', '', 'tools/safe/test/green.test.ts', 'it does not count'],
  ["a stranger's pull request lets a version go online", 'tools/safe/green.ts', " && r.event === 'workflow_dispatch'", '', 'tools/safe/test/green.test.ts', 'it does not count'],
  ["a check in somebody else's copy lets a version go online", 'tools/safe/green.ts', ' && r.head_repository?.full_name === repo', '', 'tools/safe/test/green.test.ts', 'it does not count'],
  ['a check of which a part was passed over lets a version go online', 'tools/safe/green.ts', 'JOBS.every((n) => jobs.some((j) => j.name === n && ', 'JOBS.some((n) => jobs.some((j) => j.name === n && ', 'tools/safe/test/green.test.ts', 'every job of the check'],
  ['a share of the check that Deploy does not ask for', '.github/workflows/check.yml', '4/5, 5/5]', '4/5, 5/5, 6/6]', 'tools/safe/test/workflows.test.ts', 'all that there are'],
  ['a job beside a secret waits for nothing any more', 'tools/safe/workflows.ts', '!== AFTER[key]) say(', '=== AFTER) say(', 'tools/safe/test/workflows.test.ts', 'it is found'],
  ['a piece that is new is dealt to nobody', 'tools/safe/deal.ts', 'for (const n of [...names]', 'for (const n of names.filter((x) => took[x])', 'tools/safe/test/deal.test.ts', 'exactly one machine'],
  ['a group of phone checks is played on no phone', 'apps/android/groups.ts', "'gone', 'two tablets'", "'two tablets'", 'apps/android/test/groups.test.ts', 'each group is played in one place'],
  ['a part of a run on GitHub counts as the whole', 'tools/team/faults.ts', " && covers(r.display_title, list.name)", '', 'tools/team/test/faults.test.ts', 'a whole green run on GitHub'],
  ['work the owner took out goes to main in the history of a branch', 'tools/safe/kept.ts', '.filter((c) => mine.has(c))', '.filter((c) => !c)', 'tools/safe/test/kept.test.ts', 'on its way to main'],
  ['a set that a branch turned red is only a line', 'tools/safe/sets.ts', 'return { stop: true,', 'return { stop: false,', 'tools/safe/test/sets.test.ts', 'turned red stops the push'],
  ['a set of the workflow is not played, and nobody says so', 'tools/safe/sets.ts', '!plain.includes(l)', '!l', 'tools/safe/test/sets.test.ts', 'those of the workflow'],
  ['a set that broke off counts as one without stale answers', 'tools/safe/stale.ts', '? undefined : 0', '? 0 : 0', 'tools/safe/test/stale.test.ts', 'broke off'],
  ['a branch makes saved answers stale, and nobody hears of it', 'tools/safe/stale.ts', 'n > 0)', 'n > 1e9)', 'tools/safe/test/stale.test.ts', 'only what this branch made stale'],
  ['a planted fault whose test has changed is not tried', 'tools/safe/changed.ts', '.some((f) => set.has(f))', '.slice(0, 1).some((f) => set.has(f))', 'tools/safe/test/changed.test.ts', 'its file or its test'],
  ['an unknown main counts as nothing changed', 'tools/safe/changed.ts', 'catch { return undefined; }', "catch { return { base: '', files: [] }; }", 'tools/safe/test/changed.test.ts', 'what a branch has changed'],
  ['the app no longer calls something that is built, and nobody hears of it', 'packages/engine/src/keys.ts', /await account\.stopPaper\([^)]*\);/g, '', 'tools/safe/test/called.test.ts', 'in the app itself'],
  ['two decisions get one number', 'tools/safe/held.ts', 'twice(files).concat(', '([] as string[]).concat(', 'tools/safe/test/held.test.ts', 'one number, one decision'],
  ['a decision overturns another and that one stays unmarked', 'tools/safe/held.ts', 'concat(unmarked(f, text, read))', 'concat([])', 'tools/safe/test/held.test.ts', 'that one has no mark'],
  ['a rule in a workflow names a branch that will be gone', '.github/workflows/web.yml', "github.ref != 'refs/heads/main'", "github.ref_name == 'build/first'", 'tools/safe/test/workflows.test.ts'],
  ['a run on main is cut off by the next push', '.github/workflows/codeql.yml', "cancel-in-progress: \"${{ github.ref != 'refs/heads/main' }}\"", 'cancel-in-progress: true', 'tools/safe/test/workflows.test.ts'],
  ['the methods of a class are not asked about', 'tools/safe/called.ts', "if (d.type === 'ClassDeclaration') methods(v, name); }", '}', 'tools/safe/test/called.test.ts', 'a method that only a test calls'],
  ['a line in the list of what nobody calls stays when it is no longer true', 'tools/safe/called.ts', 'if (!now.has(k)) out.push', 'if (!k) out.push', 'tools/safe/test/called.test.ts', 'the list'],
  ['an action goes by its version', '.github/workflows/check.yml', /@[0-9a-f]{40} # v[\d.]+/, '@v5', 'tools/safe/test/workflows.test.ts'],
  ['the build gets the signing key', '.github/workflows/android.yml', "env: { BUILD_NUMBER: '${{ github.run_number }}', KIND", "env: { KEY: '${{ secrets.ANDROID_KEYSTORE }}', KIND", 'tools/safe/test/workflows.test.ts'],
  ['the pictures are drawn with the right to write', '.github/workflows/shots.yml', 'permissions: { contents: read }', 'permissions: { contents: write }', 'tools/safe/test/workflows.test.ts'],
  ['a secret is taken from any branch', '.github/workflows/look.yml', '    environment: reading\n', '', 'tools/safe/test/workflows.test.ts'],
  ['the site names the app that is signed with the test key', 'apps/front/build.ts', 's.android.certs.includes(TEST_CERTIFICATE)', 'false', 'apps/front/test/front.test.ts', 'refuses the certificate of the test key'],
  ['another file than the app that was named goes online', 'apps/front/build.ts', "!== app.sha256)", "=== 'none')", 'apps/front/test/front.test.ts', 'the one that was named'],
  ['a site goes online without the app that it offers', 'apps/front/build.ts', 'if (whole) throw', 'if (!file) throw', 'apps/front/test/front.test.ts', 'the one that was named'],
  ['an app signed with another key counts as ours', 'apps/android/final.sh', '[ "$has" = "$want" ] || no', '[ -n "$has" ] || no', 'apps/android/test/shell.test.ts', 'the app for people: signed'],
  ['an app that is open over USB goes to people', 'apps/android/final.sh', "! grep -q '^application-debuggable'", "true || grep -q '^application-debuggable'", 'apps/android/test/shell.test.ts', 'the app for people: signed'],
  ['an app whose key Google does not know goes to people', 'apps/android/final.sh', '[ "$name $has" = "$(jq', 'true || [ "$name $has" = "$(jq', 'apps/android/test/shell.test.ts', 'the app for people: signed'],
  ['what was signed is kept without a look at it', '.github/workflows/android.yml', 'said=$(apps/android/final.sh out/app-release.apk', 'said=$(echo', 'apps/android/test/shell.test.ts', 'before it is kept'],
  ['the app is signed and nobody is asked', '.github/workflows/android.yml', '    environment: signing\n', '', 'tools/safe/test/workflows.test.ts', 'keeps the rules'],
  ['the app is offered and nobody is asked', '.github/workflows/android.yml', '    environment: production\n', '', 'tools/safe/test/workflows.test.ts', 'keeps the rules'],
  ['an environment that asks nobody is let through', 'apps/android/offer.sh', '[ "${yes:-0}" -gt 0 ] || no', 'true || no', 'apps/android/test/offer.test.ts', 'nobody was asked'],
  ['an app from a branch is offered', 'apps/android/offer.sh', '[ "$path $branch $from $event" = ', 'true || [ "$path $branch $from $event" = ', 'apps/android/test/offer.test.ts', 'Android on main has signed'],
  ['an app that was never signed is offered', 'apps/android/offer.sh', '[ "$did" -gt 0 ] || no', 'true || no', 'apps/android/test/offer.test.ts', 'Android on main has signed'],
  ['an app with a lower number is offered', 'apps/android/offer.sh', '[ $again = no ] || no', 'true || no', 'apps/android/test/offer.test.ts', 'the version that is online'],
  ['a version that is not on main is built for the offer', 'apps/android/offer.sh', ' && git merge-base --is-ancestor "$site" refs/now/main', '', 'apps/android/test/offer.test.ts', 'the version that is online'],
  ['another file than the one online is published', 'apps/android/offer.sh', 'echo "$sum  $file" | sha256sum -c - || no', 'true || no', 'apps/android/test/offer.test.ts', 'never another file'],
  ['an older app is written over a newer one', 'apps/android/offer.sh', '[ "$1" -le "$number" ] || no', 'true || no', 'apps/android/test/offer.test.ts', 'never another file'],
  ['the app that was tried is changed between the clicks, and it is offered', 'workers/online.ts', 'sum(readFileSync(apk)) !== app.sha256 :', 'false :', 'workers/shared/test/online.unit.test.ts', 'before an app is offered'],
  ['the website changes because an app is offered', 'workers/online.ts', 'if (other.length) throw', 'if (!files.length) throw', 'workers/shared/test/online.unit.test.ts', 'before an app is offered'],
  ['an app puts an older website online', 'workers/online.ts', 'if (!named || commit !== p.version) throw', 'if (!named) throw', 'workers/shared/test/online.unit.test.ts', 'before an app is offered'],
  ['an older app is offered over a newer one', 'workers/online.ts', 'if (app && on > app.number) throw', 'if (app && on < 0) throw', 'workers/shared/test/online.unit.test.ts', 'before an app is offered'],
  ['a Deploy takes the app away by accident', 'workers/online.ts', 'if (part === FRONT) await theOffer(h);', '', 'workers/shared/test/online.unit.test.ts', 'while a Deploy puts'],
  ['an offer is called good while an address gives another file', 'workers/online.ts', 'is not what it should be`;', 'is not what it should be` && undefined;', 'workers/shared/test/online.unit.test.ts', 'fails half-way'],
  ['a job that is started again days later takes the next app away', 'apps/android/offer.sh', '[ "$1" = "$was" ] || no', 'true || no', 'apps/android/test/offer.test.ts', 'days later leaves'],
  ['an app that is not online any more is written down', 'apps/android/offer.sh', '[ "$on" = "$1" ] || no', 'true || no', 'apps/android/test/offer.test.ts', 'never another file'],
  ['a main that cannot be read counts as one that says so already', 'apps/android/offer.sh', '[ "$(jq -r .package <<< "$old")" = day.vidura.app ] ||', 'true ||', 'apps/android/test/offer.test.ts', 'cannot be read at all'],
  ['two runs put a page online at once', 'apps/android/offer.sh', '[ "$at" = 0 ] || no', 'true || no', 'apps/android/test/offer.test.ts', 'two that put something'],
  ['the rules of the website change because an app is offered', 'workers/online.ts', 'other = await otherRules(h, app);', 'other: string[] = [];', 'workers/shared/test/online.unit.test.ts', 'before an app is offered'],
  ['an app that main took away stops every Deploy', 'workers/online.ts', ' && !h.named(on)) throw', ') throw', 'workers/shared/test/online.unit.test.ts', 'the vault and the relay are not touched'],
  ['an app that was taken back is offered once more', 'apps/android/offer.sh', 'and .prerelease)', 'and false)', 'apps/android/test/offer.test.ts', 'the version that is online'],
  ['a Deploy that waited for its click brings an app back', 'workers/online.ts', 'if (now !== here) throw', 'if (now < 0) throw', 'workers/shared/test/online.unit.test.ts', 'the vault and the relay are not touched'],
  ['main forgets an app when a branch has joined', 'workers/online.ts', "'--full-history', ", '', 'workers/shared/test/online.unit.test.ts', 'what main says'],
  ['an app that was taken away meanwhile is offered', 'workers/online.ts', 'if (app && now !== app.number && h.named(app.number)) throw', 'if (app && now < 0) throw', 'workers/shared/test/online.unit.test.ts', 'before an app is offered'],
  ['install scripts run', '.npmrc', 'ignore-scripts=true', 'ignore-scripts=false', 'tools/safe/test/packages.test.ts'],
  ['a package has no checksum', 'package-lock.json', /"integrity": "sha512-[^"]+"/, '"integrity": ""', 'tools/safe/test/packages.test.ts'],
  ['a package ships that nobody listed', 'apps/web/shipped.txt', /^pdfjs-dist .*\n/m, '', 'apps/web/test/shipped.test.ts'],
  ['a key that opens nothing yet is never tried again', 'apps/web/src/google-flow.ts', 'words.some((x) => x.id !== own?.id && isFresh(x)) ? [] : keys', 'keys', 'apps/web/test/first-key.test.ts'],
  ['the packages of a worker are not read', 'apps/web/vite.config.ts', 'plugins: () => [sqlite(), papers(), packages.worker(),', 'plugins: () => [', 'apps/web/test/shipped.test.ts'],
  ['every page may speak to Google', 'apps/front/build.ts', '[rule(\'/*\', HEADERS)', '[rule(\'/*\', { ...HEADERS, \'Content-Security-Policy\': AT_CALENDAR })', 'apps/front/test/front.test.ts'],
  ['at /calendar the page may ask Google for anything', 'apps/front/policy.ts', 'https://www.googleapis.com/calendar/v3/calendars/primary/events', 'https://www.googleapis.com', 'apps/front/test/front.test.ts'],
  ['the first red rule hides the others', 'tools/safe/quick.ts', 'while (next < beside.length)', 'while (next < beside.length && !red.length)', 'tools/safe/test/quick.test.ts', 'also after a red one'],
  ['a list of planted faults is left out of the quick rules', 'tools/safe/quick.ts', "'workers/count-breaks.mjs', ", '', 'tools/safe/test/quick.test.ts', 'no list of planted faults'],
  ['bank mail is no longer offered in the phone app', 'apps/front/google.json', '"app": true', '"app": false', 'apps/front/test/front.test.ts', 'offers the mail of banks to everybody'],
  ['the switch of the calendar opens the mail too', 'apps/front/build.ts', "[s.mail, '/m', AT_MAIL]", "[s.mail || s.calendar, '/m', AT_MAIL]", 'apps/front/test/front.test.ts', 'one empty setting is the switch'],
  ['the app that people install asks to be woken by Google', 'apps/android/app/build.gradle.kts', '    debugImplementation("com.google.firebase', '    implementation("com.google.firebase', 'packages/sync/test/google-off.test.ts', 'Google wakes nobody'],
  ['the page does not say that our server could see the minute of a ring', 'apps/web/privacy.html', ' So our server can see at which minute something rang, and not what.', '', 'apps/web/test/privacy.test.ts', 'a phone that looks'],
  ['a calendar can be read at Google and the page about privacy does not say so', 'apps/front/build.ts', "(id ? inside : '')", "''", 'apps/front/test/front.test.ts'],
  ['a script may stand in the page', 'apps/front/policy.ts', "script-src 'self'", "script-src 'self' 'unsafe-inline'", 'apps/front/test/front.test.ts'],
  ['the page may ask for the camera', 'apps/front/policy.ts', "['microphone=(self)'", "['camera=(self)', 'microphone=(self)'", 'apps/front/test/front.test.ts'],
  ['another app sends the page anywhere', 'apps/web/src/opened.ts', "&& ['/i', '/link', '/with'].includes(u.pathname)", '', 'apps/web/test/opened.test.ts'],
  ['a line of the message is taken for the place', 'workers/shared/src/log.ts', 'from = head.length + message.length', 'from = stack.indexOf("\\n")', 'workers/shared/test/log.unit.test.ts'],
  ['a line is searched however long it is', 'workers/shared/src/log.ts', /\{1,80\}\\\.\(\?:ts\|js\|mjs\)([\s\S]*?)from \+ 300/, (_, between) => `+\\.(?:ts|js|mjs)${between}stack.length`, 'workers/shared/test/log.unit.test.ts'],
  ['the phone app makes requests past the rules of its page', 'apps/android/app/src/main/assets/capacitor.config.json', '"CapacitorHttp": { "disabled": true }', '"CapacitorHttp": {}', 'apps/android/test/guard.test.ts'],
  ['in a test nobody looks for what a sentence costs us', 'tools/safe/sums.ts', '(ABOUT_US.test(q) ? q : "\'\'")', '"\'\'"', 'tools/safe/test/sums.test.ts', 'a word about us is found there too'],
  ['a page says what a sentence costs us', 'docs/testing.md', '# Where a test runs', '# Where a test runs\n\nA sentence costs $77.', 'tools/safe/test/sums.test.ts'],
  ['a version goes online before its new address is there', 'workers/online.ts', 'if (said !== ours) throw', 'if (said !== said) throw', 'workers/shared/test/online.unit.test.ts', 'before anything is changed'],
  ['what is added to a file on the way is not noticed', 'workers/live.ts', 'if (!here.equals(there)) throw', 'if (!there.length) throw', 'workers/shared/test/online.unit.test.ts', 'the script puts the vault'],
  ['a Worker may run without an end', 'workers/online.ts', 'if (!ms) throw', 'if (ms === 0) throw', 'workers/shared/test/online.unit.test.ts', 'before anything is changed'],
  ['the new address is not looked at afterwards', 'workers/online.ts', 'for (const at of [BASE, ...others(h).map((x) => `https://${x}`)])', 'for (const at of [BASE])', 'workers/shared/test/online.unit.test.ts', 'the page is asked for at both'],
  ['a passkey made at the older address is never asked for', 'packages/phone/src/passkeys.ts', 'tried ? all : [host]', '[host]', 'packages/phone/test/phone.test.ts', 'a passkey made at another address'],
  ['a passkey is asked for wherever the page is served from', 'packages/phone/src/here.ts', 'return ours(host, hosts) ? web :', 'return host ? web :', 'packages/phone/test/phone.test.ts', 'a passkey is asked for at our own'],
  ['the small window says that nothing was counted, and something was', 'apps/extension/src/today.ts', '!all ? ', 'all ? ', 'apps/extension/test/count.test.ts', 'the small window'],
  ['time in an empty chair counts', 'apps/extension/src/count.ts', 'o.sound ? now : o.sure, now - AWAY)', 'now)', 'apps/extension/test/count.test.ts', 'two minutes without a touch'],
  ['a computer that slept was used', 'apps/extension/src/count.ts', 'if (now < o.seen || now - o.seen > GAP) return o.seen;', 'if (now < o.seen) return o.seen;', 'apps/extension/test/count.test.ts', 'a computer that slept'],
  ['a film plays on for a locked computer', 'apps/extension/src/count.ts', '!!l.shut || (!l.there', '(!l.there', 'apps/extension/test/count.test.ts', 'a lock ends it'],
  ['two things in one moment write over each other', 'apps/extension/src/keep.ts', 'const mine = line.then(work);', 'const mine = work();', 'apps/extension/test/count.test.ts', 'in one moment'],
  ['sites are counted before anybody connects', 'apps/extension/src/keep.ts', 'if (!whose) return;\n', 'if (!whose) await clear({ who: \'\', computer: \'\' });\n', 'apps/extension/test/count.test.ts', 'before somebody connects'],
  ['the sites of one person go to another', 'apps/extension/src/keep.ts', 'if (!whose || !theirs || whose.off)', 'if (!whose || whose.off)', 'apps/extension/test/count.test.ts', 'only those records get it'],
  ['sites lie there without end', 'apps/extension/src/keep.ts', 'starts(k) <= t - DAYS * DAY', 'starts(k) <= 0', 'apps/extension/test/count.test.ts', 'after fourteen days'],
  ['more of an address is kept than the name of the site', 'apps/extension/src/site.ts', 'parts.slice(-n).join(\'.\')', 'parts.join(\'.\')', 'apps/extension/test/count.test.ts', 'the name of a site is all'],
  ['it is asked after the focus is over', 'apps/extension/src/pull.ts', 't >= f.from && t < end(f)', 't >= f.from', 'apps/extension/test/pull.test.ts', 'nothing one second after its end'],
  ['a useful site is asked about', 'apps/extension/src/pull.ts', 'return word === \'takes\' ?', 'return word ?', 'apps/extension/test/pull.test.ts', 'of nothing else'],
  ['five minutes are none', 'apps/extension/src/pull.ts', 'clock() + FIVE }', 'clock() }', 'apps/extension/test/pull.test.ts', 'five minutes are five minutes'],
  ['what is needed for this is asked about again', 'apps/extension/src/pull.ts', 'needs ? f.last : clock() + FIVE', 'clock() + FIVE', 'apps/extension/test/pull.test.ts', 'five minutes are five minutes'],
  ['one pull is told of twice', 'apps/extension/src/pull.ts', '!ids.includes(p.id)', '!!p.id', 'apps/extension/test/pull.test.ts', 'handed over once'],
  ['a question that still stands there is handed over as unanswered', 'apps/extension/src/pull.ts', '!p.open || !tabs.includes(p.tab)', 'p.id', 'apps/extension/test/pull.test.ts', 'handed over once'],
  ['a closed door is taken for a good look at the live site', 'workers/live.ts', 'SHUT = 3', 'SHUT = 0', 'workers/shared/test/online.unit.test.ts', 'the script puts the vault'],
  ['nobody notices that no sentence is read', 'workers/live.ts', "['done', 'asking', 'choosing'].includes(read.state) && !read.unread", 'read.id', 'workers/shared/test/online.unit.test.ts', 'the script puts the vault'],
  ['a closed sheet opens one for the other address', 'packages/phone/src/passkeys.ts', 'known ? [known] : ', '', 'packages/phone/test/phone.test.ts', 'a passkey made at another address'],
  ['a file that found no room is called saved', 'packages/phone/src/android.ts', "code === 'stopped' ? code :", "code === 'stopped' ? 'saved' :", 'packages/phone/test/phone.test.ts', 'a file goes out whole and in order, and one that breaks off '],
  ['the tone in an open page never stops', 'packages/phone/src/ringer.ts', 's.stop(t + LASTS);', '', 'packages/phone/test/tone.test.ts', 'it ends by itself within the minute'],
  ['an answer does not stop the tone', 'packages/phone/src/ringer.ts', 'tags = new Set(); plays?.end(); }', 'tags = new Set(); }', 'packages/phone/test/tone.test.ts', 'it ends at any answer'],
  ['the open page stays silent', 'packages/phone/src/ringer.ts', 's.connect(g).connect(c.destination); s.start(t);', '', 'packages/phone/test/tone.test.ts', 'it ends at any answer'],
  ['two at one minute are two sounds', 'packages/phone/src/ringer.ts', 'begins ??= play()', 'begins = play()', 'packages/phone/test/tone.test.ts', 'come in one moment'],
  ['the tone is as loud at first as at the end', 'packages/phone/src/tone.ts', 'SOFT * (1 / SOFT) ** Math.min(1, t / FULL)', '1', 'packages/phone/test/tone.test.ts', 'begins softly, grows'],
  ['the tone on the phone lasts longer than a minute', 'packages/phone/src/tone.ts', 'export const LASTS = 58;', 'export const LASTS = 90;', 'packages/phone/test/tone.test.ts'],
  ['the last day of a thing has the tone of a reminder', 'packages/phone/src/open-rings.ts', '!e.exact || !!e.quiet', 'false', 'packages/phone/test/open-rings.test.ts', 'a reminder stands until it is answered'],
  ['an iPhone is asked whether a page may ring there', 'packages/phone/src/web.ts', "'serviceWorker' in navigator && !apple()", "'serviceWorker' in navigator", 'packages/phone/test/phone.test.ts', 'a browser may ring where it can'],
  ['a forged ticket is now and then a good one', 'workers/forged.ts', "${ticket.at(-2) === 'A' ? 'B' : 'A'}${ticket.at(-1)}", 'AA', 'workers/shared/test/forged.unit.test.ts'],
  ['the line may name another version than the one online', 'workers/online.ts', 'if (!line.startsWith(commit)) throw', 'if (!line) throw', 'workers/shared/test/online.unit.test.ts', 'the line that names what is online'],
  ['a deployment that stopped half-way cannot be started again', 'workers/online.ts', 'if (named && commit === again) return', 'if (named && !commit) return', 'workers/shared/test/online.unit.test.ts', 'the line that names what is online'],
  ['a raised number is not noticed', 'tools/safe/back.ts', 'now[i]! > online[i]!', 'false', 'tools/safe/test/back.test.ts'],
  ['the script goes on when a part does not answer rightly', 'workers/online.ts', 'right = why ? 0 : right + 1;', 'right++;', 'workers/shared/test/online.unit.test.ts', 'it stops at the first part'],
  ['a part that answers is not asked which version it is', 'workers/online.ts', 'return v === p.version ? undefined :', 'return v ? undefined :', 'workers/shared/test/online.unit.test.ts', 'the questions after each part'],
  ['a missing secret stops nothing', 'workers/online.ts', 'if (missing.length) throw', 'if (missing.length > 9) throw', 'workers/shared/test/online.unit.test.ts', 'before anything is changed'],
  ['nobody asks for the chains of the version that is online', 'workers/online.ts', 'if (!existsSync(path.join(h.root, file))) throw', 'if (!file) throw', 'workers/shared/test/online.unit.test.ts', 'the next deployment'],
  ['a version goes online that cannot read the vaults of people', 'workers/online.ts', 'const n = await filled(h); if (!n) return', 'const n = await filled(h); if (n >= 0) return', 'workers/shared/test/online.unit.test.ts', 'before anything is changed'],
  ['a token that ends soon is told of on the last day', 'workers/online.ts', 'strict ? SOON : 0', 'strict ? 0 : 0', 'workers/shared/test/online.unit.test.ts', 'once a day'],
  ['a Worker that was ended leaves the phone app without a word', 'apps/front/functions/v1/[[path]].ts', '} catch { out = new Response(null, { status: 502 }); }', '} finally { void 0; }', 'apps/front/test/front.test.ts'],
  ['vaults that nobody could count are none', 'workers/online.ts', 'if (!r.success || !Array.isArray(r.result)) throw no();', 'if (!Array.isArray(r.result)) return { result: [] };', 'workers/shared/test/online.unit.test.ts', 'before anything is changed'],
  ['a step of the tables is changed after it ran', 'workers/online.ts', 'then.every((s, i) => s === now[i])', 'true', 'workers/shared/test/online.unit.test.ts', 'a comment in the tables'],
  ['older code cannot write into a table that has a column more', 'workers/vault/src/vault.ts', 'INTO log(seq, dev, n, box) VALUES', 'INTO log VALUES', 'workers/shared/test/going-online.unit.test.ts', 'back to this version'],
  ['a vault of the first tables misses the later ones', 'workers/vault/src/vault.ts', 'for (const s of STEPS.slice(from)) this.sql.exec(s);', 'if (!from) for (const s of STEPS) this.sql.exec(s);', 'workers/shared/test/going-online.unit.test.ts', 'three people'],
  ['what the runtime ended is not told', 'workers/usage.ts', "!['success', ", "!['exceededResources', 'success', ", 'workers/shared/test/usage.unit.test.ts'],
  ['a preview that nobody could count is none', 'workers/usage.ts', '!answer.success || !Array.isArray(answer.result)', '!Array.isArray(answer.result)', 'workers/shared/test/usage.unit.test.ts'],
];
const say = (s) => process.stdout.write(`${s}\n`);
// --lines: only whether each line to break is still there, and the test that must notice it. No file is changed (npm run lines).
if (process.argv[2] === '--lines') {
  let bad = 0; for (const [what, file, from, , test, name] of BREAKS) {
    const whole = readFileSync(path.join(root, file), 'utf8'), there = typeof from === 'string' ? whole.includes(from) : whole.search(from) >= 0, tests = existsSync(path.join(root, test)) ? readFileSync(path.join(root, test), 'utf8') : '';
    const why = !there ? `${file} no longer holds what it breaks` : !tests || (name && !tests.includes(name)) ? `its test is not in ${test}` : ''; if (why) { bad++; say(`STALE   ${what}: ${why}`); }
  }
  say(bad ? `${bad} of ${BREAKS.length} prove nothing` : `All ${BREAKS.length} of the gates are there`); process.exit(bad ? 1 : 0);
}
// --since origin/main: only those near what has changed. Any other words: only the faults with these in their name.
const words = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--since').join(' ');
// SHARE=0/2: a half of them, for two machines.
const [nth, of] = (process.env.SHARE ?? '0/1').split('/').map(Number); if (!(nth >= 0 && nth < of)) { say(`"${process.env.SHARE}" is no share. It is said like this: 0/2`); process.exit(1); }
const mine = (pick(root, BREAKS, (b) => [b[1], b[4]], (b) => b[2]) ?? BREAKS).filter(([what]) => what.includes(words)).filter((_, i) => i % of === nth);
if (!mine.length) { say(words ? `No fault here has "${words}" in its name, so nothing is proven` : 'No fault stands near what has changed'); process.exit(words ? 1 : 0); }
// Each lane breaks a copy of its own, so nothing here is changed. It was once done in place: a run that was cut off left its fault in the files, and a commit took it along (27 December).
const lanes = Math.min(4, mine.length, Math.max(1, availableParallelism() - 1)), home = mkdtempSync(path.join(tmpdir(), 'gates-'));
process.on('exit', () => rmSync(home, { recursive: true, force: true })); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const files = execFileSync('git', ['ls-files', '-coz', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter((f) => f && existsSync(path.join(root, f)));
const all = Array.from({ length: lanes }, (_, i) => {
  const at = path.join(home, `${i}`); for (const f of files) cpSync(path.join(root, f), path.join(at, f), { verbatimSymlinks: true });
  // Links and not copies where the disk allows it: nothing here writes into a package that is there. Some tests ask git which files there are.
  try { execFileSync('cp', ['-al', path.join(root, 'node_modules'), at], { stdio: 'pipe' }); } catch { rmSync(path.join(at, 'node_modules'), { recursive: true, force: true }); execFileSync('cp', ['-a', path.join(root, 'node_modules'), at]); }
  execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', root, path.join(at, '.its')]); execFileSync('mv', [path.join(at, '.its/.git'), path.join(at, '.git')]); rmSync(path.join(at, '.its'), { recursive: true }); execFileSync('git', ['add', '-A'], { cwd: at, stdio: 'pipe' });
  return at;
});
const runIn = (at, test, name) => new Promise((done) => execFile('node', ['--test', ...(name ? ['--test-name-pattern', name] : []), test], { cwd: at, encoding: 'utf8', maxBuffer: 1 << 28 }, (e, out) => done({ ok: !e, out })));
/** Every lane takes the next one as soon as it is free. */
const share = (list, one) => { let next = 0; return Promise.all(all.map(async (at) => { while (next < list.length) await one(at, list[next++]); })); };
let red = 0; await share([...new Set(mine.map((b) => b[4]))], async (at, test) => { const r = await runIn(at, test); if (!r.ok) { red++; say(`${test} fails before anything is broken.\n${r.out.split('\n').filter((l) => /^(not ok|✖)|Error/.test(l)).slice(0, 6).join('\n')}`); } });
if (red) process.exit(1);
let missed = 0; await share(mine, async (dir, [what, file, from, to, test, name]) => {
  const at = path.join(dir, file), whole = readFileSync(at, 'utf8'), broken = whole.replace(from, typeof to === 'string' ? () => to : to);
  if (broken === whole) { missed++; say(`STALE    ${what}: ${file} no longer holds what it breaks`); return; }
  writeFileSync(at, broken); const r = await runIn(dir, test, name); writeFileSync(at, whole); const { is, why } = noticed(r.ok, r.out, /^ℹ (?:fail|cancelled) [1-9]/m); if (is !== 'noticed') missed++; say(`${{ noticed: 'noticed ', fell: 'CRASHED ', passed: 'MISSED  ' }[is]} ${what}${why && `: ${why}`}`);
});
say(missed ? `${missed} of ${mine.length} went unnoticed` : `All ${mine.length} were noticed`); process.exit(missed ? 1 : 0);
