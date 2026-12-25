# 184 What usually happens to people is said only with a paper behind it

**Choice.** Beside an everyday choice Vidura may say one sentence about people in general: "For most people such a thing takes longer than they expect." There are five such sentences. Each stands in `packages/assistant/src/usually.ts` with the paper it rests on, what was found there, and what of the paper was read. **It is switched off** (`tellsUsual` in `host.ts`) until the owner has read ten examples: `node packages/engine/tools/usually.mjs`.

**Rules.**

- Never beside a careful choice, or when nobody could say which kind it is. Never on a hard day, beside an illness, food, drinking, a quarrel, the law, or money that is owed or lent. The phone looks for these by its own words as well, whatever a model called the choice.
- It speaks of people and never of "you", holds no figure and foretells nothing.
- One sentence, at the end, and only when exactly one fits. No model is asked and none is told.
- What has no good source is not said.

**Weighed.**

| | Why not |
| --- | --- |
| A model that says what usually happens | It sounds sure where nobody has looked, and nobody could check it |
| A long list, so that something fits every choice | Most of what people say about people has no good source |
| The figure of the paper in the sentence | Students in Canada in 1994 are not the person who asks. The direction holds more widely than the number |
| "People like a gift more that they asked for" | We found nobody who repeated it, and later papers of its first author were withdrawn over their data |

**What is not known.** One paper was read itself and one in its abstract at the journal; of the other three only summaries were read, because their pages could not be opened from here. Somebody should read those before this is switched on. Nearly everybody in these studies lived in North America. The sentences are in English only until C2 has worded the others.

**What would change our mind.** A study that finds the opposite, or an owner who finds the sentences empty.

Held by: `packages/engine/test/usually.test.ts` "nothing beside a careful choice"
Held by: `packages/engine/test/usually.test.ts` "what it is not for"
Held by: `packages/engine/test/usually.test.ts` "each line names its paper"
