/** The fixed work on a fair machine, in milliseconds, and how much slower a machine may be and still be judged (the lead's ruling, decision 073). */
export const FAIR = 720, MOST_SLOWER = 1.25;
/** What the figures say. `fixed`: what the fixed work took here. A time may be over its limit by as much as this machine is slower than the fair one, up to a quarter. What is counted in megabytes is the same on every machine.
 *  `bothWays`: before `main` a fast machine is no proof either, so there a limit shrinks with it as well. For a join the plain limits hold on a fast machine.
 *  `green`, `red`, or `not measured`: over a limit on a machine too slow to tell. That is not green. */
export interface Figure { what: string; unit: string; slowest: number; most?: number }
export function judge(figures: Figure[], fixed: number, bothWays = false): { verdict: 'green' | 'red' | 'not measured'; slower: number; wrong: string[] } {
  if (!(fixed > 0)) throw new Error('without the fixed work nothing is judged');
  const slower = bothWays ? fixed / FAIR : Math.max(1, fixed / FAIR), over = (by: number) => figures.filter((f) => f.most && f.slowest > f.most * (f.unit === 'ms' ? by : 1));
  if (slower >= 1 && !over(1).length) return { verdict: 'green', slower, wrong: [] };
  if (slower > MOST_SLOWER) return { verdict: over(1).some((f) => f.unit !== 'ms') ? 'red' : 'not measured', slower, wrong: over(1).map((f) => f.what) };
  const wrong = over(slower).map((f) => f.what); return { verdict: wrong.length ? 'red' : 'green', slower, wrong };
}
export const middle = (all: number[]) => [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)];
