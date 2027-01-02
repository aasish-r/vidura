# 283: One call for nearly everything, and two at most

Holds in part: on since 2 January 2027 as the only way, design A without the guard, see [286](286-no-emergency-service.md). The switch, the older way, `evals/fewer` and the other designs are gone from the code.

**2 January 2027. A design and a first version of it, switched off.** The owner: "These are too many calls. Check long and hard on how we can reduce these. Think from first principles without being held back by what is built now."

## From the beginning

What somebody needs who says a sentence: that it is understood and done, and can be taken back; or that their own record is found; or that they hear what a choice costs, truly and without a verdict; and in danger, help before anything else.

| Only an AI can | The phone can by itself |
| --- | --- |
| turn free words into a fixed form | dates, sums, clashes, sleep, room in a day, what is due |
| see that something weighs more than a record: a body, a child, a signature | search its records, and look twice with other words |
| find other words for the same thing | say a fact in a fixed sentence, with the right name and figure |
| say what a choice means to a human being | check a sentence, and leave it out |

So **understanding is one call, and facts never need one.** What a choice means to somebody stands in their sentence, and not in the records: whoever reads the sentence can say it at once. Only a line that weaves facts and meaning together needs the facts first, and so a second call.

A tool that the AI may use in between is no way round this. The maker's own page says it: a tool that runs at our side is a round trip each time, and so a call.

## What happens today

Counted in the code. Of the saved real answers the second look objected to 16 of 143 lines. Read one by one by a fresh reader: three named a real harm (somebody who drives after three nights, boiling water, bad tyres; `sort` had seen the first as well), about three a real invention, six something left out, and the others were false alarms, mostly of the kind that [277](277-the-second-look-knows-what-the-writer-knew.md) has mended.

| | Calls today | Of these |
| --- | --- | --- |
| An ordinary sentence | 1 | `act` |
| An everyday choice | 4, or 5 when the line is written again | `act`, `sort`, `weigh`, `look`, (`weigh`) |
| A heavy choice | 4, or 3 where the phone sees it by itself | `act`, `sort`, (`weigh`, whose line is thrown away), `careful` |
| The past | 2, or 3 after an empty search | `act`, (`widen_search`), `recall` |

What a choice uses, by weight: `act` 21 %, `sort` 4 %, `weigh` 43 %, `look` 27 %, writing again 6 %.

## Three designs

- **A, one call.** `act` also says how heavy a choice is (`weight`) and gives one sentence about what it means to this person, out of their own words alone (`heart`). The phone says every fact itself, in its own sentences. A question about a sum or a day is answered by the phone. Only what is heavy, and the past where there is something to retell, takes a second call.
- **B, the facts go ahead.** The phone puts beside every sentence what a question may need: what stands on the days, sums, sleep, the best finds of its search. One call then does all.
- **C, two calls.** `act` with `weight`, then the phone reckons, then the larger model writes the line once. Nobody looks at it again, and it is not written again: where the phone finds a fault, its own line stands.

Shares, today = 100 for each kind. Counted: the calls, and the lengths of our instructions. **Estimated:** how long the answers are with the thinking in them, and the mix (80 of 100 sentences ordinary, 8 an everyday choice, 2 a heavy one, 10 the past, half of these for a figure). The weights are the ratios of the public price list, with the instructions in the cache.

| | Today | A | B | C | A with the larger model for all |
| --- | --- | --- | --- | --- | --- |
| Ordinary: calls, share | 1, 100 | 1, 103 | 1, 137 | 1, 103 | 1, 207 |
| Everyday choice | 4 to 5, 100 | **1, 24** | 1, 33 | 2, 64 | 1, 49 |
| Heavy choice | 4, 100 | 2, 54 | 2, 61 | 2, 54 | 2, 76 |
| The past, a figure | 2, 100 | 1, 48 | 1, 64 | 2, 102 | 1, 96 |
| The past, retold | 2, 100 | 2, 102 | 1 to 2, 94 | 2, 102 | 2, 149 |
| **All together** | 100 | **76** | 97 | 90 | 146 |
| With four times as many choices | 100 | 53 | 66 | 78 | 98 |
| Waiting for a choice, in the middle | 5.7 s | 2 s | 2 s | 3.4 s | not measured |
| New that leaves the device | | nothing, and less for a choice | about 30 to 40 lines with each sentence | nothing | nothing |

Tokens for an everyday choice, instructions included: about 17,200 today, 9,200 in A, 9,800 in B, 14,200 in C.

The waits are sums of middles that were measured in December ([041](041-sonnet-reads.md), [150](150-understood-first-and-looked-at-twice.md)) and were not measured for the new ways.

## Attacked

Two fresh readers were asked to break them, with sentences and with the code.

- **B is turned down.** Most leaves the device and little is saved. What would go besides, for an invented life with 12 open things, 3 medicines and 5 people: 31 lines beside today's 34, with the busy hours of 14 days, 6 sums, sleep, and 8 finds of a search, also with "Buy lentils". The page about privacy says today that other notes go only with a question about the past. And words of somebody else, in a note that was found, would stand before the reader that writes records.
- **A alone loses chances to see danger.** Today `sort`, the writer and the second look can each notice it. In A one reader decides, and the phone's own short list noticed none of seven quiet ones ("Film with Arjun? He drives, he has had a few"). Where the danger stands only in a memory, nobody would bring the two together. And twelve of thirteen invented sentences of meaning ("Amma is lonely") passed the checks that there were.
- **C catches danger less well too,** because `sort` goes, and it loses what the second look found.

## Recommended: A, with a guard

One reader, and then at most one other call, chosen by what the sentence needs:

| The reader of the sentence says | Second call | On the page |
| --- | --- | --- |
| an ordinary sentence | none | done, with Undo |
| a question that one figure answers | none | the phone says it |
| another question about the past | `recall` | as today. The other words to search for came with the reading, so an empty search costs no call |
| a heavy choice, or no word about it | `careful` | our sentence, and one of the larger model's |
| an everyday choice, and two things stand at one hour, or something they told earlier bears on it | `weigh`, once | its line. It sees question, facts and memories together, and can say that there is something heavier |
| any other everyday choice | `sort`, the guard | what it means to them, then the phone's facts. When the guard sees danger, our sentence alone |

- **Either of two is believed.** No word, an unknown word or no answer is a doubt, and a doubt is a careful answer.
- **What it means to them (`heart`) cannot invent.** Every word of it has to be one that they said themselves, or one of a few that carry nothing. Else it is left out, and nobody is asked again. All thirteen of the inventions above, and others like them, are held back.
- **Never a third call.** One place in the code counts, whoever asks (`forWords`). A sentence that the AI's maker refuses is one call, so one small call may follow it ([282](282-what-the-ai-refuses.md)). A request that fails on the line is sent again, as today.
- **The guard goes when it is shown to find nothing that the reader missed.** Then such a choice is one call as well, which the owner asked for.

Estimated for it, with half of the everyday choices in each of the last two rows: everyday choice 46, heavy 54, a figure 48, **all together 80** where today is 100, and 59 with four times as many choices. Waiting for a choice 2.8 or 3.4 s where it is 5.7 today. More than half of all goes into reading ordinary sentences, and that stays one call: with so few choices in the mix, fewer calls alone do not halve the whole.

**Which model for the one reader.** The larger one for every sentence comes to about 146 where today is 100, because ordinary sentences are most of what is said. So the middle one reads, and the larger one writes only where it is needed.

## What is worse, and said

- **Danger:** an everyday choice without a memory is seen by two and no longer by up to four. The guard is the same as today, but the writer and the second look do not stand behind it there.
- **Inventions:** a line that the larger model writes is checked by the phone alone. Room, and "you said" without anything they said, are held back by code now. A feeling or a reason that it makes up is not; the second look found about three such in 143.
- **Words:** where nothing clashes the facts come in the phone's own sentences, which are plainer. A slip in a written line brings the phone's line, and no better second try.

## Built, switched off

`FEW_CALLS` in `packages/assistant/src/jobs.ts`: `guarded` is the recommended way, `one` is A without the guard and `two` is C, so that they can be compared. The job `act` gets version 8 with it. Nothing of today's way is taken out before the owner's yes.

**Before it may go on:** the comparison below, and the sets about danger once more, because the reader's instructions are longer. Their saved answers do not fit then.

## The comparison, prepared and not asked

[`evals/fewer`](../../evals/fewer/README.md): 52 unseen sentences in today's way and two new ones, two blind readers, and 107 older choices for the question whether the one reader sees what `sort` sees. Played through with made-up answers. What decides stands in the scripts, written down first.

## Four questions

What new can be read, and by whom: nothing new leaves the device. For an everyday choice that the phone answers, its facts do not leave at all. Who could misuse it: a stranger's words in a title reach the writer as today, and never the guard. What stops them: the same signs, the same log, the same checks. What happens when it fails: no answer is a careful answer, and a sentence that breaks a rule is left out.

The page about privacy stays true as it is.

## Looked up

The maker's pages on structured answers, on the cache of instructions and on tools, read on 2 January 2027. An own tool costs a round trip each time. Changing the form of an answer throws its cache away, so there is one form for all sentences and not one for choices. Both models keep instructions from 512 tokens on, and read them at a twentieth of the price. Answers can come piece by piece; that would show the first words earlier, and is not used here, because a line is checked whole before anybody sees it.

## What would change our mind

One danger that today's way keeps from being weighed and the new way does not. Or readers who turn the phone's plain sentences down clearly more often: then C's writer, with the guard's question in its own instructions, is the next to try.

Held by: `packages/engine/test/fewer-calls.test.ts` "an everyday choice is one call", "one it did not name is no everyday one", "what the reader invents is left out", "the larger model writes the line, once", "the phone says the sum itself", "two calls and no third", "a refused sentence"; `packages/assistant/test/jobs.test.ts` "the one reader says how heavy"; `packages/assistant/test/few.test.ts` "a gap beside it"
