# Where a test runs

GitHub runs 20 of our jobs at once. A team's own machine has four processors and nobody else on it. So a test runs **once, where it is fastest**, and is not run again on the same code.

| Where | What |
| --- | --- |
| The team's machine, before a push | `npm run check`, the evaluation sets, the engine in Chromium, the world tests, breaks, syncing the long way (`RUNS`, all shares) |
| GitHub, by itself, on `main` | everything that what was joined touches, once. Not again where the same commit was green as a whole on its branch (`seen.yml`) |
| GitHub, by itself, at a push to a branch (`branch.yml`) | types, lint, the lists, the limits, and the tests and page tests beside what was touched: an answer within five minutes. Nobody waits for it, and it counts for nothing else |
| GitHub, when somebody asks: `gh workflow run <file> --ref <branch>` | what a team's machine cannot do: the Android emulator, macOS, the measured speeds, pictures the lead has to see |
| GitHub, always | the code scan, and pull requests from outside |

**`npm run check` takes about five minutes on four processors, and under four on GitHub**, where eight machines share it: `gh workflow run check.yml --ref <your branch>`. While nothing waits there, use it and work on meanwhile. A run on GitHub of the tree you close with counts as `check` in the line below.

**`check` plays the evaluation sets too, when a file they hang on has changed** (`tools/safe/sets.ts`, about a minute more on four processors, and half a minute when one is red). The list is the one in `.github/workflows/evals.yml`. A set that your branch turned red stops the push and names the sentences. One that was red on `main` already, or whose answers are only stale, is a line. The parted sentences take minutes and stay with GitHub. What the AI reads is in none of them until its answers are recorded again (`evals/road/run.mjs`).

**We build for Android and Chrome** (the owner, 27 December). Safari's engine, Firefox, the Mac and the simulated iPhone start only when somebody asks: `-F safari=true` for `web.yml`, `-F others=true` for `engine.yml`, and `SAFARI=1` for `npm run tested`. A red there holds nothing up.

**On a branch ask for the check and for the kind you touched, never for all six.** They run on `main`.

**The six kinds do not run at a join** (the owner, 27 December: short tests before it, the large runs once on a chunk or on the version online). What still starts by itself: the code scan, the papers and the way of a passkey when their own files change, and syncing once a day.

**`tools/team/six <commit>`** starts all six kinds for one commit of `main` that the lead names, on a branch of its own, `six/<commit>`, so that no later join changes what is tested. The hourly tidying takes the branch away. **`tools/team/six <commit> --long`** starts only the long run, `long.yml`: every planted fault of every list and the many lives. Start it when the six are through, or it takes their machines. Before a major release both are played once on its version, by hand. Without `--long` the six say nothing about planted faults that nobody has touched.

**Of one list:** `gh workflow run long.yml --ref <your branch> -f only=engine` (or `pages`, `world`, `syncing`, `servers`, `Android app`, `lives`). A green one counts for `tools/team/faults`. Syncing, the servers and the many lives also play once a day on `main`, as before.

**One part of the web run:** `gh workflow run web.yml --ref <your branch> -f only=speed` (or `world`, `pictures`) takes one to five machines and not all. While something is being mended, ask for the part that judges it, and for everything once, at the end. The run is called "Web app, only speed" and does not count as the whole.

**Before every run you ask GitHub for: `npm run quick`,** under half a minute. It looks at types, lint, the lines of the planted faults and every size limit. Has what a model is told changed, it also counts the saved answers that no longer fit, a line and not a red, and takes half a minute longer. On 23 December four runs of `check` between 04:51 and 05:02 were red by one of these, and with three of them the web and engine runs of the same commit had been asked for too, while everybody else waited.

**What is already inside the step being joined is not asked for again by its team:** the run on the joined commit judges it. A team asks for the one part that judges what it is mending (`-f only=...`).

**`tools/team/join <test files>`** joins: it takes in the newest `main`, plays `npm run quick`, the tests you name and the planted faults that must be green, and pushes. When `main` has moved on meanwhile it begins again by itself. A clash or a red stops it.

**`tools/team/faults`** plays the planted faults that stand on what a branch has touched and are about danger, medicines, keys or what leaves the device, from all seven lists, in a copy of the commit, and writes down what was green. Which files those are says `careful` in `tools/safe/changed.ts`; the name of a fault's file or of its test decides. Of those it takes the ones that the branch came close to: the line that a fault breaks was changed, or one within two lines of it, or its test's file. Only these hold a push. `--all` plays the others too; without it they play when the six kinds do. Each list does it by itself too: `--since origin/main`, and with `--count` it only says how many. What is green already for this commit is not played again. The list of the Android app is played on GitHub only: `gh workflow run long.yml --ref <your branch> -f only='Android app'`.

**All of them run, also after a red one, and every red one is named at the end** (`tools/safe/quick.ts`), so nobody mends one rule and then waits to hear of the next.

**`tools/team/join`** is the way into `main` once your own tests are green: it takes `main` in, looks at types and lists, plays the careful planted faults that are still open, and pushes. When somebody was quicker it begins again, five times at most. A merge that clashes changes nothing, and you settle it by hand.

**`npm run lines`** says in some seconds whether every planted fault still finds its line and its test, whether every test that a decision names is there, whether two decisions have one number, and whether something is built that no part of the app calls (`tools/safe/called.ts`), whether code stands behind `//` where it never runs (`tools/safe/slashes.ts`), and whether a branch carries unfinished work that the owner took out (`tools/safe/kept.ts`). It is part of `check`. Whoever moves a line, or merges, runs it before pushing: a break that points at nothing was found four times on 22 December, each time after half an hour on GitHub.

## A limit of time counts the test's own time

- **Work is measured with `own` or `each` from `tools/safe/own-time.ts`, and not with `performance.now()`.** `npm run lines` names a test that reads a clock by itself. The clock on the wall also counts what the machine does for others. On 25 December the same page took 314 ms on a quiet machine and 1,748 on a busy one, over its limit of 1,500; its own time was 405 and 320.
- **The process's own clock moves in steps, of 4 ms on our machines.** What is shorter is repeated: `each`. On 26 December `leans.test.ts` read 3 and 12 ms for work that takes 4 and 12, and was red in one run of ten on a quiet machine, the same night in which it had been moved to that clock.
- **Two sizes are compared four times apart, and what is over is asked again.** Twice the size takes up to three times as long in honest work and four times in bad work. Four times the size takes 4 to 9 times as long, and 16 or more.
- Where something *waits*, for a phone or a server, the wall is right, and the limit has to be generous. `// waits:` and for what, on the line or above it, says so.

## A test at night, and two devices

- **Between midnight and four in India a page alone has eleven o'clock** (`neverNight` in `apps/web/e2e/clock.ts`), because Vidura counts the day before until four and many tests date with today.
- **A page with a server beside it (`e2e/world`) keeps the true clock.** To move a clock, a test answers for our script files, and Chromium lets no page whose script a test has answered open its live line to this machine. Nothing another device did was heard of then, also with the clock right. On the night of 1 January 2027 that looked like a fault of Vidura's and a release waited for it.
- **Whoever needs another clock and a live line** takes `movedBy` with `LIVE_TOO`, and moves the server with it (`ahead`): `world/night.spec.ts` does it at 00:30, 03:59, 04:01 and 11:00, and with browsers whose clocks are nine hours wrong.

## A wait has an end, and says what it saw

- **Every wait in a test or a script has a limit of its own, about a minute, and when it is over it says what stood on the page instead.** Nothing ends a promise inside `page.evaluate` by itself. On 22 December the speed script waited so for a line that had become a question, 14 to 19 minutes a time until GitHub ended the job, and everybody took it for a slow server. `within` in `apps/web/e2e/speed/run.mjs` shows how it is done.
- **A job that was stopped by its time limit is red and not "not measured".** Look which step it stood in before anything is said about why.
- **Of a red, look first at what stood on the page** (`error-context.md` and the trace among the run's files), and only then run it again.
- **A test that is started as a process of its own is ended with its whole group.** What a time limit leaves behind goes on running, and the next red on that machine is not yours.

## The same code is not tested twice

What counts is the tree, not the commit. A team that closes has the newest `main` merged in and has tested exactly that. Its last commit then carries

    Tested-tree: <git rev-parse HEAD^{tree}> check evals engine world breaks sync

**`npm run tested` does it:** it runs all of that, each part in a copy of the tree of its own, side by side on more than four processors and one lane after the other on fewer, and writes the line in a commit when everything was green. `npm run tested -- check world` runs a part, and the line names that part only. It never pushes. `pictures` is in it too: all pages in Chromium, without the lead's look at them.

**The emulator** starts in a step of its own (`apps/android/phone.sh`): Android says "booted" once and then drops its connection for a moment, and a command sent just then ended the whole start. When "The phone starts" is red, nothing of ours has run: start the job again. When "Everything that is tried on the phone" is red, it is ours. Eight phones share the checks, in groups (`apps/android/groups.ts`). **Each group begins on an emptied app and may use nothing that another one has left behind;** within a group the checks go one after the other. A new check goes into a group that fits, or into one of its own: `begins('name')` before it, and the name in `groups.ts`. One group is never longer than the longest there is, seven minutes, or all phones wait for it. Where two checks wait for the same minute of the clock, they belong in one group.

**The Mac** is `macos-26-intel`, a standard machine, free for public repositories. On 22 December the arm64 ones came for 8 of 20 jobs, and GitHub gave the others up after a quarter of an hour. The Intel one came for 7 of 7 within seconds to a few minutes (the last of six at once waited until another was free) and was green each time; it works 8 to 18 minutes. `macos-15-intel` comes as quickly, but its simulated iPhone did not open our page. It runs only when somebody asks: `engine.yml` with `-F others=true`. **When GitHub ends its Intel Macs:** back to `macos-latest`, and only then a way to ask again by itself when none came.

**The iPhone app** (`ios.yml`) is built and tried in a simulated iPhone on that same Mac, and is started by hand only: `gh api -X POST repos/aasish-r/vidura/actions/workflows/ios.yml/dispatches -f ref=<branch>`. No push starts it, so it takes no Mac from another team. The app itself is on its way (#139).

A run on `main` is not cut off by the next push. The one after it waits, and only the newest of those that wait is run.

The lead compares: when the tree that would be joined is the tree that was tested, the join is a fast-forward, its last commit says `[skip ci]`, and only what the machine could not do is started by hand. When it is another tree, because somebody else joined meanwhile, everything runs once. Three times two branches that were green alone were red together.

**Before `main`, before anything is deployed and before a release, everything runs on GitHub from nothing, whatever stood in a commit.**

A line `Tested-tree` for something that was not run is the one thing here that is not forgiven. What was not run is left out of the line and said in the closing post.

## Who plays what

**GitHub gives us [20 machines at once](https://docs.github.com/en/actions/reference/limits), for everything together.** More parts than that wait in a line and make a run slower. The six kinds are 30 jobs when they begin, most of them short, and the long run is another 24, so it comes after them.

**Work is dealt out by time and not by count** (`tools/safe/deal.ts`): the longest piece first, each to the machine that has the least so far. The times stand in `tools/safe/times.json`, for the phone's groups, the files of `npm test`, the page tests and the walks. `tools/team/join` reads them anew from green runs when they are older than three days, and `node tools/safe/times.ts` does it at once. They say who plays a piece and never whether: a test without a time gets one in the middle, and every piece is with exactly one machine, whatever the file says.

## Downloads and caches

- **Only `caches.yml` fills a cache, and only on `main`.** Every branch reads it: packages, each browser by itself, and what Gradle fetched. A cache that a branch saves is seen by that branch alone, so the same browsers lay there 29 times.
- **On `main`, for a tag and beside a secret nothing is read from a cache,** and packages neither on `six/<commit>`, because Deploy takes a green check from there. What goes to people is built from what the lockfile names.
- **A download that is refused** (`tools/again.sh`) is tried again after 20 and after 60 seconds. One that hangs is stopped after three to five minutes and counts as refused. If it does not come a third time the job says "Not run, a download did not come": start it again, there is nothing to look for. The system packages of a browser come from another server on the second try (`tools/browser-packages.sh`): a slow one stays slow, and asking it three times cost sixteen minutes on 22 December. The engine's Chromium jobs fetch none (`fonts: 'no'`): for Chromium they are fonts, and nothing is drawn there. Without a browser that starts, those jobs are red and not green: the breaks try every test with nothing broken first.
- The key that test builds are signed with, `android-test-key-1`, is the one exception. Do not delete it: builds install over each other with it.
