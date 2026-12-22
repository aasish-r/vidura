# 019 "Still here" says more than the privacy page tells

**When: now, with the join of `build/measure-joined`. Size: ten minutes. For O1 or O2.**

**What is wrong.** The privacy page says of the weekly answer: "It says that you are still here, or yes or no to one question from a list". The message itself (`counting.ts`, `build/measure-joined` 68968a9) is:

```
{ stay: 28, joined: "2026-12", relies: true, on: "android" }
```

So it also says **the month you began, whether you rely on Vidura, and where you use it**. The list under "What leaves" says all of it, and the page about privacy does not. With a handful of testers, "began in December, on an iPhone" can be one person. `docs/measuring/how.md` says so honestly.

And one sentence in `docs/server.md` says too much for us: "One yes or no in four is turned round on the device". That holds for the four questions about a life. The seven about the product go plain, as the code, its test and the page say.

**What it costs to leave.** Every promise on that page has to be true in the code. This is the first new thing that goes to our own server, and the first that somebody will check.

**The smallest change.** Two sentences:

- `privacy.html`: "It says that you are still here, **in which month you began, whether something you gave Vidura earlier was of use, and whether you use the Android app, an iPhone or a browser**. Or it says yes or no to one question from a list, and where you use it."
- `server.md`: "**Of the questions about a life,** one yes or no in four is turned round on the device."

**Good, and worth knowing:** I held the new section of the page, "How we learn how Vidura is used", against the counting code of that branch and found no other difference. The rest of the page I did not check again. Nothing goes before a yes. The relay takes only messages from the public list, to the letter. Each vault's number for the month is named on the page, though no yes is asked for it.

**For the join:** `build/server3` and `build/measure-joined` both add a step at the same place in the vault's `tables.ts`. Git shows the clash. **Both steps have to stay, server3's first**, because it is joined first. A vault that has run one order never runs the other.

**Touches.** Two sentences.
