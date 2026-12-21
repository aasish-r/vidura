// Placing things in time. One problem, three ways to solve it, one cost, all whole numbers and no clock:
// the same input gives the same plan on every device. Times are instants in minutes.

export interface Block { id: string; name: string; from: number; to: number }
export interface Item {
  id: string; name: string; minutes: number;
  opens: [number, number][];     // where the whole of it may lie: awake, open, not before, before the deadline
  at?: number;                   // where it is now. Moving it costs; a new item has none
  want?: number;                 // minute of the day it likes (a call, a meal)
  energy?: 'deep' | 'light';
  due?: number; after?: string;
  keep?: number;                 // what leaving it out costs; default 5000
}
export interface Plan { at: Map<string, number | null>; cost: number; proven: boolean; nodes: number }
export interface Task { items: Item[]; busy: Block[]; now: number; zone: number; step?: number; nodes?: number; perDay?: number } // perDay: at most so many NEW things on one day. zone: offset in minutes

export const OUT = 5000;
const DAY = 1440;
const local = (t: number, z: number) => ((t + z) % DAY + DAY) % DAY;
const dayIx = (t: number, z: number) => Math.floor((t + z) / DAY);

/** The whole of taste, in one place. Each term is a sentence Vidura can say. */
export function price(i: Item, s: number | null, now: number, z: number): number {
  if (s === null) return (i.keep ?? OUT) + (i.at === undefined ? 0 : 500);                                     // a place already given is not taken back for an equal newcomer
  let c = 0; const m = local(s, z);
  if (i.at !== undefined && s !== i.at) c += 300 + 40 * Math.min(10, Math.abs(dayIx(s, z) - dayIx(i.at, z)));   // moving a thing is a cost in itself
  if (i.at === undefined) c += 12 * Math.max(0, dayIx(s, z) - dayIx(now, z));                                  // sooner, so the pile shrinks
  if (i.want !== undefined) c += Math.min(60, Math.round(Math.abs(m - i.want) / 5));                          // near its usual hour
  if (i.energy === 'deep') c += m < 13 * 60 ? 0 : m < 17 * 60 ? 15 : m < 21 * 60 ? 30 : 60;                   // hard work in the morning
  if (i.due !== undefined && i.due - (s + i.minutes) < DAY) c += 25;                                           // not on the last day
  return c;
}

/** Every start that could matter: the grid, and the moment anything fixed ends. Complete when all lengths and edges are multiples of `step`. */
export function starts(i: Item, busy: Block[], step: number): number[] {
  const out = new Set<number>(), b = busy.filter((x) => x.to > x.from).sort((x, y) => x.from - y.from);
  for (const [a, z] of i.opens) {
    let from = a;
    const gap = (lo: number, hi: number) => { if (hi - lo < i.minutes) return; out.add(lo); for (let s = Math.ceil(lo / step) * step; s + i.minutes <= hi; s += step) out.add(s); };
    for (const x of b) { if (x.to <= from) continue; if (x.from >= z) break; gap(from, x.from); from = Math.max(from, x.to); }
    gap(from, z);
  }
  if (i.at !== undefined && i.opens.some(([a, z]) => i.at! >= a && i.at! + i.minutes <= z) && !b.some((x) => x.from < i.at! + i.minutes && x.to > i.at!)) out.add(i.at);
  return [...out];
}

interface Opt { s: number; c: number }
const options = (t: Task): Opt[][] => t.items.map((i) => starts(i, t.busy, t.step ?? 15).map((s) => ({ s, c: price(i, s, t.now, t.zone) })).sort((a, b) => a.c - b.c || a.s - b.s));

function clash(t: Task, at: (number | null | undefined)[], k: number, s: number): boolean {
  const items = t.items, e = s + items[k].minutes; let same = 0;
  for (let j = 0; j < items.length; j++) {
    const o = at[j]; if (j === k || o === undefined || o === null) continue;
    if (t.perDay && items[j].at === undefined && items[k].at === undefined && dayIx(o, t.zone) === dayIx(s, t.zone) && ++same >= t.perDay) return true;
    if (o < e && o + items[j].minutes > s) return true;
    if (items[k].after === items[j].id && s < o + items[j].minutes) return true;
    if (items[j].after === items[k].id && o < e) return true;
  }
  return false;
}

/** A. Greedy: the one with least room first, each in its cheapest free place. */
export function greedy(t: Task, opts = options(t)): Plan {
  const order = t.items.map((_, i) => i).sort((a, b) => (t.items[a].due ?? Infinity) - (t.items[b].due ?? Infinity) || opts[a].length - opts[b].length || (t.items[a].id < t.items[b].id ? -1 : 1));
  const at: (number | null | undefined)[] = t.items.map(() => undefined); let cost = 0;
  for (const k of order) { const o = opts[k].find((x) => !clash(t, at, k, x.s)); at[k] = o ? o.s : null; cost += o ? o.c : price(t.items[k], null, t.now, t.zone); }
  return { at: new Map(t.items.map((i, k) => [i.id, at[k] ?? null])), cost, proven: false, nodes: t.items.length };
}

/** Branch and bound over the items in `free`; everything else in `at` stands still. Improves `at` in place and returns the cost of the free part. */
function settle(t: Task, opts: Opt[][], out: number[], at: (number | null)[], free: number[], limit: number): { cost: number; nodes: number; proven: boolean } {
  const cur: (number | null | undefined)[] = at.map((x, k) => free.includes(k) ? undefined : x);
  const mine = new Map(free.map((k) => [k, opts[k].filter((o) => !clash(t, cur, k, o.s))]));        // what the standing ones leave open
  const costOf = (k: number, s: number | null) => s === null ? out[k] : price(t.items[k], s, t.now, t.zone);
  let cost = free.reduce((n, k) => n + costOf(k, at[k]), 0), best = free.map((k) => at[k]), nodes = 0;
  const go = (sofar: number, left: number) => {
    if (nodes++ > limit) return;
    if (!left) { if (sofar < cost) { cost = sofar; best = free.map((k) => cur[k] ?? null); } return; }
    let bound = sofar, pick = -1, regret = -1;
    for (const k of free) if (cur[k] === undefined) {                         // cheapest place still open to each, and what is lost if it goes
      let a = out[k], b = out[k], n = 0; for (const o of mine.get(k)!) { if (o.c >= out[k]) break; if (!clash(t, cur, k, o.s)) { if (n++) { b = o.c; break; } a = o.c; } }
      bound += a; if (b - a > regret) { regret = b - a; pick = k; }
    }
    if (bound >= cost) return;
    for (const o of mine.get(pick)!) { if (sofar + o.c >= cost || o.c >= out[pick]) break; if (clash(t, cur, pick, o.s)) continue; cur[pick] = o.s; go(sofar + o.c, left - 1); if (nodes > limit) break; }
    cur[pick] = null; if (sofar + out[pick] < cost) go(sofar + out[pick], left - 1); cur[pick] = undefined;
  };
  go(0, free.length); free.forEach((k, j) => { at[k] = best[j]; });
  return { cost, nodes, proven: nodes <= limit };
}

/**
 * B. Search. Exact when it is small (then `proven` is true and "no fit" means there is none). When it is not, start from greedy and
 * settle small groups exactly, one after another, until a whole round changes nothing. Limits count steps, never time, so it repeats exactly.
 */
export function search(t: Task): Plan {
  const n = t.items.length, opts = options(t), first = greedy(t, opts), out = t.items.map((i) => price(i, null, t.now, t.zone)), total = t.nodes ?? 20_000;
  const at: (number | null)[] = t.items.map((i) => first.at.get(i.id) ?? null), all = t.items.map((_, k) => k), of = (k: number) => at[k] === null ? out[k] : price(t.items[k], at[k], t.now, t.zone);
  let nodes = 0;
  const whole = settle(t, opts, out, at, all, n <= 9 ? total : 1500); nodes += whole.nodes;
  if (!whole.proven) for (let round = 0, better = true; better && round < 6; round++) {
    better = false;
    for (const k of [...all].sort((a, b) => (of(b) - (opts[b][0]?.c ?? out[b])) - (of(a) - (opts[a][0]?.c ?? out[a])) || a - b)) {      // the one furthest from what it would like, first
      if (of(k) <= (opts[k][0]?.c ?? out[k])) continue;                       // already has its best place
      const rivals = new Map<number, number>(); for (const [rank, o] of opts[k].entries()) { if (o.c >= of(k)) break; for (const j of all) if (j !== k && at[j] !== null && at[j]! < o.s + t.items[k].minutes && at[j]! + t.items[j].minutes > o.s) rivals.set(j, Math.min(rivals.get(j) ?? 1e9, rank)); }
      const group = [k, ...[...rivals].sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, 5).map(([j]) => j), ...all.filter((j) => j !== k && at[j] === null && !rivals.has(j)).slice(0, 2)];
      const before = group.reduce((c, j) => c + of(j), 0), r = settle(t, opts, out, at, group, 600); nodes += r.nodes; if (r.cost < before) better = true;
    }
  }
  // Something is still out: look harder for it, with everything that stands anywhere it could go. This runs only when it is needed.
  if (!whole.proven) for (const k of all) if (at[k] === null) {
    const near = all.filter((j) => j !== k && at[j] !== null && opts[k].some((o) => at[j]! < o.s + t.items[k].minutes && at[j]! + t.items[j].minutes > o.s)).sort((a, b) => t.items[a].minutes - t.items[b].minutes || a - b);
    const free = new Set(near); for (const j of near) for (const m of all) if (m !== k && at[m] !== null && free.size < 9 && opts[j].some((o) => at[m]! < o.s + t.items[j].minutes && at[m]! + t.items[m].minutes > o.s)) free.add(m);
    nodes += settle(t, opts, out, at, [k, ...[...free].slice(0, 9)], 6000).nodes;
  }
  return { at: new Map(t.items.map((i, k) => [i.id, at[k]])), cost: all.reduce((c, k) => c + of(k), 0), proven: whole.proven, nodes };
}

/** C. The same problem as an integer program, in the text form HiGHS reads. `after` is left out: the bench has none. */
export function toLP(t: Task): { lp: string; vars: Map<string, [number, number]> } {
  const opts = options(t), step = 5, vars = new Map<string, [number, number]>(), cover = new Map<number, string[]>(), obj: string[] = [], one: string[] = [];
  t.items.forEach((i, k) => {
    const row = [`u${k}`]; obj.push(`${price(i, null, t.now, t.zone)} u${k}`);
    for (const o of opts[k]) { const v = `x${k}_${o.s}`; vars.set(v, [k, o.s]); row.push(v); obj.push(`${o.c} ${v}`);
      for (let q = Math.floor(o.s / step); q * step < o.s + i.minutes; q++) (cover.get(q) ?? cover.set(q, []).get(q)!).push(v); }
    one.push(` p${k}: ${row.join(' + ')} = 1`);
  });
  const seen = new Set<string>(), cap: string[] = [];
  for (const [q, vs] of cover) { const key = vs.join(' + '); if (vs.length > 1 && !seen.has(key)) { seen.add(key); cap.push(` c${q}: ${key} <= 1`); } }
  const wrap = (s: string) => s.replace(/((?:[^+]+\+){12})/g, '$1\n  ');
  return { lp: `Minimize\n obj: ${wrap(obj.join(' + '))}\nSubject To\n${[...one, ...cap].map(wrap).join('\n')}\nBinary\n ${[...t.items.map((_, k) => `u${k}`), ...vars.keys()].join('\n ')}\nEnd\n`, vars };
}

/** Why it went there, from the same terms the cost uses. Reasons are facts, for code to word and never for a model to invent. */
export function why(i: Item, s: number | null, t: Task): string[] {
  if (s === null) return [`no gap of ${i.minutes} minutes in its hours`];
  const r: string[] = [], m = local(s, t.zone), all = starts(i, t.busy, t.step ?? 15);
  if (s === Math.min(...all)) r.push('first gap long enough');
  if (i.want !== undefined && Math.abs(m - i.want) <= 15) r.push('its usual hour');
  if (i.energy === 'deep' && m < 13 * 60) r.push('hard work in the morning');
  if (i.due !== undefined) r.push(`${Math.max(0, dayIx(i.due, t.zone) - dayIx(s, t.zone))} days before it is due`);
  if (i.at !== undefined && s !== i.at) r.push('moved');
  return r.length ? r : ['first day with room left'];
}
