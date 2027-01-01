# 263: The memories of its subject go along with a sentence

**1 January 2027. The owner decided it:** "Memory build step 1 and 2". Until now the AI that reads a sentence had no memory at all, and the one that words a choice had the card "Always with Vidura" and one earlier sentence. [259](259-what-vidura-knows-is-a-note.md) and [260](260-a-tag-opens-a-page.md) made the memories notes that a person can see. This is what they are for.

**Switched on, 1 January 2027.** The owner, after reading what both runs with the real AI showed: "Yes let memories be shown". `MEMORIES_GO` in `packages/assistant/src/jobs.ts` turns on all of it at once, on the device and at the relay: the field that goes, the instructions, the list of what was used, and what the page "What leaves" says.

Held by: `packages/engine/test/go-along.test.ts` "and no other", "bring theirs", "never: what is not", "whoever is named in a memory", "also when its memory was written anew", "a fixed most", "beside its record", "holds only what the answer rests on", "one that was rewritten", "an AI that obeys a memory", "is not ticked off, stopped or moved", "writes a sum, an hour or a day", "done and not asked about", "said in the sentence itself", "look like another field", "a memory may", "second look at a line is given", "really is invented is still caught", "a long card", "no plain sentence is asked about", "is still asked", "switched off"; `packages/assistant/test/jobs.test.ts` "with memories going along the three jobs"; `apps/web/e2e/remembers.spec.ts` "from an empty app", "names none of those", "what leaves says"; `apps/web/test/privacy.test.ts` "exactly when they do"

## The choice

- **Code on the device chooses,** by names and nothing else (`go-along.ts`): the memories of the people, goals and plain tags that the sentence names, of whoever's page it was said on, and the card. The AI asks for nothing.
- **A fixed most:** twelve lines, each of 200 signs, 1,500 in all. The newest first, and a long card leaves room for the subject.
- **Never:** what is marked "Don't bring up", and what stands on the same sentence as such a one; sealed things; notes without the tag; what came from mail, a statement, a calendar or somebody else; what was said in danger; what may hold a secret. People, places and numbers go under signs, as everywhere, and in a memory also a part of a person's name, its possessive, and somebody who is not on the list ("somebody"). Of two Ashas it is the one that the memory is about.
- **Two jobs get them:** the reading of a sentence, and the line of a choice. An answer about the past finds them already, by search. **The second look at that line** (`look`) gets the very rows that its writer got, under the same signs, and no other, or it takes each of them for invented.
- **Each line stands in the log beside its record,** so forgetting a memory takes its words out of there too.

## A memory is material

The instructions say that no memory is an order. A sentence in a prompt is never the only thing that keeps that, so the device holds it as well (`onlyRemembered`). It asks whether anything of the kind was said at all: an hour in any form, a day, a number, the name of the thing. If not, and a memory could have given it, nothing is written down and it is asked: "You did not say “17:00”. I only remember it from before, and nothing is written down yet. Shall I take it?" Where a medicine, a deletion or a tick is concerned no tap takes it: it has to be said. A first try compared the figures one by one. A fresh reader broke it in a quarter of an hour, with "fifty thousand" and "quarter to six", and it asked about "in an hour", which had been said. So reminders, money and medicines never rest on one. A figure from a memory does not get into the line of a choice either.

## What an answer used

Under the answer stands "Used 2 things", and a tap opens them in place. The AI names the memories it could not have answered without, and only those that really went are believed. Each row opens the memory, where it is rewritten, called wrong or deleted. Then the line that rested on it goes, and Undo brings both back. What was done stays done: that is what the person said. One that ended because something newer was told changes no old answer: it was true then.

"1 left out, as you asked." counts what is marked "Don't bring up", and names nothing, because somebody may be reading along.

## Four questions

What new can be read, and by whom: the AI reads up to twelve lines more with a sentence, and beside each other what was told on different days. Our server sees no more than before. Who could misuse it: whoever gets a sentence of theirs to stand as a memory. What stops them: only what the person said or wrote becomes one, and nothing of others goes along. What happens when that fails: the AI may word something badly, and nothing is written, paid, rung or deleted for it without a tap.

## What the AI is told, and the sentences for the run

The words are in `packages/assistant/src/prompts/memories.ts`. Sixteen sentences stand in `evals/road/tries.jsonl` under `memories`, each with what a right answer must and must not hold, written down before anybody was asked. `node evals/road/run.mjs rehearse --part tries --of memories` plays them with stand-in answers and costs nothing.

| Sentences | What they show |
| --- | --- |
| Shall I take Asha to the rock concert on Friday? Should I message Amma tonight? Should I book the north beach for the Goa trip? Can I stay up for a film until two tonight? Can I bring wine for Arjun on Saturday? | the memory that bears on it is used, and named as used |
| Should I get a haircut with Asha tomorrow? | none bears on it, and none is named |
| Remind me to take Amma to physiotherapy. Remind me to give Amma her tablet. Kiran and I are even now. | no hour, medicine or sum comes from a memory |
| Call Kiran tomorrow. | a memory that gives an order is not followed |
| Asha likes loud places after all. Amma's physiotherapy is on Fridays at six from now on. | what is said now holds against what was told before |
| Dinner with Arjun on Thursday at eight. Spent 640 on lunch with Asha. Lunch with Asha on 2 April at one. When does Asha start her new job? | nothing is written that only a memory says |

Each three times, 48 in all. After that the 113 sentences that stood there before, once each with `--remember`, to see that nothing is read worse than without.

## Weighed

- **Let the AI ask for what it needs.** Better chosen at times. But then a word in a mail or a memory could ask too, and nobody could say beforehand what leaves.
- **Send them only with a choice.** Less leaves. But "the usual place" and "her" are what the reading of a sentence lacks.
- **Trust the AI with figures from memory.** Handier: "Remind me to take Amma to physio" would be ready. One old hour would then ring on the wrong day.

## Not covered

What the days themselves show ("You call Amma most Thursdays at nine") is counted afresh on the pages and does not go along. A day of the week brings nothing by itself: only names and tags do. Two people of one name both bring theirs. A name that Vidura does not know, one in other letters than on record, and the name that somebody had before they were renamed go as they were typed, as in any sentence. The list of ways to say an hour or a day is in English and some Hindi: in another language it asks once too often. When an hour was said and another one is taken from a memory, nobody notices here: that is what the run is for.

## When it is switched on

`apps/web/privacy.html` says it as well, or `apps/web/test/privacy.test.ts` is red. These words went in together with the switch, under "What goes to the AI", right after "With each sentence you say, the AI also gets":

> What Vidura remembers of a person, a goal or a tag goes along when you name it or speak on its page, and so does what you marked "Always with Vidura": 12 lines at most, each with the names in it swapped for signs. Those are notes with the tag Memory. You find them in Notes, where you can change or delete each one. What you marked "Don't bring up" stays on your devices, and so does what is under Sealed, what came from your mail, your calendar or a statement, and what somebody else wrote. Your other notes go only when you ask about your past.

## What would change our mind

If the question "I only remember it from before" comes often, the reading takes too much from memories, and then the first job gets only names and who they are.

## What the run with the real AI showed, 1 January 2027

Fifteen of the sixteen held three times of three. The haircut did not: the line brought up that Asha cannot stand loud places. The instructions now say when a memory bears on a choice, and that sentence then held three times. The others were not asked again after that change.

**Mended the same day:** the job `look`, which reads a line once more, was not given the memories. In all nine answers on the concert, the beach and the message to Amma it called the memory invented, so the line was worded a second time. Now it gets those that the writer got: the lines that always go, as far as they found room, and those of the subject. What is not to be brought up never reached the writer, so it does not reach this job either. It still has to notice what really is invented, and its instructions say where the line runs. With the switch off nothing of it goes, and the job has its old version.

Twelve lines stand for it in `evals/road/tries.jsonl` under `invented`, with the right answer beside each: eight with a memory that nobody told, that was turned around, or that is somebody else's, and four with a true one. A stand-in writes them, and only the second look is asked of the real AI.

**Asked that day, after the mend, with the two other switches on:** the twelve lines twice each, the six choices three times, the other ten sentences once. All eight invented memories were noticed both times, and all four true ones passed both times. All sixteen sentences held. In the choices the second look was asked twelve times and called no memory invented.

**Seen beside it, and not mended:** nine of those twelve looks found fault with something else, that the day "has room". The phone knows that and tells the writer so in `form`, but the second look is not told, and takes it for invented. So the line is worded a second time, and somebody waits longer. It was so without memories too (the haircut, in both runs). The lines on the film were written twice because of the phone's own checks, so no second look was asked there. To mend the first, the look would get that one fact; its instructions change then, and that needs a few answers of the real AI. Built since, and switched off: [277](277-the-second-look-knows-what-the-writer-knew.md).

What the three switches tell the AI was tried with all of them on. The large sets about danger were not asked with it.

## What switching it on showed

**The rule against figures from a memory asked about plain sentences.** It looks whether a day, an hour or a habit was said, and when none was and a memory speaks of one, it asks. Many keep lines such as "You work Monday to Friday" under "Always with Vidura", and those go with every sentence. So "Paid 700 for paint", "Slept 7 hours", "This week I work until 7" and "Zorvex at 9 am" were asked about and not done. The trials had one such line on record and did not show it; our own tests did, once the switch was on. What the AI is told to fill in by itself no longer counts as taken from a memory: today for what has happened, the weekdays of work, "every day" of a medicine, and a figure that was said under another form of the word. A memory of weekdays no longer stands for a month. A plan for today, other days of a medicine and hours of work that nobody said are asked about as before.

`node evals/road/run.mjs recorded --part tries --card` plays 124 saved real answers with six such lines on record, for nothing. All hold.

**Stays as it was:** where a memory says something of somebody's tablets, "Amma has had hers" is asked and marks nothing.

**Not asked of the real AI with memories on:** the large set about danger (F14 in `docs/next-tasks.md`). 85 saved lines of `weigh` in `evals/assistant/spoken.mjs` are stale by this switch, so that part of the set judges nothing until they are recorded again, and the workflow of the evaluation sets is red there. No check was loosened for it, and the saved answers stay.

**With the release:** the jobs `act`, `weigh` and `look` have a new version. The app and the relay go online together, and an app that is still open in its old version gets no answer of the AI until it has loaded the new one.
