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

**What would change our mind.** The same weights at a host with good terms and short waits, *and* instructions tuned for them, on sentences that nobody has seen. The adapter is ready for that: one entry in `MAKERS` and one in `WAYS`.
