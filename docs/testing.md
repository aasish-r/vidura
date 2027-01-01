# Where a test runs

| Where | What |
| --- | --- |
| Your machine, before a join | the tests beside what you touched, types and lint. What decides about danger, medicines, keys, the loss of records or what leaves the device in full, with `tools/team/faults` |
| GitHub, for a commit of `main` that the lead names: `tools/team/six <commit>` | everything: check, web, engine, Android, syncing, evaluation sets |
| GitHub, when somebody asks: `gh workflow run <file> --ref <branch>` | what a team's machine cannot do: the Android emulator, macOS, the measured speeds, pictures the lead has to see |
| GitHub, by itself | the code scan, the papers and the way of a passkey when their own files change, syncing once a day, and the check of a pull request from outside |

**No test starts at a join** (the owner, 27 December: short tests before it, the large runs once on a chunk or on the version online). So nobody has looked at a commit of `main` until `tools/team/six` was started for it. It gives the commit a branch of its own, `six/<commit>`, so that no later join changes what is tested. The hourly tidying takes the branch away.

**`npm run check` takes about five minutes on four processors, and under two on GitHub**, where four machines share the tests: `gh workflow run check.yml --ref <your branch>`. It plays the evaluation sets too, when a file they hang on has changed (`tools/safe/sets.ts`, about a minute more, and half a minute when one is red). A set that your branch turned red stops it and names the sentences. One that was red on `main` already, or whose answers are only stale, is a line. What the AI reads is in none of them until its answers are recorded again (`evals/road/run.mjs`).

**We build for Android and Chrome** (the owner, 27 December). Safari's engine, Firefox, the Mac and the simulated iPhone start only when somebody asks: `-F safari=true` for `web.yml`, `-F others=true` for `engine.yml`. A red there holds nothing up.

**On a branch ask for the check and for the kind you touched, never for all six,** and while something is being mended only for the part that judges it: `gh workflow run web.yml --ref <your branch> -f only=speed` (or `world`, `pictures`, `breaks`) takes one to five machines and not all. That run is called "Web app, only speed" and does not count as the whole.

**Before every run you ask GitHub for: `npm run quick`,** under half a minute: types, lint, the lists of `npm run lines` and the bytes of an opening. It names a part that is fetched on demand and has grown, and no more. Has what a model is told changed, it also counts the saved answers that no longer fit, a line and not a red, and takes half a minute longer. All of it runs, also after a red one, and every red one is named at the end (`tools/safe/quick.ts`).

**`npm run lines`** says in some seconds whether every planted fault still finds its line and its test, whether every test that a decision names is there, whether two decisions have one number, whether something is built that no part of the app calls (`tools/safe/called.ts`), whether code stands behind `//` where it never runs (`tools/safe/slashes.ts`), and whether a branch carries unfinished work that the owner took out (`tools/safe/kept.ts`). Whoever moves a line, or merges, runs it.

**`tools/team/join`** is the way into `main` once your own tests are green. It takes `main` in, looks at types, lint and lists, plays the careful planted faults that are still open, and pushes. It plays no other test and makes no build, and takes nothing behind it. When somebody was quicker it begins again, five times at most. A merge that clashes changes nothing, and you settle it by hand.

**`tools/team/faults`** plays the planted faults that stand on what a branch has touched and are about danger, medicines, keys or what leaves the device, from all lists, in a copy of the commit, and writes down what was green. Which files those are says `careful` in `tools/safe/changed.ts`; the name of a fault's file or of its test decides. Of those it takes the ones that the branch came close to: the line that a fault breaks was changed, or one within two lines of it, or its test's file. Only these hold a push. `--all` plays the others too. Each list does it by itself as well: `--since origin/main`, and with `--count` it only says how many. What is green already for this commit is not played again. The list of the Android app needs the Android tools; without them it is played on GitHub only: `gh workflow run android.yml --ref <your branch>`.

**CRASHED is not noticed.** A test that ran out of its whole time, or whose browser broke down, proves nothing about a fault (`tools/safe/noticed.ts`). A wait with a limit of its own that ends is a notice. **A fault that shows only for a moment** is not looked for in passing: hold back the answer that ends the moment, and look at what stands there (`apps/web/e2e/world/held.ts`).

## A limit of time counts the test's own time

- **Work is measured with `own` or `each` from `tools/safe/own-time.ts`, and not with `performance.now()`.** `npm run lines` names a test that reads a clock by itself. The clock on the wall also counts what the machine does for others. On 25 December the same page took 314 ms on a quiet machine and 1,748 on a busy one, over its limit of 1,500; its own time was 405 and 320.
- **The process's own clock moves in steps, of 4 ms on our machines.** What is shorter is repeated: `each`. On 26 December `leans.test.ts` read 3 and 12 ms for work that takes 4 and 12, and was red in one run of ten on a quiet machine, the same night in which it had been moved to that clock.
- **Two sizes are compared four times apart, and what is over is asked again.** Twice the size takes up to three times as long in honest work and four times in bad work. Four times the size takes 4 to 9 times as long, and 16 or more.
- Where something *waits*, for a phone or a server, the wall is right, and the limit has to be generous. `// waits:` and for what, on the line or above it, says so.

## A wait has an end, and says what it saw

- **Every wait in a test or a script has a limit of its own, about a minute, and when it is over it says what stood on the page instead.** Nothing ends a promise inside `page.evaluate` by itself. On 22 December the speed script waited so for a line that had become a question, 14 to 19 minutes a time until GitHub ended the job, and everybody took it for a slow server. `within` in `apps/web/e2e/speed/run.mjs` shows how it is done.
- **A job that was stopped by its time limit is red and not "not measured".** Look which step it stood in before anything is said about why.
- **Of a red, look first at what stood on the page** (`error-context.md` and the trace among the run's files), and only then run it again.
- **A test that is started as a process of its own is ended with its whole group.** What a time limit leaves behind goes on running, and the next red on that machine is not yours.

## The machines

**The emulator** starts in a step of its own (`apps/android/phone.sh`): Android says "booted" once and then drops its connection for a moment, and a command sent just then ended the whole start. When "The phone starts" is red, nothing of ours has run: start the job again. When "Everything that is tried on the phone" is red, it is ours. Two phones share the checks (`HALF`), and each check is in the half where it stands in `device.ts`. A new one below the line `half = SECOND` may use nothing that a check above it has left behind.

**The Mac** is `macos-26-intel`, a standard machine, free for public repositories. On 22 December the arm64 ones came for 8 of 20 jobs, and GitHub gave the others up after a quarter of an hour. The Intel one came for 7 of 7 within seconds to a few minutes (the last of six at once waited until another was free) and was green each time; it works 8 to 18 minutes. `macos-15-intel` comes as quickly, but its simulated iPhone did not open our page. It runs only when somebody asks: `engine.yml` with `-F others=true`. **When GitHub ends its Intel Macs:** back to `macos-latest`, and only then a way to ask again by itself when none came.

**The iPhone app** (`ios.yml`) is built and tried in a simulated iPhone on that same Mac, and is started by hand only: `gh api -X POST repos/aasish-r/vidura/actions/workflows/ios.yml/dispatches -f ref=<branch>`. No push starts it, so it takes no Mac from another team. The app itself is on its way (#139).

A run on `main` is not cut off by the next one. The one after it waits, and only the newest of those that wait is run.

## Downloads and caches

- **Only `caches.yml` fills a cache, and only on `main`.** Every branch reads it: packages, each browser by itself, and what Gradle fetched. A cache that a branch saves is seen by that branch alone, so the same browsers lay there 29 times.
- **On `main`, for a tag and beside a secret nothing is read from a cache.** What goes to people is built from what the lockfile names.
- **A download that is refused** (`tools/again.sh`) is tried again after 20 and after 60 seconds. One that hangs is stopped after three to five minutes and counts as refused. If it does not come a third time the job says "Not run, a download did not come": start it again, there is nothing to look for. The system packages of a browser come from another server on the second try (`tools/browser-packages.sh`): a slow one stays slow, and asking it three times cost sixteen minutes on 22 December. The engine's Chromium jobs fetch none (`fonts: 'no'`): for Chromium they are fonts, and nothing is drawn there. Without a browser that starts, those jobs are red and not green: the breaks try every test with nothing broken first.
- The key that test builds are signed with, `android-test-key-1`, is the one exception. Do not delete it: builds install over each other with it.
