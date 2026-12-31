// "Start focus on drinking water?" (the owner, 31 December 2026, docs/decisions/241): a focus is offered only for a task that needs concentration. The AI that reads the sentence says so, and what is not known is not asked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec, Thing } from '@vidura/core';
import { begun } from './begun.ts';
import { hands, type Told } from './hands.ts';
import { online, version } from './version.ts';

const DAY = '2026-12-28', AT = { in: 0, time: '09:30', n: 1, unit: 'h' }, DECK: Told = { do: 'task', what: 'Write the deck', ...AT, kind: 'work' }, WATER: Told = { do: 'task', what: 'Drink water', ...AT };
const life = async () => { const l = await begun(hands()), find = (name: string): Thing => [...l.e.store.things('task')].find((t) => t.name === name)!; return { ...l, find, offer: async () => (await l.e.once('day', { day: DAY })).begin, hour: () => l.go(35 * 60_000) }; };

test('at its hour a focus is offered for what needs concentration, and not where the AI said nothing or was in doubt', async () => {
  const l = await life(); await l.say('Write the deck at 9:30 for an hour', [DECK]); assert.equal(l.find('Write the deck').concentrate, true); assert.equal(await l.offer(), undefined, 'not before its hour'); l.hour(); assert.match((await l.offer())!.text, /^Start focus on writ.* the deck\?$/); l.e.stop();
  const w = await life(); await w.say('drink water at 9:30, 60 minutes', [WATER]); assert.equal('concentrate' in w.find('Drink water'), false); w.hour(); assert.equal(await w.offer(), undefined); assert.ok([...w.e.store.haps()].some((h) => h.when.minutes === 60 && h.state === 'planned'), 'it stands in the day with its hour, and only the question is gone'); w.e.stop();
});
test('beside something that needs none, the one that does is offered', async () => { const l = await life(); await l.say('Water and the deck', [WATER, DECK]); l.hour(); assert.match((await l.offer())!.text, /deck/); l.e.stop(); });
test('a task of an older version is not asked about: neither one without the mark, nor one whose length was only guessed', async () => {
  const old = (more: object): Rec[] => [{ id: 'k', role: 'task', name: 'Drink water', by: 'me', via: 'said', made: `${DAY}T08:00`, state: 'open', minutes: 30, guessed: ['minutes'], ...more } as Rec, { id: 'plan:k', act: 'do', by: 'me', via: 'said', thing: 'k', state: 'planned', when: { day: DAY, start: `${DAY}T09:30`, minutes: 30 }, effects: [] } as Rec];
  for (const [more, asks] of [[{}, false], [{ concentrate: true }, false], [{ concentrate: true, guessed: undefined }, true]] as const) { const l = await life(); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, old(more))); l.hour(); assert.equal(!!(await l.offer()), asks, JSON.stringify(more)); l.e.stop(); }
});
test('begun by hand, from its page or by saying it, any task counts as marked from then on, and Undo takes the mark back', async () => {
  const l = await life(); await l.say('drink water at 9:30, 60 minutes', [WATER]); const id = l.find('Drink water').id, d = await l.e.run({ do: 'focus', id, how: 'start' }); assert.ok(d.ok); assert.equal(l.find('Drink water').concentrate, true); await l.e.run({ do: 'undo', change: d.change! }); assert.ok(!l.find('Drink water').concentrate); l.e.stop();
  const m = await life(); await m.say('drink water at 10:30, 60 minutes', [{ ...WATER, time: '10:30' }]); await m.say('Focus on drinking water for 5 minutes', [{ do: 'focus', of: 'Drink water', n: 5, unit: 'min' }]); assert.equal(m.find('Drink water').concentrate, true); m.go(10 * 60_000); await new Promise((r) => { setTimeout(r, 20); }); await m.e.idle(); m.go(85 * 60_000); assert.match((await m.offer())!.text, /water/, 'at its own hour it is offered now'); m.e.stop();
});
test('what is shared gets no mark by a focus: the others would see it', async () => {
  const l = await life(), me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'g', role: 'group', name: 'Flat', by: me, via: 'said', members: [me] } as Rec, { id: 's', role: 'task', name: 'Sort the bills', by: me, via: 'said', state: 'open', with: 'g', holder: me } as Rec]));
  assert.ok((await l.e.run({ do: 'focus', id: 's', how: 'start' })).ok); assert.equal('concentrate' in l.e.store.find('s')!, false); l.e.stop();
});
test('a task that becomes another one has the mark that the AI gives then, and one renamed by hand has none', async () => {
  const l = await life(); await l.say('Write the deck at 9:30 for an hour', [DECK]); const id = l.find('Write the deck').id, is = () => !!l.e.store.find(id)!.concentrate;
  await l.say('Make it Friday', [{ do: 'correct', of: 'Write the deck', in: 4 }]); assert.equal(is(), true, 'another day is no other task'); await l.say('No, call the printer', [{ do: 'correct', of: 'Write the deck', what: 'Call the printer' }]); assert.equal(l.e.store.find(id)!.name, 'Call the printer'); assert.equal(is(), false);
  await l.say('No, write the report', [{ do: 'correct', of: 'Call the printer', what: 'Write the report', kind: 'work' }]); assert.equal(is(), true); await l.e.run({ do: 'edit', id, set: { name: 'write the report' } }); assert.equal(is(), true, 'the same words'); assert.ok((await l.e.run({ do: 'edit', id, set: { name: 'Drink water' } })).ok); assert.equal(is(), false); l.e.stop();
});
test('two devices, one of them on the version that is online: the older one keeps the mark, and what it adds has none', async () => {
  const l = await life(); await l.say('Write the deck at 9:30 for an hour', [DECK]); const id = l.find('Write the deck').id, v = await version(online()), a = v.engine.createEngine({ clock: () => Date.parse('2026-12-28T09:10:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' });
  a.store.join(l.e.store.snapshot()); a.tick(); assert.equal(a.store.find(id)!.name, 'Write the deck'); assert.ok((await a.run({ do: 'edit', id, set: { minutes: 45 } })).ok);
  a.change(() => a.store.commit(a.ctx().w.me, [{ id: 'old', role: 'task', name: 'Drink water', by: 'me', via: 'said', state: 'open', minutes: 30, guessed: ['minutes'] }, { id: 'plan:old', act: 'do', by: 'me', via: 'said', thing: 'old', state: 'planned', when: { day: DAY, start: `${DAY}T09:30`, minutes: 30 }, effects: [] }] as never));
  l.e.store.join(a.store.snapshot()); l.e.tick(); assert.deepEqual([l.e.store.find(id)!.minutes, l.e.store.find(id)!.concentrate], [45, true]); assert.ok(l.e.store.find('old')); l.hour(); assert.match((await l.offer())!.text, /deck/); await l.e.run({ do: 'focus', id: (await l.offer())!.id, how: 'leave' }); assert.equal(await l.offer(), undefined, 'and nothing about the water'); a.stop(); l.e.stop();
});
