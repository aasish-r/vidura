// "Find it a place" (docs/decisions/258) offers the next two free times of one task. Nothing is put in before one of them is tapped.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening, Rec } from '@vidura/core';
import { createEngine } from './ai.ts';
import { nodeSql } from './node-sql.ts';

const T = { by: 'me', via: 'said', made: '2026-12-10T09:00' }, WORK = { id: 'work', role: 'rhythm', name: 'Work', give: 'hold', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: '2026-12-01', at: '09:00', minutes: 540 }, ...T };
const task = (more: object = {}) => ({ id: 't', role: 'task', name: 'Passport form', state: 'open', minutes: 30, ...T, ...more }), busy = (id: string, day: string, from: string, minutes: number) => ({ id, act: 'do', text: id, state: 'planned', effects: [], when: { day, start: `${day}T${from}`, minutes }, ...T });
const life = (at: string, ...recs: object[]) => { const e = createEngine({ clock: () => Date.parse(`${at}:00+05:30`), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql() }); e.change(() => { e.store.commit('me', recs as Rec[]); }); return { e, free: async () => (await e.once('task', { id: 't' })).free, times: async () => (await e.once('task', { id: 't' })).free?.times.map((x) => `${x.day} ${x.at}`) ?? [] }; };
/** 17 December 2026 is a Thursday. */
const clash = (at: string, minutes: number, hs: object[]): boolean => hs.some((h) => { const { when } = h as Happening, a = Date.parse(`${when.start}:00Z`), x = Date.parse(`${at.replace(' ', 'T')}:00Z`); return x < a + when.minutes! * 60_000 && x + minutes * 60_000 > a; });

test('two times on two days, each free, and a tap puts the task there with one Undo', async () => {
  const taken = [busy('Market', '2026-12-19', '09:00', 120), busy('Lunch', '2026-12-19', '13:00', 90), busy('Visit', '2026-12-20', '09:00', 60)], l = life('2026-12-18T21:30', WORK, task(), ...taken), f = (await l.free())!, was = JSON.stringify([...l.e.store.recs.values()]);
  assert.equal(f.ask, 'When?'); assert.equal(f.other, 'Another time'); assert.deepEqual(f.times.map((x) => x.day), ['2026-12-19', '2026-12-20']); for (const x of f.times) assert.ok(!clash(`${x.day} ${x.at}`, 30, taken), `${x.day} ${x.at}`); assert.match(f.times[0].label, /^Tomorrow, \d\d:\d\d$/); assert.equal(JSON.stringify([...l.e.store.recs.values()]), was, 'looking moves nothing');
  const d = await l.e.run({ do: 'move', id: 't', day: f.times[1].day, at: f.times[1].at }); assert.ok(d.ok); assert.equal((l.e.store.touching('t')[0] as Happening).when.start, `2026-12-20T${f.times[1].at}`); assert.equal(await l.free(), undefined, 'it has a place now'); await l.e.run({ do: 'undo', change: d.change! }); assert.ok(await l.free()); l.e.stop();
});
test('what is no work stays out of the hours of work, and work may lie in them', async () => {
  const own = life('2026-12-17T07:00', WORK, task()); for (const x of await own.times()) { const [d, h] = x.split(' '); assert.ok(!['2026-12-17', '2026-12-18'].includes(d) || h >= '18:00', x); } own.e.stop();
  const job = life('2026-12-17T07:00', WORK, task({ tagWords: ['Work'] })); assert.match((await job.times())[0], /^2026-12-17 (09|1[0-7]):/); job.e.stop();
});
test('never after its last day, never before it may begin, and on its last day both are of today', async () => {
  const last = life('2026-12-17T10:00', task({ due: { day: '2026-12-18' } })); assert.deepEqual((await last.times()).map((x) => x.slice(0, 10)), ['2026-12-17', '2026-12-18']); last.e.stop();
  const later = life('2026-12-17T10:00', task({ needs: { notBefore: '2026-12-22T00:00' } })); assert.deepEqual((await later.times()).map((x) => x.slice(0, 10)), ['2026-12-22', '2026-12-23']); later.e.stop();
  // Due today its button is "Not today", so no time is offered.
  const today = life('2026-12-17T10:00', task({ due: { day: '2026-12-17' } })); assert.equal(await today.free(), undefined); today.e.stop();
});
test('how long it takes is not known: an hour is kept clear, and nothing of that is written', async () => {
  const taken = [busy('Market', '2026-12-19', '09:45', 600)], l = life('2026-12-18T21:30', task({ minutes: undefined }), ...taken), all = await l.times(); for (const x of all) assert.ok(!clash(x, 60, taken), x); const [day, at] = all[0].split(' '); await l.e.run({ do: 'move', id: 't', day, at: at as `${number}:${number}` }); assert.equal(l.e.store.find('t')!.minutes, undefined); assert.equal((l.e.store.touching('t')[0] as Happening).when.minutes, undefined); l.e.stop();
});
test('a full three weeks offer no time, and the day is theirs to say', async () => {
  const l = life('2026-12-17T08:00', task(), { id: 'all', role: 'rhythm', name: 'Course', give: 'fixed', rule: { freq: 'day', from: '2026-12-01', at: '08:00', minutes: 840 }, ...T }); assert.deepEqual(await l.times(), []); const v = await l.e.once('task', { id: 't' }); assert.ok(v.buttons.some((b) => b.key === 'place')); assert.equal(v.free, undefined); l.e.stop();
});
