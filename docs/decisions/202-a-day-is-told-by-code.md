# 202: What stands on somebody's days is told by code, whole

Holds in part: code still tells the day whole; the AI reads the question, see [226](226-one-road.md), and the answer is in English, see [214](214-english-only-for-now.md).

**C4, 26 December 2026.** For issue 153, from the architect's proposal 080. Somebody told Vidura their week, asked "What do I have on Friday?", and got a note, or one thing of two and a night that was called free.

Held by: `packages/engine/test/own-days.test.ts` "a day is told whole, with its last days", "a model that read the question words no answer", "hours are called free only", "more than twelve", "everything that the page of a day shows", "what is no question about their days"

**The choice.** A question about one's own days is read on the device (`packages/assistant/src/asked-days.ts`), by its whole sentence or not at all. The rows come from where the page of the day has them (`packages/engine/src/own-days.ts`), so an answer cannot leave out what the page shows. The words are ours, in the seven languages of our lines. No model is asked, and where a model read the question, it does not word the answer.

- **More than twelve things** are counted: "And two more." What has its last day is never among the counted ones.
- **Free hours are said only where it is on record when somebody sleeps or works.** With hours of work alone, they are the free ones of those hours. Without either: "Nothing is planned after 17:00."
- **"Friday", asked on a Friday,** is today and the next one. Nobody can know which was meant, so both are told.
- **A thing by its name** ("When is the dentist?") is told where every word of the name is on record. Otherwise the question goes its usual way: to a model, where there is one, and else it is said that nothing was found.
- **Not here:** medicines. "Did I take it?" has rules of its own ([151](151-an-answer-about-a-dose-states.md)).

**Weighed**
- The model words it and code checks that nothing is missing: a second try or a fallback would be needed for each miss, and the fallback is this.
- Opening the page of the day instead of a sentence: whoever asks aloud, or on a small screen, gets no answer.

**What would change our mind:** people who ask in words that the device does not read, often enough that the list of patterns grows by the week.
