// Bringing in the thirty days that a phone knows already, and taking exactly these out again (#186).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import type { Fact, What } from '../src/phone.ts';

const ist = (day: string, clock: string) => Date.parse(`${day}T${clock}:00+05:30`), NOW = ist('2026-12-17', '16:42'), none = async () => null, base = { by: 'me', via: 'said' as const, made: '2026-12-01T10:00' };
const life = (kind: 'phone' | 'web' = 'phone'): Host => createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind }) });
let n = 0; const fact = (w: What): Fact => ({ id: `f${++n}`, at: NOW, ...w } as Fact), put = (e: Host, ...r: Rec[]) => e.change(() => e.store.commit('me', r)), span = { from: ist('2026-11-18', '00:00'), to: NOW };
const DAYS = ['2026-11-19', '2026-11-27', '2026-12-04', '2026-12-11', '2026-12-16'];
const month = () => [fact({ source: 'weight', kind: 'readings', body: { ...span, readings: DAYS.map((d, i) => ({ at: ist(d, '07:00'), grams: 66_000 - i * 400 })) } }), fact({ source: 'steps', kind: 'days', body: { ...span, days: DAYS.map((day, i) => ({ day, steps: 7000 + i * 200 })) } }), fact({ source: 'sleep', kind: 'nights', body: { ...span, nights: DAYS.map((d) => ({ from: ist(d, '00:10'), to: ist(d, '07:00'), asleep: 400 })) } }), fact({ source: 'exercise', kind: 'sessions', body: { ...span, sessions: [{ from: ist('2026-12-16', '07:10'), to: ist('2026-12-16', '07:52'), what: 'running' }] } })];
const body = (e: Host) => e.once('track', { page: 'body' }), bring = async (e: Host) => { assert.ok((await e.run({ do: 'connect', source: 'health', on: true })).ok); await e.take(month(), none); };
const face = (e: Host) => JSON.stringify([...e.store.recs.values()].filter((r) => !r.gone && !r.id.startsWith('reads:') && !r.id.startsWith('offer:')).sort((a, b) => (a.id < b.id ? -1 : 1)));

test('on a phone an empty Body asks once whether its last thirty days are to come, and a browser does not ask', async () => {
  const e = life(), v = await body(e); assert.equal(v.line, 'Your phone already knows your last thirty days.'); assert.equal(v.past!.ask!.title, 'Bring in the last 30 days?'); assert.match(v.groups[0].cards[0].drawing!.months[0].text, /^\d+ Nov$/, 'its lanes wait with the weeks they are to hold'); assert.equal((await body(life('web'))).past, undefined);
  await e.run({ do: 'offered', key: 'health', how: 'no' }); assert.equal((await body(e)).past, undefined, 'and after "Not now" it does not come back');
});
test('what came is drawn over thirty days, and one line says from where and from when to when', async () => {
  const e = life(); await bring(e); const v = await body(e); assert.equal(v.past!.line, 'From Health Connect, 19 Nov to 16 Dec'); assert.equal(v.past!.ask, undefined);
  const w = v.groups[0].cards.find((k) => k.id === 'weight')!; assert.equal(w.drawing!.lived.flat().length, 5); assert.ok(w.drawing!.lived[0][0].x < 0.1, 'thirty days fill the way to now'); assert.ok(w.drawing!.now > 0.65 && w.drawing!.now < 0.8); assert.match(w.drawing!.months[0].text, /^\d+ Nov$/);
  assert.deepEqual(new Set(v.groups[0].cards.filter((k) => k.drawing).map((k) => k.drawing!.now)).size, 1, 'one Now for all lanes');
  put(e, { id: 'old', act: 'do', by: 'me', via: 'said', state: 'done', when: { day: '2026-10-20' }, effects: [{ thing: 'weight', kind: 'reads', n: 67_000, unit: 'g' }] } as Rec); assert.equal((await body(e)).groups[0].cards.find((k) => k.id === 'weight')!.drawing!.months[0].text, 'Oct', 'with something older it is months again');
});
test('"Take out" leaves the records as they were before, and one Undo brings all of it back', async () => {
  const e = life(); put(e, { id: 'run', role: 'rhythm', name: 'Run', ...base, rule: { freq: 'week', on: [1, 3], from: '2026-12-01', at: '07:00', minutes: 45 } }); const before = face(e), day = async () => (await e.once('day', { day: '2026-12-16' })).above.concat((await e.once('day', { day: '2026-12-16' })).below).filter((r) => r.name === 'Run').map((r) => [r.name, r.time?.from]), was = await day();
  await bring(e); assert.notEqual(face(e), before); const after = face(e), d = await e.run({ do: 'takeOut', of: 'health' }); assert.ok(d.ok); assert.match(d.line!, /still here/);
  const left = [...e.store.recs.values()].filter((r) => !r.gone && /^(slept|steps|weight|moved)/.test(r.id)); assert.deepEqual(left, []); assert.deepEqual([...e.store.things('line')].map((t) => t.id), []); assert.deepEqual(await day(), was, 'the run is a plan again'); assert.equal(e.store.find('reads:health')!.state, 'dropped');
  await e.take(month(), none); assert.deepEqual([...e.store.things('line')].map((t) => t.id), [], 'and the next reading brings nothing back'); assert.equal((await body(e)).past, undefined);
  await e.run({ do: 'undo', change: d.change! }); assert.equal(face(e), after);
});
test('what they said or changed stays when the rest is taken out, with its line', async () => {
  const e = life(); await bring(e); put(e, { id: 'mine', act: 'do', by: 'me', via: 'said', state: 'done', text: 'Weight', when: { day: '2026-12-17' }, effects: [{ thing: 'weight', kind: 'reads', n: 64_100, unit: 'g' }] } as Rec);
  const night = [...e.store.haps()].find((h) => h.id.startsWith('slept:2026-12-16'))!; put(e, { ...night, effects: [{ thing: 'sleep', kind: 'reads', n: 300, unit: 'min' }] } as Rec); await e.run({ do: 'takeOut', of: 'health' });
  assert.deepEqual(e.store.touching('weight').map((h) => h.id), ['mine']); assert.deepEqual(e.store.touching('sleep').map((h) => h.effects[0].n), [300]); assert.deepEqual([...e.store.things('line')].map((t) => t.id).sort(), ['sleep', 'weight']);
});
test('connected again after it was taken out, it comes again', async () => { const e = life(); await bring(e); await e.run({ do: 'takeOut', of: 'health' }); await bring(e); assert.equal(e.store.touching('weight').length, 5); assert.ok((await body(e)).past!.line); });
test('the apps of a phone go the same way, and a word that was said for one stays', async () => {
  const e = life(), app = (id: string, name: string) => ({ id, name, kind: 'social', minutes: 30, at: [[ist('2026-12-16', '20:00'), ist('2026-12-16', '20:30')]] as [number, number][] }); await e.run({ do: 'connect', source: 'screen', on: true }); await e.take([fact({ source: 'screen', kind: 'day', body: { day: '2026-12-16', minutes: 60, whole: true, apps: [app('a', 'Aone'), app('b', 'Btwo')] } })], none);
  await e.run({ do: 'appWord', id: 'app:b', as: 'useful' }); assert.equal((await e.once('time', {})).past!.line, 'From your phone, 16 Dec'); await e.run({ do: 'takeOut', of: 'screen' });
  assert.deepEqual([...e.store.haps()].filter((h) => h.id.startsWith('apps:')), []); assert.deepEqual([...e.store.things('service')].filter((t) => t.id.startsWith('app:')).map((t) => t.id), ['app:b']);
});
test('Money without an entry offers to read a statement, until there is one entry or they said no', async () => {
  const e = life('web'), money = async (x: Host) => (await x.once('track', { page: 'money' })).past; assert.deepEqual([(await money(e))!.of, (await money(e))!.ask!.title], ['statement', 'Bring in the past months?']); await e.say('Paid 600 for dinner'); assert.equal(await money(e), undefined);
  const o = life(); await o.run({ do: 'offered', key: 'statement', how: 'no' }); assert.equal(await money(o), undefined);
});
