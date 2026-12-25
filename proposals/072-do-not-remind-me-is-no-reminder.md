# 072 "Don't remind me" makes a reminder

**When: before testers. Size: two hours.** One device, one person, plain sentences. For whoever holds `turn.ts`, after 067.

**What is wrong,** without a model: no yes given yet, no connection, or no answer in time. A reminder stands: "Remind me to call Kiran at 6 pm".

| Said | What becomes of it |
| --- | --- |
| "Don't remind me to call Kiran" | A second errand, **"Don't call Kiran"**. "This does not ring yet. When shall I remind you?" It rings at 18:00, and tomorrow at 09:00 and 13:00. The call rings at 18:00 as before |
| "Stop reminding me to call Kiran" | "Stop reminding me to call Kiran" is an errand, and rings in the same way |
| "Don't remind me about Kiran" | An errand called "Don't Kiran" |

**Proof.** Nine ways to say it, four errands: **36 of 36** make a new errand, on 28761d12 (online), on `main` cb64013b and on `issue-112`, which hears "don't remind me" alone and not with a name. Where a model reads "drop", 36 of 36 are right.

**The cause.** `asTask` in `turn.ts` is for words that ask for a reminder and that no pattern reads. It cuts out "remind me to", and the "don't" stays in the name.

**What it costs to leave it.** Whoever wants less noise gets more of it, in the first minute, and the opposite of what was said. That is the first bad day in small.

**The smallest change,** tried and thrown away, one line in `asTask`: "don't", "do not", "stop", "no need to", "you don't have to" before "remind me", or "cancel the reminder", and then to, about, of or for, and a name. That is a `drop` of the name, on the road that is there. 36 became **0**: "Call Kiran is off.", and "Undo" brings it back. With "Call Kiran's school" beside it, only the call to Kiran goes. For a name that is not there: "I found nothing open called call Asha."

- "Don't let me forget to call Kiran" and "Don't forget to remind me" stay reminders: eight of eight as before.
- **Medicines are left out of it.** "Don't remind me to take Metformin" has a road of its own, and that one answers rightly.

**Tests with it in,** on cb64013b: all 1,906 of `assistant` and `engine` are green. Of 1,811 sentences played before and after (071), only the two that are meant are answered differently.

**Beside it, for 067.** With Metformin at 20:00 on record: "Don't remind me to take my tablet" is answered **"Kept. Nothing rings for this."**, and at 20:00 it rings. The same on `issue-067` c44a6cf9, which looks for the name, and there is none in the sentence. "Stop reminding me to take my tablet" is asked, "Shall I end the reminder for Metformin?", and that is what this one needs too.

**To bring along:** the table as a test, with the two that must stay reminders; a planted fault. **Left open:** a day behind the name ("… to pay the rent tomorrow at 10 am") is not taken off, and nothing is found. Nothing is filed either. Other languages: not tried.

**The four questions:** nothing new is read, kept or sent. What goes off by it is an errand, never a medicine, and has its Undo.
