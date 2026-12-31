// The page of Time (docs/decisions/235): today until now, then six whole weeks of deep work and of the apps that took one's time. Sleep has a place there and no figure, a gap is a gap, and half a day of the phone's is written nowhere.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Rec } from '@vidura/core';
import { createEngine } from './ai.ts';
import type { AppDay } from '../src/apps-read.ts';
import type { Host } from '../src/host.ts';
import type { Fact, What } from '../src/phone.ts';

const ist = (day: string, clock: string) => Date.parse(`${day}T${clock}:00+05:30`), D = '2026-12-17', NOW = ist(D, '16:42'), none = async () => null, base = { by: 'me', via: 'said' as const, made: '2026-10-01T10:00' };   // a Thursday
const life = (o: { at?: () => number; kind?: 'phone' | 'web'; relay?: unknown } = {}): Host => createEngine({ clock: o.at ?? (() => NOW), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: o.kind ?? 'phone' }), ...(o.relay ? { relay: o.relay as never } : {}) });
let n = 0; const fact = (w: What, at = NOW): Fact => ({ id: `f${++n}`, at, ...w } as Fact), put = (e: Host, ...r: Rec[]) => e.change(() => e.store.commit('me', r));
const did = (id: string, text: string, day: string, start: string | undefined, minutes: number, more: object = {}): Rec => ({ id, act: 'do', by: 'me', via: 'said', state: 'done', text, when: { day, ...(start ? { start: `${day}T${start}` } : {}), minutes }, effects: [], ...more }) as Rec;
const DEEP: Rec = { id: 'deep', role: 'line', name: 'Deep work', ...base, page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' }, target: { value: 180, by: '2027-01-31', since: '2026-10-01', start: 60 } }, deep = (day: string, minutes: number, start = '09:30') => did(`deep@${day}`, 'Deep work', day, start, minutes, { effects: [{ thing: 'deep', kind: 'reads', n: minutes, unit: 'min' }] });
const app = (day: string, name: string, kind: string, ...at: [string, string][]): AppDay => { const xs = at.map(([a, b]): [number, number] => [ist(day, a), ist(day, b)]); return { id: `com.${name.toLowerCase()}`, name, kind, minutes: xs.reduce((s, [a, b]) => s + (b - a) / 60_000, 0), at: xs }; };
const phone = (day: string, whole: boolean, apps: AppDay[], at = NOW) => fact({ source: 'screen', kind: 'day', body: { day, minutes: apps.reduce((s, a) => s + a.minutes, 0), whole, apps } }, at);
const night = (day: string, to = '06:30') => fact({ source: 'sleep', kind: 'nights', body: { from: ist(addDays(day, -1), '12:00'), to: ist(day, '12:00'), nights: [{ from: ist(addDays(day, -1), '23:10'), to: ist(day, to), asleep: 415 }] } });
const time = (e: Host) => e.once('time', {}), rows = async (e: Host) => (await time(e)).today.rows.map((r) => [r.name, r.text]);
const minutes = (t: string | undefined) => (t ? (+(/(\d+)h/.exec(t)?.[1] ?? 0)) * 60 + +(/(\d+)m/.exec(t)?.[1] ?? 0) : 0);

test('an empty app: today is not known, no week is drawn, and no figure stands for nothing', async () => {
  const t = await time(life()); assert.equal(t.line, 'I know nothing of today yet. It comes as I see it, or as you tell me.'); assert.deepEqual(t.today.rows.map((r) => [r.is, r.name, r.text]), [['unknown', 'Not known', '16h 42m']]); assert.deepEqual([t.today.parts, t.today.until, t.today.now], [[], 'until 16:42', 'now']);
  assert.deepEqual([t.weeks.rows, t.weeks.note], [[], 'Nothing stands here yet. It fills with whole weeks of deep work, and of the apps that take your time.']); assert.equal(t.ways.apps, undefined); assert.doesNotMatch(JSON.stringify(t), /"0[hm]?"|sleep/i);
});
test('today as it is drawn: each minute once, and all of them together are the day until now', async () => {
  const e = life(); await e.run({ do: 'address', as: 'madam' }); put(e, DEEP, deep(D, 170), did('run', 'Run', D, '07:00', 45), did('meet', 'Meetings', D, '14:00', 150)); await e.take([night(D), phone(D, false, [app(D, 'Instagram', 'social', ['08:30', '08:45'], ['13:05', '13:25']), app(D, 'Slack', 'productivity', ['12:30', '12:50'])])], none);
  const t = await time(e); assert.equal(t.line, 'Deep work has had 2h 50m so far, madam. Instagram had 35 minutes.');
  assert.deepEqual(t.today.rows.map((r) => [r.is, r.name, r.note, r.text]), [['asleep', 'Asleep', undefined, undefined], ['other', 'Run', undefined, '45m'], ['deep', 'Deep work', undefined, '2h 50m'], ['meetings', 'Meetings', undefined, '2h 30m'], ['takes', 'Instagram', 'took your time', '35m'], ['useful', 'Slack', 'useful', '20m'], ['unknown', 'Not known', undefined, '3h 12m']]);
  assert.equal(t.today.rows.reduce((s, r) => s + minutes(r.text), 390), 16 * 60 + 42); assert.ok(t.today.parts.every((p) => p.to <= t.today.lived), 'nothing after now');
});
test('two things at one time have the minute once, and what goes on is counted until now', async () => {
  const e = life(); put(e, did('meet', 'Meetings', D, '14:00', 150), did('walk', 'Walk', D, '16:32', 60)); await e.take([phone(D, false, [app(D, 'Instagram', 'social', ['14:30', '15:00'])])], none); const t = await time(e);
  assert.deepEqual(t.today.rows.map((r) => [r.name, r.text]), [['Meetings', '2h'], ['Walk', '10m'], ['Instagram', '30m'], ['Not known', '14h 02m']]); assert.ok(t.today.parts.every((p) => p.to <= t.today.lived), 'nothing after now');
});
test('no figure of sleep stands on Time or on the week below it, whatever is on record, and Body keeps it', async () => {
  const e = life(); for (let i = 0; i < 14; i++) await e.take([night(addDays(D, -i))], none); put(e, did('nap', 'Slept', '2026-12-13', undefined, 430, { effects: [{ thing: 'sleep', kind: 'reads', n: 430, unit: 'min' }] }));
  const all = [await time(e), await e.once('timeWeek', {})]; for (const x of all) assert.doesNotMatch(JSON.stringify(x), /slee?p[^"]*\d|slept|asleep \d|6h 55|7h|49h/i); assert.deepEqual(all[1].line, 'Beside your nights, I saw and was told nothing of your week. I do not guess the rest.');
  assert.deepEqual((await time(e)).today.rows[0], { is: 'asleep', name: 'Asleep' });
  const w = await e.once('timeWeek', {}); assert.deepEqual(w.week.kinds.filter((k) => k.is === 'asleep'), [{ is: 'asleep', label: 'Asleep' }]); assert.ok(w.week.days[0].parts.some((p) => p.is === 'asleep')); assert.match(w.week.days[1].said, /asleep/);
  const body = await e.once('track', { page: 'body' }); assert.match(body.groups[0].cards.find((k) => k.name === 'Sleep')!.value, /\dh/); assert.ok((await e.once('line', { id: 'sleep' })).title);
});
test('half a day of the phone is written nowhere, is sent nowhere, and goes with the switch', async () => {
  const sent: string[] = [], e = life({ relay: async (_: string, body: unknown) => { sent.push(JSON.stringify(body)); return { ok: false, why: 'late' }; } }); await e.run({ do: 'connect', source: 'model', on: true }); const before = e.store.log.size;
  await e.take([phone(D, false, [app(D, 'Qwortle', 'game', ['11:00', '12:17'])])], none); assert.ok((await rows(e)).some(([a, b]) => a === 'Qwortle' && b === '1h 17m')); assert.equal(e.store.log.size, before); assert.doesNotMatch(JSON.stringify([...e.store.recs.values()]), /qwortle/i);
  for (const s of ['What takes my time?', 'What did I do today?']) { await e.say(s); await e.idle(); } assert.ok(sent.length); for (const x of sent) assert.doesNotMatch(x, /qwortle/i);
  await e.run({ do: 'connect', source: 'screen', on: false }); assert.ok(!(await rows(e)).some(([a]) => a === 'Qwortle'));
});
test('a day of the phone that is half said and is not today is not taken for today', async () => { const e = life(); await e.take([phone('2026-12-10', false, [app('2026-12-10', 'Instagram', 'social', ['20:00', '21:00'])])], none); assert.deepEqual(await rows(e), [['Not known', '16h 42m']]);
  await e.take([phone(D, false, [app(D, 'Instagram', 'social', ['08:00', '08:10'])]), phone('2026-12-10', false, [app('2026-12-10', 'Instagram', 'social', ['20:00', '21:00'])])], none); assert.deepEqual((await rows(e))[0], ['Instagram', '10m'], 'and it does not take the place of today');
  const o = life({ at: () => ist('2026-12-18', '00:20') }); await o.take([phone('2026-12-18', false, [app('2026-12-18', 'Instagram', 'social', ['00:02', '00:12'])], ist('2026-12-18', '00:20'))], none); assert.equal(o.ctx().today, D); assert.deepEqual(await rows(o), [['Not known', '24h']], 'after midnight neither');
});
test('the last word of the phone about today counts, and the person’s own word for an app', async () => {
  const e = life(); await e.take([phone('2026-12-16', true, [app('2026-12-16', 'Instagram', 'social', ['20:00', '20:30'])]), phone(D, false, [app(D, 'Instagram', 'social', ['08:00', '08:10'])]), phone(D, false, [app(D, 'Instagram', 'social', ['08:00', '08:10'], ['12:00', '12:20'])])], none); assert.deepEqual((await rows(e))[0], ['Instagram', '30m']);
  await e.run({ do: 'appWord', id: 'app:com.instagram', as: 'none' }); assert.deepEqual(await rows(e), [['Not known', '16h 42m']]);
});
test('short looks at an app stand in its figure and in no place of the bar, and take their minutes from what is not known', async () => {
  const e = life(); await e.take([phone(D, false, [app(D, 'Instagram', 'social', ['10:00', '10:02'], ['11:00', '11:02'], ['12:00', '12:02'])])], none); const t = await time(e); assert.deepEqual([t.today.parts, t.today.rows.map((r) => r.text)], [[], ['6m', '16h 36m']]);
});
test('a day that has just begun, and the hours after midnight, which are still the day before', async () => {
  let now = ist(D, '05:10'); const e = life({ at: () => now }); put(e, DEEP, deep(D, 120)); await e.take([night(D, '05:00')], none); let t = await time(e); assert.deepEqual([t.today.until, t.today.rows.map((r) => r.name)], ['until 05:10', ['Asleep', 'Not known']]); assert.equal(minutes(t.today.rows[1].text), 10);
  now = ist('2026-12-18', '00:20'); e.tick(); await e.take([phone(D, true, [app(D, 'Instagram', 'social', ['20:00', '20:40'])], now), phone('2026-12-18', false, [app('2026-12-18', 'Instagram', 'social', ['00:02', '00:12'])], now)], none); t = await time(e); assert.equal(e.ctx().today, D);
  assert.deepEqual([t.today.until, t.today.now, t.today.lived], ['until midnight', undefined, 1]); assert.equal(t.line, 'Deep work has had 2h so far. Instagram had 40 minutes.'); assert.equal(t.today.rows.reduce((s, r) => s + minutes(r.text), 300), 1440);
});
test('a focus that runs is counted until this minute, and a plan that nobody marked is not', async () => {
  const e = life(); put(e, { id: 'f', act: 'do', by: 'me', via: 'said', state: 'planned', text: 'deck', when: { day: D, start: `${D}T16:12`, minutes: 90 }, focus: {}, effects: [] } as Rec, did('gym', 'Gym', D, '10:00', 60, { state: 'planned' })); assert.deepEqual(await rows(e), [['Deep work', '30m'], ['Not known', '16h 12m']]);
});
test('what somebody else did is not in it, and more than four things are one line together', async () => {
  const e = life(); put(e, { id: 'asha', role: 'person', name: 'Asha', ...base }, did('x', 'Swim', D, '06:00', 60, { about: 'asha' }), ...['Run', 'Shopping', 'Lunch', 'Guitar', 'Reading'].map((t, i) => did(`d${i}`, t, D, `${10 + i}:00`, 50 - i * 10)), did('w', 'Tidied', D, undefined, 60));
  assert.deepEqual(await rows(e), [['Run', '50m'], ['Shopping', '40m'], ['Tidied', '1h'], ['Other things', '1h'], ['Not known', '13h 12m']]);
});

const weeks = async (e: Host) => (await time(e)).weeks, MON = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'];
test('six whole weeks: an average over the days that were seen, a week with gaps that says so, and one without data that is no zero', async () => {
  const e = life(); put(e, DEEP, ...MON.flatMap((m, w) => (w === 3 ? [] : Array.from({ length: w === 1 ? 2 : 5 }, (_, i) => deep(addDays(m, i), 100 + w * 10)))), deep(D, 300), deep('2026-12-14', 300)); const [d, a] = (await weeks(e)).rows;
  assert.deepEqual(d.weeks.map((x) => [x.date, x.text, x.days, !!x.missing]), [['2 Nov', '1h 40', '5 days', false], ['9 Nov', undefined, '2 days', true], ['16 Nov', '2h 00', '5 days', false], ['23 Nov', undefined, undefined, true], ['30 Nov', '2h 20', '5 days', false], ['7 Dec', '2h 30', '5 days', false]]);
  assert.deepEqual([d.weeks[3].said, d.weeks[1].said, d.right], ['Week of 23 November: no data.', 'Week of 9 November: only two days on record.', 'goal: 3h']); assert.deepEqual((await weeks(e)).axis, ['2 Nov', '9', '16', '23', '30', '7 Dec']);
  assert.deepEqual([a.id, a.weeks, a.note], ['takes', [], 'Nothing on record in these weeks.']); assert.equal((await weeks(e)).rows.length, 2, 'two trends and no third'); assert.doesNotMatch(JSON.stringify(await weeks(e)), /better|worse|more than|less than|%|streak|sleep/i);
});
test('one week is said and not drawn, and a week in the middle of which it began is no whole one', async () => {
  const e = life(); put(e, DEEP, ...[0, 1, 2, 3].map((i) => deep(addDays('2026-12-07', i), 60))); const [d] = (await weeks(e)).rows; assert.deepEqual([d.weeks, d.note], [[], 'One week so far, that of 7 December: 1h a day, over four days.']);
  const o = life(); put(o, DEEP, deep('2026-12-09', 60), deep('2026-12-10', 60), deep('2026-12-11', 60)); assert.deepEqual([(await weeks(o)).rows, (await weeks(o)).note], [[], 'Your first whole week stands here on Monday 21 December.']);
  const p = life(); put(p, DEEP, deep('2026-12-16', 60)); assert.equal((await weeks(p)).note, 'Your first whole week stands here on Monday 28 December.', 'the second day, as it is drawn');
  const q = life(); await q.take([phone(D, false, [app(D, 'Instagram', 'social', ['13:05', '13:25'])])], none); assert.equal((await weeks(q)).note, 'Your first whole week stands here on Monday 28 December.', 'also where only today was seen');
});
test('the apps of six weeks: a day that nobody read is none, and one that was read without them is a true zero', async () => {
  const e = life(); await e.take([...MON.slice(3).flatMap((m, w) => Array.from({ length: 4 + w }, (_, i) => { const d = addDays(m, i); return phone(d, true, i ? [app(d, 'Instagram', 'social', ['20:00', '21:00']), app(d, 'Slack', 'productivity', ['10:00', '12:00'])] : []); }))], none);
  const [d, a] = (await weeks(e)).rows; assert.equal(d.note, 'Nothing on record in these weeks.'); assert.deepEqual(a.weeks.map((x) => [x.text, x.days]), [[undefined, undefined], [undefined, undefined], [undefined, undefined], ['45m', '4 days'], ['48m', '5 days'], ['50m', '6 days']]); assert.equal(a.right, 'Instagram');
});
test('on a second device the phone’s days are there, and it says why today’s apps are not', async () => {
  const e = life({ kind: 'web' }); await e.take([phone('2026-12-16', true, [app('2026-12-16', 'Instagram', 'social', ['20:00', '20:30'])])], none); const t = await time(e); assert.match(t.later!, /once the day is over/); assert.equal(t.phone, undefined);
  const o = await time(life({ kind: 'web' })); assert.equal(o.later, undefined); assert.match(o.phone!.line, /only be seen by the phone app/);
});
