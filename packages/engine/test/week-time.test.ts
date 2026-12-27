// The hours of a week, worked out from what is on record (#184, #185): every minute once, and what nobody knows is "Not seen".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine, type Host } from '../src/host.ts';
import type { Fact, What } from '../src/phone.ts';

const ist = (day: string, clock: string) => Date.parse(`${day}T${clock}:00+05:30`), NOW = ist('2026-12-17', '16:42'), none = async () => null, base = { by: 'me', via: 'said' as const, made: '2026-12-01T10:00' };
const life = (): Host => createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) });
let n = 0; const fact = (w: What): Fact => ({ id: `f${++n}`, at: NOW, ...w } as Fact), put = (e: Host, ...r: Rec[]) => e.change(() => e.store.commit('me', r));
const did = (id: string, text: string, day: string, start: string | undefined, minutes: number, more: object = {}): Rec => ({ id, act: 'do', by: 'me', via: 'said', state: 'done', text, when: { day, ...(start ? { start: `${day}T${start}` } : {}), minutes }, effects: [], ...more }) as Rec;
const week = async (e: Host) => { const k = (await e.once('track', { page: 'time' })).groups[0].cards.find((x) => x.id === 'week')!; return { name: k.name, value: k.value, bars: Object.fromEntries(k.bars!.map((b) => [b.label, b.text])), unseen: k.bars!.filter((b) => b.unseen).map((b) => b.label) }; };

test('with nothing on record every hour of this week is not seen, and none is a zero', async () => { const w = await week(life()); assert.deepEqual([w.value, w.bars, w.unseen], ['89 hours', { 'Not seen': '89h' }, ['Not seen']]); });
test('what was said fills the week: work, a run, time with somebody, and the rest is not seen', async () => {
  const e = life(); put(e, { id: 'asha', role: 'person', name: 'Asha', ...base }, did('w', 'Worked', '2026-12-08', '09:00', 480), did('r', 'Ran', '2026-12-08', '18:00', 60), did('a', 'Dinner with Asha', '2026-12-08', '20:00', 120));
  assert.deepEqual((await week(e)).bars, { Work: '8h', People: '2h', Exercise: '1h', 'Not seen': '157h' });
});
test('no minute is counted twice: two things at one time, and hours said beside a meeting that lies in them', async () => {
  const e = life(); put(e, did('w', 'Worked', '2026-12-08', '09:00', 480), did('r', 'Ran', '2026-12-08', '12:00', 60)); assert.deepEqual((await week(e)).bars, { Work: '8h', 'Not seen': '160h' });
  const o = life(); put(o, did('m', 'Meeting', '2026-12-08', '10:00', 60), did('w', 'Worked', '2026-12-08', undefined, 360)); assert.deepEqual((await week(o)).bars, { Work: '6h', 'Not seen': '162h' });
  const p = life(); put(p, did('a', 'Worked', '2026-12-08', undefined, 1200), did('b', 'Ran', '2026-12-08', undefined, 600)); const w = await week(p); assert.equal(Object.values(w.bars).reduce((s, x) => s + parseInt(x, 10), 0), 168, 'a day has 24 hours, whatever is said');
});
test('somebody else’s hours are not in this person’s week, and neither are plans that nobody marked', async () => {
  const e = life(); put(e, { id: 'asha', role: 'person', name: 'Asha', ...base }, did('x', 'Worked', '2026-12-08', '09:00', 480, { about: 'asha' }), did('y', 'Gym', '2026-12-08', '18:00', 60, { state: 'planned' })); assert.deepEqual((await week(e)).bars, { 'Not seen': '89h' });
});
test('an event of the calendar that is over counts, and one that nobody has answered does not', async () => {
  const e = life(), ev = (id: string, a: string, b: string, title: string, open = false) => ({ id, title, calendar: 'Mine', from: ist('2026-12-08', a), to: ist('2026-12-08', b), ...(open ? { open: true as const } : {}) });
  await e.take([fact({ source: 'calendar', kind: 'events', body: { from: ist('2026-12-01', '00:00'), to: ist('2027-01-31', '00:00'), events: [ev('a', '10:00', '11:00', 'Team meeting'), ev('b', '14:00', '15:00', 'Sales meeting', true)] } })], none); assert.deepEqual((await week(e)).bars, { Work: '1h', 'Not seen': '167h' });
});
test('while this week is the first that anything is known of, it ends now and what is still to come is not "Not seen"', async () => {
  const e = life(); put(e, did('w', 'Worked', '2026-12-15', '09:00', 480)); const w = await week(e); assert.deepEqual([w.name, w.value, w.bars], ['This week so far', '89 hours', { Work: '8h', 'Not seen': '81h' }]);
});
test('the apps of the phone are in the week once: what was open at work or in the night is in these already (#185)', async () => {
  const at = (a: string, b: string): [number, number] => [ist('2026-12-08', a), ist('2026-12-08', b)], spans = [at('10:00', '11:00'), at('19:00', '21:00')], apps = fact({ source: 'screen', kind: 'day', body: { day: '2026-12-08', minutes: 180, whole: true, apps: [{ id: 'com.instagram.android', name: 'Instagram', kind: 'social', minutes: 180, at: spans }] } });
  const e = life(); await e.take([apps], none); assert.deepEqual((await week(e)).bars, { Screens: '3h', 'Not seen': '165h' });
  const o = life(); put(o, { id: 'hours', role: 'rhythm', name: 'Work', ...base, give: 'hold', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: '2026-12-01', at: '09:30', minutes: 510 } }, did('w', 'Worked', '2026-12-08', '09:30', 510)); await o.take([apps], none); const w = (await week(o)).bars; assert.equal(w.Screens, '2h', 'the hour at work is work'); assert.equal(parseInt(w.Work, 10) + parseInt(w.Screens, 10) + parseInt(w['Not seen'], 10), 168);
});
