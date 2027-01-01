// What rings like an alarm is a reminder at an hour that the person gave (docs/decisions/253). Everything else has the phone's short sound, in an open browser too.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { message, type Rings } from '../src/browser-rings.ts';
import { type Act, life, ms } from './acted.ts';

const D = '2026-12-17', NOW = `${D}T10:00`, R: Rings = { key: 'k', auth: 'a', salt: 's', at: 'https://app.example/', zone: 'Asia/Kolkata', locale: 'en-IN' };
test('a question brought up before its time, about no medicine, only waits: to the minute, and no alarm', async () => {
  const l = await life(NOW), t = await l.asks('call her at six', [], { ask: 'Which day?', options: ['Today', 'Tomorrow'] }), h = [...l.e.store.haps()].find((x) => x.id === t.id) as unknown as { reply: { question: object } };
  // As `broughtUp` leaves it where an hour was said and the day was not: a quarter of an hour before that one.
  const call = (day: string) => ({ do: 'task', what: 'call her', when: { day, at: '18:00' } }), ask = (...deeds: object[]) => l.e.store.commit(l.e.ctx().w.me, [{ ...h, reply: { ...h.reply, state: 'asking', question: { text: 'Which day?', rings: ['17:45'], options: [{ key: 'a', label: 'Today', deeds }] } } } as never]), entry = async () => (await l.agenda()).entries.find((x) => x.about === `hour@${t.id}`);
  ask(call(D)); const x = await entry(); assert.ok(x); assert.equal(x.at, ms(`${D}T17:45`)); assert.ok(x.exact && x.quiet);
  ask({ ...call(D), dose: 'Telma' }); assert.ok(!(await entry())!.quiet, 'with a tablet in it, it stands for the tablet'); ask(); assert.ok(!(await entry())!.quiet, 'in doubt it rings'); l.e.stop();
});
test('a browser is told which hours are no reminders, and nothing new about those that are', async () => {
  const l = await life(NOW); await l.say('x', [{ do: 'task', what: 'Call Asha', day: D, time: '18:00' }, { do: 'task', what: 'Pay the bill', until: D }, { do: 'task', medicine: 'yes', name: 'Telma', times: ['20:00'] }] as Act[]);
  const all = (await l.agenda()).entries.filter((x) => !x.after && x.at < ms('2026-12-18T00:00')).map((x) => [x.title, (JSON.parse(message(x, R)) as { notification: { data: { quiet?: true } } }).notification.data.quiet]); l.e.stop();
  assert.deepEqual(all.filter(([, quiet]) => quiet).map(([title]) => title), ['Pay the bill']); assert.ok(all.some(([title, quiet]) => title === 'Call Asha' && quiet === undefined) && all.some(([title, quiet]) => /20:00/.test(String(title)) && quiet === undefined), JSON.stringify(all));
  assert.equal((JSON.parse(message({ id: 'once', title: 'This is how I ring.', locked: 'This is how I ring.', until: 1, go: '' }, R)) as { notification: { data: { quiet?: true } } }).notification.data.quiet, undefined, 'the one to try it sounds like the real ones');
});
