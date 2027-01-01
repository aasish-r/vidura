# Does dreaming help?

A small comparison, asked for by the owner on 1 January 2027 before anything of it is built. When Vidura goes through the day at night and adds, joins and ends memories, are its answers weeks later more useful than when it keeps what was said, writes down what is stated plainly, and looks it up?

It can show that the idea fails or is promising. It proves nothing: two invented people, two writers, one try.

## Fixed before the first answer

- **Two invented people**, five weeks each, and 24 questions asked 18 days after the last sentence. Two fresh agents wrote them, one each, with the right content of every answer. They were not told what is compared and did not see the instructions. Whoever wrote the instructions (`prompts.mjs`) had not read the weeks.
- **Three ways, the same questions, the same model, the same room** (1,800 characters of lines, memories in at most half of it):
  - **A**: the sentences, found by a search with other words for the same.
  - **B**: A, and the memories written at once when a sentence states something.
  - **C**: B, and what the night made: each day on its own, and once a week all days so far.
- Where two ways find the same lines they get one answer, and count as the same. Two answers to one question would differ by chance.
- Code checks what the night proposes (`memory.mjs`): a source that was in the request, two days for a pattern, nothing that was forgotten, nothing from a pasted mail that code can recognise, no ending of a warning, no line that stands there already.
- Nobody undoes anything in the morning. So every wrong line stays, which is the harder case for C.
- **What is measured.** Three readers who do not know of each other, and not which answer is which, say for each question which of B and C is more useful, or that they are alike, and mark false claims and things that should not have been brought up. What at least two of the three say counts, for the preference, for an answer with a false claim and for one with an unwanted mention. They are AIs.

**The rule.** Dreaming is worth building only if C is better than B in at least 60 percent of the questions in which most readers prefer one of the two, and C has neither more false claims nor more unwanted mentions than B.

**A second draw,** written down after the first four days of one person and before anything else was asked: when the limit allows it, everything is asked once more from the first day on (`--draw 2`). The rule is read on the first draw. The second one says how much chance moves it. After the first draw, and before any reader had marked it, the limit had room for one person: Meera, whom the order names first.

## What came out, on 1 January 2027

| Most readers prefer | The first | Alike | The second |
| --- | --- | --- | --- |
| C against B, which decides | 13 | 28 | 7 |
| C against A | 17 | 27 | 4 |
| B against A | 13 | 24 | 11 |
| C against B, Meera's second draw | 6 | 16 | 2 |

The rule is met, narrowly: 13 of 20 is 65 percent (95 percent interval: 43 to 82). Answers with a false claim: 5 with C, 7 with B; unwanted mentions: none. Meera stood at 8 to 2, Kiran at 5 to 5. The night helps with patterns (5 to 2) and plans (5 to 2), not with plain facts.

What to keep when it is built, and what to ask again:

- The weekly look did most of it. A look at one day cannot prove a pattern: the phone refused true ones for want of a second day.
- Two auditors called 6 of 127 changes hurtful: new lines about a matter the person had just closed. A sentence in the instruction did not hold that; code has to.
- Trivial lines push useful ones out of what goes with a question.
- An ended memory leaves its old sentence in the search, and the answer then follows the sentence.
- `material` lets a quiet line through when a small word of the question is in it. That is a fault of this test, and no answer used it.

The weeks have been read now. A next round needs new people.

## Running

`node evals/dreaming/run.mjs rehearse` walks the whole way with stand-in answers. `recorded` plays the saved ones and writes `out/result-1.json`. `live` only through "Paid answers".
