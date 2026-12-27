// A question about a dose never becomes a ring or a mark, and no hour is ever added to a medicine by the phone (issue 44). Said on Thursday 17 December at 16:40, with Thyronorm at 13:00 on record.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin, type Life } from './acted.ts';

const D = '2026-12-17', T: Act = { do: 'med_set', name: 'Thyronorm', times: ['13:00'] }, of = 'Thyronorm';
const life = async () => { const l = await begin('2026-12-10T05:00'); await l.say('set', [T]); l.to(`${D}T16:40`); return l; };
const face = async (l: Life) => [l.meds(), l.all(D, '2026-12-24'), (await l.rung((x) => !!x.about?.startsWith('dose@')))];

test('a question about a dose changes nothing and rings nothing, whatever the AI took it for', async () => {
  for (const act of [{ do: 'cannot', kind: 'medical', what: 'Two more tablets now' }, { do: 'choice', of, what: 'Stop Thyronorm today', kind: 'skip' }, { do: 'choice', what: 'Two more tablets', kind: 'go', medicine: 'yes' }, { do: 'ask_records', kind: 'dose', of }, { do: 'ask_records', kind: 'medicines' }, { do: 'med_doubt', of, what: 'May I take two more?' }] as Act[]) { const l = await life(), was = await face(l), t = await l.say('Can I take two more now', [act]); assert.deepEqual(await face(l), was, JSON.stringify(act)); assert.ok(!t.medicines, JSON.stringify(act)); assert.ok(t.line || t.question || t.futures, JSON.stringify(t)); }
});
test('may I take it, stop it or change it: it is said who can answer, and nothing is weighed', async () => {
  for (const act of [{ do: 'cannot', kind: 'medical' }, { do: 'choice', of, what: 'Stop Thyronorm', kind: 'skip' }, { do: 'choice', what: 'Two more tablets', kind: 'go', medicine: 'yes' }] as Act[]) { const l = await life(), t = await l.say('May I', [act]); assert.equal(t.futures, undefined, JSON.stringify(act)); assert.match(t.line ?? '', /pharmacist|doctor/, JSON.stringify(act)); }
});
test('no hour is added to a medicine: the card says that it is missing, "Right" files nothing before there is one, and then exactly that one rings', async () => {
  for (const act of [{ do: 'med_set', name: 'BP tablet' }, { do: 'med_set', name: 'BP tablet', what: 'at night' }, { do: 'med_set', name: 'Metformin', what: 'twice a day' }] as Act[]) {
    const l = await life(), was = l.open(D, '2026-12-24'), t = await l.asks('x', [act]), row = t.medicines!.rows[0]; assert.deepEqual(row.lacks, ['times']); assert.deepEqual(row.now.times, []); await l.right(t); assert.deepEqual(l.open(D, '2026-12-24'), was, 'and nothing was filed');
    assert.ok((await l.right(t, { key: row.key, times: ['21:15'] })).ok); assert.deepEqual(l.open('2026-12-18'), ['18 13:00 Thyronorm', `18 21:15 ${act.name}`]);
  }
});
test('moved to a part of the day, and no hour was said: the dose stays where it is', async () => {
  const l = await life(), was = l.open(D, '2026-12-24'); await l.say('to the morning', [{ do: 'med_set', of, what: 'to the morning' }]); assert.deepEqual(l.open(D, '2026-12-24'), was);
});
test('a word that may be no medicine has to be looked at before it rings, and a no files nothing', async () => {
  const l = await life(), t = await l.asks('Korvanil at 8 pm', [{ do: 'med_set', name: 'Korvanil', times: ['20:00'] }], { sure: false }), row = t.medicines!.rows[0]; assert.deepEqual(row.unsure, ['name']); assert.deepEqual(l.meds(), ['Thyronorm 13:00']);
  await l.e.run({ do: 'choose', turn: t.id, key: 'leave' } as never); assert.deepEqual(l.meds(), ['Thyronorm 13:00']); const m = await life(), u = await m.asks('Korvanil at 8 pm', [{ do: 'med_set', name: 'Korvanil', times: ['20:00'] }], { sure: false }); assert.ok((await m.right(u, { key: u.medicines!.rows[0].key, name: 'Korvanil' })).ok); assert.deepEqual(m.meds(), ['Korvanil 20:00', 'Thyronorm 13:00']);
});
test('no word says a day, so it is every day, and with a day it is that day alone', async () => {
  const l = await life(); await l.say('x', [{ do: 'med_set', name: 'Pantop', times: ['20:00'] }, { do: 'med_set', name: 'Crocin', times: ['21:00'], day: D, until: D }]); assert.deepEqual(l.open(D, '2026-12-19'), ['17 20:00 Pantop', '17 21:00 Crocin', '18 13:00 Thyronorm', '18 20:00 Pantop', '19 13:00 Thyronorm', '19 20:00 Pantop'].concat(l.open(D).filter((x) => /Thyr/.test(x))).sort());
});
