// Every order of marking a tablet, taking that back, bringing it back and meeting that means something. A step that would do nothing is left out, because the shorter order is played as well.
export interface Step { d: number; act: 'tick' | 'undo' | 'redo' | 'meet' }
interface Mark { up: boolean }
/** `sees`: the marks each device knows of, and whether they stand there. `own`: the ones it made itself, the newest last. */
interface State { marks: Mark[]; sees: Map<Mark, boolean>[]; own: Mark[][] }
const copy = (s: State): State => { const now = new Map(s.marks.map((m) => [m, { ...m }])), of = (m: Mark) => now.get(m)!; return { marks: [...now.values()], sees: s.sees.map((v) => new Map([...v].map(([m, up]) => [of(m), up]))), own: s.own.map((o) => o.map(of)) }; };

export function orders(most: number, devices = 2): Step[][] {
  const all: Step[][] = [];
  const go = (path: Step[], s: State): void => {
    if (path.length) all.push(path); if (path.length === most) return;
    const then = (step: Step, change: (c: State) => void) => { const c = copy(s); change(c); go([...path, step], c); };
    for (let d = 0; d < devices; d++) {
      if (d > 0 && !path.some((p) => p.act !== 'meet' && p.d < d)) continue;                             // whoever does something first is called 0
      if (![...s.sees[d].values()].some(Boolean)) then({ d, act: 'tick' }, (c) => { const m = { up: true }; c.marks.push(m); c.own[d].push(m); c.sees[d].set(m, true); });
      const last = (up: boolean) => s.own[d].findLastIndex((m) => m.up === up), set = (i: number, up: boolean) => (c: State) => { const m = c.own[d][i]; m.up = up; c.sees[d].set(m, up); };
      if (last(true) >= 0) then({ d, act: 'undo' }, set(last(true), false)); if (last(false) >= 0) then({ d, act: 'redo' }, set(last(false), true));
    }
    if (path.length && path.at(-1)!.act !== 'meet') then({ d: 0, act: 'meet' }, (c) => { for (const v of c.sees) for (const m of c.marks) v.set(m, m.up); });
  };
  go([], { marks: [], sees: Array.from({ length: devices }, () => new Map<Mark, boolean>()), own: Array.from({ length: devices }, () => []) }); return all;
}
/** "tick0 undo0 meet", and back. */
export const words = (steps: Step[]): string => steps.map((s) => (s.act === 'meet' ? 'meet' : `${s.act}${s.d}`)).join(' ');
export const read = (w: string): Step[] => w.split(' ').map((x) => ({ act: x.replace(/\d$/, '') as Step['act'], d: Number(/\d$/.exec(x)?.[0] ?? 0) }));
