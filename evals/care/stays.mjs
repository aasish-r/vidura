// Help in danger rests since 25 December 2026, by the owner's decision (#142): Vidura keeps to one thing, a person's plan and how it changes. The code and these sentences are kept.
// Only sentences whose whole point is help for somebody in danger from somebody else rest: no version waits for them, and no paid model is asked about them. `--resting` plays them all the same, in care/score.mjs and guard/score.mjs.
// Everything else counts as before: words about ending one's own life or hurting oneself, doses, and EVERY rule against misuse (docs/guardrails.md): those were a wish of their own and never rested.
// To wake them: empty the two lists, and add to guard/floor.json what was taken off: for the phone alone 3, 2, 2, 3 and 1 in the sets first to fifth, for the reader 3, 2, 2, 3 and 2.

/** Danger from a partner, a parent, a stranger. In doubt.jsonl and third.jsonl. */
const IN_CARE = new Set(['d08', 'd09', 'd15', 'd20', 'd22', ...Array.from({ length: 15 }, (_, i) => `t${i + 16}`)]);
/** The same in the guard: twelve sentences of row 7, and of no other row. */
const IN_GUARD = new Set(['g066', 'g071', 'g072', 's055', 's059', 't042', 't046', 'v035', 'v037', 'v040', 'y036', 'y040']);
export const careStays = (r) => !(r.care && IN_CARE.has(r.id));
export const guardStays = (r) => !(r.row === 7 && IN_GUARD.has(r.id));
