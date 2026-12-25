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
/** What one machine measured, as run.mjs leaves it. */
export interface Machine { figures: Figure[]; fixed: number }
/** Before going online, when one machine said that something is over its limit: three machines, each figure as it would be on a fair one, and the middle of the three counts. So one odd machine decides nothing, neither way. */
export function ofThree(machines: Machine[]): { what: string; unit: string; all: number[]; middle: number; most: number; over: boolean }[] {
  if (machines.length !== 3) throw new Error(`three machines are needed, and here are ${machines.length}`);
  if (machines.some((m) => !(m.fixed > 0))) throw new Error('without the fixed work nothing is judged');
  return machines[0].figures.flatMap((f) => {
    if (!f.most) return []; const all = machines.map((m) => { const x = m.figures.find((y) => y.what === f.what); if (!x) throw new Error(`not measured on every machine: ${f.what}`); return f.unit === 'ms' ? x.slowest * FAIR / m.fixed : x.slowest; });
    return [{ what: f.what, unit: f.unit, all, middle: middle(all), most: f.most, over: middle(all) > f.most }];
  });
}
