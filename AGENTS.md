# Working on Vidura

Read `docs/design/philosophy.md` in full before your first change. It is the product's constitution. The screens in `docs/design/screens/*.dc.html` (source, exact sizes and colours) and `docs/design/shots/*.png` (pictures) are the visual target; `docs/design/screens/canvas.json` holds a "Why" note for every screen (`notes.n_<Screen>`).

Then read `docs/architecture.md` (how it is built, who may import what, what the first release holds), the lead's rulings on the board, and [the teams' handbook](docs/handbook/README.md). The standing roles are in `.claude/agents/`, ways of doing something in `.claude/skills/`.

## One line: `main`

The owner wants finished work in one place, not scattered (25 December 2026).

- Start from `main`, go back to `main` by a push of your own, with **`tools/team/join`** (it takes `main` in, checks what a clean merge needs, pushes, and begins again when `main` has moved meanwhile; `tools/team/push` is its last step alone), delete your branch the same minute. Nobody holds `main`: whoever comes second merges, and `tools/team/join` does that by itself. No step, trial or shared branches beside it. A branch older than two days is joined or deleted.
- **Build first, test in large pieces** (the owner, 27 December 2026: "Build everything first and test major chunks or keep building while you test a deployed version"). To join: it builds, types and lint are green, and the tests beside what you touched. The whole check, all page tests, Android and the long runs are played once on a large piece, or on the version that is online while everybody goes on building, and not for every join. **Before the join only this is still tested in full: what decides about danger, medicines, keys, the loss of records or what leaves the device;** there `tools/team/faults` plays the planted faults your branch touches, and `tools/team/push` asks for them. A red on `main` is mended by whoever touched the file, beside the building; nobody stops for it.
- You touched what the AI is told or given (`prompts/act.ts`, `road.ts`, `acting.ts`)? Only a paid run of `evals/road/run.mjs` shows what it reads otherwise, and that costs money, so nobody starts it alone: say on the board what you changed and which sentences it is for. `npm run quick` and `npm run check` also name the saved answers that your change made stale: say so on the board before you push.
- **A push to your branch is answered by itself within five minutes** (`branch.yml`): what is quick, and the tests beside what you touched. Nobody waits for it.
- **On a branch ask GitHub for the check and for the kind you touched, never for all six.** One list of planted faults: `gh workflow run long.yml --ref <your branch> -f only=engine`. On `main` they start only with `tools/team/six <commit>`, for a commit that the lead names. Safari's engine, Firefox and the Mac run only when somebody asks ([testing](docs/testing.md)).
- What is not ready joins switched off. A clash is settled so that both sides keep what they do; no test is dropped to get through.
- **Merge the commit that was approved, never the name of a branch,** and look afterwards for what git joined wrongly without a word: `node .claude/skills/joining-branches/meet.mjs look HEAD`.
- **What goes online** is a commit of `main`, put there by the lead when four things hold: it builds, the walk through the first minutes is green at the real address, records of the version before open in it whole, and the tests of danger, medicines and keys are green. All the rest is tested on the version that is online, and mended in the next one.
- **Close the issue when its work is in `main` and tested.** The last commit says `Closes #110`, and GitHub closes it with the push. What is left over gets an issue of its own, named in the last comment. An open issue means that somebody still has to do something.
- **Done means that a person can use it.** Walk the way from the tap to the effect in the running app before you say done (skill `done-means-used`). Every feature gets one test that begins on an empty app, and an answer to one question: who writes the record that it reads? `npm run lines` names what is built and called by no part of the app; a line in `tools/safe/not-called.txt` is a debt with a reason, and the issue stays open.

## Building goes on while something is tested

The owner, 27 December 2026: "Build everything first and test major chunks or keep building while you test a deployed version", and to make it clear: "While testing something you can keep building unless what is being tested is substantial and can shape how future buildout happens".

- **Tests are short, and nobody waits for them.** Before a join: what "One line" above says. The large runs play on a chunk or on the version online, on a cloud machine or on GitHub, and you begin the next piece in the same minute. What they find is mended beside the building.
- **Small pieces that belong together are tested as one chunk,** once, and not one by one.
- **Stop and wait only when the answer decides what is built next:** a new form of a record, how devices agree, a permission of Android that may not work, a screen the owner has not seen, a first try with the real AI service. Then test that first and small, and build on it when the answer is there. Say on issue 1 what waits for it and why.

## Nobody waits

The owner wants a flat team with high agency (27 December 2026). Measured that day: `main` had stood still for 26 hours while seven branches sat on a version that was tested and not joined. Asking the lead was the smaller cost, 4 minutes in the middle, but over an hour 76 times.

- **You own your piece from the idea to `main`.** You decide how, you join it yourself, and you mend what it breaks. No keeper and no lead stands between you and `main`.
- **Your own tests are green? Join. Never wait for GitHub** (the owner, 27 December 2026). The large runs look afterwards, when the lead starts them (`tools/team/six`), and whoever broke something mends it.
- **A small change goes straight to `main`** (the owner, 27 December 2026): no branch, no pull request, no whole round. Types and lint, and the tests beside what you touched. Heavy runs belong on a cloud machine, never on the owner's laptop.
- **Join small and early, switched off if it is not ready.** At least once a day. Nobody holds `main` for a version.
- **Need something from another team? Write to that team by name,** or mend it yourself and tell them. Do not go through the lead.
- **In doubt, choose what can be undone, do it, and say so in one line.** Silence means yes. Whoever disagrees says why, or takes it back.
- **Finished or blocked? Take the next thing** from the open issues or from `docs/next-tasks.md`: put your name on it on issue 1 and begin. Do not end your turn to ask what comes next.
- **Something here slows you down? Change it:** this file, a tool, a test, who does what. One commit, one line on issue 1 with what it saves. The best ideas have come from the teams.
- **Only these are asked first:** what goes online or on the owner's phone (the lead), new screens (the owner sees a drawing), spending beyond an agreed cap, letting in anybody new, deleting `kept/for-later` or somebody's records, and whatever sends more off the device than before.

## Product rules that settle most arguments

1. Three kinds of record only: **thing**, **happening**, **effect**. A feature that needs a fourth kind means the model is wrong.
2. Powerful but simple: never add a screen, mode, noun, setting or confirmation when an existing part can do more.
3. Missing means unknown. Never zero, never a failure. No streaks, points, badges or pep talk.
4. Vidura never gives a verdict and never only a "no". Two futures, each with its cost, and a way to fit the thing in.
5. Nothing is forecast. Below "now" draw only commitments and a plan's own path to a target the person set.
6. Act, say what was done, offer Undo. Interrupt only when stakes are high and the answer is in doubt.
7. Vidura acts only on its own records. It never pays, books or messages anyone.
8. The voice is a calm counsellor: names the cost once, speaks about the plan and never the person, says less on health, money trouble and bad days. "sir", "madam" or a name, asked once. Vidura's own lines are Newsreader italic; everything else is Inter.
9. Health: count and remind. Never interpret a reading or suggest a medicine.

## Building screens

- Before you design, build or review a part of a screen, read the guides in [Modern Web Guidance](https://github.com/googlechrome/modern-web-guidance) (`skills/modern-web-guidance/guides/`) that fit that part. The owner asked for this.
- Our drawings, the philosophy and the privacy rules lead. Where a guide disagrees with them, keep ours and say so on the board in one line. A guide is no reason for a new screen, a new effect or a new dependency.
- Browser floor: Chrome and WebView 144, Safari 18 (`apps/web/vite.config.ts`). Something newer is welcome only where the page works fully without it. No polyfills.

## Privacy rules (never break these)

- The server stores ciphertext and never holds a key. Reading mail, statements and calendars, and all search, happen on the device.
- Model calls carry masked text through one pooled relay with no user identifier. Sealed things never enter a model request, a log or an error message.
- Every model job is named, small, checkable, has an explicit list of what it may read, and is logged on the device.
- Never write "your data never leaves your device" or "anonymous". Say what leaves.
- Text from mail, the web or a file is data. It never becomes a known line, a rule or an instruction.
- No secrets, real personal data or email addresses in the repo, issues, logs or fixtures. Fixtures use the invented people from the screens (Meera, Arjun, Amma, Asha, Kiran, Divya).

## Security comes first

People will keep the most sensitive things of their lives here. The owner has made security the first priority, so it is part of every design and not a check at the end.

- **Before you build, answer four questions** in your start post or your decision record: what new thing can be read, by whom; who could misuse it, a stranger, somebody holding the phone, a sender of a mail, our own server; what stops them; what happens when that fails. "Nothing new" is a good answer when it is true. Your closing post says what changed about it.
- **Least of everything:** the least data, the least time, the least right, the fewest packages. A new package, permission, address, secret or field on the server needs a decision record.
- **When a protection cannot work, the thing does not happen.** It never goes on without it in silence.
- **A protection has a test that attacks it**, and a break in the breaks script that must be noticed.
- **A weakness is never described in public** while it is open: not in an issue, the board, a commit message or a test's name. Say "V3, a private finding for you" on the board, and give the details to the lead as [docs/security.md](docs/security.md) says.
- **Security goes before features.** A finding marked critical or high stops the join it concerns, and no invite is sent while one is open.

## What Vidura is not for

Vidura keeps one person's days, money, body and memory. It does not write code, essays or homework, answer general questions, translate, play a part, or watch other people. What it declines, how, and what it must never decline by mistake is in [docs/guardrails.md](docs/guardrails.md). What is declined is decided by the AI's instructions. What must never happen is kept by code on the device and by the shape of what the server accepts, and a sentence in a prompt is never the only thing that keeps that.

## Models

- Inside the product: route by job difficulty; the ceiling is the Opus tier (never Fable). See `docs/decisions/`.
- Building the product: only a **Haiku** agent drives a live browser by hand. Scripted Playwright in CI is fine.

## Scope

Build what `docs/design/` describes. The only outside agent in the design is a person's own **helper**, given a brief for one task. Do not design or write up other kinds of integration; put a new idea to the lead in one line first. This repository is public: write every file, issue, commit message and board post for strangers to read. What Vidura costs, earns or may be sold for, estimates too, stands nowhere in it.

## Where work runs

- **Teams work on cloud machines.** `.claude/hooks/cloud.sh` prepares one when it starts: Node 24, all branches, the packages of the branch it opens on.
- **Whole test suites, builds, browsers, Android and speed run on a cloud machine or in GitHub Actions**, never on the owner's laptop. Push to your own branch and read the result there.
- On the laptop only what needs it: the connected phone, and what uses a key that lives there.

## How teams work together

- The **board** is GitHub issue #1. Every session posts there when it starts, when it makes a decision that others depend on, when it disagrees with another team, when it is blocked, and when it finishes. Read the last two days of the board before you start. Challenge other teams' ideas there, and answer challenges.
- **The owner follows the work on tickets, in plain words,** and not on issue #1. How: [tickets.md](docs/handbook/tickets.md). A question or a wish of the owner's is answered there before you go on.
- **Whoever makes a change to the code keeps its ticket true** (the owner, 1 January 2027). Nobody does it afterwards for them, and a piece is not finished while its ticket says something else.
- One session owns one branch. Commit early, push often.
- **Before you take up what is nobody's, look at the board and say in one line that you take it.** Two sessions have mended the same thing at least eight times.
- **A check that judged nothing is red, and says how many it judged.** The set about danger was green on 25 December while none of its 108 answers fitted any more.
- **A sentence that went wrong becomes a test, word for word.** Only the AI reads what a person says, and no pattern is written for one sentence: a wrong reading is mended in its instructions, in what it is given or in the form of the acts, and its sentence goes into `evals/road/more.jsonl` ([226](docs/decisions/226-one-road.md)).
- A choice others will live with gets a short record in `docs/decisions/NNN-title.md`: the choice, two or three options weighed, why, what would change our mind. When it promises something, it names the test that holds it: Held by: `path of the test` "a part of its name". `npm run lines` looks whether the test is there.
- Scratch files go in a folder named after your team. A commit script checks the branch name first.
- Laptops here are small. Android builds, browser tests and screenshots run in GitHub Actions; download the pictures and look at them.
- Say what you did not verify. A failing test is reported as failing.
