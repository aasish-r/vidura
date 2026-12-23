# The hunt

Before a version goes to testers, eight fresh agents who know nothing of the code look for bugs, each in one part of life. Every find is run once more here, by a script of its own, before it counts.

`node evals/hunt/meds.ts` prints what was said, what was answered and what rings, on the real engine with an invented life and a clock set by hand. `life.ts` holds the tools: `say` is read by the device alone, `as` gives the reading by hand in place of a model.

They print and judge nothing: whoever mends a find writes a test for it where it belongs. The people are invented. Hunt 1 was on `build/step6` cad4916.
