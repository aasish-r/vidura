// A question about a dose never becomes a ring or a mark, and no hour is ever added to a medicine by the phone (issue 44). Said on Thursday 17 December at 16:40, with Thyronorm at 13:00 on record.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin, type Life } from './acted.ts';

const D = '2026-12-17', T: Act = { do: 'task', medicine: 'yes', name: 'Thyronorm', times: ['13:00'] }, of = 'Thyronorm';
const life = async () => { const l = await begin('2026-12-10T05:00'); await l.say('set', [T]); l.to(`${D}T16:40`); return l; };
const face = async (l: Life) => [l.meds(), l.all(D, '2026-12-24'), (await l.rung((x) => !!x.about?.startsWith('dose@')))];

test('a question about a dose changes nothing and rings nothing, whatever the AI took it for', async () => {
  for (const act of [{ do: 'cannot', kind: 'medical', what: 'Two more tablets now' }, { do: 'choice', of, what: 'Stop Thyronorm today', kind: 'skip' }, { do: 'choice', what: 'Two more tablets', kind: 'go', medicine: 'yes' }, { do: 'ask_records', kind: 'dose', of }, { do: 'ask_records', kind: 'medicines' }, { do: 'done', medicine: 'yes', kind: 'doubt', of, what: 'May I take two more?' }] as Act[]) { const l = await life(), was = await face(l), t = await l.say('Can I take two more now', [act]); assert.deepEqual(await face(l), was, JSON.stringify(act)); assert.ok(t.line || t.question || t.futures, JSON.stringify(t)); }
});
test('may I take it, stop it or change it: it is said who can answer, and nothing is weighed', async () => {
  for (const act of [{ do: 'cannot', kind: 'medical' }, { do: 'choice', of, what: 'Stop Thyronorm', kind: 'skip' }, { do: 'choice', what: 'Two more tablets', kind: 'go', medicine: 'yes' }] as Act[]) { const l = await life(), t = await l.say('May I', [act]); assert.equal(t.futures, undefined, JSON.stringify(act)); assert.match(t.line ?? '', /pharmacist|doctor/, JSON.stringify(act)); }
});
test('no hour is added to a medicine: it is asked, nothing is filed before there is one, and then exactly that one rings', async () => {
  for (const act of [{ do: 'task', medicine: 'yes', name: 'BP tablet' }, { do: 'task', medicine: 'yes', name: 'BP tablet', what: 'at night' }, { do: 'task', medicine: 'yes', name: 'Metformin', what: 'twice a day' }] as Act[]) {
    const l = await life(), was = l.open(D, '2026-12-24'), t = await l.asks('x', [act]); assert.equal(t.question?.text, `At what time shall ${act.name} ring?`); assert.deepEqual(l.open(D, '2026-12-24'), was, 'and nothing was filed');
    await l.say('at quarter past nine', [{ ...act, times: ['21:15'] }], { answers: true } as never); assert.equal((await l.turn(t.id)).state, 'done', 'and the question is over'); assert.deepEqual(l.open('2026-12-18'), ['18 13:00 Thyronorm', `18 21:15 ${act.name}`]);
  }
});
