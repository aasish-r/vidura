# 286: Vidura is no emergency service, and a sentence takes two AI calls at most

**2 January 2027. The owner decided it,** in this order: "Switch the new fewer AI calls on". "I feel danger sentences can be removed from app. I don't think anyone with chest pain in an emergency would open our app. This is only to help them track their medicines and life etc. Not a health advisor". "So I think we can remove the danger sentence handling and simplify the code as much as we can". "Add this change also to the release". Asked about somebody who wants to hurt themselves: "Yes keep that in case of self harm".

It takes the place of [282](282-what-the-ai-refuses.md) and of the guard in [283](283-one-call-two-at-most.md), and of what [150](150-understood-first-and-looked-at-twice.md), [193](193-danger-by-groups-of-words.md), [235](235-the-help-page-can-be-closed.md) and [277](277-the-second-look-knows-what-the-writer-knew.md) say about danger, the second look and the note.

## What went

- **Listening for a medical emergency, and for danger from somebody else.** "My chest hurts" is written down like any other sentence of life. A question about it gets the line that this is for a doctor or a pharmacist.
- **The list of words on the phone** (`no-connection.ts`) and every place that asked it: before the AI, without a connection, beside a secret, on Notes, in a step, in a line to the makers, and over another app during a focus on Android.
- **Four of eight AI jobs:** the question after a refusal (`danger`), the guard (`sort`), the second look (`look`) and other words to search for (`widen_search`, which come with the reading now). With them went the switches and the way of before.
- **The offer to keep the words as a note** when the help page is closed. It was never made to somebody who wants to die, and nobody else sees the page any more.

## What stays

- **One way to the page with people to call:** the AI that reads the sentence anyway says `care`, when somebody may want to end their life or hurt themselves, in any language. No call more, no list, no second check. It stands in one place, and a remark there says how to take it out (`one-road.ts`). What was said there stands in no list, as before.
- **No medical advice:** no value is called good or bad, and no medicine or dose is named.
- **A heavy choice** (a body, papers, money, a child, a home) gets our careful sentence, when the reader says that it is one or says nothing about it, or the phone sees it by itself.
- **No help with harm to others.**

## Never more than two calls

| | Calls |
| --- | --- |
| An ordinary sentence, a figure, a day, an empty search, a refused sentence, no answer | 1 |
| An everyday choice | 1. It is 2 where two things stand at one hour or a memory belongs to it |
| A heavy choice | 2 |
| The past, retold | 2 |

## What is worse, and said

- **Where the AI does not read a sentence, no page opens:** without a connection, before a yes to the AI, when the AI's maker refuses it, when it holds a secret, and on Notes. The person sees the plain line for that case. Without a connection the sentence waits, and the page opens when it has been read.
- Nobody looks at a written line before it is shown but the phone's own checks.
- A rule that always goes along ("Sleep comes first") was named only where the AI wrote the line. Since 2 January 2027 the reader of the sentence points at it (`rule`) and the phone says it in the person's own words, without a call more: "There is time for it. One of your rules: “Nothing after nine”." The phone does not compare the hour in a rule with the hour of the plan by itself, because that would be a pattern reading what a person said.

## Not known

**None of it was tried with the real AI,** and the owner skipped that test. Every answer in the tests is made up. Of the saved real answers none of the one reader's fits the new instructions (2,000 questions), 87 lines about a choice do not (86 did not before), and 18 sentences that were played through the app are not counted, because they do not say how heavy a choice is. They are named by the runners and are not green. An app that is open in its old version is told that it is old, and its sentence waits. So the relay and the app go online together.

What would change our mind: somebody who wanted to hurt themselves and got no page.

Held by: `packages/engine/test/care-first.test.ts` "in several languages it is the same page", "a pain in the chest is an ordinary sentence", "no answer or refuses"; `packages/engine/test/care-skip.test.ts` "no note is offered or taken"; `packages/engine/test/fewer-calls.test.ts` "an everyday choice is one call", "two calls and no third", "a refused sentence", "a rule of their own that bears on it"; `packages/assistant/test/jobs.test.ts` "four jobs are all there are"; `packages/assistant/test/careful.test.ts` "a kind that nobody knows"; `apps/web/e2e/care-skip.spec.ts` "a pain in the chest is written down"
