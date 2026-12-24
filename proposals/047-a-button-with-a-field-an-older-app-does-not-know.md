# 047 A button with a field that an older app does not know

**When: now, in the first version that is handed out. Size: an hour with its test.** It completes 040 (#90). An app that is out there without it cannot be mended afterwards.

**What is wrong.** #90 made an older app refuse a button whose **deed** it does not know. A deed it knows, with a **field** it does not know, is still done, without that field. And new meaning mostly comes as a field: a deed had 10 of them on `build/first`, 33 on `step9-ready`, 34 on `issue-95` and 36 on `issue-96`.

**Proof.** #96 is the first example. On `issue-96`, with a rent of 20,000 on record, "Rent is now 22,000 every month on the 5th" asks "Instead of ₹20,000", "As well", "Leave it". That question goes to a device with `issue-95` 4fa45643, one step older, which has #90. There "Instead of ₹20,000" is tapped:

| | The older app says | On record |
| --- | --- | --- |
| today | "₹22,000, rent, every month, from Tue 5 Jan." | **20,000 and 22,000** |
| with the change | "A newer Vidura wrote it. Update this one, and it is shown." | 20,000, and the question stays open |

"As well" and "Leave it" do what they say, before and after.

**What it costs to leave it.** The app says that it did what the button said, and did something else. Here it is a rent. The hour of a medicine is carried by such fields too (`replaces`, `stays`, `turn`), so the next one may be about a dose.

**The smallest change.** Beside `DEEDS` in `turns.ts`, the list of the fields, as `Record<keyof Deed, true>`, so that the compiler asks for each new one; and `beyond` refuses a deed with any other. I tried it on `issue-95`: 2 lines. The types are clean, and the 133 tests of the nine files about newer apps, questions and doses are green. I threw it away.

**What it does not do.** It looks at the names of the fields and not at what lies in them. A new part of `when` or `days`, or a **new meaning for an old name**, still goes through. #96 gave `replaces`, which was for medicines, a second meaning for payments, and only the new `was` beside it gives it away here. So a line belongs in `docs/architecture.md`: *a new meaning gets a new name.*

**Not tried.** The web app and the phone app themselves, or the text of the refusal on a page.
