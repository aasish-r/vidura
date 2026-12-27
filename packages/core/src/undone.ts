// An Undo can be taken back, and that as well. So whether a change stands hangs on a chain, and a record from another device may make one of any length, or a circle.
// It is walked here in one loop, however long it is, and what was found out about one of them is kept for the next question.

/**
 * Works something out for `start` from what was worked out for each that takes it back (`by`), and for those from theirs. `known` keeps the answers, for as long as nothing is added.
 * `none`: what stands for one that does not count. In a circle each takes back the next, so nobody there takes back anything, and only what comes from outside counts. Then the answer
 * is the same wherever one begins to ask, and so on every device.
 */
export function overUndos<T>(start: string, by: (at: string) => readonly string[], fold: (at: string, got: T[]) => T, none: T, known: Map<string, T> = new Map()): T {
  const had = known.get(start); if (had !== undefined) return had;
  const way = [{ at: start, next: by(start), i: 0, got: [] as T[], low: Infinity }], on = new Map([[start, 0]]);       // `low`: how far back on the way one comes again from here
  for (;;) {
    const top = way.at(-1)!;
    if (top.i < top.next.length) {
      const at = top.next[top.i++], got = known.get(at), met = on.get(at);
      if (got !== undefined) top.got.push(got); else if (met !== undefined) { top.low = Math.min(top.low, met); top.got.push(none); } else { on.set(at, way.length); way.push({ at, next: by(at), i: 0, got: [], low: Infinity }); }
      continue;
    }
    const is = fold(top.at, top.got); known.set(top.at, is); on.delete(top.at); way.pop(); if (!way.length) return is;
    const up = way.at(-1)!;
    if (top.low < way.length) { up.low = Math.min(up.low, top.low); up.got.push(none); } else up.got.push(is);
  }
}
/** Taken back, and that was not taken back itself. For one that does not count: true, as if it were taken back. */
export const isUndone = (_: string, got: boolean[]): boolean => got.includes(false);
