# 087 Money said for the work somebody took on becomes a loose note

**When: before the first invite, better with the next version. Size: six lines, two tests, one planted fault; the patch is there.** For V1, or whoever is free after the version.

**What is wrong.** The owner's order in #142: "spent 200 dollars on the website for my project" is kept with that project, and "how much have I spent on the project?" is answered. It works, and only for a **goal** or a **project**. The app's main way to begin something, "Take on the Meridian website, 14 hours, due the 20th", makes a **task**. For that one nothing of it works.

**Proof:** [`087/kept.mts`](087/kept.mts), on `main` 50cad435, from an empty app. The work is taken on and "Keep this plan" is pressed.

| Said next | Today, a model reads | Today, the phone alone | With the patch, both |
| --- | --- | --- | --- |
| "Spent 200 dollars on the Meridian website" | a note | "I did not understand it" | "$200 for Meridian website, today." |
| "It was 250, not 200" | the note changes | not understood | $250, and Undo brings $200 back |
| "Spent 40 dollars on the website" | a note | not understood | asked once: Meridian website, or only a note |
| "How much have I spent on the Meridian website?" | "I do not count spending, only what belongs to a plan of yours." | the same | "$250 for Meridian website so far. I count only what you told me." |

The fourth answer is the worst one: the person has just made that plan with Vidura.

**Why no test saw it.** [Who writes the record that it reads?](https://github.com/aasish-r/vidura/blob/main/AGENTS.md) **No part of the app writes a `project`.** It stands only in the example life. The app writes a `goal`, and only for something that is saved for or that a model calls a goal. `plan-money.test.ts` puts its projects on record by hand.

**The cause,** one line: `plans` in `turns.ts` holds goals and projects.

**The change,** tried: [`087/work.patch`](087/work.patch). An open task of two hours or more is a plan too. "Pay the electricity" is an errand and stays none. The task's page gets one row, "Spent: $250", and nothing where nothing was told. No new kind of record, no new field: the payment hangs on the task by the same `serves`.

**For I1, at #144:** the hours have the same question. "Worked 3 hours on the Meridian website" has to find the task, and the drawing's "project" will nearly always be one. `isWork` in the patch is the one place for both.

**Checked:** with 087 and 088 together on 50cad435: types, lint, and the tests of `core`, `assistant` and `engine`, 2,742 green, none red, one skipped. `same-sentences` on 3,433: none differs, and hardly one of them is such a sentence. The patch fits `build/files-kept` too, and meets `build/by-thursday` in one line. Two faults planted by hand, one in each patch, are noticed. Not run: the lists of planted faults, pages, Android, a model.

**Left out on purpose.** Money for work that is done already: today's rule leaves finished goals out as well. An appointment ("spent 80 on the birthday party"): it stays a note.

**Beside it, small (#160):** "Spent $40 on lunch", then "No, 45". The note says $45, rightly. The answer says "It is **₹45**, and I have changed it." The answer takes the home currency and not the note's ([`087/note.mts`](087/note.mts)).

**The four questions:** nothing new is read, kept or sent. The names of plans go into no request to a model, I looked. Whoever holds the unlocked phone sees the sum on the task's page.
