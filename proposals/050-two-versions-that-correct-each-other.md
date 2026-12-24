# 050 Two versions that correct each other never stop

**When: before the first testers, in the version that is handed out first,** because it is the older app that has to have it. It holds up nothing now, `step9` neither. **Size: an hour or two with its tests.**

**What is wrong.** When devices meet, each one evens out by itself what they wrote apart. Two devices of one version come to the same result and rest. Two of different versions may not, and then each corrects the other at every copying. The phone app carries its own files and the web page is always the newest, so two versions side by side will be the usual case. `both-parts.ts` and `both-said.ts` each have a brake against this ("said once by this device, and nobody has said anything since"). `agree` in `store.ts`, which evens out two answers to one sentence, has none.

**Proof.** Two real engines of two versions on one vault, `b28c0db2` (online today) and `build/issue-86j` 94c1d42f; the same with `step9` 01f4c808 and `issue-99` 8f90c63c as the older one. "Remind me to take Zorbix every day at 9 pm and buy milk" asks "Is Zorbix a medicine?", and "No" is tapped on both while they are apart. The new field `less` says that this "No" is about the medicine alone. The older version does not know it.

| | They rest | Dose at 21:00 |
| --- | --- | --- |
| the same version on both | yes | once |
| older one linked first, newer one second | **never** | twice on one device, once on the other, in turn |
| the same with the brake in the older one | yes | once |
| the same with the brake in the newer one only | yes | twice, until the older one is updated |

With the product's own waiting times on a simulated clock that is **30 boxes a minute** while both are open. A vault takes 2,000 a day (`boxesADay`, both devices together), so after some 67 minutes the server refuses everything until the next day, a dose that was ticked among it.

I played 29 cases in each pairing. This was the only one that did not rest, and the other direction rested.

**What it costs to leave it.** This one case is rare. But every later change to these rules can make another, and an app that is out there without the brake cannot be given one.

**The smallest change,** tried and thrown away: 4 lines at the end of `agree`. An op is left out when this device has already evened out the same field to the same value, and nobody has done anything to that record or its sentence since. On `issue-100` 25b0a29d: types clean, 266 tests in 14 files green. On `issue-86j`: 104 of 105 green, and the red one is red without it too (see #100). With one version on both, all 29 cases end as before.

**To bring along.** A case in `beside-online.test.ts` in which **both devices answer a question while apart**, with either one linked first, and which counts what is written after they have met. That file is where a field like `less` should have been noticed, and it never answers a question. And a planted fault that takes the brake out.

**What it does not do.** It ends the quarrel and does not say who is right. That stays with the rule in `docs/architecture.md`: a field that is not harmless when it is ignored raises `FORMAT`, or goes online while only the owner has an older version. `less` is such a field, so it belongs in the list there beside `did` and `lasts`.

**Not tried.** Three devices of three versions, the real server (the limit was read in `vault.ts` and not reached), a phone.

**The four questions:** nothing new is read, kept or sent.
