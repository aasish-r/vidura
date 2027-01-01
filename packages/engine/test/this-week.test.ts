// Hours of work that are named for some days hold for those days, and the usual ones come back by themselves (docs/decisions/257). Said on Monday 28 December 2026 at eight, in an empty app. Invented people.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type Act, type Life, life as begin } from './acted.ts';
import { online, version } from './version.ts';

const DAYS = [1, 2, 3, 4, 5], USUAL: Act = { do: 'work_hours', on: DAYS, time: '09:00', end: '17:00' }, WEEK: Act = { ...USUAL, end: '19:00', day: '2026-12-28', until: '2027-01-01' };
const SITE: Act = { do: 'choice', what: 'Meridian website', kind: 'go', n: 50, unit: 'h', until: '2027-01-08' };
const empty = (on = true): Promise<Life> => begin('2026-12-28T08:00', on ? { someDays: true } : {}), life = async (): Promise<Life> => { const l = await empty(); await l.say('I work Monday to Friday, 9 to 5', [USUAL]); return l; };
type Store = Life['e']['store'];
/** The hours that hold: "28 09:00 600". */
const hours = (s: Store, a = '2026-12-28', b = '2027-01-08'): string[] => s.between(a, b).filter((h) => s.find(h.thing)?.give === 'hold' && h.state === 'planned').map((h) => `${h.when.day.slice(8)} ${h.when.start!.slice(11)} ${h.when.minutes}`);
const week = (n: number, at = '09:00'): string[] => ['28', '29', '30', '31', '01'].map((d) => `${d} ${at} ${n}`), next = (n: number): string[] => ['04', '05', '06', '07', '08'].map((d) => `${d} 09:00 ${n}`);
/** What the page of the week draws as work. */
const drawn = async (l: Life, day: string): Promise<string[]> => (await l.e.once('week', { day })).days.flatMap((d) => d.blocks.filter((b) => b.name === 'Work').map((b) => b.time!));
const usual = (l: Life) => l.e.store.things('rhythm').filter((t) => t.give === 'hold' && !t.forDays && t.state !== 'dropped').map((t) => t.rule);

test('from an empty app: "This week I work until 7" is on the page of this week, the next week is as before, the answer names both, and one Undo takes it back', async () => {
  const l = await life(), was = usual(l), t = await l.say('This week I work until 7', [WEEK]); assert.equal(t.line, 'This week until 19:00. From Monday as before.');
  assert.deepEqual(await drawn(l, '2026-12-28'), Array(5).fill('09:00 – 19:00')); assert.deepEqual(await drawn(l, '2027-01-04'), Array(5).fill('09:00 – 17:00')); assert.deepEqual(usual(l), was, 'the usual hours are not touched');
  const page = await l.e.once('task', { id: l.e.store.things('rhythm').find((x) => x.forDays)!.id }); assert.deepEqual(page.facts.slice(0, 2).map((f) => f.value), ['Mon, Tue, Wed, Thu, Fri, 09:00 to 19:00', 'today to Fri 1 Jan']);
  assert.match(JSON.stringify(t), /"Work"[^}]*for some days/, 'and the card under the answer does not say that it repeats');
  await l.undo(t); assert.deepEqual(await drawn(l, '2026-12-28'), Array(5).fill('09:00 – 17:00')); l.e.stop();
});
test('each stretch holds on its own days, and the answer says which', async () => {
  const cases: [string, Act, string, string[]][] = [
    ['Tomorrow I work until 1', { do: 'work_hours', time: '09:00', end: '13:00', day: '2026-12-29' }, 'Tomorrow until 13:00. From Wednesday as before.', ['28 09:00 480', '29 09:00 240', '30 09:00 480', '31 09:00 480', '01 09:00 480', ...next(480)]],
    ['Until Wednesday I start at 8 and stop at 6', { do: 'work_hours', time: '08:00', end: '18:00', until: '2026-12-30' }, 'Today to Wednesday, 08:00 to 18:00. From Thursday as before.', ['28 08:00 600', '29 08:00 600', '30 08:00 600', '31 09:00 480', '01 09:00 480', ...next(480)]],
    ['Next week until 6', { ...USUAL, end: '18:00', day: '2027-01-04', until: '2027-01-10' }, 'Next week until 18:00. From Mon 11 Jan as before.', [...week(480), ...next(540)]],
    ['Saturday 10 to 1', { do: 'work_hours', time: '10:00', end: '13:00', day: '2027-01-02' }, 'Saturday, 10:00 to 13:00. From Mon 4 Jan as before.', [...week(480), '02 10:00 180', ...next(480)]],
    ['Tuesday and Thursday until 8', { do: 'work_hours', on: [2, 4], time: '09:00', end: '20:00', day: '2026-12-29', until: '2026-12-31' }, 'Tomorrow and Thursday until 20:00. From Friday as before.', ['28 09:00 480', '29 09:00 660', '30 09:00 480', '31 09:00 660', '01 09:00 480', ...next(480)]],
  ];
  for (const [said, act, line, is] of cases) { const l = await life(), t = await l.say(said, [act]); assert.equal(t.line, line); assert.deepEqual(hours(l.e.store), is, said); await l.undo(t); assert.deepEqual(hours(l.e.store), [...week(480), ...next(480)]); l.e.stop(); }
  const l = await life(); assert.equal((await l.say('The 12th to the 16th until 7', [{ do: 'work_hours', time: '09:00', end: '19:00', day: '2027-01-12', until: '2027-01-16' }])).line, 'Tue 12 Jan to Fri 15 Jan until 19:00. From Mon 18 Jan as before.'); l.e.stop();
});
test('said in the middle of the week it holds from that day, and days that are over keep what they had; a stretch that is over changes nothing', async () => {
  const l = await life(); l.to('2026-12-30T12:00'); assert.equal((await l.say('This week until 7', [WEEK])).line, 'This week until 19:00. From Monday as before.'); assert.deepEqual(hours(l.e.store), ['28 09:00 480', '29 09:00 480', '30 09:00 600', '31 09:00 600', '01 09:00 600', ...next(480)]);
  const t = await l.say('Last week until 7', [{ ...WEEK, day: '2026-12-21', until: '2026-12-25' }]); assert.equal(t.change, undefined); assert.match(t.line!, /could not change that/); l.e.stop();
});
test('"from now on" changes the usual hours, and what was named for some days stays and is said', async () => {
  const l = await life(); await l.say('This week until 7', [WEEK]); const t = await l.say('From now on I work until 6', [{ ...USUAL, end: '18:00' }]); assert.equal(t.line, 'Work, Monday to Friday, 09:00 to 18:00. The other hours that you named for days up to Fri 1 Jan stay.'); assert.deepEqual(hours(l.e.store), [...week(600), ...next(540)]);
  const m = await life(); assert.equal((await m.say('From now on until 6', [{ ...USUAL, end: '18:00', from: '2026-12-28' }])).line, 'Work, Monday to Friday, 09:00 to 18:00.'); assert.ok(m.e.store.things('rhythm').every((x) => !x.forDays)); l.e.stop(); m.e.stop();
});
test('usual hours and two stretches in one sentence are one change, and the later sentence holds where two meet', async () => {
  const l = await empty(), t = await l.say('I work 9 to 5, this week until 7 and next week until 6', [USUAL, WEEK, { ...USUAL, end: '18:00', day: '2027-01-04', until: '2027-01-08' }]); assert.equal(t.line, 'Work, Monday to Friday, 09:00 to 17:00. This week until 19:00. Next week until 18:00. From Mon 11 Jan as before.'); assert.deepEqual(hours(l.e.store), [...week(600), ...next(540)]);
  await l.say('This week until 8', [{ ...WEEK, end: '20:00' }]); await l.say('Tomorrow until 1', [{ do: 'work_hours', time: '09:00', end: '13:00', day: '2026-12-29' }]); assert.deepEqual(hours(l.e.store, '2026-12-28', '2027-01-01'), ['28 09:00 660', '29 09:00 240', '30 09:00 660', '31 09:00 660', '01 09:00 660']);
  const m = await empty(); const u = await m.say('usual and this week', [USUAL, WEEK]); await m.undo(u); assert.deepEqual(hours(m.e.store), []); l.e.stop(); m.e.stop();
});
test('two parts of one day, said for this week, both hold', async () => {
  const l = await life(); await l.say('This week 9 to 12 and 2 to 7', [{ ...WEEK, end: '12:00' }, { ...WEEK, time: '14:00' }]); assert.deepEqual(hours(l.e.store, '2026-12-28', '2026-12-29'), ['28 09:00 180', '28 14:00 300', '29 09:00 180', '29 14:00 300']); l.e.stop();
});
test('a look ahead counts the same hours: more this week, as many as before in the next', async () => {
  const free = async (...first: Act[]): Promise<{ n: number; line: string; rows: string }> => { const l = await life(); if (first.length) await l.say('hours', first); const { id } = await l.say('Take on the Meridian website, 50 hours, due the 8th?', [SITE]), v = await l.e.once('ahead', { turn: id }); l.e.stop(); return { n: +v.changes.rows.find((r) => r.id === 'free')!.from!.replace(/\D/g, ''), line: v.line, rows: JSON.stringify(v.days) }; };
  const was = await free(), now = await free(WEEK); assert.equal(now.n - was.n, 10, 'two hours more on each of five days'); assert.notEqual(now.rows, was.rows); assert.notEqual(now.line, was.line, 'so it is ready earlier');
  // Where nobody told their usual hours the other days are taken as before, and that is still said.
  const l = await empty(); assert.equal((await l.say('This week until 7', [WEEK])).line, 'This week, 09:00 to 19:00.'); const { id } = await l.say('Take on the Meridian website?', [SITE]), v = await l.e.once('ahead', { turn: id }); assert.equal(+v.changes.rows.find((r) => r.id === 'free')!.from!.replace(/\D/g, ''), now.n); assert.match(JSON.stringify(v), /eight hours|8 hours a day|9:00 to 17:00/, 'and the hours that were taken are named'); l.e.stop();
});
test('a day off stays one: taken before, it is said; taken in such a week, it stays when the hours are taken back', async () => {
  const l = await life(); await l.say('No work on Wednesday', [{ do: 'drop', of: 'Work', day: '2026-12-30' }]); assert.equal((await l.say('This week until 7', [WEEK])).line, 'This week until 19:00. Wednesday stays free. From Monday as before.'); assert.deepEqual(hours(l.e.store, '2026-12-28', '2027-01-01'), week(600).filter((x) => !x.startsWith('30')));
  assert.equal((await l.say('I do work on Wednesday, 10 to 12', [{ do: 'work_hours', time: '10:00', end: '12:00', day: '2026-12-30' }])).line, 'Wednesday, 10:00 to 12:00. From Thursday as before.'); assert.ok(hours(l.e.store).includes('30 10:00 120')); l.e.stop();
  const m = await life(), t = await m.say('This week until 7', [WEEK]); await m.say('No work tomorrow', [{ do: 'drop', of: 'Work', day: '2026-12-29' }]); assert.deepEqual(hours(m.e.store, '2026-12-28', '2026-12-30'), ['28 09:00 600', '30 09:00 600']); await m.undo(t); assert.deepEqual(hours(m.e.store, '2026-12-28', '2026-12-30'), ['28 09:00 480', '30 09:00 480']); m.e.stop();
});
test('the AI hears of one work and of the usual hours, and "no work any more" ends both', async () => {
  const l = await life(); await l.say('This week until 7', [WEEK]); await l.say('hm', []); const { open, hours: told } = l.sent.at(-1)!.input; assert.equal(open.split('\n').filter((x) => /Work/.test(x)).length, 1, open); assert.match(told, /Monday to Friday 09:00 to 17:00/); await l.say('I do not work any more', [{ do: 'drop', of: 'Work' }]); assert.deepEqual(hours(l.e.store), []); l.e.stop();
});

const meet = (...all: Life[]): void => { const s = all.map((l) => l.e.store.snapshot()); for (const l of all) { for (const x of s) l.e.store.join(x); l.e.tick(); } };
test('two devices: what one names for this week the other draws, also where it is switched off there; named on both while apart, the later one holds on both and none is lost', async () => {
  const a = await life(), b = await empty(false); meet(a, b); a.to('2026-12-28T10:00'); b.to('2026-12-28T11:00'); await a.say('This week until 7', [WEEK]); meet(a, b); assert.deepEqual(hours(b.e.store), [...week(600), ...next(480)]); assert.deepEqual(await drawn(b, '2026-12-28'), Array(5).fill('09:00 – 19:00'));
  const c = await life(), d = await empty(); meet(c, d); c.to('2026-12-28T10:00'); d.to('2026-12-28T11:00'); await c.say('This week until 7', [WEEK]); await d.say('This week until 8', [{ ...WEEK, end: '20:00' }]); await c.say('From now on until 6', [{ ...USUAL, end: '18:00' }]); meet(c, d);
  for (const l of [c, d]) { assert.deepEqual(hours(l.e.store), [...week(660), ...next(540)]); assert.equal(l.e.store.things('rhythm').filter((t) => t.forDays).length, 2, 'both are on record'); } assert.equal(c.e.store.face(), d.e.store.face()); for (const l of [a, b, c, d]) l.e.stop();
});
test('switched off, such hours become the usual ones as before, and nothing is written that an older version could not read', async () => {
  const l = await empty(false), t = await l.say('This week until 7', [WEEK]); assert.match(t.line!, /These are now your usual hours/); assert.ok([...l.e.store.recs.values()].every((r) => r.format === undefined)); l.e.stop();
});
const old = await version(online()), knows = +/^export const FORMAT = (\d+);/m.exec(readFileSync(`${old.at}/packages/core/src/schema.ts`, 'utf8'))![1] >= 3;   // such a record is marked with 3; a newer format of something else says nothing about it
test('the version that is online beside ours: it goes on with the usual hours, says why, writes nothing over such a record, and changes to the usual hours made there arrive', { skip: knows && 'the version that is online reads them' }, async () => {
  const a = await begin('2026-12-28T08:00', {}, old.engine.createEngine as never), b = await empty(); await b.say('I work Monday to Friday, 9 to 5', [USUAL]); await b.say('This week until 7', [WEEK]); meet(a, b); const id = b.e.store.things('rhythm').find((t) => t.forDays)!.id, whole = JSON.stringify(b.e.store.recs.get(id));
  assert.deepEqual(hours(a.e.store), [...week(480), ...next(480)], 'the usual ones, and not both on top of each other'); assert.match(JSON.stringify(await a.e.once('bell', {})), /newer Vidura/); assert.deepEqual(await drawn(a, '2026-12-28'), Array(5).fill('09:00 – 17:00'));
  a.to('2026-12-28T12:00'); b.to('2026-12-28T12:00'); await a.say('I work 10 to 6', [{ ...USUAL, time: '10:00', end: '18:00' }]); meet(a, b); meet(a, b); assert.equal(JSON.stringify(b.e.store.recs.get(id)), whole); assert.equal(JSON.stringify(a.e.store.recs.get(id)), whole);
  assert.deepEqual(hours(b.e.store, '2026-12-28', '2027-01-04'), [...week(600), '04 10:00 480']); assert.deepEqual(hours(a.e.store, '2026-12-28', '2027-01-04'), [...week(480, '10:00'), '04 10:00 480']); a.e.stop(); b.e.stop();
});
