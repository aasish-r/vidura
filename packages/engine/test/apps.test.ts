// Time in the apps of the phone (#185): by the person's own word for each, by the part of the day, and never a zero where nobody looked. The names of the apps stay on the device.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { appTime } from '../src/apps.ts';
import type { AppDay } from '../src/apps-read.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import type { Fact, What } from '../src/phone.ts';

const ist = (day: string, clock: string) => Date.parse(`${day}T${clock}:00+05:30`), NOW = ist('2026-12-17', '16:42'), none = async () => null, base = { by: 'me', via: 'said' as const, made: '2026-12-01T10:00' };
const life = (relay?: (job: string, body: unknown) => Promise<unknown>): Host => createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), ...(relay ? { relay: relay as never } : {}) });
let n = 0; const fact = (w: What): Fact => ({ id: `f${++n}`, at: NOW, ...w } as Fact), put = (e: Host, ...r: Rec[]) => e.change(() => e.store.commit('me', r));
const app = (id: string, name: string, kind: string | undefined, ...at: [string, string][]): AppDay => { const xs = at.map(([a, b]): [number, number] => [ist('2026-12-16', a), ist('2026-12-16', b)]); return { id, name, ...(kind ? { kind } : {}), minutes: xs.reduce((s, [a, b]) => s + (b - a) / 60_000, 0), at: xs }; };
const day = (apps: AppDay[], more: object = {}) => fact({ source: 'screen', kind: 'day', body: { day: '2026-12-16', minutes: apps.reduce((s, a) => s + a.minutes, 0), whole: true, apps, ...more } });
const work: Rec = { id: 'hours', role: 'rhythm', name: 'Work', ...base, give: 'hold', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: '2026-12-01', at: '09:30', minutes: 510 } }, night: Rec = { id: 'bed', role: 'rhythm', name: 'Sleep', ...base, serves: 'sleep', rule: { freq: 'day', from: '2026-12-01', at: '23:00', minutes: 480 } };
const PHONE = [app('com.instagram.android', 'Instagram', 'social', ['08:00', '08:20'], ['11:00', '11:10'], ['23:10', '23:40']), app('com.slack', 'Slack', 'productivity', ['10:00', '10:45']), app('com.google.maps', 'Maps', 'maps', ['09:00', '09:15']), app('org.little', 'Little thing', undefined, ['12:00', '12:05'])];
const time = (e: Host) => appTime(e.ctx(), '2026-12-16', '2026-12-16');

test('the first word for an app is a guess from its kind, and useful time is never in the first figure (#185)', async () => {
  const e = life(); await e.take([day([...PHONE, app('com.netflix.mediaclient', 'Netflix', undefined, ['20:00', '20:30'])])], none); const t = time(e);
  assert.deepEqual([t.takes.minutes, t.takes.apps.map((a) => [a.name, a.minutes, a.guessed])], [90, [['Instagram', 60, true], ['Netflix', 30, true]]]); assert.deepEqual([t.useful.minutes, t.useful.apps.map((a) => a.name)], [45, ['Slack']]);
});
test('the parts of the day: during work, after lights out and free, and each minute in one of them (#185)', async () => {
  const e = life(); put(e, work, night); await e.take([day(PHONE)], none); assert.deepEqual(time(e).takes.parts, { late: 30, work: 10, free: 20 });
  // A night that the phone measured counts before the hours that were planned.
  const own = life(); put(own, work, night); await own.take([fact({ source: 'sleep', kind: 'nights', body: { from: ist('2026-12-15', '00:00'), to: NOW, nights: [{ from: ist('2026-12-16', '23:30'), to: ist('2026-12-17', '07:00'), asleep: 430 }] } }), day(PHONE)], none); assert.equal(time(own).takes.parts.late, 10);
});
test('a part whose hours nobody knows is absent, and one with known hours and no minute in it is a true zero (#185)', async () => {
  const e = life(); await e.take([day(PHONE)], none); assert.deepEqual(time(e).takes.parts, { free: 60 }); assert.ok(!('work' in time(e).takes.parts));
  const o = life(); put(o, work); await o.take([day([app('com.instagram.android', 'Instagram', 'social', ['08:00', '08:20'])])], none); assert.deepEqual(time(o).takes.parts, { work: 0, free: 20 });
});
test('a day that was not read, or only half, is missing and no zero; read again it is one day (#185)', async () => {
  const e = life(); await e.take([day(PHONE), day(PHONE), fact({ source: 'screen', kind: 'day', body: { day: '2026-12-15', minutes: 5, whole: false, apps: [] } })], none);
  const t = appTime(e.ctx(), '2026-12-14', '2026-12-17'); assert.deepEqual([t.read, t.missing, t.takes.minutes], [['2026-12-16'], ['2026-12-14', '2026-12-15'], 60]);
  await e.take([day([])], none); const z = time(e); assert.deepEqual([z.read, z.takes.minutes], [['2026-12-16'], 0], 'a whole day without any app is a zero that was seen');
});
test('"Instagram is work for me" changes the word, for the days before too, stays when the phone reads again, and can be undone (#185)', async () => {
  const e = life(); await e.take([day(PHONE)], none); const t = await e.say('Instagram is work for me'); assert.equal(t.line, 'Noted. Instagram is useful, on the days before too.');
  assert.deepEqual([time(e).takes.minutes, time(e).useful.apps.map((a) => [a.name, a.guessed])], [0, [['Instagram', undefined], ['Slack', true]]]); await e.take([day(PHONE)], none); assert.equal(time(e).takes.minutes, 0);
  await e.run({ do: 'undo', change: t.change! }); assert.equal(time(e).takes.minutes, 60);
  await e.say('Little thing takes my time'); assert.equal(time(e).takes.minutes, 65); await e.say("Don't count Instagram"); assert.deepEqual([time(e).takes.minutes, time(e).useful.minutes], [5, 45]);
  assert.ok((await e.run({ do: 'appWord', id: 'app:com.slack', as: 'none' })).ok); assert.equal(time(e).useful.minutes, 0);
});
test('a sentence that names no app of this phone is not taken for one (#185)', async () => {
  const e = life(); await e.take([day(PHONE)], none); const was = JSON.stringify([...e.store.things('service')]);
  for (const s of ['My mother takes my time', 'Asha is work for me', 'Instagram', 'Is Instagram work for me?', "Don't count Asha", 'Instagram post is due on Friday, it takes time']) { const t = await e.say(s); assert.doesNotMatch(t.line ?? '', /on the days before/, s); }
  assert.equal(JSON.stringify([...e.store.things('service')]), was);
});
test('no request to a model holds the name of an app or a minute in it, whatever is asked (#185)', async () => {
  const sent: string[] = [], e = life(async (_job, body) => { sent.push(JSON.stringify(body)); return { ok: true, out: { acts: [{ do: 'ask_records', what: 'screen time', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }], unsure: 'none' } }; });
  await e.run({ do: 'connect', source: 'model', on: true }); put(e, work, night); await e.take([day([app('com.qwortle', 'Qwortle', 'game', ['11:00', '12:17'])])], none); assert.equal(time(e).takes.minutes, 77);
  for (const s of ['How much was I on my phone yesterday?', 'What did I do yesterday?', 'What takes my time?', 'Should I go to the film tonight?', 'Plan my week']) { await e.say(s); await e.idle(); }
  assert.ok(sent.length, 'something was asked of the model at all'); for (const x of sent) assert.doesNotMatch(x, /qwortle|77/i); assert.ok(![...await dayRows(e)].some((x) => /qwortle/i.test(x)), 'and it is no row of the day');
});
const dayRows = async (e: Host) => { const d = await e.once('day', { day: '2026-12-16' }); return [JSON.stringify(d)]; };
test('one total for the screen is made no more; a line that somebody made of it goes on, and what one had before stays (#185)', async () => {
  const e = life(); await e.take([day(PHONE)], none); assert.equal(e.store.find('screen'), undefined);
  const had = life(); put(had, { id: 'screen', role: 'line', name: 'Screens', ...base, via: 'measured', page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' } }); had.change(() => had.store.commit('vidura', [{ id: 'screen:2026-12-16', act: 'do', by: 'me', via: 'measured', state: 'done', text: 'Screens', when: { day: '2026-12-16' }, effects: [{ thing: 'screen', kind: 'reads', n: 95, unit: 'min' }] }]));
  await had.take([day(PHONE)], none); assert.deepEqual(had.store.touching('screen').map((h) => h.effects[0].n), [95]);
  const own = life(); put(own, { id: 'screen', role: 'line', name: 'Screen time', ...base, page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' } }); await own.take([day(PHONE)], none); assert.deepEqual(own.store.touching('screen').map((h) => h.effects[0].n), [125]);
});
test('switched off, nothing of the apps is written (#185)', async () => { const e = life(); await e.run({ do: 'connect', source: 'screen', on: false }); await e.take([day(PHONE)], none); assert.deepEqual([time(e).read, [...e.store.things('service')].filter((t) => t.id.startsWith('app:')).length], [[], 0]); });

const page = async (e: Host) => { const time = await e.once('time', {}); return { line: time.line, time }; };
test('the page begins with our guesses, and stands by itself once they were looked at (#185)', async () => {
  const e = life(); assert.deepEqual((await page(e)).time.phone, { line: 'On your phone I can see which apps take your time, and when.', ask: true }); put(e, work, night); await e.take([day(PHONE)], none);
  const p = await page(e); assert.match(p.line!, /^These took the most time on your phone/); assert.equal(p.time.pick!.first, true); assert.deepEqual(p.time.pick!.rows.map((r) => [r.name, r.time, r.as]), [['Instagram', '1h', 'takes'], ['Slack', '45m', 'useful'], ['Maps', '15m', 'none'], ['Little thing', '5m', 'none']]);
  assert.ok((await e.run({ do: 'appsRight' })).ok); const t = await page(e); assert.equal(t.line, 'Instagram took 1h.'); assert.equal(t.time.pick!.first, undefined); assert.equal(t.time.took!.value, '1h, one day');
  assert.deepEqual(t.time.when!.bars.map((b) => [b.label, b.text]), [['During work', '10m'], ['After lights out', '30m'], ['Free time', '20m']]); assert.deepEqual([t.time.useful!.value, t.time.useful!.note], ['45m', 'Slack. Not counted above.']);
  // Six of the seven days were not read. They are said to have no data, and none is a zero.
  assert.deepEqual(t.time.took!.days.map((d) => !!d.missing), [true, true, true, true, true, true, false]); assert.match(t.time.took!.days[0].text, /no data/); assert.doesNotMatch(JSON.stringify(t.time.took), /"0m?"/);
});
test('the hours that are kept for the drawing are to five minutes, and short looks stand in the sum alone (#185)', async () => {
  const e = life(); await e.take([day([app('com.instagram.android', 'Instagram', 'social', ['08:02', '08:13'], ['08:15', '08:21'], ['12:00', '12:01'], ['15:00', '15:02'])])], none); const h = [...e.store.haps()].find((x) => x.id === 'apps:2026-12-16:free')!;
  assert.deepEqual(h.spells, [{ thing: 'app:com.instagram.android', at: '08:00', minutes: 20 }]); assert.equal(h.effects[0].n, 20);
});
