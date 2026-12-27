# The hunt

Before a version goes to people, eight fresh agents who know nothing of the code look for bugs, each in one part of life (the role is `.claude/agents/bug-hunter.md`). Every find is run once more by whoever mends it, before it counts, and becomes a test where it belongs. The people are invented.

One command makes everything for one commit, and starts nobody:

    node evals/hunt/prepare.ts <commit> <an empty folder outside the repository> hunt-2

`tree/` is that commit with its packages, which nobody changes. Each of the eight parts of `hunt-2.json` has a folder for its scripts and a `<part>.task.md`, which is all that agent is told. `rules.md` goes to all of them. None of it names a known fault.

The replays of the first hunts stood here until 27 December 2026. They played sentences on the reading by rules, which is gone (#192).
