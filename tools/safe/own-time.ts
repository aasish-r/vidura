// How long something works, for a test with a limit. The clock on the wall (`performance.now()`) also counts what the machine does for others, so it turns a test red that has found nothing.
// The process's own clock does not, but on many machines it moves in steps of 4 ms: a piece of 3 ms reads 0, 4 or 8. So whatever is short is repeated until it can be read.
// `tools/safe/clocks.ts` (in `npm run lines`) names every test that reads a clock by itself.

const ms = (u: { user: number; system: number }) => (u.user + u.system) / 1000;
/** Own time in milliseconds since the process began, all its threads together. For one long piece of work, also one that awaits: `const from = own(); ...; own() - from`. */
export const own = (): number => ms(process.cpuUsage());
/** Own time of ONE call in milliseconds, of this thread alone, so that two such figures can be compared. It calls in rounds of at least `long` ms, ten steps of the clock, and takes the quickest round: the first calls are slower, and a tidying of the memory falls into some. What is far too slow is not asked twice. The call gets its number. */
export function each(f: (i: number) => unknown, rounds = 4, long = 40): number {
  let best = Infinity, call = 0;
  for (let r = 0; r < rounds; r++) { const from = process.threadCpuUsage(); let n = 0, used = 0; while (used < long) { f(call++); n++; used = ms(process.threadCpuUsage(from)); } best = Math.min(best, used / n); if (used > 20 * long) break; }
  return best;
}
