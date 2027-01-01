// What is said of a medicine is held against the records before anything is written (#88, proposal 038). What becomes of today's dose, of what was taken, and of the night is held here (#86, #95).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '@vidura/core';
import * as fc from 'fast-check';
import { type Act, clockOf, life as begin, type Life } from './acted.ts';

const D = '2026-12-23', M = 'Metformin', set = (times: string[], more: Act = {}): Act => ({ do: 'task', medicine: 'yes', name: M, times: times as never, ...more }), to = (times: string[], more: Act = {}): Act => ({ do: 'move', medicine: 'yes', of: M, times: times as never, ...more }), today = { day: D, until: D } as const, took: Act = { do: 'done', medicine: 'yes', of: M }, off: Act = { do: 'drop', medicine: 'yes', of: M, ...today }, end: Act = { do: 'drop', medicine: 'yes', of: M };
/** Metformin stands since the 21st. Then each act at its hour of the 23rd. */
async function life(times: string[], ...steps: [at: string, act: Act][]): Promise<Life & { lines: string[] }> { const l = await begin('2026-12-21T05:00'), lines: string[] = []; await l.say('metformin', [set(times)]); for (const [at, act] of steps) { l.to(at.length > 5 ? at : `${D}T${at}`); lines.push((await l.say('x', [act])).line ?? ''); } return Object.assign(l, { lines }); }
/** From the 23rd on: "23 20:00", with what became of it where it is not simply due. */
const days = (l: Life, n = 2) => l.all(D, addDays(D, n)).map((x) => x.replace(` ${M}`, '').replace(' planned', ''));
/** The next rings on the phone, each dose once. */
const next = async (l: Life, n = 2, since = 0) => (await l.agenda()).entries.filter((x) => x.about?.startsWith('dose@') && x.id.endsWith('/0') && x.at > since).slice(0, n).map((x) => clockOf(x.at).slice(8).replace('T', ' '));

test('what was said is what rings, today too: the table of hours, one by one', async () => {
  for (const [why, times, steps, want, rings] of [
    ['later today', ['20:00'], [['10:00', to(['21:00'])]], ['23 21:00', '24 21:00', '25 21:00'], ['23 21:00', '24 21:00']],
    ['an hour that is over today: today\'s stays where it was, and rings', ['20:00'], [['10:00', to(['09:00'])]], ['23 20:00', '24 09:00', '25 09:00'], ['23 20:00', '24 09:00']],
    ['the same, when it has rung and waits', ['20:00'], [['20:05', to(['09:00'])]], ['23 20:00', '24 09:00', '25 09:00'], ['23 20:00', '24 09:00']],
    ['it rang and was not taken: it goes to an hour that is ahead', ['20:00'], [['20:05', to(['21:00'])]], ['23 21:00', '24 21:00', '25 21:00'], ['23 21:00', '24 21:00']],
    ['one of two moves, and the other rings on', ['08:00', '20:00'], [['10:00', { do: 'move', of: M, time: '21:00' }]], ['23 08:00', '23 21:00', '24 08:00', '24 21:00', '25 08:00', '25 21:00'], ['23 21:00', '24 08:00']],
    ['one more', ['20:00'], [['20:05', took], ['20:07', to(['20:00', '22:00'])]], ['23 20:05 done', '23 22:00', '24 20:00', '24 22:00', '25 20:00', '25 22:00'], ['23 22:00', '24 20:00']],
    ['today alone', ['20:00'], [['10:00', to(['22:00'], today)]], ['23 22:00', '24 20:00', '25 20:00'], ['23 22:00', '24 20:00']],
    ['today alone, and then every day at nine: today\'s stays where it was put', ['20:00'], [['10:00', to(['22:00'], today)], ['10:01', to(['09:00'])]], ['23 22:00', '24 09:00', '25 09:00'], ['23 22:00', '24 09:00']],
    ['tomorrow alone', ['20:00'], [['10:00', to(['09:00'], { day: '2026-12-24', until: '2026-12-24' })]], ['23 20:00', '24 09:00', '25 20:00'], ['23 20:00', '24 09:00']],
    ['one at night is this night\'s', ['20:00'], [['10:00', to(['01:00'])]], ['24 01:00', '25 01:00'], ['24 01:00', '25 01:00']],
    ['stopped and set again', ['20:00'], [['10:00', end], ['10:01', set(['20:00'])]], ['23 20:00', '24 20:00', '25 20:00'], ['23 20:00', '24 20:00']],
    ['one hour of two ends', ['08:00', '20:00'], [['06:00', { ...end, times: ['08:00'] }]], ['23 20:00', '24 20:00', '25 20:00'], ['23 20:00', '24 20:00']],
  ] as [string, string[], [string, Act][], string[], string[]][]) { const l = await life(times, ...steps); assert.deepEqual(days(l), want, why); assert.deepEqual(await next(l), rings, why); assert.equal(l.meds().length, 1, why); l.e.stop(); }
});
test('a dose is never put to an hour that is over: nothing is written, and it rings as before', async () => {
  const l = await life(['20:00']); l.to(`${D}T20:05`); const was = days(l), t = await l.say('at 9 today', [to(['09:00'], today)]); assert.match(t.line!, /could not change/); assert.equal(t.change, undefined); assert.deepEqual(days(l), was); assert.equal((await next(l))[0], '23 20:00');
});
test('one that was taken stays as it was taken, whatever hour is set after it, and does not ring again', async () => {
  const l = await life(['08:00'], ['08:05', took], ['10:00', to(['11:00'])]); assert.deepEqual(days(l), ['23 08:05 done', '24 11:00', '25 11:00']); assert.match(l.lines[1], /Next: tomorrow at 11:00/);
  const m = await life(['08:00', '20:00'], ['08:05', took], ['20:05', took], ['20:07', to(['09:00', '22:00'])]); assert.deepEqual(days(m, 1), ['23 08:05 done', '23 20:05 done', '24 09:00', '24 22:00']);
  const n = await life(['20:00']); n.to(`${D}T10:00`); await n.say('had it, and 11 from now on', [{ ...took, times: ['20:00'], time: '10:00' }, to(['11:00'])]); assert.deepEqual(days(n), ['23 10:00 done', '24 11:00', '25 11:00'], 'both in one sentence');
});
test('the night has one dose and not two: taken at eight or put to ten for today, and then "every day at one", or stopped and set anew', async () => {
  for (const [steps, want] of [[[['20:05', took], ['20:10', to(['01:00'])]], ['23 20:05 done', '24 01:00 skipped', '25 01:00']], [[['10:00', to(['22:00'], today)], ['10:01', to(['01:00'])]], ['23 22:00', '24 01:00 skipped', '25 01:00']], [[['10:00', to(['01:00'])], ['10:01', to(['22:00'], today)]], ['23 22:00', '25 01:00']], [[['20:05', took], ['20:06', end], ['20:07', set(['21:00'])]], ['23 20:05 done', '23 21:00 skipped', '24 21:00', '25 21:00']]] as [[string, Act][], string[]][]) {
    const l = await life(['20:00'], ...steps); assert.deepEqual(days(l), want); const [first] = await next(l), at = /Next: (today|tomorrow|Friday) at (\d\d:\d\d)\.$/.exec(l.lines.at(-1)!); if (steps.at(-1)![1].until) continue; assert.ok(at, `it is said when it rings next: ${l.lines.at(-1)}`); assert.equal(`${{ today: '23', tomorrow: '24' }[at[1]] ?? '25'} ${at[2]}`, first);
  }
  const early = await life(['08:00', '20:00'], ['08:05', took], ['12:00', to(['21:00'])]); assert.deepEqual(days(early, 1), ['23 08:05 done', '23 21:00', '24 21:00'], 'the one of the morning takes none from the evening');
});
test('from one at night back to the evening, when that hour is over: nothing rings tonight, and it is said when it rings next', async () => {
  const l = await life(['01:00'], ['22:00', to(['20:00'])]); assert.deepEqual(await next(l), ['24 20:00', '25 20:00']);
  const m = await life(['20:00'], ['10:00', to(['01:00'])], ['10:05', to(['20:00'])]); assert.deepEqual(await next(m), ['23 20:00', '24 20:00'], 'before that hour the evening has its dose');
});
test('a dose that was left out rings again when that is said: set again as it stands, or for these days, and never made longer or ended by it', async () => {
  for (const act of [set(['20:00']), to(['20:00'], today)]) { const l = await life(['20:00'], ['10:00', off]); assert.deepEqual(days(l), ['23 20:00 skipped', '24 20:00', '25 20:00']); l.to(`${D}T10:01`); const t = await l.say('I will take it after all', [act]); assert.ok(t.change, t.line); assert.deepEqual(days(l), ['23 20:00', '24 20:00', '25 20:00']); assert.deepEqual(l.meds(), ['Metformin 20:00']); await l.undo(t); assert.deepEqual(days(l), ['23 20:00 skipped', '24 20:00', '25 20:00']); }
  const l = await life(['20:00'], ['10:00', off], ['10:01', to(['22:00'], today)]); assert.deepEqual(days(l), ['23 22:00', '24 20:00', '25 20:00']);
  const week = await life(['20:00'], ['10:00', { ...off, until: '2026-12-30' }], ['10:01', set(['20:00'])]); assert.deepEqual(days(week, 8).length, 9); assert.ok(days(week, 8).every((x) => !/skipped/.test(x)));
  const later = await life(['20:00'], ['10:00', { ...off, day: '2026-12-25', until: '2026-12-26' }], ['10:01', set(['20:00'])]); assert.deepEqual(days(later, 4), ['23 20:00', '24 20:00', '25 20:00 skipped', '26 20:00 skipped', '27 20:00'], 'days without it that begin later stay');
  const over = await life(['20:00'], ['20:00', { ...off }], ['20:30', set(['20:00'])]); assert.deepEqual(await next(over), ['24 20:00', '25 20:00'], 'an hour that is over does not come back');
});
test('left out today, and then another hour for every day: today stays off, and it is said when it rings next', async () => {
  const l = await life(['20:00'], ['10:00', off], ['10:01', to(['22:00'])]); assert.deepEqual(days(l), ['23 20:00 skipped', '24 22:00', '25 22:00']); assert.match(l.lines[1], /Next: tomorrow at 22:00\.$/);
});
test('of one medicine everything that was said is done, or nothing, and what has nothing to do with it is kept', async () => {
  const l = await life(['08:00', '20:00']); l.to(`${D}T06:00`); const was = days(l), t = await l.say('both, and milk', [to(['08:00'], { dose: '1 tablet' }), to(['20:00'], { dose: '1 tablet', on: [9] as never }), { do: 'task', what: 'Buy milk' }]); if (t.state === 'asking') assert.deepEqual(days(l), was); assert.equal(new Set(days(l)).size, days(l).length); assert.deepEqual(l.things('task'), ['Buy milk']);
});
test('a correction never gives a medicine the name of another one, and an hour alone is its hour', async () => {
  const two = async () => { const l = await life(['20:00']); await l.say('thyronorm', [{ do: 'task', medicine: 'yes', name: 'Thyronorm', times: ['07:00'] }]); l.to(`${D}T06:00`); await l.say('metformin at nine', [to(['21:00'])]); return l; };
  // The model gives no sign, and what was said last was a medicine.
  for (const act of [{ do: 'correct', what: 'Thyronorm' }, { do: 'correct', day: '2026-12-24' }] as Act[]) { const l = await two(), was = l.meds(), t = await l.asks('no, ten', [act]); assert.equal(t.change, undefined, JSON.stringify(act)); assert.deepEqual(l.meds(), was, JSON.stringify(act)); }
  const m = await two(); await m.say('no, ten', [{ do: 'correct', time: '22:00' }]); assert.deepEqual(m.meds(), ['Metformin 22:00', 'Thyronorm 07:00']);
  const l = await two();
  await l.say('no, it is glycomet, at ten', [to(['22:00'], { name: 'Glycomet' })]); assert.deepEqual(l.meds(), ['Glycomet 22:00', 'Thyronorm 07:00'], 'a wrong name and another hour are put right in one sentence');
});
test("one day's becomes every day's: one record, and no double; taken back, that evening is as it was", async () => {
  const l = await begin(`${D}T06:00`); await l.say('dolo today', [set(['20:00'], today)]); assert.deepEqual(await next(l), ['23 20:00']); const t = await l.say('every day', [set(['20:00'], { every: 'day' })]); assert.ok(t.change, t.line); assert.deepEqual(days(l), ['23 20:00', '24 20:00', '25 20:00']); assert.equal(l.meds().length, 1); await l.undo(t); assert.deepEqual(days(l), ['23 20:00']);
  const w = await begin(`${D}T06:00`); await w.say('sundays', [set(['09:00'], { every: 'week', on: [0] })]); const q = await w.say('every day now', [to(['09:00'], { every: 'day' })]); assert.match(q.question!.text, /is taken Sun\. Every day from now on\?/); assert.deepEqual(days(w), [], 'seven times as much is asked first'); await w.tap(q, 'daily'); assert.deepEqual(days(w), ['23 09:00', '24 09:00', '25 09:00']); assert.equal(w.meds().length, 1);
});
test('a course that gets another last day, or none, is still one record and rings once', async () => {
  const l = await begin(`${D}T06:00`); await l.say('until the 25th', [set(['09:00'], { until: '2026-12-25' })]); await l.say('until the 28th', [to(['09:00'], { until: '2026-12-28' })]); assert.deepEqual(days(l, 20), ['23', '24', '25', '26', '27', '28'].map((d) => `${d} 09:00`)); assert.equal(l.meds().length, 1);
  await l.say('the last one is on the 26th', [{ do: 'drop', medicine: 'yes', of: M, from: '2026-12-27' }]); assert.deepEqual(days(l, 20), ['23', '24', '25', '26'].map((d) => `${d} 09:00`));
});
test('two Undos in a row bring back what stood first, and one of an older change leaves what was said since', async () => {
  const l = await life(['20:00'], ['10:00', off]); const was = days(l); const a = await l.say('at 21', [to(['21:00'])]), b = await l.say('at 22', [to(['22:00'])]); await l.undo(b); await l.undo(a); assert.deepEqual(days(l), was);
  const m = await life(['20:00']); m.to(`${D}T10:00`); const c = await m.say('at 21', [to(['21:00'])]); await m.say('at 22', [to(['22:00'])]); await m.undo(c); assert.deepEqual(days(m), ['23 22:00', '24 22:00', '25 22:00'], 'what was said last stands');
});
test('ticked, and the change of before is taken back: the day stays ticked, and it does not ring again', async () => {
  const l = await life(['08:00']); l.to(`${D}T08:01`); const a = await l.say('at 8:30', [to(['08:30'])]); l.to('08:31'); const t = await l.say('taken', [took]); assert.ok(t.change); await l.undo(a); assert.equal(days(l).filter((x) => /done/.test(x)).length, 1, days(l).join()); assert.deepEqual((await next(l))[0], '24 08:00'); await l.undo(t); assert.equal(days(l).filter((x) => x.startsWith('23') && !/skipped/.test(x)).length, 1, 'and with the tick taken back it is open again');
});

/** Every dose of one night, from four in the morning to four, that is due or taken. One of one at night that was taken by day was due the night before. */
const night = (l: Life) => l.all(D, addDays(D, 1)).filter((x) => !/skipped/.test(x) && x.slice(0, 8) >= (/done$/.test(x) ? '23 17:00' : '23 04:00') && x.slice(0, 8) < '24 04:00');
/** Does a new one lie within eight hours of another one, where what was said does not have both? */
const close = (x: string[], before: string[], on: string[]): boolean => { const at = (y: string) => Date.parse(`2026-12-${y.slice(0, 2)}T${y.slice(3, 8)}:00Z`) / 36e5; return x.some((y) => !before.includes(y) && x.some((z) => z !== y && !(on.includes(y.slice(3, 8)) && on.includes(z.slice(3, 8))) && Math.abs(at(z) - at(y)) < 8)); };
test('a tablet of Sundays that was stopped and is named with an hour alone comes back on its own days, and not every day', async () => {
  const l = await begin(`${D}T06:00`), on = () => l.open(D, addDays(D, 20)).map((x) => x.slice(0, 8)); await l.say('sundays', [set(['09:00'], { every: 'week', on: [0] })]); const was = on(); await l.say('stop it', [{ do: 'drop', medicine: 'yes', of: 'Metformin' }]); assert.deepEqual(on(), []); await l.say('again at nine', [set(['09:00'])]); assert.deepEqual(on(), was);
});
test('a tablet of one day a week, put to one at night: it rings this very night, and the week has it once', async () => {
  const l = await begin(`${D}T05:00`); await l.say('wednesdays', [set(['20:00'], { every: 'week', on: [3] })]); assert.deepEqual(l.open(D, addDays(D, 7)).map((x) => x.slice(0, 8)), ['23 20:00', '30 20:00']);
  l.to('19:00'); await l.say('at one', [to(['01:00'])]); const now = l.open(D, addDays(D, 7)).map((x) => x.slice(0, 8)); assert.equal(now.filter((x) => x < '25').length, 1, now.join()); assert.ok((await next(l, 1)).length === 1 && (await next(l, 1))[0] < '25', (await next(l, 1)).join());
});
test('dice: after any changes at any hour of today nothing rings twice, no night gains or loses a dose unsaid, marks stay, and an Undo brings back all of it', async () => {
  const hour = fc.constantFrom('01:00', '08:00', '09:00', '14:00', '20:00', '22:30'), hours = fc.uniqueArray(hour, { minLength: 1, maxLength: 2 }).map((x) => x.sort()), span = fc.constantFrom({}, {}, today, { day: addDays(D, 1), until: addDays(D, 1) }, { day: addDays(D, 2) });
  const act = fc.oneof({ weight: 5, arbitrary: fc.tuple(hours, span).map(([t, s]) => to('until' in s ? t.slice(0, 1) : t, s as Act)) }, { weight: 1, arbitrary: hours.map((t) => set(t)) }, { weight: 2, arbitrary: fc.constant(took) }, { weight: 1, arbitrary: fc.constant<Act>({ do: 'drop', medicine: 'yes', kind: 'missed', of: M }) }, { weight: 2, arbitrary: fc.constant(off) }, { weight: 1, arbitrary: hour.map((t): Act => ({ ...end, times: [t as never] })) });
  await fc.assert(fc.asyncProperty(hours, fc.array(fc.tuple(act, fc.nat(300), fc.constantFrom('', '', 'undo')), { minLength: 1, maxLength: 5 }), fc.constantFrom('05:00', '08:03', '13:00', '20:05'), async (times, steps, at) => {
    const l = await life(times); l.to(`${D}T${at}`); l.t.now += 30_000; const told: string[] = [];
    try {
      for (const [a, wait, back] of steps) {
        l.t.now += wait * 60_000; if (clockOf(l.t.now) >= `${addDays(D, 1)}` || !l.meds().length) return; if (a === took && /^Metformin 01:00( |$)/.test(l.meds()[0])) continue; const before = l.all('2026-12-22', '2026-12-28'), had = night(l), done = before.filter((x) => /done$/.test(x)), was = l.meds(), t = await l.say('x', [a]), after = l.all('2026-12-22', '2026-12-28'), why = `${clockOf(l.t.now)} ${JSON.stringify([times, a, was, t.line, before, after])}\n${told.join('\n')}`; told.push(why.split('\n')[0]);
        const due = after.filter((x) => /planned$/.test(x)); assert.equal(new Set(due).size, due.length, `twice at one minute: ${why}`); assert.ok(l.meds().length <= 1, `one medicine: ${why}`);
        if (!t.change) { assert.deepEqual(after, before, `nothing was said to change: ${why}`); continue; }
        if (a.kind === 'missed') assert.ok(after.filter((x) => /done$/.test(x)).every((x) => done.includes(x)) && after.length === before.length, `a mark is moved: ${why}`); else if (a.do !== 'done') assert.deepEqual(after.filter((x) => /done$/.test(x)), done, `a mark is moved or lost: ${why}`);   // "I did not take it" takes its own mark away
        // A dose of today that is new, or at a new hour, is still to come.
        for (const x of due.filter((y) => !before.includes(y) && y.startsWith('23'))) assert.ok(x.slice(3, 8) > clockOf(l.t.now).slice(11), `in an hour that is over: ${x} ${why}`);
        if ((a.do === 'task' || a.do === 'move') && (a.day ?? D) === D) { const clock = clockOf(l.t.now), now = night(l), on = a.until ? a.times! as string[] : l.meds()[0].split(' ')[1].split('+'), ahead = on.filter((x) => (x < '04:00' ? `${addDays(D, 1)}T${x}` : `${D}T${x}`) > clock).length, n = a.until ? l.meds()[0].split('+').length : Math.min(on.length, ahead + had.filter((x) => /done$/.test(x) || `2026-12-${x.slice(0, 2)}T${x.slice(3, 8)}` <= clock).length); assert.ok(now.length <= Math.max(n, had.length) || !close(now, before, on), `one dose too many tonight: ${why}`); if (now.length < Math.min(n, had.length)) assert.match(t.line!, /rings next|\./, `one less, unsaid: ${why}`); const first = (await next(l, 1, l.t.now))[0], said = /rings next (?:today|on \w+ (\d+)) at (\d\d:\d\d)/.exec(t.line!); if (said && first) assert.equal(`${said[1] ?? '23'} ${said[2]}`, first, why); }
        if (back) { await l.undo(t); assert.deepEqual(l.all('2026-12-22', '2026-12-28'), before, `Undo: ${why}`); }
      }
    } finally { l.e.stop(); }
  }), { numRuns: Number(process.env.RUNS ?? 60) }).catch((e: Error) => { throw new Error(`${e.message}\n${(e.cause as Error | undefined)?.message}`); });
});
