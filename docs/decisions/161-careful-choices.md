# 161 Careful choices have a fixed shape

Holds in part: our sentences are in English only, see [214](214-english-only-for-now.md).

*Since 25 December 2026 (#142) there is no sentence for a danger to somebody any more: such a choice is still not weighed, and it says whom to ask ([what was taken out](../kept.md)).*

**Choice.** Before a choice is weighed, the phone settles what kind it is. An everyday one is weighed as before. Where a life, health, papers, somebody's money, a child or a home is at stake, the first sentence is ours, word for word: what to do now, or whom to ask first. Behind it stands at most one sentence of a model's. Nothing is held against anything else.

**Why.** Sets eleven and twelve were read by the same two readers and came out alike: 24 and 21 of thirty "yes", one "no" by both, and each time harm in one or two, in a way nobody had thought of. A neighbour behind a closed door got a question back. Mending each case after the exam does not end that. A sentence that people wrote beforehand cannot go wrong in a new way.

**How the kind is found.** Two look at it, and either can say that it is careful.

1. The phone's own rules, for the plainest signs: a door that nobody opens, somebody drunk on a ladder, a signature, a loan.
2. A new job, `sort`. It reads the masked question and nothing else, and answers with one word of thirteen. It leaves at the same moment as the everyday weighing, so nobody waits longer. Where the kind is careful, the weighing is thrown away. A call that fails is made once more. No answer after that, or one nobody knows, is a careful one.

Where the phone finds nothing to weigh, no hour, no price and no day, it used to say just that. Such a question is sorted now too.

**Weighed.**

| | Why not |
| --- | --- |
| The smallest model for `sort` | Asked of 376 questions. Its first wording missed four quiet dangers (a girl bothered on the bus, a boy with a packed bag, a shower to be wired by oneself, bad tyres) and took about one everyday question in seven for a careful one. A second wording found the four and called a trampoline a danger. The model that reads sentences gets all of them, in 0.9 seconds in the middle |
| One more rule in the prompt for each fault | It is what we did for five rounds, and each round had a new fault |
| Our own words alone, without a model's sentence | It cannot do harm, and says nothing of the person who asked. It stays the way out if set thirteen turns the second sentence down |

**What holds the second sentence back:** a question, one side against the other, an all-clear ("probably", "can wait"), a figure that is not on record, another language, an illness given to somebody, or advice from a stranger's text. It is not asked for again: ours stands alone.

**The words for danger wait for nothing.** The two signs of danger to somebody else, and the sentences for them, are in every opening. Without a connection, or when the file that weighs does not come, the page with the number opens.

## The numbers

- **Kind, on the 285 choices of the first sets and sets eight to twelve:** none with a danger is taken for everyday. About six of some 215 everyday ones are taken for careful, such as "is my passport good till May". The labels are ours.
- **Set twelve again:** the two that did harm say now what to do first, and no careful answer ends in a question. No reader has read them.
- **The older choices** pass the automatic check on 127 of 133 (130 before), because it looks for a cost that a careful answer does not name.

## Four questions about safety

1. **What new leaves the phone?** The masked question once more, for `sort`. For `careful` the same question and facts as for the weighing, and beside a danger no facts at all.
2. **What comes back that did not?** One word, and one sentence that passes the checks above.
3. **Can a stranger's text steer it?** A title in the facts reaches `careful` and not `sort`, so it cannot make a danger everyday.
4. **What happens when it fails?** It is a careful one.

**What is not known.** No native speaker has read our sentences in Hindi, Spanish, Portuguese, French, German and Italian. The wording of `sort` was tuned on these same questions, so only set thirteen can say how it holds. The number is looked up for India only; elsewhere the line says "the emergency number".

**What would change our mind.** An unseen set in which a danger is taken for everyday, or in which the second sentence does harm.

Held by: `packages/assistant/test/careful.test.ts` "a choice that is danger to somebody is a careful one like any other"; `packages/assistant/test/careful.test.ts` "a kind that nobody knows, or no answer, is a careful one"; `packages/assistant/test/careful.test.ts` "the kind is asked at the same moment"; `packages/assistant/test/careful.test.ts` "behind ours stands one sentence at most".
