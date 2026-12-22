---
name: deliberate-breaks
description: Prove that tests notice when a promise is broken, by putting small faults into the code on purpose (deliberate breaks, mutation testing by hand). Use when you add a protection, want proof that a test for a mended bug works, doubt a green test suite, or need a breaks script for a package tested with node --test. Brings a runner that changes no file.
---

# Deliberate breaks

`breaks.mjs` puts one fault at a time into the code while Node loads it, and expects the test you name to fail. It changes no file, so breaks run side by side and nothing stays broken when it is stopped. Node 24 and `node --test` only. Code that a browser or a bundler loads needs another runner.

1. Write a list. `what` says what a person would lose, `from` stands in the file exactly once.

   ```js
   export default [
     { what: 'an amount below zero is taken', file: 'src/pay.ts', from: 'if (n < 0)', to: 'if (n < -1e9)', test: 'test/pay.test.ts', name: 'refuses less than nothing' },
   ];
   ```

2. From the root of the repository: `node "${CLAUDE_SKILL_DIR}/breaks.mjs" <list> [words]`. For CI, copy the script into the repository. `--lines` only checks, in a second, that every line and test is still there.
3. Only `caught` counts, everything else ends with exit code 1:
   - **caught, "by an error it ran into, not by a check"**: the test ran and tripped over what the fault left out, often a value that is not there. The fault was noticed, so it counts. Read the error once: it has to come from the promise that is gone. A check that names the promise would say more.
   - **MISSED**: the test is weak, or a second place keeps the promise, or something covers it up (a cache, a retry), or the product is wrong. Find out which before you change anything. Never drop the break or bend it until something fails.
   - **CRASHED**: the named test never ran, or never ended. Usually the fault does not parse: a `SyntaxError` stands below. Write a smaller one. The runner tells it from the line above by the output of Node: a test that ran is reported as `not ok` under its own name, a file that did not parse only under the name of the file.
   - **STALE**: the line moved, or the test does not pass with nothing broken. Check that the new line still breaks the same promise.

**The trap:** a runner that calls every failure "noticed". One of our 124 breaks took out the only statement of a loop. The file no longer parsed, no test ran, and the break counted as noticed.
