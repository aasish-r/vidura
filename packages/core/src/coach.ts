// One step for the whole person. The state is worked out from the step and its days; only the step itself is stored.
import type { Day, Happening, Thing } from './schema.ts';
import type { Store } from './store.ts';
import { history, path, startOf } from './lines.ts';
import { addDays, dayNo } from './time.ts';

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

/** Which line gets the one step: the one with a target and the least room, that has enough days to learn from and is not resting. */
/** A reading of the body is counted and never coached (philosophy, health). A medicine, a cycle and a balance are nothing to try harder at either. */
export const coached = (t: Thing): boolean => !!t.target && !!t.line && !t.with && t.state !== 'dropped' && t.line.kind !== 'fund' && t.line.kind !== 'account' && t.line.kind !== 'loan' && t.line.shape !== 'level' && t.line.unit !== 'dose' && t.line.unit !== 'cycle';
export function chooseLine(s: Store, now: Day): Thing | undefined {
  const steps = s.things('rhythm').filter((t) => s.find(t.serves)?.line);
  if (steps.some((t) => t.state === 'open')) return undefined;                                       // one at a time, for the whole person
  const rest = new Set(steps.filter((t) => t.state === 'dropped' && t.rule?.until && dayNo(now) - dayNo(t.rule.until) < RULES.rest).map((t) => t.serves));
  return s.things('line').filter((t) => coached(t) && !rest.has(t.id))
    .map((t) => ({ t, p: path(s, t, now), n: history(s, t, 'day', addDays(now, -27), now).filter((x) => x.v !== null).length }))
    .filter((x) => x.p && x.n >= 10 && x.p.room < 7).sort((a, b) => a.p!.room - b.p!.room || (a.t.id < b.t.id ? -1 : 1))[0]?.t;
}

/** How often it was made smaller: the steps before it on the same line that were given up for it. */
export function sizeOf(s: Store, step: Thing): number { const seen = new Set<string>([step.id]); for (let id = step.replaces; id && !seen.has(id) && s.find(id); id = s.find(id)!.replaces) seen.add(id); return seen.size; }

/** Something to try, worked out from what is on record. Every one has its reason in figures, and no model is asked. */
export type Idea = { is: 'begin'; at: string; good: string; other: string; days: number } | { is: 'least'; minutes: number; quarter: number } | { is: 'without'; name: string; minutes: number };
const mid = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)], clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const EACH = 4, APART = 30;
export function ideas(s: Store, line: Thing, now: Day): Idea[] {
  const out: Idea[] = [], up = !line.target || line.target.value >= (startOf(s, line, now)?.v ?? -Infinity); if (line.line?.unit !== 'min' || !up) return out;
  const from = addDays(now, -42), of = (id: string) => s.touching(id).filter((h) => h.state === 'done' && h.when.day >= from && h.when.day <= now), minutes = (h: Happening, id: string) => h.effects.reduce((n, e) => n + (e.thing === id && e.unit === 'min' && e.kind !== 'uses' ? e.n ?? 0 : 0), 0);
  // What broke into it, this week and last: the longest by name.
  const into = new Set(s.things('line').filter((x) => x.serves === line.id && x.line?.unit === 'min').map((x) => x.id)), by = new Map<string, number>();
  for (const id of into) for (const h of of(id)) if (h.when.day > addDays(now, -14)) { const name = h.text ?? s.find(h.thing)?.name ?? ''; if (name) by.set(name, (by.get(name) ?? 0) + minutes(h, id)); }
  const worst = [...by].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]; if (worst && worst[1] >= 20) out.push({ is: 'without', name: worst[0], minutes: worst[1] });
  // The hour at which the better half of the days began, against the other half.
  const days = new Map<Day, { n: number; at?: number }>(); for (const h of of(line.id)) { const d = days.get(h.when.day) ?? { n: 0 }, at = h.when.start?.slice(0, 10) === h.when.day ? +h.when.start.slice(11, 13) * 60 + +h.when.start.slice(14, 16) : undefined; d.n += minutes(h, line.id); if (at !== undefined) d.at = Math.min(d.at ?? 1440, at); days.set(h.when.day, d); }
  const timed = [...days.values()].filter((d): d is { n: number; at: number } => d.at !== undefined && d.n > 0).sort((a, b) => b.n - a.n), half = Math.floor(timed.length / 2);
  if (half >= EACH) { const good = mid(timed.slice(0, half).map((d) => d.at)), other = mid(timed.slice(-half).map((d) => d.at)); if (other - good >= APART) out.push({ is: 'begin', at: clock(Math.min(1410, Math.ceil(good / 30) * 30)), good: clock(good), other: clock(other), days: half }); }
  // A floor under the thin days. Days without a word are unknown, and do not count as nothing.
  const all = [...days.values()].map((d) => d.n).filter((n) => n > 0).sort((a, b) => a - b), quarter = all[Math.floor(all.length / 4)]; if (all.length >= 2 * EACH && quarter >= 10 && quarter < line.target!.value) out.push({ is: 'least', minutes: Math.max(5, Math.round(quarter / 5) * 5), quarter });
  return out.slice(0, 2);
}
