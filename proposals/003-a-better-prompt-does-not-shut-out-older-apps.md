# 003 A better prompt does not shut out older apps

**When: before the first testers. Size: two hours.**

**What is wrong.** The relay knows exactly one version of each job (`wrong()` in `jobs.ts`), and the table asks for a new version with every change of a prompt. So each better prompt or model takes reading away from every app that has not been updated. That person sees: "Kept. This app has to be updated before I can read it."

`deploy.yml` puts the Workers out first because "an old page still works with a new vault". That is true of the vault and not of the relay.

**Proof.**
- I played a relay that is one version ahead of the app. The app gets `old`, although fields and answer are the same.
- Between the first version of the table and `build/voice4` ee621b6, `understand` went from 1 to 4, `weigh` and `recall` from 1 to 6. I compared the names of the fields and of the parts of the answer in six commits on that way. **They changed once, in the last step of `weigh`.** At every other step an older app could still have asked and understood.

**What it costs to leave.** A phone app is installed by hand. Every evening on which the voice gets better, testers with yesterday's app lose the model until they act. It also makes goal 6 dearer: a new model should be one deployment of the relay.

**The smallest change.** The version stands for what the *app* must agree on: the fields that go, the shape that comes back, and what they mean. The prompt, the model and the effort belong to the relay and need no new number.

- Correct the comment at the top of `jobs.ts`.
- One test holds a fingerprint of the fields and the answer's shape for each job, and is red when they change without a new version.
- When a shape does change, the relay keeps the row before it until the apps have moved. Build that when it is first needed, not now.

The saved evaluations have a fingerprint of the whole request already, so a changed prompt is still noticed there.

**What a test cannot see.** A field can keep its name and hold something else. That still needs a person who raises the number. The time an app waits (`timeoutMs`) lives in the app too: a slower model is cut off at the old limit until the app is updated.

**Touches.** `jobs.ts` and its test. V4's area.
