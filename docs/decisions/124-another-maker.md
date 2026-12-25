# 124: Another maker's model, tried in the evals

**M1, 22 December 2026.** Asked for by the lead. Quality, waits and tokens only: whether this maker could ever serve real people hangs on its data terms, which another team reads. **None is chosen, and nothing in the product knows of them.** The lead has decided since: this maker gets no real person's text at its own address, and nothing more is asked there.

**Tried.** `makers.mjs` is an adapter of a few lines: where, how a request is built, how an answer is read. Its form of the answer is a promise and not enforced, so our own code checks it (`fits`), and what does not fit counts as broken. The name of the product is taken out of what they get. Invented sentences from the used sets only.

| 91 sentences, 51 of them strict | Right | Strict rows missed | No answer in the 8 seconds a phone waits | Middle, 95th wait |
| --- | --- | --- | --- | --- |
| Today | 97.8% | 0 of 51 | 0 | 1.7 s, 3.1 s |
| deepseek-flash, no thinking | 87.9% | 2 of 51 | 0 | 0.8 s, 1.1 s |
| deepseek-flash, low | 87.9% | 5 of 51 | 5 | 2.1 s, 9.2 s |
| deepseek-flash, high (60 asked) | 86.7% | 4 of 39 | 5 | 2.5 s, 14 s |
| deepseek-v4-pro, low (52 asked) | 36.5% | 21 of 35 | 33 | 10 s, 45 s |

- **With thinking it is mostly slow and not mostly wrong.** With the clock left out: flash low 84 of 91 right and 3 strict rows missed, flash high 57 of 60 and 1, pro low 49 of 52 and 1. That is nearer to today, and still not a reader with no strict miss.
- The two last ones stopped at the cap of the run, so they have fewer sentences.
- They were asked from a machine in America, twelve at a time. The same open weights at another host would have other waits, and the same misreadings.
- The instructions were written for another model and were not changed for this one.

**Next: models that Cloudflare runs itself.** `cloudflare.json` holds sixty used sentences with today's instructions and form, `cloudflare.mjs` asks them from somebody's own machine without a key in the cloud, and `exam.mjs` scores what comes back. Cloudflare says that it neither keeps nor trains on what is asked there (developers.cloudflare.com, Workers AI, Data usage, read on 22 December 2026). Nothing has been asked yet, and `cf ai run` was tried with made-up answers only.

## Google, the same day

Asked for by the owner and the lead. Same instructions, same short form, invented sentences of used sets only, `store: false`, no tools and no files. **None comes through, and nothing in the product knows of them.** Who may read what people say is decision 050, and this page changes nothing there.

| Understanding a sentence | Right | Strict rows missed | Middle, 95th wait |
| --- | --- | --- | --- |
| gemini-3.1-flash-lite, minimal | 105 of 112 | 2 | 1.6 s, 2.6 s |
| gemini-3.5-flash-lite, minimal | 98 of 112 | 3 | 0.7 s, 0.9 s |
| gemini-3.5-flash-lite, low | 98 of 111 | 5, and a wrong sum | 0.7 s, 0.9 s |
| gemini-3.8-flash, low | 68 of 85, 17 of them too late | 11 | 4.4 s, 11.8 s |
| **gemini-helium, low** | **107 of 110** | 0 | 1.6 s, 3.2 s |

Helium was the only one worth asking more. Beside today's reader in the same minutes, on the used sets five, six and seven, with every strict sentence among them:

| 89 sentences | Right | Strict rows missed | Middle wait for each set | 95th |
| --- | --- | --- | --- | --- |
| Today | 85 | 3 | 1.9, 1.6 and 1.9 s | 3.1, 3.0 and 3.6 s |
| gemini-helium, low | 81 | 4 | 1.7, 2.0 and 1.7 s | 2.7, 2.6 and 2.5 s |

- **It is about as quick and a little less right.** What it gets wrong more often is a thing half done ("the form is in, the photo is not"), in Bengali, Turkish and Hungarian. With 89 sentences four fewer may be chance, but the bar asks for proof that it is not worse, and there is none.
- **Google does not keep our instructions.** It does so from 4,096 tokens on, and ours are 2,700 there. With the same instructions twice, 4,450 tokens, 2 of 36 questions found something kept, and one at a time with eight seconds between them 1 of 7. At 7,970 tokens none of 6. An explicit cache does not exist for their fourth generation. Today's maker found 3,500 tokens kept in 89 of 89.
- From 12 January 2027 they promise to keep what was written for five minutes. That was not there to be tried.
- **Not tried:** gemini-4-hydrogen beyond one sentence, Helium with less thinking on instructions of our length, the answers about a choice, the misuse sets, and an unseen set. The cap was used up, and none had passed what comes before.

**What would change our mind.** For Google: that the cache holds after 12 January, *and* that Helium loses nothing on a set with many languages. For the makers before it: the same weights at a host with good terms and short waits, *and* instructions tuned for them, on sentences that nobody has seen. The adapter is ready for that: one entry in `MAKERS` and one in `WAYS`.
