// The first sentence of a day used to pay for every rule at once: a browser reads a long expression only when it first runs, and all of them together take two seconds on a slow phone.
// So in the quiet after the first day a few sentences are read that nobody said. Their hands hold nothing: nothing is looked up, written down, sent or shown.
import { lacksIndia } from './numbers.ts';
import { lacksList } from './sealed.ts';
import { danger, doubtful } from './care.ts';
import { guard, rules } from './guard.ts';
import type { Hands } from './hands.ts';
import { written } from './jobs.ts';
import { makeReady, warm } from './later.ts';
import { leaks, Mask, sealed } from './mask.ts';
import { readsAlone } from './reader.ts';
import { turn } from './turn.ts';

/** One the phone reads, the same with a sign that is no plain letter (`warm` says why), one with something to do, and one that goes as far as the door. */
const SAID = ['Lunch 400', 'Lunch ₹400', 'Remind me to buy milk tomorrow', 'The thing with the landlord'];
const NOBODY: Hands = {
  me: { people: [], places: [], now: '2026-01-01T12:00', today: '2026-01-01', zone: 'UTC', currency: 'INR', country: '', address: '', hours: '', rules: [], open: [] },
  f: { money: String, day: String, clock: String } as unknown as Hands['f'],
  send: async () => ({ ok: false, why: 'offline' }), find: async () => [], commit: async () => ({ change: '' }), undo: async () => ({ is: 'nothing' }), futures: async () => null, givesWay: async () => '', look: async () => ({ found: [], sums: [] }) as never, step() {},
};
const request = (said: string) => written('understand', { now: 'Thursday, 1 January 2026 at 12:00', hours: '', currency: 'INR', people: 'none', said });
/** `breath` lets everything else have its turn between two pieces, a sentence that is said meanwhile too. */
export async function practise(breath: () => Promise<void>): Promise<void> {
  await makeReady(breath); for (const r of rules()) { warm(r); await breath(); }
  for (const s of SAID.filter((x) => !lacksIndia(x) && !lacksList(x))) for (const part of [() => sealed(s), () => readsAlone(s), () => leaks(s, NOBODY.me), () => new Mask(NOBODY.me).hide(s), () => danger(s), () => doubtful(s), () => guard(s), () => leaks(request(s), NOBODY.me), () => turn(s, NOBODY)]) { await part(); await breath(); }
}
