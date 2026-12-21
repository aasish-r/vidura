// The merge rules, with no knowledge of network, database or keys.
// Everything here is deterministic: the same set of changes gives the same state on every device.

/** t is milliseconds * 1000 plus a counter, so it stays a safe integer until the year 2255. */
export type Stamp = string; // 11 base-36 characters of t, then the 4-character device tag. Sorts as text.
export const stamp = (t: number, dev: string): Stamp => t.toString(36).padStart(11, '0') + dev;
export const devOf = (s: Stamp) => s.slice(11);

export class Clock {
  last = 0;
  wallMs: () => number;
  constructor(wallMs: () => number) { this.wallMs = wallMs; }
  tick() { return (this.last = Math.max(this.last + 1, this.wallMs() * 1000)); }
  saw(s: Stamp) { this.last = Math.max(this.last, parseInt(s.slice(0, 11), 36)); }
}

export type Op =
  | { k: 'set'; r: string; f: string; v: unknown }                  // last writer wins, per field
  | { k: 'keep'; r: string; f: string; v: string; over: Stamp[] }   // words a person wrote: never lost
  | { k: 'forget'; r: string };                                     // final: content erased, id kept
/** One thing the person did. Applied whole or not at all. */
export type Change = { s: Stamp; ops: Op[] };

export type Rec = {
  gone?: true;
  reg: Record<string, [Stamp, unknown]>;
  keep: Record<string, Record<Stamp, string>>;
};
export type State = {
  rec: Map<string, Rec>;
  seen: Map<string, Stamp>; // device -> newest stamp applied. Valid because each device's changes arrive in order.
};

export const empty = (): State => ({ rec: new Map(), seen: new Map() });
const has = (st: State, s: Stamp) => s <= (st.seen.get(devOf(s)) ?? '');

export function apply(st: State, c: Change): boolean {
  if (has(st, c.s)) return false; // seen before: a retry, our own echo, or already inside a snapshot
  st.seen.set(devOf(c.s), c.s);
  for (const op of c.ops) {
    let r = st.rec.get(op.r);
    if (!r) st.rec.set(op.r, (r = { reg: {}, keep: {} }));
    if (r.gone) continue;
    if (op.k === 'forget') st.rec.set(op.r, { gone: true, reg: {}, keep: {} });
    else if (op.k === 'set') {
      const cur = r.reg[op.f];
      if (!cur || c.s > cur[0]) r.reg[op.f] = [c.s, op.v];
    } else {
      const m = (r.keep[op.f] ??= {});
      for (const o of op.over) delete m[o];
      m[c.s] = op.v;
    }
  }
  return true;
}

/** Take in a snapshot without losing anything this device has that the snapshot has not seen. */
export function join(a: State, b: State): void {
  for (const [id, rb] of b.rec) {
    const ra = a.rec.get(id);
    if (ra?.gone) continue;
    if (rb.gone) { a.rec.set(id, { gone: true, reg: {}, keep: {} }); continue; }
    const out: Rec = { reg: { ...(ra?.reg ?? {}) }, keep: {} };
    for (const [f, v] of Object.entries(rb.reg)) if (!out.reg[f] || v[0] > out.reg[f][0]) out.reg[f] = v;
    for (const f of new Set([...Object.keys(ra?.keep ?? {}), ...Object.keys(rb.keep)])) {
      const ka = ra?.keep[f] ?? {}, kb = rb.keep[f] ?? {}, m: Record<Stamp, string> = {};
      // A sentence missing on one side was replaced there if that side had seen it, and is new otherwise.
      for (const s in ka) if (s in kb || !has(b, s)) m[s] = ka[s];
      for (const s in kb) if (s in ka || !has(a, s)) m[s] = kb[s];
      out.keep[f] = m;
    }
    a.rec.set(id, out);
  }
  for (const [d, s] of b.seen) if (s > (a.seen.get(d) ?? '')) a.seen.set(d, s);
}

/** Same text for same state, whatever order it was built in. */
export function canon(st: State): string {
  const sort = (o: object): unknown => Object.fromEntries(Object.entries(o).sort(([x], [y]) => (x < y ? -1 : 1))
    .map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? sort(v) : v]).filter(([, v]) => !(v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)));
  return JSON.stringify([...st.rec].sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, r]) => [k, sort(r)]));
}
export const pack = (st: State) => JSON.stringify({ seen: [...st.seen], rec: [...st.rec] });
export const unpack = (s: string): State => { const j = JSON.parse(s); return { seen: new Map(j.seen), rec: new Map(j.rec) }; };
