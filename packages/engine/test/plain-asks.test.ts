// What is asked in the first week is answered from the records, by the device: the figures are its own, nothing on record is said to be no zero, and of a tablet only the marks are told (#172).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';
import { hearing, type Said } from './read-as.ts';

const at = (w: string) => Date.parse(`${w}:00+05:30`);
async function life() {
  let now = at('2027-01-04T10:15'); const h = hearing(), e = createEngine({ clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  return { e, h, say: (...acts: Said[]) => h.say(e, 'said', ...acts), to: (w: string) => { now = at(w); e.tick(); } };
}
test('what goes to the model that words an answer about money is the sum of the days that were asked, and nothing on record is no zero', async () => {
  const l = await life(); await l.say({ do: 'spend', what: 'Lunch', sum: '400' }, { do: 'spend', what: 'Auto', sum: '80' }); l.to('2027-01-12T10:00'); await l.say({ do: 'spend', what: 'Tea', sum: '250' });
  const ask = async (day: `${number}-${number}-${number}`, until: `${number}-${number}-${number}`) => { l.h.asked.length = 0; const t = await l.say({ do: 'ask_records', kind: 'spent', day, until }); return `${t.line} ${JSON.stringify(t.lists ?? [])} ${JSON.stringify(l.h.asked.filter((x) => x.job === 'recall'))}`; };
  assert.match(await ask('2027-01-11', '2027-01-17'), /₹250/); const last = await ask('2027-01-04', '2027-01-10'); assert.match(last, /₹480/); assert.doesNotMatch(last, /250/); assert.match(await ask('2027-01-01', '2027-01-31'), /₹730/); assert.doesNotMatch(await ask('2026-12-01', '2026-12-31'), /₹|\b0\b.*spent/);
});
test('the tablets of a week: what is marked, left out and not marked, each with its day, and never "not taken"', async () => {
  const l = await life(); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [...medicine('BP tablet', '09:00')])); const MED = { of: 'BP tablet' };
  l.to('2027-01-05T09:10'); await l.say({ do: 'done', medicine: 'yes', ...MED }); l.to('2027-01-06T09:12'); await l.say({ do: 'done', medicine: 'yes', ...MED }); l.to('2027-01-07T09:12'); await l.say({ do: 'drop', medicine: 'yes', kind: 'missed', ...MED }); l.to('2027-01-09T07:20');
  const ask = async (more: Partial<Said>) => (await l.say({ do: 'ask_records', kind: 'dose', ...MED, ...more })).line!, week = await ask({ day: '2027-01-05', until: '2027-01-10' });
  assert.match(week, /Tue 5, 09:00: marked at 09:10\. BP tablet, Wed 6, 09:00: marked at 09:12\. BP tablet, Thu 7, 09:00: left out\. BP tablet, Fri 8, 09:00: nothing is marked\./); assert.match(week, /I cannot tell whether you took it/); assert.doesNotMatch(week, /Sun 10|not taken/);
  assert.doesNotMatch(await ask({ day: '2027-01-06' }), /Tue 5|Thu 7/); assert.match(await ask({ day: '2026-12-20' }), /I cannot tell/); assert.ok(!l.h.asked.some((x) => x.job === 'recall' || x.job === 'widen_search'), 'and no model words it');
});
