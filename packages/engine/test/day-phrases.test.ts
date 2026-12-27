// A day that nobody said is never filed (#130): where the AI cannot tell which day is meant, it asks, and until there is an answer nothing stands on any day. How a day is read is the AI's. Said on Wednesday 23 December 2026 at 15:26.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sealed } from '../../assistant/src/secrets.ts';
import { createEngine } from '../src/host.ts';
import { hands, type Told } from './hands.ts';
import { agenda } from './medicines.ts';

async function life() {
  const h = hands(), e = createEngine({ clock: () => Date.parse('2026-12-23T15:26:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  const at = () => [...e.store.haps()].flatMap((x) => (x.state === 'planned' ? [x.when.start ?? x.when.day ?? ''] : [])).filter(Boolean).sort(), end = (id: string) => e.once('turn', { id });
  return { e, h, at, say: async (said: string, ...a: Told[]) => { h.hear(...a); return end((await e.say(said)).id); }, rhythms: () => e.store.things('rhythm').length };
}
const ASHA: Told = { do: 'task', what: 'Call Asha', time: '17:00' };
test('two readings of a day are asked once, each on a button, and nothing is filed before; one tap files it, and it can be both days', async () => {
  const l = await life(); l.h.asks('Which day?', ['3 April', '4 March', 'Both']); const t = await l.e.say('Remind me to call Asha on 3/4 at 5 pm'); assert.deepEqual([t.state, l.at(), l.e.store.things('task').length, t.question!.options.map((o) => o.label)], ['asking', [], 0, ['3 April', '4 March', 'Both']]);
  l.h.hear({ ...ASHA, day: '2027-04-03' }, { ...ASHA, day: '2027-03-04' }); assert.ok((await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[2].key })).ok); await l.e.idle(); assert.deepEqual(l.at(), ['2027-03-04T17:00', '2027-04-03T17:00']);
});
test('what could not ring is told: with no hour nothing rings, and an hour that is over today is not filed as one to come', async () => {
  const l = await life(); await l.say('Call Asha after the festival', { do: 'task', what: 'Call Asha' }); assert.deepEqual([l.at(), l.e.store.things('task').length], [[], 1]); assert.ok(!(await agenda(l.e)).entries.some((x) => /Asha/.test(JSON.stringify(x))));
  const m = await life(), t = await m.say('Remind me at 9 am to call Asha', { ...ASHA, time: '09:00' }); assert.ok(m.at().length && m.at().every((x) => x > '2026-12-23T15:26'), `${t.state} ${t.line} ${t.question?.text}: ${m.at().join()}`);
});
test('a thing that moves goes to the day that was given and keeps its hour, and nothing moves while the day is asked', async () => {
  const l = await life(); await l.say('Dentist tomorrow at 2 pm', { do: 'event', what: 'Dentist', in: 1, time: '14:00' }); l.h.asks('Which day?', ['3 April', '4 March']); assert.equal((await l.e.say('Move the dentist to 3/4')).state, 'asking'); assert.deepEqual(l.at(), ['2026-12-24T14:00']);
  await l.say('Move the dentist to Friday week', { do: 'move', of: 'Dentist', day: '2027-01-01' }); assert.deepEqual(l.at(), ['2027-01-01T14:00']);
});
test('a medicine whose day is in doubt is filed for no day, and rings on none before its card is confirmed', async () => {
  const l = await life(); l.h.asks('Which day?', ['3 April', '4 March'], { do: 'med_set', name: 'BP tablet', times: ['20:00'], day: '2027-04-03', until: '2027-04-03', unsure: ['days'] } as Told); const t = await l.e.say('BP tablet at 8 pm on 3/4'); assert.deepEqual([l.at(), l.rhythms()], [[], 0], `${t.state} ${t.line}`);
  assert.ok(!(await agenda(l.e)).entries.some((x) => x.about?.startsWith('dose@')));
});
test('a date in figures with an hour is no card number, and a card is still one', () => {
  for (const s of ['Party 2027-12-25 at 17:30', '2027-12-25 17:30 dentist']) assert.deepEqual(sealed(s), [], s); for (const s of ['card 2027 1225 1730 1234', '2027-12-25-1730']) assert.ok(sealed(s).length, s);
});
