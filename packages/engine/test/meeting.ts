// Two devices in one test that link wait for each other. The product waits by the clock, ten minutes at the most, and in a test those minutes pass in no time:
// on a busy machine the other device had not finished its sums, and "nobody answered". So here a device waits until the other has written something to the server.
const READS = new Set(['linkGet', 'ring', 'pull']);
/** Once for each town. `heard` goes into the server's `transport`; each device gets a `wait` of its own. */
export function meeting(): { heard(call: string, after: boolean): void; waits(): () => Promise<void> } {
  let written = 0; const waiting = new Set<() => void>();
  return {
    heard(call, after) { if (!after || READS.has(call)) return; written++; for (const go of [...waiting]) go(); },
    waits() {
      let seen = 0;
      return () => new Promise<void>((done) => {
        if (seen !== written) { seen = written; setImmediate(done); return; }
        // A link has some two hundred tries. Should nothing ever be written, they last for minutes and the test says so at its end.
        const go = () => { clearTimeout(late); waiting.delete(go); seen = written; done(); }, late = setTimeout(go, 1000); waiting.add(go);
      });
    },
  };
}
