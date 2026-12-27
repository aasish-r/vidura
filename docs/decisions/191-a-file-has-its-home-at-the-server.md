# 191 · A file has its home at the server, locked

25 December 2026 · team V3 · issue 127, part 1 · the code is in `packages/engine/src/files.ts`. Held by: `packages/engine/test/files.test.ts` "goes out by itself, locked, and opens on the other device"; `packages/engine/test/files.test.ts` "never leaves the device that has it"; `packages/engine/test/files.test.ts` "while the other sends"; `packages/engine/test/files.test.ts` "it goes everywhere"; `apps/web/test/privacy.test.ts` "the page says where a file lies".

**The question.** The bytes of a file lay on the one device where it was handed over. A second device knew its name and had nothing to open, and a lost phone took the file with it. The way to the bucket ([087](087-files-in-a-bucket.md)) was built, and nothing called it.

**How another device knows that a file is there: options**
1. *Ask the server.* A new call, and without a connection nobody knows.
2. *A list of files beside the records.* A fourth kind of record.
3. **Chosen: one more field on the file's own record, `cloud`.** The device that sent the last part writes it. It is copied, merged and forgotten like the rest, and an older version leaves it as it is.

**How it holds**
- **The name at the server is worked out from the record's id.** That id is random and never leaves the devices in the clear, so every device of the person can fetch or delete the file, and the server learns nothing from its name.
- **Part by part, after the records and beside them.** Which part went out last is written down each time. After a stop it goes on from there, and from the start when it rested for a day, because the server lets go of an unfinished file after two. When nobody answers it waits two seconds, then twice as long each time, up to five minutes.
- **A device keeps 50 MB of files,** those used last, and always what was wanted in the last day. Only what every device can fetch may go, and only after all of it was read back in that moment and was the same. 50 MB is half of what a vault holds, and small for any phone.
- **A part that is missing or damaged is said to whoever opens the file, and `cloud` is taken off.** A device that still has the bytes sends them again. Nobody without the bytes deletes anything, so a mistake of the server costs no copy.
- **Forgetting** writes "delete this at the server" in the same transaction, on each device that knows of the file. So it goes even if another device was still sending it.
- **Undo** leaves the file where it is for as long as the Undo can be undone itself, 30 days. Then it goes at the server and on every device.
- **No room** is said under the file, and it stays here. It is tried again each hour. A vault that only one device can open holds 5 MB, and that has a sentence of its own.
- **A picture is shown on the page, a PDF in a tab of its own, and nothing else is opened.** A file somebody was sent may hold a program, and in a tab from here it would run as ours. Such a file is saved.

**The switch, off.** Joined on 27 December 2026 with `FILES_GO` in `apps/web/src/files-go.ts` off: nothing goes out, no page speaks of a cloud, and the page about privacy says as before that a file stays where it is. What a device with the switch on had sent opens and is forgotten everywhere. `localStorage.files = 'try'` turns it on in one browser. **To turn it on for everybody** the owner says yes, and the page about privacy gets these two sentences, or `privacy.test.ts` is red:
- in place of "A file you hand over, such as a bank statement, stays on the device you gave it to. It is read there.": "A file you hand over, such as a bank statement, is read on the device you gave it to. If you have joined with an invite, it is then locked there and kept on our server, so that all your devices can open it. Without an invite it stays on that one device."
- under "Our server can see": "how many files you keep there, how large they are, roughly, and when they came. It cannot see their names or what is in them"

**Security**
- *New to read:* whoever runs the service sees that a vault has a file, its rough size and when it came. The page about privacy says so, and goes online together with this.
- *Who could misuse it:* somebody who asks for another person's file, or fills the room.
- *What stops them:* the vault gives a file only to a device of its own ring, and has a limit. Only the devices have the key.
- *When that fails:* locked parts with names that say nothing.

**What it does not do.** On Android a PDF is not shown inside the app: the phone asks where to keep it. An older version of the app does not send files, and does not fetch them. What a device frees is used again by its records, and the file of the database does not get smaller.

**What would change our mind.** People with more than 100 MB of papers, or phones on which 50 MB is felt.
