# 071 What a join changed in what Vidura says can be seen in a quarter of a minute

**When: now, while everything is being joined. Size: an hour.** For whoever holds `evals/hunt`, or the keeper. The script is there: [`071/same-sentences.mts`](071/same-sentences.mts), 60 lines, no package.

**What is missing.** Since today a branch joins `main` without a second reader. Tests say whether what somebody thought of still holds. Nobody sees what **else** changed. And whoever settles a clash in `turn.ts` has no way to show that only their own sentences are answered differently.

**What it does.** It plays the same sentences under two checkouts, with the same clock and the same dice, on a life with two medicines, an appointment, a reminder and a payment. Then it prints each sentence where something differs: what is said, what is asked, what is filed, what rings in three days. The sentences are those of our evaluation sets, 6,050, and any of your own.

**Proof.** 2,323 sentences each, 306 of them mine about places and medicines, against 28761d12:

| | Differ | What that showed |
| --- | --- | --- |
| `places`, as joined | 132 | 131 are my own about places. Of 2,017 from the sets one: "Remind me when she gets home …", and rightly |
| `choices-switch` | **0** | the switch is off for what the phone reads alone |
| `mail` | **0** | the same |
| `issue-067` | 49 | only lines. Not one record and not one ring |
| `issue-112`, at 09:57 | 109 | buttons with other hours, and one line |

Then `issue-112` 5a1e255a against `main` cb64013b, with the clash settled: 43 of 1,215, all of them its own buttons and lines. **Every reminder by place stayed as it was.** That is what the join had to keep.

On four processors 907 sentences take 13 seconds, so all 6,050 take about a minute and a half.

**It also finds what is older.** While reading these lists I saw "Don't remind me to call Kiran" (072).

**What it costs to leave it.** A sentence that changes by mistake is found by the first person who says it.

**The smallest change.** Put the script into `evals/hunt`, and one line into `AGENTS.md`, "One line": whoever touches how a sentence is read runs it against `main` before the push, and reads the list. A list that is longer than expected is the finding. **No gate and no number:** a join is allowed to change sentences.

**What it does not see.** Anything a model reads: it runs without one. Pages, Android, two devices, speed. One life and one hour of the day.

**The four questions:** nothing new is read, kept or sent. The sentences are the invented ones that lie in the repository.
