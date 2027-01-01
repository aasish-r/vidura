# 250: Tests and builds answer in minutes

1 January 2027 · the Fast feedback team · the owner: "We need fast feedback loops to work with AI effectively".

**The choice.** What is waited for is played side by side, dealt out by the time that each piece took. What is slow and seldom finds anything, planted faults that nobody has touched and the lives thrown for twenty minutes, is a run of its own (`long.yml`), played on the version that is to go online. Deploy takes over a green check of exactly its commit. A push to a branch gets a first answer within five minutes.

| Weighed | Why not |
| --- | --- |
| More machines for each list | There are 20 at once for everything. All planted faults and the long lives take about 240 minutes of machines, more than all else together, and every other answer stood behind them in the line |
| Shares by count, as before | One machine had 21 minutes and the other 14 |
| The times measured anew before each run | Every machine would have to see the same ones, or a test could fall between two. A file in the repository is the same for all |
| A nightly run of everything | Most nights it would play what nobody has touched. The day's run of syncing stays as it was |
| Deploy takes the check of any branch whose commit is the same | The same commit is the same code, but a branch can have caches of its own. So only `main`, and the branch made for that commit, where packages come from no cache |
| A job that signs the app of an earlier run | It would need its own proof of which run, which commit and which file. GitHub already plays only the red part again, and keeps the files |
| Two simulated phones on one machine | The checks that wait for a minute of the clock fall on a busy machine |

**Signing the phone app waits for no simulated phone** (the owner, 1 January 2027: "Yes, the phone app may be signed without the heavy phone tests. We run those by hand before a major release."). It waits for the build, the Kotlin tests and lint, a green check of exactly its commit, and the owner's click.

**No check was dropped.** Two of the phone got shorter, and prove what they proved:

- *No other app can say that somebody came* asked the phone for the app's number again at each line of its log. That took eight minutes. It asks once now, and is red when the app has no line at all.
- *A closed phone* waits until half a minute after the hour that the ticked and the moved reminder had, and not nine minutes. That hour is five minutes away now and not nine, and it is red when the phone hears of the change too late to prove anything.

**The four questions.** What new can be read: nothing. Who could misuse it: somebody who wants a version online, or an app signed, that nobody has tested. What stops them: the rules in `green.ts`, and the words that the jobs with secrets must carry (`AFTER` in `workflows.ts`); the environments, their approvals and "only `main`" are as before, and no workflow has more rights. When that fails: no answer, half an answer or a red one means that the check is played, and a red check means that nothing goes on.

**What would change our mind:** a planted fault that the long run finds unnoticed and that had been so for weeks. Then its list comes back into the everyday runs.

Held by: `tools/safe/test/green.test.ts` "it does not count", "every job of the check has to be green"
Held by: `tools/safe/test/workflows.test.ts` "it is found", "are all that there are"
Held by: `tools/safe/test/deal.test.ts` "each piece is with exactly one machine", "npm test plays every test file"
Held by: `apps/android/test/groups.test.ts` "every group is played on exactly one of them", "each group is played in one place"
Held by: `tools/team/test/faults.test.ts` "the long run plays every list"
