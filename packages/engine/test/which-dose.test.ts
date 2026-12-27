// "Done" on the page of a medicine is the dose whose hour came last, never one that is still to come, and the button says which. And what repeats can be stopped, with a way back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening } from '@vidura/core';
import { createEngine, type Host } from '../src/host.ts';

/** `at('18T08:00')` sets the clock, in December 2026 in India. It begins on the 17th at ten in the morning. */
function person() {
  let now = 0; const at = (t: string) => { now = Date.parse(`2026-12-${t}:00+05:30`); }; at('17T10:00');
  const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) });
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
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'); at('18T00:40'); const old = (await page(e, id)).buttons[0]; assert.equal(old.label, 'Taken: yesterday 20:00'); at('18T20:01');
  assert.ok((await e.run({ do: 'tick', id: old.of!, done: true })).ok); assert.deepEqual(taken(e), ['17']); assert.ok((await words(e, id)).includes('Taken: 20:00'));
});
test('moved to eleven tonight: no button before eleven, and then with eleven on it', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'); const h = e.ctx().s.between('2026-12-17', '2026-12-17').find((x) => x.thing === id)!; await e.run({ do: 'move', id: h.id, day: '2026-12-17', at: '23:00' });
  at('17T20:30'); assert.deepEqual(await words(e, id), ['I took it already', 'Next at 23:00']); at('17T23:05'); assert.deepEqual(await words(e, id), ['Taken: 23:00']);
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
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async () => ({ ok: true, out: { acts: [act], unsure: 'none' } })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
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

test('"I took it already": the next dose is taken now, it does not ring, and the one after it does', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'); at('17T19:25'); const early = (await page(e, id)).buttons.find((b) => b.key === 'early')!; assert.equal(early.label, 'I took it already');
  const d = await e.run({ do: 'tick', id: early.of!, done: true }); assert.equal(d.line, 'The one of 20:00, taken at 19:25.'); assert.deepEqual(taken(e), ['17']); assert.equal((await rings(e))[0], '18T20:00');
  assert.deepEqual((await page(e, id)).buttons.map((b) => b.key), ['reopen'], 'the one of tomorrow is never offered'); const [row] = await rowOf(e, '2026-12-17', 'Metformin'); assert.deepEqual([row.time?.from, row.right], ['20:00', 'taken 19:25']);
  await e.run({ do: 'undo', change: d.change! }); assert.equal((await rings(e))[0], '17T20:00'); at('17T20:05'); assert.deepEqual(await words(e, id), ['Taken: 20:00']);
});
test('early on the page of a medicine: the next one only, and only when none that is due waits', async () => {
  const { e, at, says } = person(); await says('Metformin at 8 am and 8 pm every day'); const id = e.store.things('line')[0].id, rows = async () => (await e.once('line', { id })).doses?.map((r) => [r.time?.from, r.mark, r.note]); at('18T08:10');
  assert.deepEqual(await rows(), [['08:00', 'Taken', undefined], ['20:00', undefined, undefined]]); const [first] = (await e.once('line', { id })).doses!; await e.run({ do: 'tick', id: first.id, done: true });
  assert.deepEqual(await rows(), [['08:00', 'Open it again', undefined], ['20:00', undefined, undefined]]); at('18T16:30'); assert.deepEqual((await rows())![1], ['20:00', 'I took it already', undefined]); at('18T21:00'); assert.deepEqual((await rows())!.map((r) => r[1]), ['Open it again', 'Taken']);
  at('19T05:30'); assert.deepEqual(await rows(), [['08:00', 'I took it already', undefined], ['20:00', undefined, undefined]]);
  // Two that lie less than four hours apart: while the first one waits, "I took it already" beside the second would mark the wrong one.
  const near = person(); await near.says('Metformin at 8 am and 11 am every day'); const both = near.e.store.things('line')[0].id, marks = async () => (await near.e.once('line', { id: both })).doses!.map((r) => [r.time?.from, r.mark]); near.at('18T08:10'); assert.deepEqual(await marks(), [['08:00', 'Taken'], ['11:00', undefined]]);
  await near.e.run({ do: 'tick', id: (await near.e.once('line', { id: both })).doses![0].id, done: true }); assert.deepEqual(await marks(), [['08:00', 'Open it again'], ['11:00', 'I took it already']]);
});
test('at 00:40 two rows of 00:30 are told apart, and yesterday\'s says no minute that nobody knows', async () => {
  const { e, at, says } = person(); await says('Metformin at 00:30 every day'); const id = e.store.things('line')[0].id; at('19T00:40'); const two = (await e.once('line', { id })).doses!; assert.deepEqual(two.map((r) => [r.time?.from, r.note, r.mark]), [['00:30', 'yesterday', 'Taken'], ['00:30', undefined, 'Taken']]);
  const b = person(); await b.says('Metformin at 8 pm every day'); b.at('18T09:00'); const [late] = await rowOf(b.e, '2026-12-17', 'Metformin'), d = await b.e.run({ do: 'tick', id: late.id, done: true }); const [now] = await rowOf(b.e, '2026-12-17', 'Metformin'); assert.deepEqual([now.time?.from, now.right, now.tone], ['20:00', 'taken', 'done']);
  await b.e.run({ do: 'undo', change: d.change! }); assert.deepEqual((await rowOf(b.e, '2026-12-17', 'Metformin')).map((r) => [r.time?.from, r.right]), [['20:00', 'not marked']]);
});
/** Said as people say it, by the way that reads it. The last is how a sentence comes back from the model. */
const REPEATS: [string, object?][] = [['Water the plants every day at 7 pm'], ['Water the plants every Friday'], ['Tuition every Tuesday at 5 pm'], ['Yoga class every day at 7 am'], ['Metformin at 8 pm every day'], ['Rent is 22,000 on the 1st', { do: 'spend', what: 'rent', gloss: '', who: '', amount: '22,000', day: '2027-01-01', time: '', until: '', repeat: 'monthly' }]];
test('whatever repeats can be ended by hand from a row that shows it, on Day, Week or Track', async () => {
  for (const [said, act] of REPEATS) {
    const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async () => ({ ok: true, out: { acts: act ? [act] : [], unsure: 'none' } })) as never }); await e.run({ do: 'connect', source: 'model', on: !!act }); await e.say(said);
    const [r] = e.store.things('rhythm'), days = await Promise.all(Array.from({ length: 8 }, (_, i) => e.once('day', { day: `2026-12-${17 + i}` }))), all = [...days, await e.once('week', { day: '2026-12-22' } as never), await e.once('track', { page: 'money' })]; assert.ok(r, said);
    const goes = [...new Set(JSON.stringify(all).match(/"go":\{"to":"(?:task|line)","id":"[^"]+"/g) ?? [])].map((x) => JSON.parse(`{${x}}}`).go as { to: 'task' | 'line'; id: string }), ways: string[] = [];
    for (const g of goes) { if (g.to === 'task') { if (g.id === r.id && (await e.once('task', { id: g.id })).stop) ways.push('task'); } else if ((await e.once('line', { id: g.id })).hours?.some((h) => h.id === r.id)) ways.push('line'); }
    assert.ok(ways.length, `${said}: nothing leads to where it can be ended`); e.stop();
  }
});
test('a class is not done before it began, and what was read from a calendar is not stopped here', async () => {
  const { e, at } = person(); await e.say('Tuition every Tuesday at 5 pm'); const [t] = e.store.things('rhythm'); assert.deepEqual((await page(e, t.id)).buttons.map((b) => b.key), []); at('22T18:10'); assert.deepEqual((await page(e, t.id)).buttons.map((b) => b.key), ['done']); assert.equal((await page(e, t.id)).facts.find((f) => f.label === 'Repeats')?.value, 'Tue, weekly, 17:00');
  e.change(() => e.store.commit('me', [{ ...t, id: 'read', name: 'Stand-up', via: 'read' }])); assert.equal((await page(e, 'read')).stop, undefined);
});
test('"I took it already" stands there in the last four hours before a dose, and not in the morning for the evening', async () => {
  const { e, at, says } = person(), [id] = await says('Metformin at 8 pm every day'), line = e.store.things('line')[0].id, offered = async () => [(await page(e, id)).buttons.some((b) => b.key === 'early'), !!(await e.once('line', { id: line })).doses?.some((r) => r.mark === 'I took it already')];
  for (const [t, is] of [['17T10:00', false], ['17T15:59', false], ['17T16:00', true], ['17T19:59', true], ['17T20:00', false]] as const) { at(t); assert.deepEqual(await offered(), [is, is], t); }
});
test('every row and page about a medicine says so, for words that can be read, and nothing else does (#77)', async () => {
  const { e, at } = person(), first = await e.say('Metformin at 8 am every day'), plants = await e.say('Water the plants every day at 7 am'); await e.say('Weight 63.9'); await e.say('Call the plumber'); const onDayOne = await e.once('turn', { id: first.id }); at('18T09:00');
  const seen: string[] = [], other: string[] = [], look = (x: unknown, where: string) => { if (!x || typeof x !== 'object') return; const r = x as { id?: string; name?: string; title?: string; dose?: true }; if (Object.hasOwn(r, 'name') || Object.hasOwn(r, 'title')) { const about = /^metformin$/i.test(`${r.name ?? r.title}`);   // a sentence of one's own is a quotation, and stays as it is
    if (about && !r.dose) other.push(`${where}: ${r.name ?? r.title} does not say it`); if (!about && r.dose) other.push(`${where}: ${r.name ?? r.title} says it`); if (about) seen.push(where); } for (const [k, v] of Object.entries(x)) if (k !== 'parent') look(v, where); };
  const id = e.store.things('rhythm').find((t) => /metformin/i.test(t.name))!.id, line = e.store.things('line').find((t) => t.line?.unit === 'dose')!.id;
  look(onDayOne, 'the first answer'); look(await e.once('day', { day: '2026-12-18' }), 'day'); look(await e.once('turn', { id: first.id }), 'the answer'); look(await e.once('turn', { id: plants.id }), 'another answer'); look(await e.once('week', { day: '2026-12-18' }), 'week'); look(await e.once('task', { id }), 'task'); look(await e.once('line', { id: line }), 'line'); look(await e.once('health', {}), 'health'); look(await e.once('track', { page: 'body' }), 'body'); look(await e.once('find', { words: 'metformin' }), 'find'); look(await e.once('said', { id: first.id }), 'said');
  assert.deepEqual(other, []); assert.deepEqual([...new Set(seen)], ['the first answer', 'day', 'the answer', 'week', 'task', 'line', 'health', 'body', 'find', 'said']);
});
test('"now" stands between what has had its hour and what has not: a tablet is above the line from its hour on, and tapping it moves nothing', async () => {
  const { e, at } = person(); at('17T05:00'); for (const x of ['Thyronorm at 6 am every day', 'BP tablet at 9 am every day', 'Metformin at 8 pm every day']) await e.say(x);
  const day = async () => { const v = await e.once('day', { day: '2026-12-17' }), hours = (rs: { time?: { from: string } }[]) => rs.map((r) => r.time?.from); return { above: hours(v.above), below: hours(v.below), v }; };
  // Every ten minutes of the day: no hour that is past stands below the line, and none that is to come above it.
  for (let m = 5 * 60; m < 24 * 60; m += 10) { const now = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; at(`17T${now}`); const { above, below } = await day(); assert.deepEqual([...above, ...below], ['06:00', '09:00', '20:00'], now); assert.ok(above.every((x) => x! <= now) && below.every((x) => x! > now), `${now}: ${above} | ${below}`); }
  at('17T09:40'); const { v, above } = await day(), bp = v.above.find((r) => r.name === 'BP tablet')!; assert.deepEqual([bp.right, bp.tick, bp.mark], ['not marked', 'open', 'Taken']); assert.ok((await e.run({ do: 'tick', id: bp.id, done: true })).ok); assert.deepEqual((await day()).above, above, 'the row stays where it was');
  at('17T20:10'); assert.equal((await e.once('week', { day: '2026-12-17' })).days.find((x) => x.isToday)!.blocks.find((b) => b.name === 'Metformin')?.kind, 'unmarked', 'and the timetable says the same');
});
