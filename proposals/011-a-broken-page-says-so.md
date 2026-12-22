# 011 A page we broke says so, and "Try again" brings the mended one

**When: now, in the first release. The old version is the one that has to know this. Size: two hours. For U1 or U2.**

**What is wrong.** When a mistake of ours stops a page from being drawn, the person sees an empty page: four words above, the bar below, nothing between, and no sentence. When we publish the mended version, it does not reach them. Each reload shows the old files again, because a new version waits until every window of Vidura is closed. Nobody tells them that.

`docs/when-it-goes-wrong.md` knows the last part ("Say so when you write to them"). But Vidura keeps no address of anyone, and the app itself can say it.

**Proof.** On `trial/keys` 649a008 and again on `trial/next` d3f6d25, with the site of the tests (`e2e/site.ts`). I built three versions with one mistake each, said "Buy a ladder tomorrow", opened the app again, then published the mended version. Chromium and WebKit agree.

| The mistake | What the person sees | Mended version out, reloaded or "Try again" pressed twice | All windows closed |
| --- | --- | --- | --- |
| a view fails in the engine | empty page | **still empty** | well again |
| a page fails while it is drawn | empty page | **still empty** | well again |
| the engine fails while it opens | "Your records are here, and I cannot open them." with "Try again" | **the same line** | well again |

In the first two rows Tasks and You went on working. The page does hear of the mistake: the worker's `error` event arrives in `client.ts`, and `broken()` drops it because the worker has spoken before.

**What it costs to leave.** The first tester with an empty day thinks that everything is lost. We mend it in an hour, and they still see it that evening. A version that is out already cannot be taught this.

**The smallest change.** I tried it on `trial/next`: 18 lines in and 8 out, in 5 files.
- `openEngine` tells the page of an error also after the worker has spoken, and one error boundary (Preact has it) stands round `Screen`.
- Then one card stands above the page: "I cannot show this page properly. The mistake is mine, and your records are safe." with "Try again". The words are for whoever keeps the voice.
- "Try again" calls `loadNewest()`, which is there already for a version that is too old. When nothing newer can be fetched, it loads the page again as today.

All six cases are then well after one press. 89 tests of `offline`, `first`, `frame`, `say` and `words` pass in Chromium. Thrown away.

It needs the three cases as tests, and a break for each. No new screen and no setting.

**Not checked.** A real phone. How long an app on the Home Screen stays open without a reload, and so never asks for a newer version. The Android app: its files come with the app, so there the card can only say it.

**Touches.** `client.ts`, `engine.ts`, `start.ts`, `app.tsx`, `copy.ts` in the page.
