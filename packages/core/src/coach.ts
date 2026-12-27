// One step for the whole person. The state is worked out from the step and its days; only the step itself is stored.
import type { Day } from './schema.ts';

export type Verdict =
  | { is: 'watch'; days: number }                                  // too soon to say
  | { is: 'keep'; before: number | null; since: number | null }    // kept, and the line moved
  | { is: 'ask' }                                                  // failed once: ask what got in the way, change nothing
  | { is: 'smaller' }                                              // failed twice: the step was too big
  | { is: 'other' }                                                // kept, and the line did not move: wrong step
  | { is: 'rest' };                                                // failed at its smallest: put it down for four weeks

export const RULES = { window: 10, minSeen: 7, kept: 0.7, minGain: 0.05, smallest: 3, rest: 28 };
const median = (v: number[]) => v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : null;

export interface StepDay { day: Day; kept: boolean | null }        // null: nobody saw. It counts for nothing, either way
/** Judge a step from its days and the line it serves. A window is ten days with an answer. */
export function judge(days: StepDay[], before: (number | null)[], since: (number | null)[], size: number, up = true): Verdict {
  const seen = days.filter((d) => d.kept !== null);
  if (seen.length < RULES.minSeen) return { is: 'watch', days: RULES.minSeen - seen.length };
  const last = seen.slice(-RULES.window), prev = seen.slice(-2 * RULES.window, -RULES.window);
  const ok = (w: StepDay[]) => w.filter((d) => d.kept).length / w.length >= RULES.kept;
  if (!ok(last)) return prev.length >= RULES.minSeen && !ok(prev) ? size >= RULES.smallest ? { is: 'rest' } : { is: 'smaller' } : { is: 'ask' };
  const b = median(before.filter((x) => x !== null)), s = median(since.filter((x) => x !== null));
  if (b === null || s === null || since.filter((x) => x !== null).length < RULES.minSeen) return { is: 'watch', days: RULES.minSeen };
  return (up ? s - b : b - s) >= Math.abs(b) * RULES.minGain ? { is: 'keep', before: b, since: s } : { is: 'other' };
}
