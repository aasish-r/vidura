# Where everything stands: stopped on 26 December 2026

All building stopped on this day at the owner's word. Nothing was finished in a hurry, and nothing was thrown away. This page says where each piece lies and how to go on. The teams' own words are on [issue 1](https://github.com/aasish-r/vidura/issues/1), in the posts that begin with their name and STOPPED.

## The three versions

| | Commit | What it is |
|---|---|---|
| Online | `883b9ade` | What vidura.day shows since 25 December |
| `main` | `1ab1a189` | Everything that was joined. Not online |
| The next version | `61300b05` on `build/join-0405` | 62 commits on top of `main`, no clash. Not joined, not online |

### What the next version still needs

- **Green on it:** the basic check, and the engine in browsers with its planted faults.
- **Red 1, speed:** "a sentence is answered" took 1,063, 1,143 and 1,568 ms on three machines; at most 1,000 is allowed. In turn on one machine it was not slower than the versions before it (628 ms against 704 and 714), but with only five openings each. So a slower app is not shown.
- **Red 2, Safari's engine:** `early.spec.ts:73`. A sentence sent right after a reload was not on the page within 5 seconds. Once, cause unknown. It is about somebody's words, so it comes first. The trace is `traces-webkit-1` in run 51913737588; GitHub deletes it after some time.
- **Not finished:** web, Android, the long syncing and the evaluation sets were stopped. All four were green on `4da250d1`, three small changes earlier.
- **Then:** the security review once more, `tools/team/push`, and the deployment, which only the lead does.

## Finished or nearly, waiting to be joined

| Branch | Commit | What it does | What is missing |
|---|---|---|---|
| `build/join-0605` | `7f7f77ae` | On top of the next version: a whole pack of tablets, #114 points 2 and 4, #167 J, K, L | Browsers, Android |
| `build/issue-167-bcd` | `c71220b0` | #167 B, C, D; holds `build/whole-pack` `86b81fa0` | The last planted faults, browsers, Android, the real model |
| `build/box-counts` | `a329ba07` | Changes that arrive together are laid into the records once | 86 planted faults of syncing, a merge with `main`, a reader |
| `build/by-thursday` | `a6130a7e` | "Finish the report by Thursday" becomes a task without a model (#157) | A merge with `main`, browsers, Android, a native speaker for the Hindi |
| `build/issue-139` | `00b284f1` | The iPhone app, in the simulator | A clash in `package.json`, a real iPhone, Apple's account |
| `build/issue-159-narrow` | `2d2e98a8` | One thing in the place of another (#159), the narrow form | Joins after the next version |

## Begun and not finished

| Branch | Commit | What it does | Where it stopped |
|---|---|---|---|
| `build/issue-130` | `1b754ef5` | A day is filed only when it was said (#130) | One test red: a dose stands as skipped. Not known whether it comes from `main` |
| `build/long-notes` | `2493e01c` | A long note costs no more time than its length | Its whole test run was stopped half-way, nothing red; browsers and Android |
| `build/came-true` | `d02cd0ef` | Looking back at whether advice was right, switched off | The owner reads the examples first |
| `build/voice-again` | `c2d17a93` | The last round with the real model, and its readings | 4 everyday sentences refused where 2 are allowed |
| `build/files-in-cloud` | `5d36cf71` | Files in the cloud, encrypted, part 1 (#127) | One test sometimes red |
| `build/tablets-side-by-side` | `dc2cb601` | Scripts that play two versions side by side | Half done, for looking only |
| `build/told-once` | `ac59a36f` | The yardstick for #166 | Red on purpose until #166 is mended |

In `main` and switched off: the calendar from Google (#140), the new first page (#145), help with choices for guests.

Work that touches open security points lies in the private repository, with a page of its own.

## Put to rest on 25 December

`kept/money-mail-health-emergency-help`, `kept/unfinished-bank-mail`, `kept/unfinished-health-reports`, `kept/unfinished-emergency-help`, `kept/emergency-test-sentences`, `kept/unfinished-allergies`. `docs/kept.md` on `build/join-0405` says how to bring them back.

## Not begun

The architect's proposals 088 to 091 (branch `architect`), #160, #162, #168, and what is open in #142, #155, #164. The issues stay as they are.

## What is switched off, and how to switch it on

- **The scheduled agents:** unblocker, architect, learning team, security reviewer. At claude.ai/code/routines. The security reviewer comes first, before anything goes online.
- **Two workflows here:** `gh workflow enable tidy.yml` and `gh workflow enable sync.yml`. The first deletes branches that are wholly in `main`; it is off so that every branch stays where it is. The second is needed for the next version.
- **Still on:** the daily look at the live site, the watch over the free limits, and the code scan. They build nothing.

## To go on

1. Read this page and the STOPPED posts.
2. Mend red 2, then finish the next version, before anything else is joined.
3. Join the first table from the top, one after another.
