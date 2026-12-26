# Handbook for the teams

How a team works here, on a cloud machine. `AGENTS.md` holds the rules; this page holds the ways. Your task stands in the lead's order or in a `ready` issue.

| Page | For |
| --- | --- |
| [tickets.md](tickets.md) | How the owner follows the work: plain words, on the ticket |
| [ideas.md](ideas.md) | Speaking up, and disagreeing |
| [learning.md](learning.md) | Turning what went wrong into a check, a rule or a skill |
| [../security.md](../security.md) | Weights, gates, where a finding goes |
| [../testing.md](../testing.md) | Where a test runs |
| `.claude/agents/` | The standing roles: `architect`, `security-reviewer`, `unblocker`, `blind-reader`, `bug-hunter`. A scheduled session is told: "Read `.claude/agents/<name>.md` and work by it" |
| `.claude/skills/` | Ways of doing something. Look there before you invent one of your own |

## Start

1. `AGENTS.md`, then `docs/architecture.md`, `docs/design/philosophy.md`, `docs/design/voice.md` and `docs/design/states.md`.
2. The board, GitHub issue 1 of aasish-r/vidura: your team's own last posts, and every post since. The lead's posts begin with LEAD and bind you; the newest wins, also over this page. Without `gh`: `curl -s "https://api.github.com/repos/aasish-r/vidura/issues/1/comments?per_page=100&page=N"`.
3. Your branch from the newest `main`, or the one you have already with `main` merged in, then `npm ci --ignore-scripts`. Do not start again from nothing: `git log` says what was done.

## Work

- This machine is yours alone. Browser tests run here too: `vidura-browsers` once after `npm ci`, then for example `cd apps/web && npx playwright test -c e2e/playwright.config.ts e2e/first.spec.ts --project=webkit-light --trace off`. Only written tests: do not open or drive a browser by hand.
- A push of a team's branch starts nothing on GitHub. Start by hand only what this machine cannot do (`gh workflow run android.yml --ref <your branch>`, also `web.yml` for speed and pictures, `engine.yml` for macOS), when a piece is done and not to see how it goes. When a run is red, read why before you start another. A random test that failed has found something: replay its seed.
- For a finding: first a test that fails for the reason given, with the sentence as it was said, then the cause mended and not the example, then green. A promise worth keeping gets a planted fault in the breaks script, and it must be noticed. Never weaken, skip or delete a test to get to green. Whoever changes what a test says writes beside it what is no longer tested by it. **Before a join all planted faults on the touched files are played** (`tools/team/faults`), because two real faults of the app stood behind blind ones on the night of 26 December, and all tests were green:
  - **Who may open the records** (K1): after that join five planted faults about two devices went unnoticed, all from other teams' lists. Behind them was a fault of the app.
  - **One's own days** (C4): the question in a test had been turned into one that no longer needed the rule it guarded. Whoever looked there found a real fault in forgetting.
  - Each had played its own faults, and those were caught. So ask first whether the rule is still kept, and only then whether the test still sees it.
- **When a part is taken out, count what the tests of the part that stays really ask:** 55 of our questions were about one allergy, and three about a day.
- **A second folder beside yours gets its own `npm ci --ignore-scripts`.** With a borrowed `node_modules` it runs the packages of the folder it was borrowed from, and two versions side by side are partly one. `same-sentences.mts` refuses such a folder.
- Push early and often. The machine is thrown away afterwards: what is not pushed is lost.
- Deploy nothing and set no secret. What needs the connected phone, the lead does: ask on the board.
- **Only the voice team calls a live model,** and only through `evals/assistant/paid.txt` on a branch `build/voice...`: its head and `paid.mjs` say how, and the workflow "Paid answers" runs it. Never print, copy or move the key, and never change `paid.yml` or the cap in `paid.mjs`. Only invented people and sentences go out. Try a few first (`--only`), and gather several questions into one push.
- **Do not end your turn while a run of yours is still going.** When you have answered, nobody is there to read its result. Wait for it in the foreground, in steps of at most nine minutes, and then close.
- Your last answer may be cut off at about 2,000 characters on its way to the lead. Long results go on a branch or the board.

## Before you call it right

Each of these let a fault through on the night of 26 December, with every test green.

- **Show a new shape to every verb, and ask the same question again on the next three days.** Work in pieces could be ticked, finished and dropped. Moved or counted, it was wrong (082, 083). A table "every verb by every shape" found one more.
- **What is said of several ends for each as if it were said alone.** Hold the two against each other: that found more than any list of expected answers (#151).
- **About medicines a certain no is silent, a certain yes rings, and everything between is asked.** Never silent because of a doubt (the LEAD, #152).
- **Where a wrong yes does harm, say what may pass and not what may not.** A list of exceptions never ends. It let 58 plans to die through at one place and silenced 75 tablets at another. A closed form for the whole sentence mended both.
- **A search that finds nothing is first given a case that it must find,** and what it leaves out is a guess about where the fault is not (#150).
- **A planted fault or a random test that notices only sometimes is not mended by a second try.** The smallest case becomes a test of its own, and ten tries of ten notice it.

## Say what you do

- On your **ticket**, for the owner, in plain words: when you start, when something changed, when you stop.
- On the **board**, for the other teams: when you start, when you decide something others depend on, when you close. "It is in `main`" is written after the answer to the push was read, and never in the same step. Begin with your team's name. Never write an @name. If this machine cannot post, put the text in your final answer.
- Stuck for more than fifteen minutes on something outside your task? A line that begins `Blocked:`, with what you need and from whom, and go on with something else meanwhile. The unblocker comes by every hour. Its posts begin with UNBLOCK and bind you in matters of order, speed and whose file it is; a LEAD post wins.
- When something surprised you or held you up twice, a line that begins `Learned:`.

## Finish

As `AGENTS.md` says under "One line: `main`". Then stay until the long runs on `main` are green, or say who mends what. Close with: what works, what is proven and how, and plainly what is not done or not checked. The four questions of "Security comes first" are answered when you start and when you close.

## Tasks to pick up

Work that belongs to no team yet stands in the open issues with the label [`ready`](https://github.com/aasish-r/vidura/labels/ready).

- They come from the architect, from testers, from reviewers and from teams. Anyone may write one: label `idea`, one page, with proof. The lead makes it `ready`, turns it down with a reason, or puts it off.
- When you have closed your own task, take the `ready` issue highest in weight (`security` before everything, then `now`, `before testers`, `later`): set the label `taken`, write your team's name on it, and say so on the board.
- A fault you find in passing that is not yours: write an issue, do not mend it silently.

## What stays off GitHub

What Vidura costs, earns or may be sold for, estimates included, and what the owner has not announced. Not in a file, a commit, an issue or a post. Whoever has such a figure tells the lead in the closing report of the session.
