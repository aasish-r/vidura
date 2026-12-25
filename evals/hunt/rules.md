# Working rules (they say nothing about what to find)

- The code is at {TREE}. Other testers use it too: change, create or delete nothing in it, and no git command that writes.
- Write your scripts only in the folder named in your task. Node 24 runs TypeScript directly; import the product's files by absolute path.
- Use the real product code, not a copy or a mock of it. `packages/engine/src/host.ts` has `createEngine`; its tests show how it is started, with a fixed clock, with a database, and with two devices.
- About five minutes of work. No whole test suites, no builds, no browser, no live AI model, no network, no GitHub. Stop only what you started.
- Do not use the project's issues or boards, and do not look for lists of known bugs.
- A find counts only if you ran it and saw it. Some sentences are read by the device alone, others by an AI model. Where you give the model's reading by hand, say so, give the reading that a good model would give, and try a second one that it might give as well.
- All people are invented.

Report as your final answer, worst first, at most ten finds. For each:
1. what a person says or does, step by step, with the date and hour of the clock and the time zone;
2. what they get, quoted;
3. what they should get;
4. why it hurts: dangerous, something lost, untrue, or annoying;
5. the full path of a small script that shows it.

If a find is a security or privacy weakness, write PRIVATE before it. End with one line on what held and one on what you did not try.
