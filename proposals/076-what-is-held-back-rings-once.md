# 076 "Is there a secret in this?" unanswered, and the tablet is silent

**When: before the next version goes online. Size: an hour for the ring, an hour for "pin".** For G1, who built the question and has `beside.ts` and `sealed.ts` in hand now.

**What is wrong.** Where a sentence may hold a secret, nothing of it is written until the person answers. That is right. But then nothing rings either, not even the question. Whoever said it while walking and put the phone away hears nothing at the hour. Our own rule for tablets is the opposite: "An open hour is never silent" (`architecture.md`).

**Proof,** without a model: [`076/rings.mts`](076/rings.mts) with 61 sentences near such words, [`076/near-a-secret.txt`](076/near-a-secret.txt), picked by me.

| Said | Online, 883b9ade | `main` a40559f3 |
| --- | --- | --- |
| "Remind me to take Metformin at 9 pm, the locker code is with Asha" | asks for the hour, and **the question rings** | asks about a secret, **nothing rings** |
| "Take Metformin every day at 8 pm, pin it on the fridge" | the same | the same |
| "Remind me to change the wifi password at 6 pm", "... buy a combination lock ...", "... collect the parcel with the OTP ..." | rings at 18:00 | asked, nothing rings |
| of all 61: asked about a secret | 0 | 23 |

In the open app the question does stand on the day. On a closed phone there is no sign of it.

**The smallest change,** tried: [`076/held.patch`](076/held.patch), one line in `agenda.ts`. 2,270 tests of `engine`, `assistant` and the app: none red, one is skipped as before. A sentence that is held back rings once, "One thing needs an answer", at 10:00 or 18:00, whichever comes first, as anything else that waits. It names nothing of the sentence, has no buttons, and opens the question. After "No, go on" the reminder itself rings as said.

**Left to whoever builds it:** an hour before 18:00 ("at 5") should bring the ring forward, and I did not do that. That the notice leaves the screen after an answer is not tried.

**Beside it, one word.** "Pin the note to the board" is known as something done with a pin (`PINNED` in `beside.ts`), but only at the very beginning and without an hour. So **"Remind me to pin the notice on the board at 6 pm"**, "Remind me to pin the message in the group at 10:30" and "Bowling with Kiran at 7 pm, ten pin" are **refused**: "That looks like a code or a PIN. I do not keep those." Online the first two rang. The hour is taken for the number. An hour that is written as one ("6 pm", "10:30") should be no candidate for a PIN beside the *verb*; "my pin is 1030" has to stop as before, so S1 should read that change.

**What it costs to leave it.** A dose that nobody hears about because of a word beside it, and a reminder refused for a drawing pin.

**The four questions:** new on a locked screen is only that one thing needs an answer, which stands there today for other questions. Nothing new is kept or sent; the sentence stays on this device, as before.
