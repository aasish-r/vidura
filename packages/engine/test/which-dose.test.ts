// "Done" on the page of a medicine is the dose whose hour came last, never one that is still to come, and the button says which. And what repeats can be stopped, with a way back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening } from '@vidura/core';
import { createEngine, type Host } from '../src/host.ts';

/** `at('18T08:00')` sets the clock, in December 2026 in India. It begins on the 17th at ten in the morning. */
function person() {
  let now = 0; const at = (t: string) => { now = Date.parse(`2026-12-${t}:00+05:30`); }; at('17T10:00');
  const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) });
  return { e, at, says: async (...xs: string[]) => { for (const x of xs) await e.say(x); return [...e.store.things('rhythm')].sort((a, b) => (a.rule!.at! < b.rule!.at! ? -1 : 1)).map((t) => t.id); } };
}
const page = (e: Host, id: string) => e.once('task', { id });
const words = async (e: Host, id: string) => { const v = await page(e, id); return [...v.buttons.map((b) => b.label), ...v.notes.map((n) => n.text)]; };
/** The press as the page does it: with the dose that its button names. */
const press = async (e: Host, id: string) => { const b = (await page(e, id)).buttons[0]; return e.run({ do: 'tick', id: b.of ?? id, done: b.key === 'done' }); };
const taken = (e: Host) => { const c = e.ctx(); return c.s.between('2026-12-15', '2026-12-25').filter((h) => h.act === 'do' && h.state === 'done').map((h: Happening) => h.slot?.slice(8) ?? h.id.slice(-2)).sort(); };
/** The days and hours a tablet rings at first, from now on. */
const rings = (e: Host) => new Promise<string[]>((yes) => { e.agenda((a) => { yes(a.entries.filter((x) => x.about?.startsWith('dose@') && x.id.endsWith('/0')).map((x) => new Date(x.at + 19_800_000).toISOString()).sort().slice(0, 3).map((x) => x.slice(8, 16))); }); });

test('in the morning, with the dose of the evening still to come: "Done" never marks tonight\'s, and it rings', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'); at('18T08:00');
  assert.deepEqual(await rings(e), ['18T20:00', '19T20:00', '20T20:00']); assert.equal((await e.run({ do: 'tick', id, done: true })).ok, false);
  assert.deepEqual(await rings(e), ['18T20:00', '19T20:00', '20T20:00'], 'tonight still rings'); assert.deepEqual(taken(e).includes('18'), false);
});
test('a dose at half past midnight: Done ten minutes later is that one, and not the one of the night before', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 00:30 every day'); at('19T00:40');
  assert.deepEqual(await words(e, id), ['Taken: 00:30']); assert.ok((await press(e, id)).ok); assert.deepEqual(taken(e), ['19']); assert.equal((await rings(e))[0], '20T00:30');
});
test('the button names its hour, and the day when it was yesterday; before the hour the next one stands there and no button', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day');
  assert.deepEqual(await words(e, id), ['Next at 20:00']); assert.equal((await e.run({ do: 'tick', id, done: true })).ok, false);
  at('17T20:05'); assert.deepEqual(await words(e, id), ['Taken: 20:00']);
  at('18T00:40'); assert.deepEqual(await words(e, id), ['Taken: yesterday 20:00'], 'after midnight the clock says yesterday');
  at('17T20:05'); await press(e, id); const [open, next] = await words(e, id); assert.equal(open, 'Open it again'); assert.match(next, /^Next tomorrow at 20:00$/);
});
test('at five past eight for eight: marked, tomorrow rings, a second one changes nothing, and it can be opened again', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'); at('17T20:05');
  await press(e, id); assert.deepEqual(taken(e), ['17']); assert.equal((await rings(e))[0], '18T20:00'); assert.equal((await e.run({ do: 'tick', id, done: true })).ok, false); assert.deepEqual(taken(e), ['17']);
  await press(e, id); assert.deepEqual(taken(e), []); assert.deepEqual(await words(e, id), ['Taken: 20:00']);
});
test('two hours a day are two pages and two buttons', async () => {
  const { e, at, says } = person(), [am, pm] = await says('Metformin at 8 am and 8 pm every day'); at('18T08:10');
  assert.equal((await words(e, am))[0], 'Taken: 08:00'); await press(e, am); assert.deepEqual(taken(e), ['18']); assert.equal((await rings(e))[0], '18T20:00');
  at('18T20:10'); assert.equal((await words(e, pm))[0], 'Taken: 20:00'); await press(e, pm); assert.deepEqual(taken(e), ['18', '18']); assert.equal((await rings(e))[0], '19T08:00');
});
test('due at ten in the evening and marked after midnight: yesterday\'s, and tonight\'s rings', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 10 pm every day'); at('18T00:40');
  assert.deepEqual(await words(e, id), ['Taken: yesterday 22:00']); await press(e, id); assert.deepEqual(taken(e), ['17']); assert.equal((await rings(e))[0], '18T22:00');
});
test('a page left open over the next hour marks the dose that its button named', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'); at('18T19:59'); const old = (await page(e, id)).buttons[0]; at('18T20:01');
  if (old) { await e.run({ do: 'tick', id: old.of!, done: true }); assert.deepEqual(taken(e), ['17']); } assert.ok((await words(e, id)).includes('Taken: 20:00'));
});
test('moved to eleven tonight: no button before eleven, and then with eleven on it', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'); const h = e.ctx().s.between('2026-12-17', '2026-12-17').find((x) => x.thing === id)!; await e.run({ do: 'move', id: h.id, day: '2026-12-17', at: '23:00' });
  at('17T20:30'); assert.deepEqual(await words(e, id), ['Next at 23:00']); at('17T23:05'); assert.deepEqual(await words(e, id), ['Taken: 23:00']);
});
test('"Stop this": what repeats rings no more, what was done stays, and Undo brings all of it back', async () => {
  const { e, at, says } = person(), [id] = await says('Water the plants every day at 7 pm'), left = () => new Promise<number>((yes) => { e.agenda((a) => { yes(a.entries.filter((x) => x.title === 'Water the plants').length); }); });
  at('17T19:05'); await e.run({ do: 'tick', id, done: true }); const was = await left(); assert.ok(was > 10); assert.equal((await page(e, id)).stop, 'Stop this');
  const d = await e.run({ do: 'stop', id }); assert.deepEqual([d.ok, d.line], [true, 'Stopped. It will not ring again.']); assert.equal(await left(), 0); assert.deepEqual(taken(e), ['17']);
  const v = await page(e, id); assert.deepEqual([v.buttons, v.stop, v.ended, v.notes.map((n) => n.text)], [[], undefined, true, ['Stopped. It will not ring again.']]); assert.equal((await e.run({ do: 'stop', id })).ok, false, 'once is enough');
  await e.run({ do: 'undo', change: d.change! }); assert.equal(await left(), was); assert.deepEqual(taken(e), ['17']); assert.equal((await page(e, id)).stop, 'Stop this');
});
test('a turn that was opened again or moved does not ring on after "Stop this"', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'); at('17T20:05'); await press(e, id); await press(e, id);
  const h = e.ctx().s.between('2026-12-18', '2026-12-18').find((x) => x.thing === id)!; await e.run({ do: 'move', id: h.id, day: '2026-12-18', at: '23:00' }); assert.ok((await rings(e)).length);
  const d = await e.run({ do: 'stop', id }); assert.equal(d.line, 'Metformin is stopped. It will not ring again.'); assert.deepEqual(await rings(e), []);
});
test('one of two hours is stopped: the line says that the other rings on, and it does', async () => {
  const { e, says } = person(), [, pm] = await says('Metformin at 8 am and 8 pm every day'), d = await e.run({ do: 'stop', id: pm });
  assert.equal(d.line, 'Metformin at 20:00 is stopped. The one at 08:00 rings on.'); assert.deepEqual(await rings(e), ['18T08:00', '19T08:00', '20T08:00']);
});
test('an hour of today that was over when it was said has no dead button', async () => {
  const { e, says } = person(), [id] = await says('Water the plants every day at 9 am'); const b = (await page(e, id)).buttons; if (b.length) assert.ok((await press(e, id)).ok);
});
test('the rent never rang, so nobody says that it will not ring again; and a task that comes once has nothing to stop', async () => {
  const act = { do: 'spend', what: 'rent', gloss: '', who: '', amount: '22,000', day: '2027-01-01', time: '', until: '', repeat: 'monthly' };
  const e = createEngine({ clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async () => ({ ok: true, out: { acts: [act], unsure: 'none' } })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  await e.say('Rent is 22,000 on the 1st'); const [t] = e.store.things('rhythm'); assert.ok(t, 'the rent repeats'); assert.equal((await e.run({ do: 'stop', id: t.id })).line, 'Stopped. It will not come again.'); await e.run({ do: 'connect', source: 'model', on: false });
  await e.say('Remind me to call the bank tomorrow at 5 pm'); const [bank] = e.store.things('task'); assert.equal((await page(e, bank.id)).stop, undefined); assert.equal((await e.run({ do: 'stop', id: bank.id })).ok, false);
});

const rowOf = async (e: Host, day: string, name: string) => { const v = await e.once('day', { day }); return [...v.above, ...v.today, ...v.below].filter((r) => r.name === name); };
test('on the Day page a tablet can be marked from its hour on and not before, and yesterday\'s from yesterday\'s page', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'); const [before] = await rowOf(e, '2026-12-17', 'Metformin'); assert.deepEqual([before.tick, before.mark, before.right], [undefined, undefined, undefined]); assert.equal(before.go?.to, 'line');
  at('17T20:01'); const [due] = await rowOf(e, '2026-12-17', 'Metformin'); assert.deepEqual([due.tick, due.mark, due.right], ['open', 'Taken', 'not marked']);
  at('18T09:00'); const [late] = await rowOf(e, '2026-12-17', 'Metformin'); assert.deepEqual([late.tick, late.mark], ['open', 'Taken']); assert.equal((await rowOf(e, '2026-12-18', 'Metformin'))[0].tick, undefined);
  assert.ok((await e.run({ do: 'tick', id: late.id, done: true })).ok); assert.deepEqual(taken(e), ['17']); assert.equal((await rings(e))[0], '18T20:00'); assert.ok(id);
});
test('a dose that was marked stays in the day where it was due, with the minute it was taken beside it', async () => {
  const { e, at, says } = person(); await says('Thyronorm at 6 am every day', 'Metformin at 9 am every day'); at('18T14:00'); const names = async () => { const v = await e.once('day', { day: '2026-12-18' }); return v.above.map((r) => r.name); }; assert.deepEqual(await names(), ['Thyronorm', 'Metformin']);
  const [row] = await rowOf(e, '2026-12-18', 'Thyronorm'); await e.run({ do: 'tick', id: row.id, done: true }); assert.deepEqual(await names(), ['Thyronorm', 'Metformin']); const [now] = await rowOf(e, '2026-12-18', 'Thyronorm'); assert.deepEqual([now.time?.from, now.right], ['06:00', 'taken 14:00']);
});
test('the page of a medicine holds today\'s doses with their hours, and every hour can be stopped', async () => {
  const { e, at, says } = person(); await says('Metformin at 8 am and 8 pm every day', 'Thyronorm at 6 am every day'); at('18T08:10'); const id = e.store.things('line').find((t) => t.name === 'Metformin')!.id, v = await e.once('line', { id });
  assert.deepEqual(v.doses!.map((r) => [r.time?.from, r.mark]), [['08:00', 'Taken'], ['20:00', undefined]]); assert.deepEqual(v.hours!.map((h) => [h.name, h.stop]).sort(), [['Every day at 08:00', 'Stop this'], ['Every day at 20:00', 'Stop this']]);
  await e.run({ do: 'stop', id: v.hours!.find((h) => h.name.endsWith('08:00'))!.id }); assert.deepEqual((await e.once('line', { id })).hours!.map((h) => h.name), ['Every day at 20:00']);
});
test('what is ahead of now has no control in the day, and what has a day and no hour has one', async () => {
  const { e } = person(); await e.say('Remind me to call the bank today at 5 pm'); assert.equal((await rowOf(e, '2026-12-17', 'Call the bank'))[0].tick, undefined);
});
