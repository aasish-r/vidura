// What was typed into the fields of a form, or tapped on a button of our own. Every field says what it is, so nobody has to read it: it is filed on this device, also for somebody who said no to the AI, and without a line.
import type { Day } from '@vidura/core';
import type { Done } from './acting.ts';

/** `by`: the last month in which it is still in time, counted from this one. `last`: the day of the last one, where they count from there. */
export type Typed = { is: 'weight'; n: number; unit: string } | { is: 'sleep'; n: number; unit: string } | { is: 'spending'; what: string; sum: string } | { is: 'savings'; what: string; sum: string; by?: number } | { is: 'count'; what: string; last?: 'today' | 'yesterday' };

const iso = (t: number): Day => new Date(t).toISOString().slice(0, 10) as Day, NAME = { weight: 'Weight', sleep: 'Sleep' };
export function actsOf(x: Typed, today: Day): Done[] {
  const [y, m, d] = today.split('-').map(Number);
  if (x.is === 'weight' || x.is === 'sleep') return [{ do: 'log', what: NAME[x.is], n: x.n, unit: x.unit }];
  if (x.is === 'spending') return [{ do: 'spend', what: x.what, sum: x.sum }];
  if (x.is === 'savings') return [{ do: 'goal', what: x.what, sum: x.sum, ...(x.by ? { until: iso(Date.UTC(y, m + x.by, 0)) } : {}) }];
  return [{ do: 'track', what: x.what }, ...(x.last ? [{ do: 'log' as const, what: x.what, day: iso(Date.UTC(y, m - 1, d - (x.last === 'yesterday' ? 1 : 0))) }] : [])];
}
/** The sentences that our own buttons send, letter for letter. A tap on one is no wish that has to be understood. */
const OURS = new Map<string, Done[]>([['Plan my week', [{ do: 'plan_week' }]], ['Plan my week.', [{ do: 'plan_week' }]], ['What can you do?', [{ do: 'help' }]], ['What now?', [{ do: 'plan_now' }]], ['What do you know about me?', [{ do: 'ask_known' }]], ['Nothing else', [{ do: 'words' }]], ['Tell us what went wrong', [{ do: 'help', what: 'fault' }]]]);
export const ofAButton = (said: string): Done[] | undefined => OURS.get(said);
