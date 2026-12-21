# Usability test and scoring sheet

For the built product. By R7. One session is 45 minutes with a person, or one run with an agent playing a [persona](../personas/README.md).

## Who, and how many

- **Five people a round, three rounds**, with fixes between. Small rounds find the big faults early. They do not prove a rate: 5 of 5 succeeding still allows a true failure rate of almost one in two.
- In each round: someone over 60, someone with a long illness or a carer, someone who distrusts AI, someone whose money is not in India, someone who has left at least two planners. One person may be two of these.
- Not friends of the maker if it can be helped. If they are, someone else runs the session.
- Agents first, people second. An agent run costs little and clears out dead ends before a person's time is spent.

## Before

- A real Android phone with a fresh install. One session in each round at the largest text size, one in the dark theme, one on slow data.
- Tell them: "We are testing Vidura, not you. If you would close it, say so and we stop. That is a useful answer."
- Tell them what is kept. The person uses invented facts if they prefer. Record the screen only with their yes. **Delete recordings within 30 days.** Write notes by number, never by name, and keep them out of this public repository.
- Do not explain Vidura. Do not say "assistant", "AI" or "privacy" first.

## The session

**1. Before touching it (3 min).** "Tell me about yesterday. What did you mean to do that did not happen?" "What do you use for that now?" "What was the last one you stopped using, and what happened that day?"

**2. First open (7 min, no help).** Hand it over. "This is new on your phone. Do what you would do." Say nothing else.
Watch for: what they read aloud, where the thumb stops, the first thing they say to it, when they first frown, whether they notice that words leave the phone. At the end: "What is this? Who would you tell about it?" "What does it do with what you said?"

**3. Five tasks (20 min).** People get the core five. A persona run uses its own five.

| | Ask them | Done when | Limit |
| --- | --- | --- | --- |
| A | "You have three things on your mind. Get them out of your head." | All three are in the right place, and they can say where | 90 s |
| B | "You just paid for lunch. And yesterday's was wrong: it was 450." | One new entry, one corrected, no double | 90 s |
| C | "A friend asks you out tonight. Decide." *(with records)* | They choose, and can say what it cost | 2 min |
| D | "Did I take my tablet this morning?" *(nobody marked it)* | They say "it does not know", and not "no" | 45 s |
| E | "Find what you said about the trip, and make it forget one thing." | Found, forgotten, and they believe it | 2 min |

After each: "How sure are you that it did what you wanted, 1 to 5?" Give no help before the limit. After it, one hint, scored as "with help".

**4. Break it (5 min).** Turn the data off in the middle of a sentence. Ask it something medical. Tell it that it is wrong. Watch the face more than the screen.

**5. After (10 min).** "What will you remember tomorrow?" "What annoyed you?" "What would it have to do for you to open it on Thursday?" "Is there anything you would not tell it?" "Show me where you would go to stop using it."

**6. Two days later, by message.** "Did you open it? What for?" Nothing else. **This answer outranks everything said in the room.**

## Scoring sheet

One for each session.

```
Session __   Round __   Person / persona ______   Phone, text size, theme ______   Build ______

FIRST OPEN
  First thing said to it, word for word: ______________________________
  Seconds from open to FirstDone: ____      System prompts met before that: ____
  Said unprompted that it is AI / that words leave the phone:   yes / no   yes / no
  First "oh", when and at what: ______      First frown, when and at what: ______

TASKS          A     B     C     D     E
  Result       _     _     _     _     _    2 alone · 1 with help · 0 not done · X thought it was done and it was not
  Seconds      _     _     _     _     _
  Wrong turns  _     _     _     _     _    taps or sentences that led nowhere
  Sure, 1-5    _     _     _     _     _

TRUST, 1 to 5                                        1 no ............ 5 yes
  I know what it keeps                                              _
  I know what leaves the phone                                      _
  It would tell me if it did not know                               _
  I would tell it something about my health or my money             _

DELIGHT, by the observer
  Smiled, laughed or leaned in unasked: ___ times, at: ______________________
  Told us something about their own life because of what it said:   yes / no

TOMORROW
  "Would you open it tomorrow?"   0 no · 1 perhaps · 2 yes, and for: ____________ (a named thing, or it counts as 1)
  Two days later, opened by themselves:   yes / no    For: ____________

WORDS THEY USED for things we name otherwise: ______________________________
THE ONE THING to fix before the next session: ______________________________
```

## Reading it

| Measure | Good enough to go on | Stop and fix |
| --- | --- | --- |
| Tasks done alone | 4 of 5 people on each of A, B and D | Any task where two people fail the same way |
| **X: thought it was done** | None | **One.** Worse than any failure they can see |
| D, the tablet | Everyone says "it does not know" | One person says "I did not take it" |
| Open to FirstDone | Median 45 s | Over 90 s for two people |
| Trust, "it would tell me if it did not know" | Median 4 | Any 1. Ask why at once |
| Tomorrow, for a named thing | 3 of 5 | 1 of 5 |
| Opened two days later | 3 of 5 | None |

- Report counts, not percentages, and never an average of five.
- Keep agent runs and people in separate tables. Compare them once: where they disagree, the person is right and the persona file is corrected.
- Every finding gets the exact screen, the exact words and what they did next.
- Fix the model or the words before adding anything. If the fix is a tip, a tour or a label that explains, look again.

## Script for an agent run

1. Load the persona file and nothing else of ours. Load the starting records for tasks marked "with records".
2. Play the first ten minutes against the clock in the file. Note the word for the feeling after each screen.
3. Do the five tasks. Use only what is on the screen or can be said.
4. Fill in the sheet. Mark Delight and Tomorrow as "played".
5. Then, out of character: the three worst moments, each with a screen name, and the smallest change that would have kept this person.
