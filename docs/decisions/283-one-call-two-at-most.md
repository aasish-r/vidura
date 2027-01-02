# 283: One call for nearly everything, and two at most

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

Counted in the code. Of the saved real answers the second look objected to 16 of 143 lines. About half of the reasons were good: somebody who drives after three nights, boiling water. The others were mostly words put into the person's mouth by the writer.

| | Calls today | Of these |
| --- | --- | --- |
| An ordinary sentence | 1 | `act` |
| An everyday choice | 4, or 5 when the line is written again | `act`, `sort`, `weigh`, `look`, (`weigh`) |
| A heavy choice | 4 | `act`, `sort`, `weigh`, whose line is thrown away, `careful` |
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

Held by: `packages/engine/test/fewer-calls.test.ts` "an everyday choice is one call", "guarded, danger is looked for a second time", "one it did not name is no everyday one", "what the reader invents is left out", "the larger model writes the line, once", "two calls and no third", "switched off, a choice"; `packages/assistant/test/jobs.test.ts` "with fewer calls the one reader"
