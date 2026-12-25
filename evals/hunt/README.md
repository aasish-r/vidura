# The hunt

Before a version goes to testers, eight fresh agents who know nothing of the code look for bugs, each in one part of life. Every find is run once more here, by a script of its own, before it counts.

`node evals/hunt/meds.ts` prints what was said, what was answered and what rings, on the real engine with an invented life and a clock set by hand. `life.ts` holds the tools: `say` is read by the device alone, `as` gives the reading by hand in place of a model.

They print and judge nothing: whoever mends a find writes a test for it where it belongs. The people are invented. Hunt 1 was on `build/step6` cad4916.

## Hunt 2, ready to start

It starts when step 9 is whole. One command makes everything for one commit:

    node evals/hunt/prepare.ts <commit> <an empty folder outside the repository> hunt-2

- `tree/` is that commit with its packages, which nobody changes. Each of the eight parts of `hunt-2.json` has a folder for its scripts and a `<part>.task.md`, which is all that agent is told. `rules.md` goes to all of them. None of it names a known fault.
- `again/` holds the scripts of every earlier find, pointed at that tree. `node all.ts` there plays them and writes one `.out` each; they have to be read, they judge nothing. Read them before the eight begin.
- `must-not-*.ts` and `right-person-*.ts` need `right-person` in the tree. Without it three of them break off.
- In what `rings` prints, "only after the answer" stands beside what a phone holds ready and does not ring until that button is pressed.
