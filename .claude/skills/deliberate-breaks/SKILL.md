---
name: deliberate-breaks
description: Prove that tests notice when a promise is broken, by putting small faults into the code on purpose (deliberate breaks, mutation testing by hand). Use when somebody asks for it, when you want proof that a test for a mended bug works, doubt a green test suite, or need a breaks script for a package tested with node --test. Brings a runner that changes no file.
---

# Deliberate breaks

`breaks.mjs` puts one fault at a time into the code while Node loads it, and expects the test you name to fail. It changes no file, so breaks run side by side and nothing stays broken when it is stopped. Node 24 and `node --test` only. Code that a browser or a bundler loads needs another runner.

1. Write a list. `what` says what a person would lose, `from` stands in the file exactly once.

   ```js
   export default [
     { what: 'an amount below zero is taken', file: 'src/pay.ts', from: 'if (n < 0)', to: 'if (n < -1e9)', test: 'test/pay.test.ts', name: 'refuses less than nothing' },
   ];
   ```

2. From the root of the repository: `node "${CLAUDE_SKILL_DIR}/breaks.mjs" <list> [words]`. For CI, copy the script into the repository. `--lines` only checks, in seconds, that every line and test is still there and that every fault can be read: run it before each push that moves code.
3. Only `caught` counts, everything else ends with exit code 1:
   - **caught, "by an error it ran into, not by a check"**: the test ran and tripped over what the fault left out, often a value that is not there. The fault was noticed, so it counts. Read the error once: it has to come from the promise that is gone. A check that names the promise would say more.
   - **MISSED**: find out which it is before you change anything. Never drop the break or bend it until something fails.
     - *A second place keeps the promise too.* Break both by hand once. If that fails, give each place a test that reaches it alone, or take the second one out.
     - *The test never comes to the place.* Count in the test how often it did.
     - *What the test sets up no longer happens.* A test marked each record as gone and opened every page. Then a new rule brought back records that others lean on, and for 42 of 121 the page was opened with the record still there. It stayed green. Let the test check its own setting-up first ("it is really away"), and look again after every change to a rule that tests use to set something up.
     - *The test looks too early,* before the thing could have happened, so it finds nothing whether the code is sound or not. Wait for the event itself ("everything is copied"), and not for a time or for whatever is newest.
     - *Something covers it up:* a cache, a retry, two people in the test with one name.
     - *The product is wrong.*
   - **CHANCE**, with `--times 10`: caught in some runs only. It proves nothing until its test makes the thing happen instead of waiting for it. Use `--times` on every break whose test rolls dice, waits, or has two things at once, and before you believe a list that others will rely on.
   - **VOID**: with the fault in it the file cannot be read, so every test that loads it fails. Write a smaller fault; `void 0;` or `;` can stand where a statement was.
   - **CRASHED**: the named test never ran, or ran out of time (`--seconds`).
   - **STALE**: the line moved, or the test does not pass with nothing broken. Check that the new line still breaks the same promise.

4. **A check that judged nothing is red, and says how many it judged.** Let it find nothing once on purpose (an unknown name, an empty list, saved answers that no longer fit) and look at the exit code. Our check of sentences from people in danger printed "caught 0 of 30" and ended green, because the answers it read had gone stale. Four of our own fault runners said that all was well after a word that no fault has.
5. **A test that tries to break in** first shows that it gets in when the lock is broken. Otherwise it may knock at a door that was never there.

**The trap:** a runner that calls every failure "noticed". One of our 124 breaks took out the only statement of a loop. The file no longer parsed, no test ran, and the break counted as noticed. Looking at whether the named test ran is not enough: where a test loads the file late, by an `import()` inside it, it fails under its own name. Our next runner fell for that. So each broken file is read once before any test starts.

**A runner of your own** has to end the whole process group (`detached: true`, then `process.kill(-pid)`), at its time limit and when it is stopped itself. A fault can make a loop endless: one was left behind, grew to 10 GB, and other tests on that machine turned red for no reason of their own. `kill -9` on this runner still leaves such a process.
