// A medicine that gets another hour (#73, #86, #95): it is moved and not doubled, the other hour rings on, one evening alone stays apart from every day, and no night has two or none unsaid. Said on Tuesday 22 December.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin } from './acted.ts';

const D = '2026-12-22', of = 'Metformin', ONE: Act = { do: 'med_set', name: 'Metformin', times: ['20:00'] }, TWO: Act = { ...ONE, times: ['08:00', '20:00'] }, MORNING: Act = { ...ONE, times: ['08:00'] }, to = (...times: string[]): Act => ({ do: 'med_set', of, times }), tonight = (...times: string[]): Act => ({ do: 'med_set', of, times, day: D, until: D });
const life = async (at: string, set: Act = ONE) => { const l = await begin('2026-12-20T05:00'); await l.say('set', [set]); l.to(`${D}T${at}`); /** What still rings of the next three days, from now on: "22 21:00". */ const next = () => l.open(D, '2026-12-25').map((x) => x.slice(0, 8)).filter((x) => `2026-12-${x.replace(' ', 'T')}` > new Date(l.t.now + 19_800_000).toISOString().slice(0, 16)).slice(0, 3); return { ...l, next }; };

test('to another hour: it is moved and not doubled, an Undo puts it back, and for today alone it is today\'s', async () => {
  const l = await life('06:00'), t = await l.say('Move it to 8 am', [to('08:00')]); assert.deepEqual([l.meds(), l.next()], [['Metformin 08:00'], ['22 08:00', '23 08:00', '24 08:00']]); await l.undo(t); assert.deepEqual(l.next(), ['22 20:00', '23 20:00', '24 20:00']);
  const d = await life('06:00'); await d.say('to 10 pm today', [tonight('22:00')]); assert.deepEqual(d.next(), ['22 22:00', '23 20:00', '24 20:00']);
});
test('what is said of somebody else\'s tablet, or of one that is not on record, never moves or stops one\'s own', async () => {
  const l = await life('10:00'); await l.say('Papa', [{ ...ONE, whose: 'Papa' }]); await l.say('x', [{ do: 'med_set', of: "Papa's Metformin", times: ['19:00'] }]); assert.deepEqual(l.meds(), ['Metformin 20:00', "Papa's Metformin 19:00"]); await l.say('x', [{ do: 'med_stop', of: "Papa's Metformin" }]); assert.deepEqual(l.open('2026-12-23'), ['23 20:00 Metformin']);
  for (const act of [{ do: 'med_stop', name: 'Thyronorm' }, { do: 'med_skip', name: 'Thyronorm', day: D, until: D }, { do: 'med_skip', name: 'BP tablet', whose: 'Papa', day: D, until: D }] as Act[]) { const x = await life('10:00'); await x.say('x', [act]); assert.deepEqual(x.next(), ['22 20:00', '23 20:00', '24 20:00'], JSON.stringify(act)); }
});
test('moved to an hour that is over today: today\'s stays where it was, it rings, and the line says so', async () => {
  const l = await life('10:00'), t = await l.say('to 8 am', [to('08:00')]); assert.deepEqual(l.next(), ['22 20:00', '23 08:00', '24 08:00']); assert.match(t.line!, /today at 20:00/);
  // One at night is of this night: with today's at eight as well it would be two in five hours.
  const night = await life('10:00'); await night.say('to 1 am', [to('01:00')]); assert.deepEqual(night.next(), ['23 01:00', '24 01:00', '25 01:00']);
  // Taken already: nothing of today is left, and nothing rings again today.
  const had = await life('20:10'); await had.say('took it', [{ do: 'med_taken', of }]); await had.say('to 11 pm', [to('23:00')]); assert.deepEqual(had.next(), ['23 23:00', '24 23:00', '25 23:00']);
});
test('another hour, and nobody said "move": instead, or as well: the card shows both ways, and nothing is changed before it is answered', async () => {
  const l = await life('06:00'), t = await l.asks('at 8 am', [{ do: 'med_set', name: 'Metformin', times: ['08:00'] }]), row = t.medicines!.rows[0]; assert.deepEqual([row.how, row.before!.times, row.now.times, row.unsure], ['change', ['20:00'], ['08:00', '20:00'], ['times']]); assert.deepEqual(l.meds(), ['Metformin 20:00']);
  await l.right(t, { key: row.key, times: ['08:00', '20:00'] }); assert.deepEqual(l.meds(), ['Metformin 08:00+20:00']); const m = await life('06:00'), u = await m.asks('at 8 am', [{ do: 'med_set', name: 'Metformin', times: ['08:00'] }]); await m.right(u, { key: 'm1', times: ['08:00'] }); assert.deepEqual(m.meds(), ['Metformin 08:00']);
  const other = await life('06:00'); await other.say('x', [{ do: 'med_set', name: 'Thyronorm', times: ['06:30'] }]); assert.deepEqual(other.meds(), ['Metformin 20:00', 'Thyronorm 06:30'], 'another medicine is none of its hours');
});
test('one of two hours moves, and the other one rings on: for good, and for today', async () => {
  const l = await life('06:00', TWO); await l.say('the morning one to 11', [to('11:00', '20:00')]); assert.deepEqual(l.meds(), ['Metformin 11:00+20:00']); assert.deepEqual(l.open(D), ['22 11:00 Metformin', '22 20:00 Metformin']);
  const day = await life('06:00', TWO); await day.say('the morning one to two today', [tonight('14:00', '20:00')]); assert.deepEqual(day.open(D, '2026-12-23'), ['22 14:00 Metformin', '22 20:00 Metformin', '23 08:00 Metformin', '23 20:00 Metformin']);
});
test('"Stop the morning metformin" stops that one, and the other rings on', async () => {
  const l = await life('10:00', TWO); await l.say('x', [{ do: 'med_stop', of, times: ['08:00'] }]); assert.deepEqual(l.open('2026-12-23', '2026-12-24'), ['23 20:00 Metformin', '24 20:00 Metformin']); assert.ok(l.open(D).includes('22 20:00 Metformin'));
  // Taken already this morning: tonight's was left out for it.
  const had = await life('08:10', TWO); await had.say('took it', [{ do: 'med_taken', of }]); had.to('10:00'); await had.say('no more at 8 am', [{ do: 'med_stop', of, times: ['08:00'] }]); assert.deepEqual(had.all(D), ['22 08:10 Metformin done', '22 20:00 Metformin planned']); assert.deepEqual(had.open('2026-12-23'), ['23 20:00 Metformin']);
  const all = await life('10:00', TWO); await all.say('x', [{ do: 'med_stop', of }]); assert.deepEqual(all.next(), [], 'with no hour it is the whole of it');
  // An hour that it does not have stops none of them.
  const none = await life('10:00', TWO), t = await none.asks('x', [{ do: 'med_skip', of, times: ['14:00'], day: D }]); assert.ok(t.medicines!.rows[0].lacks.includes('times')); await none.right(t); assert.deepEqual(none.next(), ['22 20:00', '23 08:00', '23 20:00']);
});
test('"I will skip it tonight", said in the morning, leaves out tonight\'s and not this morning\'s', async () => {
  const l = await life('07:30', TWO); await l.say('x', [{ do: 'med_skip', of, day: D, until: D, times: ['20:00'] }]); assert.deepEqual(l.all(D), ['22 08:00 Metformin planned', '22 20:00 Metformin skipped']);
  const did = await life('20:30', TWO); await did.say('I skipped it', [{ do: 'med_missed', of }]); assert.deepEqual(did.all(D).at(-1), '22 20:00 Metformin skipped', 'what is over is about the last one that was due');
  const night = await begin('2026-12-20T05:00'); await night.say('set', [{ do: 'med_set', name: 'Telma', times: ['00:30'] }]); night.to(`${D}T00:40`); await night.say('I skipped it', [{ do: 'med_missed', of: 'Telma' }]); assert.deepEqual(night.all('2026-12-21', D), ['21 00:30 Telma planned', '22 00:30 Telma skipped'], 'at 00:40 the one of 00:30, and not the one of the night before');
});
test('"the evening one", where only a single evening has one: that one moves, and the daily one stays (#86, row 13)', async () => {
  const l = await life('10:00', MORNING); await l.say('at 8 pm today too', [tonight('08:00', '20:00')]); assert.deepEqual(l.next(), ['22 20:00', '23 08:00', '24 08:00']); const t = await l.say('the evening one to 9 pm', [tonight('21:00')]); assert.deepEqual(l.next(), ['22 21:00', '23 08:00', '24 08:00'], t.line); await l.undo(t); assert.deepEqual(l.next(), ['22 20:00', '23 08:00', '24 08:00']);
  const m = await life('10:00', MORNING); await m.say('at 8 pm today too', [tonight('08:00', '20:00')]); await m.say('the morning one to 9', [to('09:00')]); assert.deepEqual(m.next(), ['22 20:00', '23 09:00', '24 09:00'], 'the daily one moves, and tonight\'s stays');
});
test('a single evening is not moved where it would fall silent: to an hour that is over, or on a card that is tapped too late', async () => {
  for (const [now, at] of [['10:00', '09:00'], ['19:00', '18:00']]) { const l = await life('10:00', MORNING); await l.say('at 8 pm today too', [tonight('08:00', '20:00')]); l.to(now); await l.say('x', [tonight(at)]); assert.deepEqual(l.next(), ['22 20:00', '23 08:00', '24 08:00'], at); }
  const late = await life('10:00'), t = await late.asks('to 9 pm today', [tonight('21:00')]); late.to('21:30'); const was = late.all(D); await late.right(t); assert.deepEqual(late.all(D), was); assert.deepEqual(late.next(), ['23 20:00', '24 20:00', '25 20:00']);
});
test('"No, 9 pm" right after puts right the hour of that medicine, on its card, and a piece of its own name is no new name', async () => {
  for (const act of [{ do: 'med_set', of, times: ['21:00'] }, { do: 'correct', of, time: '21:00' }, { do: 'correct', time: '21:00' }] as Act[]) { const l = await life('10:00'); await l.say('Metformin at 7 pm', [to('19:00')]); const t = await l.say('No, 9 pm', [act]); assert.deepEqual([l.meds(), l.next()[0]], [['Metformin 21:00'], '22 21:00'], `${JSON.stringify(act)}: ${t.line}`); }
  const d = await begin(`${D}T10:00`); await d.say('Vitamin D', [{ do: 'med_set', name: 'Vitamin D', times: ['20:00'] }]); await d.say('No, 9 pm', [{ do: 'med_set', of: 'Vitamin D', name: 'Vitamin', times: ['21:00'] }]); assert.equal(d.meds().length, 1); assert.equal(d.open(D).length, 1);
});
test('said with something else: what became of the dose is told too, and not only of the bread (#86, rows 23 and 30)', async () => {
  const l = await life('10:00'), t = await l.asks('to 10 pm today, and buy bread', [tonight('22:00'), { do: 'task', what: 'Buy bread' }]); assert.ok(l.things('task').includes('Buy bread')); assert.deepEqual(l.next()[0], '22 20:00'); await l.right(t); const line = (await l.turn(t.id)).line!; assert.match(line, /bread/i); assert.match(line, /stands|22:00/); assert.equal(l.next()[0], '22 22:00');
});
test('taken at eight, or put to ten for today, and then "to 1 am": the night has one dose (#95, e and f)', async () => {
  const f = await life('20:05'); await f.say('took it', [{ do: 'med_taken', of }]); f.to('22:00'); await f.say('to 1 am', [to('01:00')]); assert.deepEqual(f.open(D, '2026-12-24'), ['24 01:00 Metformin'], 'none tonight, for tonight\'s is taken');
  const e = await life('10:00'); await e.say('10 pm today', [tonight('22:00')]); await e.say('to 1 am', [to('01:00')]); const own = e.open(D, '2026-12-24').filter((x) => x < '23 04:00'); assert.equal(own.length, 1, own.join());
  const ok = await life('10:00'); await ok.say('to 1 am', [to('01:00')]); assert.deepEqual(ok.next()[0], '23 01:00');
});
test('ten today, and then every day at nine: one of them rings today and not both, and the line says which where it is not nine (#95, d)', async () => {
  const l = await life('10:00'); await l.say('10 pm today', [tonight('22:00')]); const t = await l.say('every day at nine', [{ ...to('21:00'), every: 'day' }]), today = l.open(D); assert.equal(today.length, 1); assert.deepEqual(l.next().slice(1), ['23 21:00', '24 21:00']); if (today[0] !== '22 21:00 Metformin') assert.match(t.line!, /today at 22:00/);
  const own = await life('10:00'), u = await own.say('to 9 pm', [to('21:00')]); assert.doesNotMatch(u.line ?? '', /today/i);
});
