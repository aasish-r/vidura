# 249. The deep look through the whole code: what was decided without the owner

1 January 2027, the Deep look team. The owner, on 31 December: "let's go through the code deeply and throughly and fix any design issues, redundancies, architecture issues, limiting beliefs etc which are holding us back. If something is small wnough that you can decide on go ahead and implement and log a decision for me to check. Where something needs me wait on decision from me."

Nine readers brought 100 findings. Each one that led to a change was first tried by somebody who had not found it: a test that was red for the reason given, or the code read again. What did not hold was dropped. What the owner decides stands as a question on the ticket and was not touched.

Held by: `packages/assistant/test/road.test.ts` "a long list of people", "looks like a sign of ours"; `packages/assistant/test/jobs.test.ts` "differ only by an accent"; `packages/assistant/test/kinds.test.ts` "are no death"; `tools/safe/test/sets.test.ts` "with one stale answer"; `packages/engine/test/shelf.test.ts` "has one Undo"; `apps/web/e2e/world/groups.spec.ts` "same six digits"; `apps/web/e2e/world/world.spec.ts` "sealed: typed into the lock"; `apps/web/e2e/one-way.spec.ts` "at another address of ours"; `apps/front/test/front.test.ts` "as long as the relay takes".

Everything here is taken back by reverting the commit that its row names.

## First piece

| What | Why |
| --- | --- |
| "Park at P2" stays "P2" | Our signs for people look the same, so a parking level came back as somebody's name |
| José and Jose in one sentence are two people | The name without its accent was also what the spelling was kept under |
| "Dad's car ... I can't ... yet" is weighed like any choice | A pattern took it for a death. Now it counts only where the AI heard something painful too |
| One stale saved answer no longer switches off the judging of 167 others | It is named and left out. Above one in twenty the set is red, as before |
| The set of the one reader sends names under signs, as the app does, and the 143 real answers of 31 December are played on GitHub too | It measured an easier question than the one that is asked |
| In a group, Undo after choosing between two wordings brings both back | Two changes were written, and only the second was given back |
| An invitation to a group is still there after looking at another page | It was forgotten as soon as it had been read. It stays in the memory of the open page only, for ten minutes at most; on the device it is taken away as before |
| "Forget it" under a sealed number asks first | It was the only "Forget it" that did not, and nothing brings such a number back |
| At an older address of ours nobody new can begin; one line leads to vidura.day | What somebody wrote there reached no other device (240). Whoever has records there goes on |
| Two private findings, both small | The details are with the lead, as [security.md](../security.md) says |

**What would change our mind.** For the older address: somebody new who has to begin there. For the 1 in 20: a set in which the few stale rows are the ones that matter.
