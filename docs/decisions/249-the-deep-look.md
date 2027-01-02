# 249. The deep look through the whole code: what was decided without the owner

1 January 2027, the Deep look team. The owner, on 31 December: "let's go through the code deeply and throughly and fix any design issues, redundancies, architecture issues, limiting beliefs etc which are holding us back. If something is small wnough that you can decide on go ahead and implement and log a decision for me to check. Where something needs me wait on decision from me."

Nine readers brought 100 findings. Each one that led to a change was first tried by somebody who had not found it: a test that was red for the reason given, or the code read again. What did not hold was dropped. What the owner decides stands as a question on the ticket and was not touched.

Held by: `packages/engine/test/phone.test.ts` "more than three weeks away rings as well"; `packages/engine/test/bank-and-bill.test.ts` "is one payment: ticked", "after any order of mail"; `packages/assistant/test/road.test.ts` "a long list of people", "looks like a sign of ours"; `packages/assistant/test/jobs.test.ts` "differ only by an accent"; `packages/assistant/test/kinds.test.ts` "are no death"; `tools/safe/test/sets.test.ts` "with one stale answer"; `packages/engine/test/shelf.test.ts` "has one Undo"; `apps/web/e2e/world/groups.spec.ts` "same six digits"; `apps/web/e2e/world/world.spec.ts` "sealed: typed into the lock"; `apps/web/e2e/one-way.spec.ts` "at another address of ours"; `packages/engine/test/one-road.test.ts` "is not opened again by an"; `apps/front/test/front.test.ts` "as long as the relay takes".

**To take something back:** tell a team which row, or revert its commits, the last one first. Each piece stands by itself.

- First piece: `b6516c98f`; the dose that is taken and doubted: `2b2f1b67b`; no deletion of vaults in the deployment: `970319045`.
- Several things in one sentence: the commits on `packages/assistant/src/one-road.ts` whose title speaks of a sentence; Undo after a tap: `9b62b8b7c`.
- Reminders: `917671c53` (weeks ahead), `02c1680ce` (after midnight), `a40968e63` (the answer), `baa941970` (without a connection).
- Money: `85b12a504` with `a2f22555c` (bill and bank), `0d46413ba` (other currencies), `c77bc7d5e` (late bills), `9c93f6fc7` (paying back), `47d3adfd3` (kinds).
- Taken away: `25f15cb28`, `5d1cd36b5`, `dbda23b30`, `a6c48f997`, `a065a39ef`, `95e428984`, `4a2fc2b41`, `4f0628a54`, `7b86df24d`.
- Our own rules: `41acf9ff4` (sizes), `4c447eaf2`, `ea3a851c0` and `4294c6f1b` (planted faults), `467673eb0` (page tests), `c496833cc` (joining), `0f7966fc0` (decisions).

## First piece

| What | Why |
| --- | --- |
| "Park at P2" stays "P2" | Our signs for people look the same, so a parking level came back as somebody's name |
| José and Jose in one sentence are two people | The name without its accent was also what the spelling was kept under |
| A dose that was taken and doubted in one sentence is not marked. Of two medicines only the doubted one stays open, and the answer names it | It said "I marked nothing" and had marked it |
| "Dad's car ... I can't ... yet" is weighed like any choice | A pattern took it for a death. Now it counts only where the AI heard something painful too |
| One stale saved answer no longer switches off the judging of 167 others | It is named and left out. Above one in twenty the set is red, as before |
| The set of the one reader sends names under signs, as the app does, and the saved real answers are played on GitHub too | It measured an easier question than the one that is asked |
| In a group, Undo after choosing between two wordings brings both back | Two changes were written, and only the second was given back |
| An invitation to a group is still there after looking at another page | It was forgotten as soon as it had been read. It stays in the memory of the open page only, for ten minutes at most; on the device it is taken away as before |
| "Forget it" under a sealed number asks first | It was the only "Forget it" that did not, and nothing brings such a number back |
| At an older address of ours nobody new can begin; one line leads to vidura.day | What somebody wrote there reached no other device (240). Whoever has records there goes on |
| Two private findings, both small | The details are with the lead, as [security.md](../security.md) says |

## Several things in one sentence

Built four times. The first ones did more at once, asked more and had a wide Undo; each time somebody who had not written them found faults, 17 at first, so they were not joined. What joined is the smallest: whatever was done before is done as before.

| What | Why |
| --- | --- |
| What a sentence asks for and is not done is named: "I have not done this yet: ... Say it by itself." | The AI gave every part, and the first kind of them won. The others went without a word |
| Two things to forget go together, with the one Undo of the sentence, where each is clear. Otherwise the first is dealt with as before, and the other is named. Each question about the records has an answer | The second was dropped, and the answer said "Deleted". A question behind a deletion was built and taken out again: nobody saw what its Undo took back |
| "This week I work until 7" says that these are the usual hours from now on, and that the end cannot be kept yet | It said nothing. Hours for some days alone need a shape of record that an older app counts twice: the owner's question. Decided and built since, on 1 January 2027: [257](257-hours-for-some-days-only.md) |
| After a tap on the question of a sentence, "undo" takes back what the tap did. A dose or a payment that the sentence had noted before stays | One Undo takes back a whole sentence. Since a tap can come much later, it opened a dose that was long taken. Where a dose is among what goes back, it is named |

## Reminders

Somebody who had not written it attacked this piece: 5,902 made-up lives, old and new side by side. Every ring of before is there, at the same minute, and none comes twice.

| What | Why |
| --- | --- |
| The phone also rings for what lies more than three weeks ahead: the next ring of each thing, up to a year | Its list held 21 days. An injection each month, or "call the bank" in 25 days, stayed silent if nobody opened the app. A browser keeps its 21 days, because its hours lie at our server: that is the owner's question |
| "Open Vidura once" comes after whatever goes on, also after a task that repeats, and no longer after a course that has ended | It came only after medicines |
| Between midnight and four, a tablet whose hour is just over can be set | The card was refused, with the reason "two rows", which was not true |
| After a change to a medicine on a computer the answer says "once you have opened it there" | It said that the phone rings for it, and the phone may not have heard of the change. Who rings is unchanged and the owner's question |
| A page that is open on the only device rings for a tablet without a connection too | It kept silent because the tablet might have been marked elsewhere, and there is no elsewhere |

## Money

| What | Why |
| --- | --- |
| A bill that the bank told of under another name counts once when it is ticked or said | It was counted twice |
| A payment in another currency stands among the entries, in its own currency | One that came by mail stood on no page |
| A bill that is late and open is not counted as free money | "Not promised yet" jumped up on the day after it was due |
| Paying somebody back, as the bank tells it, ends the debt | It counted as spending once more, and the debt stayed |
| A card's bill is not taken for a deposit of the same sum | The kinds contradict each other |

## Taken away

About 5,000 lines, and nobody who uses Vidura sees a difference.

| What | Why |
| --- | --- |
| The code that worded answers in some twenty other languages | English only since 27 December. 5,085 saved answers came out the same, letter for letter |
| The first plan for sharing, eleven first drafts of pages, forms of the old reader, the machinery for pages that are not built, and the "try it" ways behind switches that are on | Nothing called them, or another part does the same. The rules of who may open records are untouched |
| The answers of December's trials of other models | The results stand in [120](120-the-exam-for-a-cheaper-answer.md) |
| The word in the deployment that could delete all vaults | The vaults are people's since today |

## Rules of our own that only slowed the work

| What | Why |
| --- | --- |
| Three limits of size are red instead of some fifty, with about 5% room; the others are printed | The first release stood still for 76 bytes. The time to open is measured as before |
| A planted fault counts as noticed only when a test found something, and not when it ran out of time | On a busy machine blind tests looked good |
| The planted faults that need the server have other ports | One of their servers stood at 4190, a port that every `fetch` refuses. A third of these faults were "noticed" by that alone |
| Three tests about a moment hold the answer back instead of hoping to be quick enough | Their faults are noticed ten times of ten now |
| Page tests have a minute, and those between midnight and four in India have eleven o'clock | They fell by the clock and not by the app |
| 31 decisions that no longer hold say so in their first line, and a check asks for it | Everybody is told to read the decision that explains what looks odd |
| The pages about how we build and work say what is true today | They sent people to teams and hourly rounds that are gone |

**What would change our mind.** For the older address: somebody new who has to begin there. For the 1 in 20: a set in which the few stale rows are the ones that matter.
