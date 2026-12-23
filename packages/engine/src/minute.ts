/** Until the next minute of the clock, and a breath into it. Counted from the opening, the page said 12:16 up to 59 seconds late, and a tablet of 12:16 could be marked no sooner. */
export const toNextMinute = (now: number): number => 60_000 - (now % 60_000) + 25;
/** Calls at every minute of the clock, as long as it is wanted. One call that fails does not stop the next. */
export function everyMinute(call: () => void, o: { now(): number; wait(f: () => void, ms: number): unknown } = { now: Date.now, wait: (f, ms) => setTimeout(f, ms) }): void {
  const next = () => { o.wait(() => { next(); call(); }, toNextMinute(o.now())); }; next();
}
