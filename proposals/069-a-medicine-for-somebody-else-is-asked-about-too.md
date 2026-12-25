# 069 A medicine for somebody else is asked about too

**When: before testers. Size: half a day.** Beside #121, which asks about an unknown medicine of one's own.

**What is wrong.** "Take Penicillin every day at 8 pm" asks "Is Penicillin a medicine?", and after Yes it is one. "**Give Amma** Penicillin every day at 8 pm" does not ask. It says "I will put Give Amma Penicillin in your day each evening at 20:00", and files an ordinary thing.

**Proof,** on `build/issue-064` 28761d12. Ten names of medicines; Vidura knows seven of them, and not Penicillin, Keppra and the invented Xyzol. Of these three:

| Said | No model | With a model |
| --- | --- | --- |
| "Take …" | 3 asked | 3 asked |
| "Give Amma …" | **3 filed as ordinary** | 3 asked where the reader writes the name alone; **3 ordinary** where it writes "Give Amma …" |
| "Amma takes …" | **3 ordinary** | **3 ordinary** |
| "Remind me to give Amma …" | **3 ordinary** | **3 ordinary**, where it writes "Give Amma …" |

**What is missing then,** from the record and from what is handed to the phone:

- It rings once, and **it may be up to an hour late** (`exact: false`, and `packages/phone/src/index.ts` says what that means). A medicine rings to the minute, and again after half an hour.
- `give: move` and not `skip`: planning may move it. A medicine is never touched.
- The button is "Done" and not "Taken", so I expect no dose to answer "Did I give Amma her Penicillin?" from. Not tried.
- 067 cannot see it either: for Vidura there is no medicine there.

**What it costs to leave it.** Whoever looks after a parent is who we build this for, and no list has every name. The seven that are known hide it: whoever tries it with Metformin sees that it works.

**The smallest change, not tried.** By reading: in the check that asks (`turn.ts`, beside `TAKES`) the name has to stand alone, and `strange` looks at the first word, here "Give". So take off what goes before the name ("give", or a person on record with "takes" or "needs") and look at what remains, in the reader's way and in the phone's own. The question and its Yes are there already.

**The danger to keep out:** needless questions. "Give Amma tea", "Give Kiran a call", "Give Asha the keys every Friday" are asked nothing: `strange` knows everyday words, and only one or two words that nobody can place count. Twenty such sentences belong in the test.

**To bring along:** the table as a test, with names that are on no list; a planted fault; both people having the same medicine, which is point 7 of #121.

**Not tried:** the change, a real model, other languages, a phone.

**The four questions:** nothing new is read, kept or sent.
