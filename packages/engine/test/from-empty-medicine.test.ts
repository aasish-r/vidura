// One medicine from an empty app to its end, as a person goes through it (docs/decisions/255): told, it rings, rings once more, is marked, moved, left out, stopped, and each step has its Undo. For two people, at one minute, over midnight and in another time zone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clockOf, life, type Life, ms } from './acted.ts';

const D = '2026-12-17', T = '2026-12-18', rings = async (l: Life) => (await l.agenda()).entries.filter((x) => x.about?.startsWith('dose@') && x.at > l.t.now).slice(0, 2).map((x) => clockOf(x.at).slice(5));
let n = 0; const taken = (l: Life, about: string, at: string) => l.e.take([{ id: `p${++n}`, at: ms(at), source: 'reminder', kind: 'answered', body: { entry: 'x', about, button: 'taken' } }], async () => null);

test('from an empty app: told, it rings and rings once more, is marked, missed, moved, left out and stopped, and every step has its Undo', async () => {
  const l = await life(`${D}T10:00`), t = await l.say('Telma at 8 pm every day', [{ do: 'task', medicine: 'yes', what: 'Telma', time: '20:00', every: 'day' }]); assert.equal(t.line, 'Noted. I will ask about Telma at 20:00 each evening.'); assert.deepEqual(await rings(l), ['12-17T20:00', '12-17T20:30']);
  l.to('20:10'); assert.deepEqual(await rings(l), ['12-17T20:30', '12-18T20:00'], 'once more when there is no answer'); const about = (await l.agenda()).entries.find((x) => x.about?.startsWith('dose@'))!.about!; await taken(l, about, `${D}T20:10`); assert.deepEqual(await rings(l), ['12-18T20:00', '12-18T20:30']);
  // The next one is missed. It stays on its day, and is put to no other.
  l.to('2026-12-19T09:00'); assert.deepEqual(l.all(D, '2026-12-19'), ['17 20:10 Telma done', '18 20:00 Telma planned', '19 20:00 Telma planned']); assert.equal((await l.e.run({ do: 'move', id: l.dose(T).id, day: '2026-12-19' })).ok, false); await l.say('I missed it yesterday', [{ do: 'drop', kind: 'missed', id: 'M1', day: T }] as never); assert.deepEqual(l.all(T), ['18 20:00 Telma skipped']);
  for (const [words, act, want, line] of [
    ['Telma at nine from now on', { do: 'move', id: 'M1', time: '21:00' }, ['12-19T21:00', '12-19T21:30'], 'Telma, every day at 21:00.'], ['Only tonight at ten', { do: 'move', id: 'M1', time: '22:00', day: '2026-12-19' }, ['12-19T22:00', '12-19T22:30'], 'Telma, today at 22:00. Afterwards every day at 20:00, as before.'],
    ['No Telma tonight', { do: 'drop', id: 'M1', day: '2026-12-19' }, ['12-20T20:00', '12-20T20:30'], 'Telma is left out today. Next: tomorrow at 20:00.'], ['Stop Telma', { do: 'drop', id: 'M1' }, [], 'Telma is off. It does not ring any more.'],
  ] as const) { const x = await l.say(words, [act as never]); assert.equal(x.line, line); assert.deepEqual(await rings(l), want, words); await l.undo(x); assert.deepEqual(await rings(l), ['12-19T20:00', '12-19T20:30'], `${words}, taken back`); }
  l.e.stop();
});
test('the same medicine for two people at one minute: each has a ring of its own, and "Taken" marks one dose of one of them', async () => {
  const l = await life(`${D}T10:00`); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'amma', role: 'person', name: 'Amma', by: 'me', via: 'said', made: `${D}T09:00` } as never])); await l.say('Telma at 8 for me and Amma', [{ do: 'task', medicine: 'yes', what: 'Telma', time: '20:00', every: 'day' }, { do: 'task', medicine: 'yes', what: 'Telma', who: 'P1', time: '20:00', every: 'day' }] as never); assert.equal(l.open(D).length, 2);
  l.to('20:01'); const due = (await l.agenda()).entries.filter((x) => x.about?.startsWith('dose@') && x.at < l.t.now + 36e5); assert.equal(new Set(due.map((x) => x.about)).size, 2); await taken(l, due[0].about!, `${D}T20:01`); assert.equal(l.all(D).filter((x) => /done/.test(x)).length, 1); assert.equal((await l.agenda()).entries.filter((x) => x.about === due.find((y) => y.about !== due[0].about)!.about && x.at > l.t.now).length, 1, 'the other one rings on'); l.e.stop();
});
test('two hours a day: what is said of one of them leaves the other as it is', async () => {
  const l = await life(`${D}T06:00`); await l.say('Telma at 8 and 20', [{ do: 'task', medicine: 'yes', what: 'Telma', times: ['08:00', '20:00'], every: 'day' }]); for (const [act, want] of [[{ do: 'drop', id: 'M1', time: '08:00' }, ['17 20:00 Telma', '18 20:00 Telma']], [{ do: 'drop', id: 'M1', time: '08:00', day: T }, ['17 08:00 Telma', '17 20:00 Telma', '18 20:00 Telma']], [{ do: 'move', id: 'M1', time: '09:00' }, ['17 09:00 Telma', '17 20:00 Telma', '18 09:00 Telma', '18 20:00 Telma']]] as const) { const x = await l.say('about one', [act as never]); assert.deepEqual(l.open(D, T), want, JSON.stringify(act)); await l.undo(x); } l.e.stop();
});
