// Three small things that the one road lost (#192, 8 to 10 of C4's table): another aim for a goal, what somebody has paid in all, and a choice about work that was answered with allergies.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Store } from '@vidura/core';
import type { Done } from '../../assistant/src/acting.ts';
import { agreed } from '../src/demo.ts';
import type { Relay } from '../src/relay.ts';
import { createOwn } from './ai.ts';

type Given = Record<string, string | undefined>;
/** A life in which the AI answers what stands beside each sentence. `id`: the sign of a goal or a person by its name on the lists. */
function life() {
  let now = Date.parse('2026-12-28T10:00:00+05:30'), acts: (i: Given) => Partial<Done>[] = () => [];
  const relay: Relay = async (job, input) => (job === 'act' ? { ok: true, out: { acts: acts(input as Given).map((a) => ({ medicine: 'no', ...a })), sure: true } } as never : { ok: false, why: 'offline' });
  const e = createOwn({ records: agreed(new Store('me', () => now), 'me'), clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', me: 'me', relay });
  return { e, aims: () => [...e.store.things('line')].filter((t) => t.target).map((t) => [t.name, t.target!.value, t.target!.by]), async say(words: string, a: typeof acts) { now += 60_000; acts = a; return (await e.say(words)).line ?? ''; } };
}
const goal = (name: string) => (i: Given): string => new RegExp(`(G\\d+) ${name}`).exec(i.goals ?? '')![1], priya = (i: Given): string => /P\d+/.exec(i.people ?? '')![0];

test('another sum for a goal is its new aim, the last day stays, and what was said beside it is kept as well', async () => {
  const { e, say, aims } = life(), id = goal('Car');
  await say('Saving 4,000 for a car by June', () => [{ do: 'goal', what: 'Car', sum: '4000', until: '2027-06-30' }]); assert.deepEqual(aims(), [['Car', 400_000, '2027-06-30']]);
  assert.match(await say('car goal is 5k now, and I moved 150 into it', (i) => [{ do: 'correct', id: id(i), sum: '5000' }, { do: 'put_in', id: id(i), sum: '150' }]), /both kept/);
  assert.deepEqual(aims(), [['Car', 500_000, '2027-06-30']]); assert.ok([...e.store.haps()].some((h) => h.state === 'done' && h.effects.some((x) => x.kind === 'moves' && Math.abs(x.n!) === 15_000)), 'the 150 stand there');
  // The model may call it a goal, with the sign of the one that is there: it is still that one.
  await say('the car should be 6k, by August', (i) => [{ do: 'goal', what: 'Car', id: id(i), sum: '6000', until: '2027-08-31' }]); assert.deepEqual(aims(), [['Car', 600_000, '2027-08-31']]);
});
test('a goal that is counted gets another number, and one with no day yet is asked for it once more', async () => {
  const { e, say, aims } = life();
  await say('Buy milk', () => [{ do: 'task', what: 'Buy milk' }]); assert.match(await say('Read 10 books this year', () => [{ do: 'goal', what: 'Read books', n: 10, unit: 'books', until: '2027-12-31' }]), /10 books by .*Dec/); assert.match(await say('make the books 12', (i) => [{ do: 'correct', id: goal('Read')(i), n: 12, unit: 'books' }]), /12 books/);
  assert.deepEqual(aims(), [['Read books', 12, '2027-12-31']]);
  await say('Saving 900 for shoes', () => [{ do: 'goal', what: 'Shoes', sum: '900' }]); assert.match(await say('shoes are 1200 now', (i) => [{ do: 'correct', id: goal('Shoes')(i), sum: '1200' }]), /₹1,200\. By when\?/);
  assert.equal([...e.store.things('goal')].filter((t) => t.name === 'Shoes').length, 1);
});
test('what somebody has paid in all is one sum: every payment and what they gave back, of any day, and nobody else\'s', async () => {
  const { say } = life();
  await say('Priya paid me 850 for the shelves', () => [{ do: 'receive', what: 'Shelves', who: 'Priya', sum: '850', day: '2026-05-25' }]); await say('Priya paid 300 for the bathroom', () => [{ do: 'receive', what: 'Bathroom', who: 'Priya', sum: '300' }]);
  await say('Lent Priya 200', () => [{ do: 'lend', what: 'Loan', who: 'Priya', sum: '200' }]); await say('Priya gave me the 200 back', () => [{ do: 'receive', what: 'Loan', who: 'Priya', sum: '200', kind: 'back' }]); await say('Theo paid me 70', () => [{ do: 'receive', what: 'Lunch', who: 'Theo', sum: '70' }]);
  assert.match(await say('how much has Priya paid me altogether', (i) => [{ do: 'ask_records', who: priya(i), kind: 'came' }]), /^₹1,350\. Came in from Priya\./);
  assert.match(await say('how much did Priya pay me today', (i) => [{ do: 'ask_records', who: priya(i), kind: 'came', day: '2026-12-28' }]), /₹500/);
});
test('a choice about work for somebody says nothing of allergies, and one about what they would eat does', async () => {
  const { say } = life(); await say('Priya likes blue tiles', () => [{ do: 'remember', what: 'likes blue tiles', who: 'Priya' }]);
  assert.doesNotMatch(await say('should I take the Bath job or do Priya\'s bathroom', (i) => [{ do: 'choice', what: 'Take the Bath job', who: priya(i), kind: 'go' }]), /allerg/i);
  assert.match(await say('should I cook prawns for Priya', (i) => [{ do: 'choice', what: 'Cook prawns for Priya', who: priya(i), kind: 'eat' }]), /I see no allergy/);
  // A warning that is on record is said whatever the model calls the choice.
  await say('Priya is allergic to prawns', (i) => [{ do: 'avoid', what: 'prawns', who: priya(i) }]); assert.match(await say('should I give Priya the prawns', (i) => [{ do: 'choice', what: 'Give Priya the prawns', who: priya(i), kind: 'go' }]), /prawns/);
});
