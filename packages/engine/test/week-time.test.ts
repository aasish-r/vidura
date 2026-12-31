// The last seven days as strips of their hours (#185): what was seen, what was told, what is only usual, and gaps that stay gaps. And the one question about a gap.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import type { Fact, What } from '../src/phone.ts';

const ist = (day: string, clock: string) => Date.parse(`${day}T${clock}:00+05:30`), NOW = ist('2026-12-17', '16:42'), none = async () => null, base = { by: 'me', via: 'said' as const, made: '2026-12-01T10:00' };
const life = (at: () => number = () => NOW): Host => createEngine({ clock: at, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) });
let n = 0; const fact = (w: What): Fact => ({ id: `f${++n}`, at: NOW, ...w } as Fact), put = (e: Host, ...r: Rec[]) => e.change(() => e.store.commit('me', r));
const did = (id: string, text: string, day: string, start: string | undefined, minutes: number, more: object = {}): Rec => ({ id, act: 'do', by: 'me', via: 'said', state: 'done', text, when: { day, ...(start ? { start: `${day}T${start}` } : {}), minutes }, effects: [], ...more }) as Rec;
const D = '2026-12-15', time = (e: Host) => e.once('timeWeek', {});
const kinds = async (e: Host) => Object.fromEntries((await time(e)).week.kinds.map((k) => [k.label, k.text])), of = async (e: Host, day = D) => (await time(e)).week.days.find((d) => d.day === day)!.parts.map((p) => [p.is, Math.round(p.from * 1440) / 60, Math.round(p.to * 1440) / 60]);
const hours: Rec = { id: 'hours', role: 'rhythm', name: 'Work', ...base, give: 'hold', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: '2026-12-01', at: '09:00', minutes: 540 } };
const TOLD = 'Told to me, or in your calendar', USUAL = 'Work, as you usually do', NOT = 'Not known';

test('with nothing on record all hours of the seven days are not known, and none is a zero', async () => { const t = await time(life()); assert.deepEqual(t.week.kinds, [{ is: 'unknown', label: NOT, text: '168h' }]); assert.deepEqual([t.week.days.length, t.week.days.flatMap((d) => d.parts), t.gap], [7, [], undefined]); assert.equal(t.week.line, 'I know nothing of these seven days yet.'); });
test('what was seen, told and usual are three things, and the sentence never counts the usual as known', async () => {
  const e = life(); put(e, hours, did('a', 'Dinner with Asha', D, '20:00', 120)); await e.take([fact({ source: 'sleep', kind: 'nights', body: { from: ist('2026-12-01', '00:00'), to: NOW, nights: [{ from: ist(D, '00:00'), to: ist(D, '07:00'), asleep: 400 }] } })], none);
  assert.deepEqual(await kinds(e), { Asleep: undefined, [TOLD]: '2h', [USUAL]: '45h', [NOT]: '114h' }); assert.equal((await time(e)).week.line, 'Beside your nights, I saw or was told 2h of your week. 45h are your usual work. I do not guess the rest.');
  assert.deepEqual(await of(e), [['asleep', 0, 7], ['usual', 9, 18], ['told', 20, 22]]);
});
test('no minute is counted twice: what is told takes the place of the usual, and hours said without a clock lie in them', async () => {
  const e = life(); put(e, hours, did('w', 'Worked', D, '10:00', 60), did('r', 'Ran', D, '10:30', 60)); assert.deepEqual(await of(e), [['usual', 9, 10], ['told', 10, 11.5], ['usual', 11.5, 18]]);
  const o = life(); put(o, did('m', 'Meeting', D, '10:00', 60), did('w', 'Worked', D, undefined, 360)); assert.deepEqual(await kinds(o), { [TOLD]: '6h', [NOT]: '162h' });
  const q = life(); put(q, did('s', 'Read', D, '20:00', 5)); assert.equal((await kinds(q))[TOLD], '5m', 'less than an hour is minutes and never 0h');
  const p = life(); put(p, did('a', 'Worked', D, undefined, 1200), did('b', 'Ran', D, undefined, 600)); assert.deepEqual(await kinds(p), { [TOLD]: '24h', [NOT]: '144h' }, 'a day has 24 hours, whatever is said');
});
test('somebody else’s hours are not in this person’s week, and neither are plans that nobody marked', async () => {
  const e = life(); put(e, { id: 'asha', role: 'person', name: 'Asha', ...base }, did('x', 'Worked', D, '09:00', 480, { about: 'asha' }), did('y', 'Gym', D, '18:00', 60, { state: 'planned' })); assert.deepEqual(await kinds(e), { [NOT]: '168h' });
});
test('an event of the calendar that is over counts, and one that nobody has answered does not', async () => {
  const e = life(), ev = (id: string, a: string, b: string, title: string, open = false) => ({ id, title, calendar: 'Mine', from: ist(D, a), to: ist(D, b), ...(open ? { open: true as const } : {}) });
  await e.take([fact({ source: 'calendar', kind: 'events', body: { from: ist('2026-12-01', '00:00'), to: ist('2027-01-31', '00:00'), events: [ev('a', '10:00', '11:00', 'Team meeting'), ev('b', '14:00', '15:00', 'Sales meeting', true)] } })], none); assert.deepEqual(await of(e), [['told', 10, 11]]);
});
const spell = (d: string, a: string, b: string): Fact => fact({ source: 'screen', kind: 'day', body: { day: d, minutes: (ist(d, b) - ist(d, a)) / 60_000, whole: true, apps: [{ id: 'com.instagram.android', name: 'Instagram', kind: 'social', minutes: (ist(d, b) - ist(d, a)) / 60_000, at: [[ist(d, a), ist(d, b)]] }] } });
test('an app that takes time stands where it was open, before what is only usual, and leaves the strip with its word', async () => {
  const e = life(); put(e, hours); await e.take([spell(D, '11:00', '12:00')], none); assert.deepEqual(await of(e), [['usual', 9, 11], ['takes', 11, 12], ['usual', 12, 18]]); assert.equal((await kinds(e))['Apps that take your time, seen'], '1h');
  await e.run({ do: 'appWord', id: 'app:com.instagram.android', as: 'none' }); assert.deepEqual(await of(e), [['usual', 9, 18]]);
});

test('one gap of two hours or more is asked about, the usual work first; a yes writes it, and one Undo takes it back', async () => {
  const e = life(); put(e, hours, did('w', 'Worked', '2026-12-16', '09:00', 240)); const { gap } = await time(e); assert.deepEqual([gap!.day, gap!.from, gap!.to, gap!.usual, gap!.text], ['2026-12-16', '13:00', '18:00', true, 'Wednesday, 13:00 to 18:00. Work, as usual?']);
  const d = await e.run({ do: 'gap', how: 'yes', day: gap!.day, from: gap!.from, to: gap!.to }); assert.equal(d.line, 'Work on Wednesday, 13:00 to 18:00.'); assert.deepEqual(await of(e, '2026-12-16'), [['told', 9, 18]]); assert.equal((await time(e)).gap, undefined, 'one a day at most');
  await e.run({ do: 'undo', change: d.change! }); assert.deepEqual(await of(e, '2026-12-16'), [['told', 9, 13], ['usual', 13, 18]]);
});
test('a gap that is no work is asked openly; less than two hours, the night, and a week of which nothing is known are not asked', async () => {
  const e = life(); put(e, did('a', 'Lunch with Asha', '2026-12-16', '13:00', 60), did('b', 'Worked', '2026-12-16', '07:00', 300), did('c', 'Ran', '2026-12-16', '17:00', 300), did('d', 'Worked', D, '07:00', 900)); const g = (await time(e)).gap!; assert.deepEqual([g.text, g.usual, g.start], ['Wednesday, 14:00 to 17:00. What was it?', false, 'On Wednesday from 14:00 to 17:00 I was ']);
  put(e, did('f', 'Worked', '2026-12-16', '14:00', 90)); assert.equal((await time(e)).gap, undefined, 'an hour and a half, and the night before seven');
  const o = life(); put(o, did('x', 'Ran', '2026-12-12', '07:00', 60)); assert.equal((await time(o)).gap, undefined);
});
test('left three times in a row it is not asked again, until they ask for it; an answer between begins the count anew', async () => {
  let now = NOW; const e = life(() => now); put(e, hours); const asked = async () => !!(await time(e)).gap, next = () => { now += 86_400_000; e.tick(); };
  for (const how of ['leave', 'leave', 'else', 'leave', 'leave'] as const) { assert.ok(await asked(), how); assert.ok((await e.run({ do: 'gap', how })).ok); assert.ok(!await asked()); next(); if (new Date(now).getUTCDay() === 1) next(); }   // on a Monday the last two days had no hours of work
  assert.ok(await asked()); await e.run({ do: 'gap', how: 'leave' }); next(); if (new Date(now).getUTCDay() === 1) next(); assert.ok(!await asked()); assert.equal((await time(e)).quiet, true); assert.ok((await e.run({ do: 'gap', how: 'ask' })).ok); assert.ok(await asked()); assert.equal((await time(e)).quiet, undefined);
});
test('hours that no question was about are not written', async () => { const e = life(); for (const x of [{ day: '2026-12-17', from: '09:00', to: '10:00' }, { day: '2026-12-01', from: '09:00', to: '10:00' }, { day: D, from: '10:00', to: '09:00' }, { day: D, from: '9', to: '99:00' }]) assert.equal((await e.run({ do: 'gap', how: 'yes', ...x } as never)).ok, false); assert.equal([...e.store.haps()].length, 0); });
