# 145 One copy of the cryptographic library

**Choice.** One copy, the newer one: `@noble/curves` and `@noble/hashes` 2.5.1 and `@noble/ciphers` 2.5.0 for everybody. `overrides` in `package.json` gives them to `@noble/post-quantum` 0.7.1 too, which asks for exactly 2.4.0. Before, npm laid a second copy beside ours. Both reached people's devices, and every opening read both.

| | Every opening, `step6` 1e76252 | Copies |
| --- | --- | --- |
| Before | 1,472 KB | 2 |
| 1. Ours go to 2.4.0 | 1,438 KB | 1 |
| **2. `overrides` lifts those of `post-quantum` to ours** | **1,446 KB** | 1 |
| 3. `post-quantum` 0.8, which asks for 2.5 itself | not built | 1 |

**Why the second.** It gives up no mend of a library that everything sealed hangs on, for 8 KB. 2.5.0 speaks of "many minor issues", "nothing high-severity", without a list, so nobody can say from outside which of them we would miss. The third is not open yet: `@panva/hpke-noble` 1.1.9 asks for `post-quantum` `^0.7.1`.

**What it costs.** The makers of `post-quantum` 0.7.1 have not named this pair as tried; their 0.8 runs on 2.5. So our own tests carry it, and `overrides` has to be looked at with every new version of these five packages.

**Tried.** The 40 tests of `packages/crypto`, the fixed vectors and the recorded ring among them, and the 211 of `packages/sync`. And the build before against this one, 40 seeds: the same public keys, the same signatures, each opens what the other sealed, and neither opens what was damaged.

**What would change our mind.** An `hpke-noble` that takes `post-quantum` 0.8: then the `overrides` go. `apps/web/shipped.txt` shows a second copy at once, because it lists each version.

Held by: `packages/crypto/test/vectors.test.ts` "fixed vectors"; `packages/crypto/test/vectors.test.ts` "recorded ring"
