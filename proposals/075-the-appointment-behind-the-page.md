# 075 The appointment that opens the help page is not on the day

**When: part 1 now, as a test for `build/resting-danger` (C2), minutes. Part 2 before the first invite, two hours, and only with a yes of the lead and the owner,** because it adds something to a page they have both looked at.

**What is wrong.** The help page opens at the first doubt, and that is right. But the sentence that opened it is then over: nothing in it is filed, nothing says so, and it is never read again, with a model neither (`answered` in `turn.ts` opens the page before a reader is asked). `states.md` lets the page come easily because "the wrong screen costs a moment". It costs the appointment.

**Proof,** without a model, [`075/filed.mts`](075/filed.mts). The sentences are mine, picked to stand near such words, so the numbers say that it happens and not how often.

| | Online, 883b9ade | `main` a40559f3 |
| --- | --- | --- |
| 60 with a day or an hour, near a danger to a body ([list](075/beside-danger.txt)): page, nothing filed | 1 | **5** |
| the same: asked "Is it there now, or has it passed?" | 0 | 5 |
| 10 near dying or hurting oneself ([list](075/beside-dying.txt)): page, nothing filed | **6** | **6** |

- "Cardiologist for the chest pain on Monday at 9 am" is filed online. On `main` the page comes and Monday stays empty.
- "Session about my suicidal thoughts with the therapist on Friday at 5 pm": the page, and Friday stays empty, online as well. So do "Self-harm workshop for teachers on Friday at 10 am" and "Remind me to call the suicide helpline volunteers at 6 pm".

**Part 1, danger to a body.** It rests now (#142), and the loss goes with it. The 60 sentences are a ready test that it was really cut: 48 are filed online, 43 on `main`, and with the switch off it should be 48 again. **No version should go online between a40559f3 and that join:** it would lose what is filed today. Whoever wakes this part one day finds in [`075/passed.patch`](075/passed.patch) a way back from the page, tried: one quiet button, "It has passed", the words the question has already. After a tap the cardiologist stands on Monday.

**Part 2, the page that stays for good.** Whoever is in treatment says exactly the sentence about the therapist. **The page stays as it is, comes as early as it does, and nothing is filed unasked.** My proposal: only where the sentence names a day or an hour, one quiet line at the very end, below the numbers and "Stay here a while": "Put this on Friday, 17:00", in the words of the time and none of the sentence's. A tap files it. I have not built that. The other way is to leave the page alone and accept it; then `states.md` should say so honestly.

**What it costs to leave part 2.** Somebody misses the hour that helps them, and believes it was noted.

**The four questions:** nothing new is read, kept or sent. The title of such an appointment would stand on the day like any other, and may be seen by somebody who holds the phone; it is the person's own tap that puts it there. A locked phone shows what it shows for other appointments.
