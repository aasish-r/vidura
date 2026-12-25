# Two devices that become one

Scripts of a reader who attacked how two devices with the same medicine become one. They print and judge nothing by themselves; the tests are in `packages/engine/test/both-said.test.ts`.

- One case, every order of who stays: `node evals/hunt/both-said/one.ts 01 "tick0 move1 link1 undo0" all`. A digit is the device.
- All cases: `cases.txt`, one a line.
- Dice: `node evals/hunt/both-said/roll.ts <devices> <first seed> <seconds> <kinds, with commas> [steps]`.
- `node evals/hunt/both-said/luck.mjs both-said 10` plays each planted fault of a test file ten times and names those that are noticed only by chance.
