# Where a test runs

GitHub runs 20 of our jobs at once. A team's own machine has four processors and nobody else on it. So a test runs **once, where it is fastest**, and is not run again on the same code.

| Where | What |
| --- | --- |
| The team's machine, before a push | `npm run check`, the evaluation sets, the engine in Chromium and WebKit, the world tests, breaks, syncing the long way (`RUNS`, all shares) |
| GitHub, by itself, on `build/first`, `build/ui` and `main` | everything, once, after work was joined |
| GitHub, when somebody asks: `gh workflow run <file> --ref <branch>` | what a team's machine cannot do: the Android emulator, macOS, the measured speeds, pictures the lead has to see |
| GitHub, always | the code scan, and pull requests from outside |

## The same code is not tested twice

What counts is the tree, not the commit. A team that closes has the newest `build/first` merged in and has tested exactly that. Its last commit then carries

    Tested-tree: <git rev-parse HEAD^{tree}> check evals engine world breaks sync

**`npm run tested` does it:** it runs all of that side by side, each part in a copy of the tree of its own, and writes the line in a commit when everything was green. `npm run tested -- check world` runs a part, and the line names that part only. It never pushes. `pictures` is in it too: all pages in both browsers, without the lead's look at them.

A run on `build/first` and `build/ui` is not cut off by the next push. The one after it waits, and only the newest of those that wait is run.

The lead compares: when the tree that would be joined is the tree that was tested, the join is a fast-forward, its last commit says `[skip ci]`, and only what the machine could not do is started by hand. When it is another tree, because somebody else joined meanwhile, everything runs once. Three times two branches that were green alone were red together.

**Before `main`, before anything is deployed and before a release, everything runs on GitHub from nothing, whatever stood in a commit.**

A line `Tested-tree` for something that was not run is the one thing here that is not forgiven. What was not run is left out of the line and said in the closing post.
