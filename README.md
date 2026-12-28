# Kept for later

This branch holds the work of 72 old branches, packed on 27 and 28 December 2026, so that the list of branches stays short and nothing is lost. Some of them may still stand as branches too, until the owner deletes them. Nobody builds on it, joins it into `main` or deletes it.

`may-go.txt` lists those that still stood on GitHub on 28 December, with their last commit, for the owner to delete.

The last commit of every branch below is a parent of a commit here. So each old branch can come back exactly as it was, with its whole history.

## Bring one back

Take its commit from the tables, and make the branch again:

```
git fetch origin
git switch -c build/issue-139 00b284f112a7
```

Pictures and links on the tickets lead to these commits too, so they stay when the branches go.

To look only, open the commit's link: it shows all files as that branch had them. All full numbers stand in `branches.tsv`. The pictures also lie here as files, in `pictures/`.

Work from before 27 December reads sentences by patterns. `main` lets only the AI read them (issue 192), so take the idea and the tests over rather than the old reading.

## For later: good work that is not in `main`

| Branch | Last commit | What it holds | Where it stands |
| --- | --- | --- | --- |
| `build/issue-139` | [00b284f1](https://github.com/aasish-r/vidura/tree/00b284f112a77cb41f3abfaf4d85448e31d679c8) | The iPhone app. In Apple's simulator it rings while closed and files "Done". | Issue 139. Take `main` in first (it is from 26 December), then the walk, the planted faults and the archive by hand in its workflow. The steps at Apple are on issue 1. |
| `build/came-true` | [d02cd0ef](https://github.com/aasish-r/vidura/tree/d02cd0ef962eec2b35967c466538ac5330e16716) | Looking back at whether advice was right, and what usually happens to people. | Finished, never joined: the owner wanted to read the examples first. Decisions 183 and 184 are on it. |
| `build/told-once` | [ac59a36f](https://github.com/aasish-r/vidura/tree/ac59a36fff10ea087e3571775451ed01eb6a089b) | A stricter test: every order of marking a dose, also for a medicine that was told only once. | Issue 166. One test file. It was red before that issue was mended, and is not known to have been played since. |
| `blind/care` | [867bd983](https://github.com/aasish-r/vidura/tree/867bd98369b3cf1cbd6ed411e7d6faaa8583c773) | Results of a blind list for hearing an emergency. | Put aside with help in danger. The sentences are on `kept/emergency-test-sentences`. |
| `build/two-versions` | [f12215bd](https://github.com/aasish-r/vidura/tree/f12215bd8860491fcff8d6d86a9316656bf891bb) | A tool: opens the records of the version online with the next one, on two devices. | For use before a new version goes online. `apps/web/e2e/two/README.md` on it says how. Run by hand, in no workflow. |
| `build/group-measure` | [630b0b14](https://github.com/aasish-r/vidura/tree/630b0b148eb2c162718f0a354255f5d618f5c59b) | A tool: a small Android app that measures how often a sleeping phone may look. | It gave the numbers in decision 218. For a night on a real phone. It never goes into `main`. |
| `build/voice-unseen` | [61482241](https://github.com/aasish-r/vidura/tree/6148224187e3ec026515dc75b610f14ef5d34662) | Sentences the AI had never seen, with what should come of them, and the real AI's saved answers, for measuring the reading again without paying twice. | Issue 192. `evals/road/unseen/README.md` on it says how. Whoever mends the AI's instructions does not open the half in `held/`: a sentence that was read is used up. |
| `build/both-roads` | [0868a3c8](https://github.com/aasish-r/vidura/tree/0868a3c8691463ec84e3c699b97b6ce869745e64) | A tool: plays those sentences through the whole app, with the saved answers or with the real AI. | Issue 194, C4's comment. `evals/road/both.mjs`. The old road is gone, so only its `--road one` still has a sense. |

## Put aside by the owner, or kept as a mark

| Branch | Last commit | What it holds | Where it stands |
| --- | --- | --- | --- |
| `kept/money-mail-health-emergency-help` | [ae83028e](https://github.com/aasish-r/vidura/tree/ae83028efe7f0b84456e6411f89a13a6066ca076) | Money, mail, health and help in danger as `main` had them on 25 December. | `docs/kept.md` in `main` says how to bring them back. Most of it has come back since; help in danger has not. |
| `kept/unfinished-emergency-help` | [b8406e8c](https://github.com/aasish-r/vidura/tree/b8406e8c1bb49cd24cdef19db6096981cbae05be) | The newest kinds of help in danger: threats, missing people, water, cold. | Begun and stopped. |
| `kept/emergency-test-sentences` | [e7adf27f](https://github.com/aasish-r/vidura/tree/e7adf27fc5585d7f37d5d00a83ce0358403747a9) | 120 blind sentences about danger. | Finished, a set for tests. |
| `kept/unfinished-allergies` | [fdc7751c](https://github.com/aasish-r/vidura/tree/fdc7751c7662b440cf6ead194cd653aadd73570a) | What somebody must not have, said where it is filed. | Put aside by the owner. |
| `kept/unfinished-bank-mail` | [f8777256](https://github.com/aasish-r/vidura/tree/f8777256b061f316fd63dc0b65d363d0816fc53a) | The first form of the mail of banks. | A later form is in `main` (decision 170), so nobody needs it for the mail. |
| `kept/unfinished-health-reports` | [9d16033a](https://github.com/aasish-r/vidura/tree/9d16033ac6d8979942c760ec62a629577cf009b3) | The reports of labs. | A later form is in `main`. `build/lab-reports` holds this one whole. |
| `kept/many-languages` | [6637877c](https://github.com/aasish-r/vidura/tree/6637877cbadee8e9d7caca2e557c92245b867ba4) | Vidura in seven languages, before it became English only. | Every commit is in the history of `main` (issue 183). |
| `kept/reading-by-rules` | [0f49834d](https://github.com/aasish-r/vidura/tree/0f49834d624c231eb81ed82ca40a4742ef61c794) | The old reading of sentences by rules, before only the AI reads. | Every commit is in the history of `main` (issue 192). |

## Pictures and drawings

| Branch | Last commit | What it holds | Where it stands |
| --- | --- | --- | --- |
| `pictures/before-after` | [5a0eae50](https://github.com/aasish-r/vidura/tree/5a0eae500927a0edd8b7ad6c95b682b74f857a34) | The way in which nothing moves, and the two limits | Shown on issue 1, 143. |
| `pictures/calendar` | [4123009e](https://github.com/aasish-r/vidura/tree/4123009e31b2dbeb361ca49be85ea35048281bdc) | The clash is said, and no single letters in the phone's week (#140) | Shown on issue 1. |
| `pictures/calendar-week` | [29a0410e](https://github.com/aasish-r/vidura/tree/29a0410e6f428eb5c04ebc4c2f1e0e281d563d21) | The calendar offered on the week, drawn for the owner | Shown on issue 140. |
| `pictures/early` | [76ffa33c](https://github.com/aasish-r/vidura/tree/76ffa33c0450c64503808357fc14f9b51128a715) | Pictures of the first page and the page of an invite as built (#145) | Shown on issue 1, 145. |
| `pictures/empty-track` | [eda6470e](https://github.com/aasish-r/vidura/tree/eda6470e6055aec0911828f1d36fd8c19b270677) | A better empty Track page, drawn for the owner | Shown on issue 182. |
| `pictures/extension` | [36b9122f](https://github.com/aasish-r/vidura/tree/36b9122f86ec188907e7eaee5f0223613c8b31ad) | The small window of the extension, as the owner approved it | Shown on no issue. |
| `pictures/extension-built` | [18c14042](https://github.com/aasish-r/vidura/tree/18c14042ed593f01697acebe79d9d803fd3b6ba7) | Extension 0.2.1 and the page of Time beside it | Shown on issue 189, 193. |
| `pictures/focus` | [5aa280f4](https://github.com/aasish-r/vidura/tree/5aa280f4e301f30466f2b79254347e16c959ebb9) | Focus, and what pulled you away: as the owner approved it | Shown on issue 191. |
| `pictures/focus-built` | [859abb99](https://github.com/aasish-r/vidura/tree/859abb992e1578c895dad225725d5b603d71fe2b) | Pictures: focus as it is built (#191, #144) | Shown on issue 144. |
| `pictures/groups-2026-12-27` | [d389a791](https://github.com/aasish-r/vidura/tree/d389a7919199cc1ec163f0a70c3661e782c1f4db) | Drawings: joining a group, asking it, and several groups side by side | Shown on issue 169. |
| `pictures/medicine-card` | [7636f1b1](https://github.com/aasish-r/vidura/tree/7636f1b1e5d29a45b304c3871276b83f7e27d242) | "Until now", and a colon behind whose it is (#192) | Shown on issue 192. |
| `pictures/resting` | [06394a17](https://github.com/aasish-r/vidura/tree/06394a17e49b843392fc22eecc4ad1dd7c8e7d0b) | Pictures of Track with the medicines of today, light and dark (#142) | Shown on issue 1. |
| `pictures/track-goals` | [51bc1660](https://github.com/aasish-r/vidura/tree/51bc1660492f1e0f8781eae8cae0216b44566320) | Track: Goals, a goal and a line, from the first day, beside the drawings (#184) | Shown on issue 184. |
| `pictures/track-ideas` | [2dcdc7f8](https://github.com/aasish-r/vidura/tree/2dcdc7f8dec0492e90959e68d45db1c0cc0e80ac) | Time with its gaps, the past brought in, a week touched: drawn for the owner | Shown on issue 1, 186, 187. |
| `pictures/track-money-body` | [f651a446](https://github.com/aasish-r/vidura/tree/f651a446cb2dd6b90ffd0a5cda44c0893e6a75b1) | Money and Body with none, one, two and months of records, beside the drawing (#184) | Shown on issue 184. |
| `pictures/track-past` | [ad53272b](https://github.com/aasish-r/vidura/tree/ad53272bdda5fb0b3fe66e8c2f676d3596c9d510) | Bringing in the past, beside the drawings (#186) | Shown on issue 1, 186. |
| `pictures/track-seven` | [3c836fdb](https://github.com/aasish-r/vidura/tree/3c836fdbe70ae540ffeabdfc9a2bbd34e87e3bd2) | The seven screens of Track, drawn and as they are today, with invented people | Shown on issue 184. |
| `pictures/track-time` | [8b59780a](https://github.com/aasish-r/vidura/tree/8b59780afc2a093eb11ee58b2a76716c7dac5040) | Time that starts with distracting apps, drawn for the owner | Shown on issue 185. |
| `pictures/track-time-built` | [a276af35](https://github.com/aasish-r/vidura/tree/a276af35cdb073b98abd044a6032a5d22532235d) | The page of Time with none, few and months of records, beside the drawings (#185) | Shown on issue 1, 185. |
| `pictures/week-back` | [6e869a70](https://github.com/aasish-r/vidura/tree/6e869a70e65cdda977e5df60a74e3de15e404074) | What was different in a week, on the week itself: drawn for the owner | Shown on issue 185, 187. |
| `pictures/week-different` | [0e434666](https://github.com/aasish-r/vidura/tree/0e4346664bd7ef330c027451745352b79cfaeb4f) | The past week with its strips (#187) | Shown on issue 187. |
| `pictures/yes-2026-12-25` | [2c638315](https://github.com/aasish-r/vidura/tree/2c638315377c60572c757bcd40af0e82b6bece1f) | The pictures the owner said yes to: before and after a yes, what has gone in, the first page | Shown on issue 143, 144, 145. |

## Notes of the teams

| Branch | Last commit | What it holds | Where it stands |
| --- | --- | --- | --- |
| `status/stopped-2026-12-26` | [71d340ce](https://github.com/aasish-r/vidura/tree/71d340ced27bf6c1610f2280bfb0f2046341afc9) | `STATUS.md`: where everything stood when building stopped on 26 December. | Issue 194 and `docs/next-tasks.md` are newer. |
| `architect` | [2936b9b7](https://github.com/aasish-r/vidura/tree/2936b9b7c8aced693e566ea1299681f52f1973f6) | The architect's proposals 001 to 091. 088 to 091 were not begun. | The links on issues lead to this commit. |
| `security` | [c1eceed3](https://github.com/aasish-r/vidura/tree/c1eceed3edd6bf77bdcbb0d018448bc74277e029) | The pages of the security review, neutral by rule, and the threat model. | The links on issues lead to this commit. |
| `unblock` | [11db77f7](https://github.com/aasish-r/vidura/tree/11db77f7fe4041d65d943909faa44fee10f1bd76) | The keeper's notes of each round. | Written last on 26 December. |

## Overtaken: something newer took its place

| Branch | Last commit | What it holds | Where it stands |
| --- | --- | --- | --- |
| `build/story` | [69d7d161](https://github.com/aasish-r/vidura/tree/69d7d161b11017c32425801387a27f1cf96c3e21) | An older first page that tells a story, with older collections in it. | `main` has the page that came after it. Holds `build/early-page` whole. |
| `build/early-page` | [cf180aeb](https://github.com/aasish-r/vidura/tree/cf180aeb369143e6923aa0ef7db761c48b8b2f8e) | An older first page for the early version. | Inside `build/story`. |
| `build/easy-in` | [f0076f75](https://github.com/aasish-r/vidura/tree/f0076f75ce967ea2fb53563d471705c815ff6eaa) | An older way in, with a guest's part and a second way by Google. | Replaced by "Continue with Google" (issue 171, decision 211). |
| `build/issue-159-narrow` | [2d2e98a8](https://github.com/aasish-r/vidura/tree/2d2e98a89177d255f1b29ff9c39a765dfbe960c8) | One tablet in the place of another, read by patterns. | Issue 159. Replaced by another rule. Its tests may be of use as examples. |
| `build/in-place-of` | [263a079b](https://github.com/aasish-r/vidura/tree/263a079bdbb7c29c51e8e1ee4349815f3167d4b2) | A trial of the same. | As above. |
| `build/track-time` | [62761528](https://github.com/aasish-r/vidura/tree/6276152863381b079a3d95f2e547b8c10ca1d6eb) | A first form of the page of Time. | Replaced (issue 185). |
| `build/who-was-meant-half` | [04f22548](https://github.com/aasish-r/vidura/tree/04f2254885d7a54040ef664438459d8ae9074a95) | One place for who was meant, half done on 25 December. | Something else took its place in `main`. |
| `build/road-debts` | [533d91de](https://github.com/aasish-r/vidura/tree/533d91de6047cb1875f338b804b9edfa8a8d75c1) | A first way of settling a debt that is paid back. | `main` does it in a later form (issue 192, A4). |
| `build/old-road-out` | [35a0850c](https://github.com/aasish-r/vidura/tree/35a0850cec491fd5c8946ec8300ccc97b8b68e29) | The first half of taking the old reading out of the engine. | Finished in `main` in a later form (issue 192, A7). |

## In `main` already

| Branch | Last commit | What it holds | Where it stands |
| --- | --- | --- | --- |
| `build/road-and-card` | [14390ee7](https://github.com/aasish-r/vidura/tree/14390ee7909e72f90a812c76cf35e41ab68eb34b) | The one road and the card of a medicine, joined. | `main` has both, newer. |
| `build/lab-reports` | [20622b6a](https://github.com/aasish-r/vidura/tree/20622b6aa626ef009c547cb19ede50efe1bfa599) | The reports of labs. | Joined with 0051ee24. What differs has a later form in `main`. |
| `build/issue-114-two` | [908129da](https://github.com/aasish-r/vidura/tree/908129da7cd5f5bae5234f4dae03b70f3c6fcbd5) | Two tablets for two people in one sentence. | `one-take.ts` in `main`, in a later form. |
| `build/three-letters` | [da774441](https://github.com/aasish-r/vidura/tree/da774441fca908c5f057f8d054497b5f371d7e00) | Medicines with short names. | Joined. |
| `build/hunt` | [a5771567](https://github.com/aasish-r/vidura/tree/a5771567dd461574234d8077e11c7217441abbf0) | Scripts that hunt for sentences read wrongly. | `evals/hunt/own-days-and-whose`. |
| `build/tablets-side-by-side` | [dc2cb601](https://github.com/aasish-r/vidura/tree/dc2cb60138587da17e98ff49cdd625ec2db730f3) | Sentences about tablets on two versions. | `evals/hunt/tablets`. |
| `tools/blind-0526` | [b1314499](https://github.com/aasish-r/vidura/tree/b131449998901be04437775573a2334354b27e00) | A blind reading on medicines, to play again. | `evals/hunt/blind-0526`. |
| `try/two-medicines` | [ae58d980](https://github.com/aasish-r/vidura/tree/ae58d98026f5a206fbb741d944dc0e2dfdd48d62) | Sentences with two medicines. | `evals/hunt/two-medicines`. |
| `build/hindi-fault` | [f05b869b](https://github.com/aasish-r/vidura/tree/f05b869b446ca4037407bf8043d8913ab88d4c95) | One planted fault. | In `main` in a later form. |
| `build/voice-models` | [017c2c5d](https://github.com/aasish-r/vidura/tree/017c2c5d5a311babe1415c08afefd2bc9ac985c5) | Small models tried for reading on the phone, with their answers. | Decision 185 and its answers are in `main`. Only the workflow that ran them is not. |
| `build/places-probe` | [65a95eb1](https://github.com/aasish-r/vidura/tree/65a95eb12f572e534d49f2b723e8363d78a207a9) | A check of reminders by place after a restart. | Every line is in `main`. |
| `build/speed-usual` | [d582d046](https://github.com/aasish-r/vidura/tree/d582d04609c1d2ce4458404cac3fb3700caa7b44) | Versions measured in turn on one machine. | The tool is `apps/web/e2e/speed/compare.mjs`. |
| `build/speed-two` | [74f382fe](https://github.com/aasish-r/vidura/tree/74f382fe9cfb6a792cf4edcef4ce685776b1c6d9) | The same, other versions. | As above. |
| `build/speed-six` | [8730a457](https://github.com/aasish-r/vidura/tree/8730a4579ddfb68b1ed2d91105561d57f100b496) | The same, other versions. | As above. |
| `build/speed-k1` | [fc592e9e](https://github.com/aasish-r/vidura/tree/fc592e9eecf7225ded363079b9910494f4e2f2dd) | The same, other versions. | As above. |
| `dependabot/gradle/apps/android/gradle-3853aacd9e` | [5f175518](https://github.com/aasish-r/vidura/tree/5f1755181aff175d3fdde34eca994e7bf37944d5) | Two updates for the Android build. | Every commit is in `main`. |
| `try/duet-push` | [293d5259](https://github.com/aasish-r/vidura/tree/293d5259493c8e880eb522cf5b0276c360f66c85) | An empty test of pushing. | Nothing in it. |
| `build/focus-road` | [62a7627a](https://github.com/aasish-r/vidura/tree/62a7627a36975dbb0ac55b66093e6ab1eb584e8b) | Focus said in words. | Joined on 27 December by way of another branch (issue 191). |
| `build/one-dose` | [8bc954e8](https://github.com/aasish-r/vidura/tree/8bc954e86debdf3405d0f819e6e5f67b0323d9f4) | The same dose said on two devices apart stands there once. | Joined on 27 December, decision 181. |
| `build/tablets-together` | [59872bfa](https://github.com/aasish-r/vidura/tree/59872bfa596330440b7b5fd8df8d9eb6934b9bbb) | Four pieces about tablets, joined. | The medicines in `main` hold them. Only the piece of `build/issue-159-narrow` is not there, see above. |
| `build/switched-on` | [78248d95](https://github.com/aasish-r/vidura/tree/78248d9593d62a46b17966c02fc844b91406724e) | Groups, files in the cloud, rings in a browser and the first page switched on. | Joined on 27 December. What differs was only for single test runs. |

## Add another

Make a merge commit whose files are those of this branch and whose second parent is the last commit of the old one, and write a row above:

```
git switch kept/for-later
git merge -s ours --allow-unrelated-histories origin/<old branch>
```
