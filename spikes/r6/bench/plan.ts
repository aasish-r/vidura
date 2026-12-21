import * as highsModule from 'highs';
import { greedy, search, toLP, type Block, type Item, type Plan, type Task } from '../src/plan.ts';
import { rng } from './rng.ts';
const D = 1440, h = (d: number, c: number) => d * D + c * 60;
/** A week from Sunday 19:00: work, meetings, a full or thin evening life, and tasks of two sides. Times are local minutes, zone 0. */
function week(seed: number, tasks: number, crowd: number): Task {
  const r = rng(seed), busy: Block[] = [], B = (n: string, a: number, m: number) => busy.push({ id: `${n}${busy.length}`, name: n, from: a, to: a + m });
  const work: [number, number][] = [], own: [number, number][] = [];
  for (let d = 0; d < 7; d++) { const wk = d < 5; if (r() < 0.5) B('run', h(d, 7), 45); if (wk && r() < 0.4 * crowd) B('class', h(d, 19), 60); B('dinner', h(d, 20), 45); if (r() < 0.6 * crowd) B('people', h(d, wk ? 20.75 : 11 + Math.floor(r() * 7)), 60 + 30 * Math.floor(r() * 3));
    if (wk) { for (let k = 0; k < 3 * crowd; k++) B('meeting', h(d, 9.5 + Math.floor(r() * 16) / 2), 30 + 30 * Math.floor(r() * 3)); work.push([h(d, 9.5), h(d, 18)]); own.push([h(d, 18), h(d, 22)]); } else own.push([h(d, 9), h(d, 21)]); }
  const items: Item[] = Array.from({ length: tasks }, (_, i) => { const w = r() < 0.4, m = [15, 30, 45, 60, 90, 120][Math.floor(r() * 6)], due = r() < 0.5 ? h(1 + Math.floor(r() * 6), 23) : undefined;
    const opens = (w ? work : r() < 0.2 ? own.map(([a, b]): [number, number] => [a, Math.min(b, a + 120)]) : own).map(([a, b]): [number, number] => [a, Math.min(b, due ?? 1e9)]).filter(([a, b]) => b - a >= m);
    return { id: 't' + i, name: 't' + i, minutes: m, opens, ...(w && m >= 60 ? { energy: 'deep' as const } : {}), ...(due ? { due } : {}) }; });
  return { items, busy, now: -5 * 60, zone: 0, step: 15, nodes: 20_000 };
}
const highsLoader = (highsModule as unknown as { default: () => Promise<{ solve(lp: string, o: object): unknown }> }).default, H = await highsLoader();
function ilp(t: Task): Plan { const { lp, vars } = toLP(t), s = H.solve(lp, { output_flag: false, threads: 1 }) as unknown as { Status: string; ObjectiveValue: number; Columns: Record<string, { Primal: number }> }, at = new Map<string, number | null>(t.items.map((i) => [i.id, null]));
  for (const [v, [k, st]] of vars) if ((s.Columns[v]?.Primal ?? 0) > 0.5) at.set(t.items[k].id, st); return { at, cost: Math.round(s.ObjectiveValue), proven: s.Status === 'Optimal', nodes: 0 }; }
const pc = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
const N = +(process.argv[2] ?? 60);
for (const [label, tasks, crowd] of [['ordinary week, 8 tasks', 8, 1], ['full week, 14 tasks', 14, 1.4], ['too much, 22 tasks', 22, 1.8]] as const) {
  console.log(`\n${label} (${N} weeks)`); const ts = Array.from({ length: N }, (_, i) => week(i + 1, tasks, crowd)); for (let i = 0; i < 5; i++) { greedy(ts[i]); search(ts[i]); ilp(ts[i]); }
  const best: number[] = [], rows: [string, (t: Task) => Plan][] = [['integer program (HiGHS)', ilp], ['search', search], ['greedy', greedy]];
  for (const [name, f] of rows) {
    const ms: number[] = [], gap: number[] = [], out: number[] = []; let proven = 0; const plans = ts.map((t, i) => { const a = performance.now(), p = f(t); ms.push(performance.now() - a); if (name.startsWith('int')) best[i] = p.cost; gap.push(p.cost - best[i]); proven += +p.proven; out.push([...p.at.values()].filter((v) => v === null).length); return p; });
    // One new fixed hour lands on the plan. Which tasks move that did not have to?
    const extra = { keep: 0, free: 0, must: 0, ms: [] as number[] };
    ts.forEach((t, i) => { const r = rng(900 + i), d = Math.floor(r() * 7), a = h(d, d < 5 ? 18 : 10) + 30 * Math.floor(r() * 5), add = { id: 'new', name: 'new', from: a, to: a + 60 }, cur = plans[i].at, busy = [...t.busy, add];
      const moved = (p: Plan) => t.items.filter((x) => cur.get(x.id) != null && p.at.get(x.id) !== cur.get(x.id)); const must = t.items.filter((x) => { const s = cur.get(x.id); return s != null && s < add.to && s + x.minutes > add.from; }).length;
      const b = performance.now(), keep = f({ ...t, busy, items: t.items.map((x) => cur.get(x.id) != null ? { ...x, at: cur.get(x.id)! } : x) }); extra.ms.push(performance.now() - b);
      extra.must += must; extra.keep += moved(keep).length; extra.free += moved(f({ ...t, busy })).length; });
    console.log(`  ${name.padEnd(26)} ms p50 ${pc(ms, .5).toFixed(1)} p95 ${pc(ms, .95).toFixed(1)} max ${Math.max(...ms).toFixed(0)} | same as best ${gap.filter((g) => g <= 0).length}/${N}, worst gap ${Math.max(...gap)} | finished ${proven}/${N} | left out ${out.reduce((a, b) => a + b, 0)} | after one new hour: had to move ${extra.must}, moved ${extra.keep} with a price on moving, ${extra.free} without`);
  }
}
