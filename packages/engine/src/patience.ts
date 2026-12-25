// What the engine's thread has asked its browser about its own store, and which of it was never answered. A slow browser is waited for, a lost answer is not (decision 173).
/** `now`: a clock that only goes forward. `query`: the small question, which any browser that is awake answers at once. */
export interface Watching { patience: number; now(): number; query(): Promise<{ held?: { name?: string }[] }>; every(ms: number, f: () => void): () => void;
  /** The answer is lost: another question was asked later and answered. Or the browser was silent to everything for a minute. This thread is of no use any more. */
  lost(): void;
  /** Nothing is answered yet, and somebody is looking at an empty page. */
  waiting(): void }
export interface Patience {
  /** Watched until it is answered, whatever the answer. */
  asked<T>(p: Promise<T>): Promise<T>;
  /** A lock may be waited for as long as somebody has it. The answer says that it was given. */
  lock(name: string): () => void;
}
export function patient(o: Watching): Patience {
  const open = new Map<object, { at: number; lock?: string }>(); let probe: { of: object; at: number; held?: string[]; answered?: number } | undefined, over = false, said = false, stop: (() => void) | undefined;
  const look = () => {
    const [of, first] = [...open].sort((a, b) => a[1].at - b[1].at)[0] ?? []; if (!of || !first) { probe = undefined; stop?.(); stop = undefined; return; }
    const now = o.now(), age = now - first.at; if (age < o.patience) return;
    if (probe?.of !== of) { const mine: typeof probe = { of, at: now }; probe = mine; void o.query().then((q) => { mine.answered = o.now(); mine.held = q.held?.map((l) => l.name ?? '') ?? []; }, () => { mine.answered = o.now(); }); return; }
    if (probe.answered === undefined) { if (age > 6 * o.patience) { end(); o.lost(); } else if (!said && age > 1.2 * o.patience) { said = true; o.waiting(); } return; }
    // Somebody has the lock, so nothing is lost. It is looked at again after the same time.
    if (first.lock !== undefined && probe.held?.includes(first.lock)) { first.at = now; probe = undefined; return; }
    if (now - probe.answered > o.patience / 5) { end(); o.lost(); }
  };
  // It ticks only while something is open.
  const end = () => { over = true; stop?.(); }, add = (lock?: string) => { const k = {}; if (!over) stop ??= o.every(o.patience / 8, look); open.set(k, { at: o.now(), ...(lock === undefined ? {} : { lock }) }); return () => { open.delete(k); }; };
  return { asked(p) { const done = add(); return p.finally(done); }, lock: add };
}
