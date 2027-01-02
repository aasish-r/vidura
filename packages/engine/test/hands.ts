// What the AI hands over for the sentences of one test, said by the test itself (#192). An act names what it is about (`of`) and the model's sign for it is found in the lists that were sent, so a thing that is not on them cannot be meant.
import { addDays, type Day } from '@vidura/core';
import type { Done } from '../../assistant/src/acting.ts';
import type { Relay } from '../src/relay.ts';

/** An act as the model writes it, or with the name of what it is about (`of`) and with days counted from the one on which it is said (`in`, `to`). */
export type Told = Done & { of?: string; in?: number; to?: number; /** The sentence answers what was asked last. */ answers?: true };
const plain = (s: string): string => s.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
/** `also` answers every other job. `hear` sets the acts for whatever is said from now on, `asks` a question of the model beside them. */
export function hands(also?: (job: string, input: Record<string, string>) => unknown) {
  let next: Told[] = [], more: object = {}; const sent: { job: string; input: Record<string, string> }[] = [];
  const relay = (async (job: string, input: Record<string, string>) => {
    sent.push({ job, input }); if (job !== 'act') return (await also?.(job, input)) ?? { ok: false, why: 'late' };
    const now = input.now.slice(4, 14) as Day, rows = [input.medicines, input.open, input.goals].flatMap((x) => (x ?? '').split('\n'));
    // A name of somebody on record stands in the lists under a sign of its own, so any one word may be one.
    const sign = (name: string): string => { const words = name.split(' ').map((w) => `(?:${plain(w)}|[PL]\\d+)(?:'s)?`).join(' '), row = rows.find((r) => new RegExp(`^[MTG]\\d+ ${plain(name)}(?:,|$)`).test(r)) ?? rows.find((r) => new RegExp(`^[MTG]\\d+ ${words}(?:,|$)`).test(r)); if (!row) throw new Error(`"${name}" stands on no list: ${rows.join(' | ')}`); return row.split(' ')[0]; };
    try { return { ok: true, out: { acts: next.map(({ of, in: from, to, answers: _, ...a }) => ({ medicine: 'no', ...(a.do === 'choice' ? { weight: 'everyday' } : {}), ...a, ...(of ? { id: sign(of) } : {}), ...(from === undefined ? {} : { day: addDays(now, from) }), ...(to === undefined ? {} : { until: addDays(now, to) }) })), sure: true, ...(next.some((a) => a.answers) ? { answers: true } : {}), ...more } }; } catch (x) { console.error(x); throw x; }
  }) as unknown as Relay;
  return { relay, sent, hear: (...acts: Told[]): void => { next = acts; more = {}; }, asks: (ask: string, options: string[], ...acts: Told[]): void => { next = acts; more = { sure: false, ask, options }; } };
}
