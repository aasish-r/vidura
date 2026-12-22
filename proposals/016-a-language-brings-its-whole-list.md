# 016 A new language is asked for everything it needs

**When: later, before a sixth language is claimed (issue 27). Size: two hours.**

**What is missing.** To *answer* in one more language, one list is guarded and the others are not. Whoever adds one is told of the sentences and of nothing else.

**Proof.** On `trial/next` b85dfd0 I claimed Dutch, with German sentences in its place, and let the compiler and the tests speak.

| Needed | Who asks for it |
| --- | --- |
| its name for the model (`SPEAKS`, `abroad.ts`) | the compiler |
| every fixed sentence and cost (`abroad.ts`) | one test, which names the first row that is short |
| the parts of a day (`PARTS`, `tongues.ts`) | nobody. "morgen, 9:00" and not "tomorrow morning" |
| "at" before an hour (`AT`, `confirm.ts`) | nobody. The word is left out |
| "a month", "a week", "a year" (`AGAIN`, `speak.ts`) | nobody. **English words in a Dutch sentence** |
| "and" between two costs (`costs.ts`) | nobody. The English "and" |
| the question about a dose (`dosing.ts`) | nobody. **0 of 5 held, German 5 of 5** |

With the first two filled in, 358 tests were green. The parts of a day and the dose questions I ran; the other three I read in the code.

The comment above `dosing.ts` says "in every language Vidura answers in". That is true today, and only as long as somebody remembers it.

**The smallest change.** No new structure. The four small tables get the type `Record<Claimed, ...>`, and then the compiler names each one. One test asks five questions about a dose for each claimed language, and is red for a language that has none. With 014 the worst case is held in any language, and this one is then about good words.

**Good:** *reading* one more language needs no code at all, and days, sums and lengths of time come from the platform.

**Touches.** `tongues.ts`, `confirm.ts`, `speak.ts`, `costs.ts`, one test.
