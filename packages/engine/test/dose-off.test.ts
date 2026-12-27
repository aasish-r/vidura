// A medicine that is stopped or left out at another time than now (board, 7983456026). "Stop Metformin from February" ended it today, "No Metformin next week" left out tonight's, and "from 5 January to 7 January" left out one dose.
// The rule: the card says the first and the last day, nothing ends before "Right", and exactly those days are silent. Said on Tuesday 22 December at ten.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Day } from '@vidura/core';
import { type Act, life as begin } from './acted.ts';

const TODAY = '2026-12-22', END = addDays(TODAY, 119), M: Act = { do: 'med_set', name: 'Metformin', times: ['20:00'] }, TWO: Act = { ...M, times: ['08:00', '20:00'] }, of = 'Metformin';
const stop = (m: Act = {}): Act => ({ do: 'med_stop', of, ...m }), skip = (day?: string, until?: string, m: Act = {}): Act => ({ do: 'med_skip', of, ...(day ? { day } : {}), ...(until ? { until } : {}), ...m });
const days = (a: Day, b: Day): Day[] => { const out: Day[] = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };
async function life(set: Act = M, at = '10:00') {
  const l = await begin('2026-12-01T05:00'); await l.say('set', [set]); l.to(`${TODAY}T${at}`);
  /** The days, of the 120 that come, on which one still rings at this hour. */
  const on = (h = '20:00') => days(TODAY, END).filter((d) => l.open(d).some((x) => x.includes(` ${h} `))); return { ...l, on, off: (h?: string) => { const all = new Set(on(h)); return days(TODAY, END).filter((d) => !all.has(d)); } };
}
const once = (l: Awaited<ReturnType<typeof life>>) => assert.ok(days(TODAY, END).every((d) => l.open(d).length < 2), 'no day rings twice');

test('a stop or a pause that is not simply now is said back with its days, and nothing changes before "Right"', async () => {
  for (const [act, a, b] of [[stop({ day: '2027-02-01' }), '2027-02-01', END], [stop({ day: '2026-12-23' }), '2026-12-23', END], [stop({ until: '2027-01-05' }), '2027-01-06', END], [stop({ until: TODAY }), '2026-12-23', END], [skip('2026-12-28', '2027-01-03'), '2026-12-28', '2027-01-03'], [skip(TODAY, '2026-12-24'), TODAY, '2026-12-24'], [skip('2026-12-25', '2026-12-25'), '2026-12-25', '2026-12-25'], [skip('2026-12-25'), '2026-12-25', undefined], [skip('2027-02-01', '2027-02-28'), '2027-02-01', '2027-02-28']] as [Act, Day, Day | undefined][]) {
    const l = await life(), name = JSON.stringify(act), was = await l.rung(), t = await l.asks('x', [act]), row = t.medicines!.rows[0]; assert.deepEqual(l.off(), [], `${name}: before the yes`); assert.deepEqual((await l.rung()).filter((x) => /Metformin/.test(x)), was.filter((x) => /Metformin/.test(x)), name); if (act.do === 'med_skip') assert.equal(row.pause?.first, a, name);
    assert.ok((await l.right(t)).ok, name); assert.deepEqual(l.off(), days(a, b ?? (act.until ? act.until : l.off().at(-1)!)), name); if (!b) assert.ok(l.off().length > 0);
    await l.undo(await l.turn(t.id)); assert.deepEqual(l.off(), [], `${name}: Undo`);
    const no = await life(), q = await no.asks('x', [act]); await no.e.run({ do: 'medicines', turn: q.id, rows: [] } as never); assert.deepEqual(no.off(), [], `${name}: not now`);
  }
});
test('what nobody understood is asked and never now: days that are turned round or over stop nothing', async () => {
  for (const act of [skip('2027-01-07', '2027-01-05'), skip('2026-11-20', '2026-11-25')]) { const l = await life(), t = await l.asks('x', [act]); if (t.medicines) await l.right(t); assert.deepEqual(l.off(), [], JSON.stringify(act)); }
});
test('one of two hours goes only where it is named, and the other rings on', async () => {
  const a = await life(TWO); await a.say('x', [skip('2026-12-28', '2027-01-03', { times: ['20:00'] })]); assert.deepEqual(a.off('20:00'), days('2026-12-28', '2027-01-03')); assert.deepEqual(a.off('08:00'), []);
  const b = await life(TWO); await b.say('x', [stop({ day: '2027-02-01', times: ['08:00'] })]); assert.deepEqual(b.off('08:00'), days('2027-02-01', END)); assert.deepEqual(b.off('20:00'), []);
  const both = await life(TWO); await both.say('x', [skip('2026-12-28', '2027-01-03')]); for (const at of ['08:00', '20:00']) assert.deepEqual(both.off(at), days('2026-12-28', '2027-01-03'));
});
test('stopping adds no day: a last day that stands is never put later, and only days with a dose are left out', async () => {
  const l = await life({ ...M, until: '2027-01-10' }), was = l.on(); const t = await l.asks('x', [stop({ day: '2027-02-01' })]); await l.right(t); assert.deepEqual(l.on(), was);
  const two = await life({ ...M, until: '2027-01-10' }); await two.say('x', [skip('2027-01-09', '2027-01-15')]); assert.deepEqual(two.on(), days(TODAY, '2027-01-08'));
  const w = await life({ ...M, every: 'week', on: [1] }), all = w.on(); assert.equal(all[0], '2026-12-28'); await w.say('x', [skip('2026-12-28', '2027-01-03')]); assert.deepEqual(w.on(), all.slice(1));
  const f = await life({ ...M, every: 'week', on: [1] }), before = f.on(); await f.say('x', [skip('2026-12-25', '2026-12-25')]); assert.deepEqual(f.on(), before);
});
test('today is the last one, or today and tomorrow: what is said back is what goes, also when tonight\'s has rung already', async () => {
  const l = await life(); await l.say('x', [stop({ until: TODAY })]); assert.deepEqual(l.off(), days('2026-12-23', END)); const late = await life(M, '20:05'); await late.say('x', [skip(TODAY, '2026-12-23')]); assert.deepEqual(late.off(), days(TODAY, '2026-12-23')); assert.ok(!(await late.rung()).some((x) => x.startsWith('12-22') && /Metformin/.test(x)));
  const next = await life(M, '20:05'); await next.say('x', [stop({ day: '2026-12-23' })]); assert.deepEqual(next.on(), [TODAY], 'and one that is not in it rings on');
});
test('set again or started again, the days that were left out ring, once each, and a course is not made longer', async () => {
  const l = await life(); await l.say('x', [skip('2026-12-28', '2027-01-03')]); await l.say('every day at eight', [{ ...M, of, every: 'day' }]); assert.deepEqual(l.off(), []); once(l);
  const plain = await life(); await plain.say('x', [skip('2026-12-28', '2027-01-03')]); await plain.say('at eight', [{ ...M, of }]); assert.deepEqual(plain.off(), days('2026-12-28', '2027-01-03'), 'its hour alone lifts no pause that is still to come'); const now = await life(); await now.say('x', [skip(TODAY, '2026-12-26')]); await now.say('at eight', [{ ...M, of }]); assert.deepEqual(now.off(), [], 'and one that is on is over');
  const later = await life(); await later.say('x', [skip(TODAY, '2026-12-24')]); await later.say('again from Thursday', [{ ...M, of, day: '2026-12-24' }]); assert.deepEqual(later.off(), days(TODAY, '2026-12-23'), 'from the day that is said, and not before'); once(later);
  const feb = await life(); await feb.say('x', [stop({ day: '2027-02-01' })]); await feb.say('as before', [{ ...M, of, every: 'day' }]); once(feb); assert.ok(feb.on().includes('2027-01-31'));
  const course = await life({ ...M, until: '2026-12-30' }), was = course.on(); await course.say('again', [{ ...M, of }]); assert.deepEqual(course.on(), was);
});
test('an answer that names an hour names the next ring as well, where days are left out', async () => {
  const l = await life(); await l.say('x', [skip(TODAY, '2026-12-26')]); const t = await l.say('nine', [{ do: 'med_set', of, times: ['21:00'] }]); assert.match(t.line!, /rings next on Sun 27 (?:Dec )?at 21:00/); assert.deepEqual(l.off('21:00'), days(TODAY, '2026-12-26'));
});
test('the strength in a name is no day, and the other medicine rings on', async () => {
  const l = await begin('2026-12-01T05:00'); await l.say('set', [{ do: 'med_set', name: 'Telma 25', times: ['20:00'] }, { do: 'med_set', name: 'Thyronorm', times: ['07:00'] }]); l.to(`${TODAY}T10:00`); await l.say('x', [{ do: 'med_stop', of: 'Telma 25', day: '2027-02-01' }]);
  assert.deepEqual(l.open('2027-01-31', '2027-02-01'), ['01 07:00 Thyronorm', '31 07:00 Thyronorm', '31 20:00 Telma 25']);
});
test('two medicines are left out on different days: each has its own, a day that is named for one is never the other one\'s, and tonight\'s rings', async () => {
  const l = await begin('2026-12-01T05:00'); await l.say('set', [M, { do: 'med_set', name: 'Thyronorm', times: ['07:00'] }]); l.to(`${TODAY}T10:00`); await l.say('x', [skip('2026-12-23', '2026-12-23'), { do: 'med_skip', of: 'Thyronorm', day: '2026-12-24', until: '2026-12-24' }]);
  assert.deepEqual(l.open(TODAY, '2026-12-25'), ['22 07:00 Thyronorm', '22 20:00 Metformin', '23 07:00 Thyronorm', '24 20:00 Metformin', '25 07:00 Thyronorm', '25 20:00 Metformin']);
});
test('"every day at nine except on the 25th", of one that is not on record yet: both parts stand on the card, and that day is silent', async () => {
  const B: Act = { do: 'med_set', name: 'BP tablet', times: ['09:00'] }, off = (day: string, until = day): Act => ({ do: 'med_skip', name: 'BP tablet', day, until }), rings = async (...acts: Act[]) => { const l = await begin(`${TODAY}T08:00`), t = await l.asks('x', acts); assert.deepEqual(l.open(TODAY, '2026-12-31'), []); await l.right(t); return l.open(TODAY, '2026-12-31').map((x) => x.slice(0, 2)).join(' '); };
  assert.equal(await rings(B, off('2026-12-25')), '22 23 24 26 27 28 29 30 31'); assert.equal(await rings(B, off('2026-12-28', '2026-12-30')), '22 23 24 25 26 27 31'); assert.equal(await rings(B, off(TODAY)), '23 24 25 26 27 28 29 30 31'); assert.equal(await rings({ ...B, until: '2026-12-26' }, off('2026-12-24')), '22 23 25 26'); assert.equal(await rings(B, { do: 'med_stop', name: 'BP tablet', day: '2026-12-28' }), '22 23 24 25 26 27'); assert.equal(await rings(B, off('2026-12-24'), off('2026-12-27')), '22 23 25 26 28 29 30 31');
});
test('what is left out or stopped and is on no record makes no card for a new one', async () => {
  for (const act of [{ do: 'med_skip', name: 'Thyronorm', day: TODAY, until: TODAY, times: ['20:00'] }, { do: 'med_stop', name: 'Thyronorm' }] as Act[]) { const l = await life(), was = l.on(), t = await l.asks('x', [act]); assert.equal(t.medicines, undefined); assert.ok(t.line); assert.deepEqual([l.on(), l.meds().length], [was, 1]); }
  for (const act of [{ do: 'med_skip', name: 'metformin', day: TODAY, until: TODAY }, { do: 'med_stop', name: 'Metformin' }] as Act[]) { const l = await life(), t = await l.asks('x', [act]); assert.equal(t.medicines!.rows[0].how, act.do === 'med_skip' ? 'pause' : 'end', 'and by its own name it is the one on record'); await l.right(t); assert.deepEqual(l.open(TODAY), []); }
});
