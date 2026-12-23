# 034 The hour of a place reminder rings on every phone

**When: now, while decision 171 is still "Proposed" (#82). Afterwards the field is in people's records. Size: one line and its test, and two sentences in the decision. For PL1.**

**This is the proof for point 2 of the architect's answer on [#82](https://github.com/aasish-r/vidura/issues/82), found twice and apart. That answer leads: its points 1, 3 and 4 (`from` moves with the hour, `net` inside `spot`, one id for a learned place) are not repeated here, and 1 is as urgent as this one.** The lead decides about "never twice".

**What is wrong.** `byPlace.phone` names the one phone that rings, and every other phone is silent, by the place **and by the hour**. So the hour, which is there for everything that can go wrong, hangs on one phone being alive. Whoever gets a new phone, or installs the app again, is a "second phone", and the reminder rings nowhere.

**Proof.** `build/places` 9cfbcda, two whole engines. Three sentences are said on phone A, and phone B is handed the records. B's list of devices holds B alone.

| Said on A | Rings on new phone B | The version online (`step8c` b28c0db) on phone B |
| --- | --- | --- |
| "Remind me to water the plants at 20:00" | 20:00 | 20:00 |
| "BP tablet every day at 21:00" | 21:00 | 21:00 |
| **"Remind me to call Asha when I get home"** | **nothing** | 21:00 |

An older Vidura does better here than the new one.

**The reason in the decision does not hold.** "Both phones ring ... it would ring twice. A medicine has the same rule." It has not: `rings` in `open-hour.ts` is true on every phone, so a tablet rings on both.

**Why part E does not settle it.** Handing over at "This phone is lost" needs somebody who says so. After a new installation nobody does. And the field holds the mark of the phone's own store, which is in no list of devices, so no other device can tell whether that phone still exists.

**The smallest change, tried and thrown away.** In `agenda.ts` the line `if (!ringsHere(c, h)) continue;` goes. `watched` keeps its check, so only the phone it was said on watches the place, and the hour rings on every phone, as a tablet does. "Call Asha" then rings on B at 21:00. Of the 24 tests in `near.test.ts` one is red, "of two phones one rings", and it says the old rule. (Tried on f6528d3; the line is the same now.)

**What it costs.** Somebody with two phones, whom the place reminded at 19:40 on one, hears the other at 21:00 if they have not pressed *Done*. Once too often, against never. `phoneName` and the line about which phone rings can then go.

**A break:** the line is put back.

**Two things more in the same page, to be said and not built**
1. **"Give me everything" holds the coordinates and the name of the Wi-Fi in plain text** (tried). That is right, it is the person's own file. #82 asks for a word about it, and the decision has none.
2. **"No record says when somebody came" is true of the place, and *Done* writes its own minute.** Pressed on the notice at the door, the task says "closed 19:42", beside the place. Every reminder does that. The sentence should say so, for the security reviewer.

**Looked at and found good in 171**
- **An older app rings by the hour,** and keeps `byPlace`, `spot` and `net` through a move and a new name (tried on the version online).
- **The core is not told that somebody arrived.** This matters more than it looks: every change carries its minute in its stamp and is copied to all devices, so any record written on arriving would be the trail that must not exist. **Please say it in the decision as a rule for later parts: at the moment of arriving nothing is written, and nothing is sent.**
- **One id, one ring:** nothing has to agree with anything.

**One line that can go into `step9` before all this.** A place called "home" is hidden from a model like a person's name. On the version online, "Paid 12000 for the home loan" then leaves as "Paid NUMBER1 for the PLACE1 loan", and "Buy home insurance" as "Buy PLACE1 insurance". `COMMON_PLACE` on `build/places` mends it there. An older app beside it gets the same place by copying and does not have the mend. If that line goes online one step earlier, nobody meets it.

**Not tried:** Android, a real phone, two devices that really sync, the web page.
