# 013 A fault of ours leaves a trace, and the app can say which version it is

**When: before the first testers. Size: half a day. Best with 011, in the same place.**

**What is missing.** Since `build/what-went`, a mistake of ours while a sentence is read is kept with its kind and place, if something had been sent for it. That is good, and it is the only one. Every other mistake leaves nothing, and no page, no file and no line says which version somebody has.

**Proof.** On `trial/next` d3f6d25 I let two things fail, then took "Give me everything" for another program and looked for any sign:

| What failed | What the person sees | Left on the device or in the file |
| --- | --- | --- |
| the day cannot be drawn | an empty page (011) | nothing |
| ticking a task | "I could not write that down. Nothing was changed." | nothing |

The file says `version: 1`, which is the shape of the file and not the version of the app. The version of the web app stands in the service worker only, and the one of the phone app only in Android's own settings. I searched `trial/next` and five team branches.

**What it costs to leave.** A tester writes "my day was empty this morning". We cannot say which code they had, whether it is mended already, or where to look. With ten people that nobody counts, each of these reports is worth a lot. And with 011 the first question will be: did the mended version reach you?

**The smallest change.**
- The build puts its commit into the app, seven letters, as `__HOST__` is put in today.
- It is shown in one place that exists: the small line under "This is the device you are holding", or at the foot of "What leaves". No new page.
- The last ten mistakes are kept on this device: hour, version, kind and place, by `faultOf` in `went.ts`. Never the message, because it may hold somebody's words. The place means something only with the version beside it, because the names of built files change.
- Both go into the file for another program. Nothing is sent by itself. A tester can read the version out or hand over the ten lines.

**The four questions.** New to read: which part of Vidura failed and when, on one's own device. Who could misuse it: whoever can open the records already. The place can hint at a page that is used ("health"), so it stays under the same lock and is not copied to the server. What stops them: that lock. When it fails: they learn less than the records beside it say. "Forget everything" takes it along, and that needs a test.

**Touches.** `host.ts` (three places where a mistake is caught), `book.ts`, `vite.config.ts`, one line on one page. The card of 011 is where the mistakes of the page itself come in.

**Weighed.** Sending mistakes to our server would tell us sooner. It would also be a new thing that leaves the device, and the philosophy has the better way: "share this turn", seen first and sent by the person.
