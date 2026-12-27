// One tablet in the place of another, one strength and not the other, and a pause (#164, rows 3, 7 and 9). The new one was lost or offered with no hour, or both rang.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { inPlace } from '../../assistant/src/in-place.ts'; import { createEngine } from '../src/host.ts';

type A = Record<string, string>; const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }, daily = (what: string, time: string): A => ({ do: 'task', what, time, repeat: 'daily' });
/** `acts`: what a model reads. None: the phone is alone. */
async function life(said: string, acts: A[] | undefined, before: string[] = []) {
  let now = Date.parse('2026-12-28T10:00:00+05:30');
  const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job) => (job === 'understand' && acts ? { ok: true as const, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false as const, why: 'late' as const }) });
  await e.run({ do: 'connect', source: 'model', on: false }); for (const s of before) { assert.equal((await e.say(s)).state, 'done', s); now += 60_000; }
  await e.run({ do: 'connect', source: 'model', on: !!acts }); const t = await e.say(said); await e.idle(); return { e, t, rings: e.store.things('rhythm').map((r) => `${r.name} ${r.rule!.at}`).sort() };
}
test('which one goes and which one comes is read from the words', () => {
  for (const [said, now, old] of [
    ['Switch from Telma to Ecosprin at 8 am', 'Take Ecosprin at 8 am', 'Telma'], ['Instead of Telma the doctor gave me Ecosprin at 9 pm', 'Take Ecosprin at 9 pm', 'Telma'], ["Telma didn't help, doc gave Ecosprin, 9 pm", 'Take Ecosprin, 9 pm', 'Telma'], ['The doctor replaced Telma 40 with Telma 80 at 9 am', 'Take Telma 80 at 9 am', 'Telma 40'],
    ['Take Ecosprin instead of Telma at 9 pm', 'Take Ecosprin at 9 pm', 'Telma'], ['Telma 40 not Telma 80 at 9 am', 'Take Telma 40 at 9 am', undefined], ['Instead of Zorvex the doctor gave me Xyzol at 9 pm', 'Take Xyzol at 9 pm', 'Zorvex'],
  ] as const) assert.deepEqual(inPlace(said), { said: now, ...(old ? { old } : {}) }, said);
  for (const said of ['Switch from Netflix to Prime at 8 pm', 'Tea instead of coffee at 5 pm', 'Move Telma from 9 to 10 am', 'Telma at 9 am, not tonight', 'Telma not today at 9 am', 'Take Telma at 9 am', 'Not Telma at 9 am but Ecosprin at 9 pm']) assert.equal(inPlace(said), undefined, said);
});
test('the new one rings every day, and the old one, where it is on record, is asked about and rings on until then', async () => {
  for (const [said, acts] of [
    ['Instead of Telma the doctor gave me Ecosprin at 9 pm', [daily('Telma', '21:00'), daily('Ecosprin', '21:00')]], ['Instead of Telma the doctor gave me Ecosprin at 9 pm', [daily('Ecosprin', '21:00')]], ['Telma didnt help, doc gave Ecosprin, 9 pm', [daily('Telma', '21:00'), daily('Ecosprin', '21:00')]],
    ['Doctor changed Telma to Ecosprin at 9 pm', [{ do: 'task', what: 'Doctor changed Telma to Ecosprin', time: '21:00' }]], ['Take Ecosprin instead of Telma at 9 pm', [daily('Take Ecosprin instead of Telma', '21:00')]],
  ] as [string, A[]][]) {
    assert.deepEqual((await life(said, acts)).rings, ['Ecosprin 21:00'], said);
    const { t, rings } = await life(said, acts, ['Telma at 9 am every day']); assert.deepEqual(rings, ['Ecosprin 21:00', 'Telma 09:00'], said); assert.match(t.question?.text ?? '', /Telma still rings/, said);
  }
});
test('with two names that nobody knows, only the new one rings', async () => {
  const { t, rings } = await life('Instead of Zorvex the doctor gave me Xyzol at 9 pm', [daily('Zorvex', '21:00'), daily('Xyzol', '21:00')]); assert.deepEqual(rings, ['Xyzol 21:00']); assert.match(t.question?.text ?? '', /Is Xyzol a medicine/);
});
test('"Telma 40 not Telma 80 at 9 am" has its hour, also without a model', async () => { for (const acts of [undefined, [daily('Telma 40', '09:00')]]) assert.deepEqual((await life('Telma 40 not Telma 80 at 9 am', acts)).rings, ['Telma 40 09:00']); });
test('"Pause Telma until 5 January" is a pause, however it is read, and never a reminder of that name', async () => {
  for (const acts of [undefined, [{ do: 'task', what: 'Pause Telma', until: '2027-01-05' }], [{ do: 'drop', what: 'Telma', until: '2027-01-05' }]]) { const { t, rings } = await life('Pause Telma until 5 January', acts, ['Telma at 9 am every day']); assert.deepEqual(rings, ['Telma 09:00']); assert.match(t.question?.text ?? '', /Telma: off from Tue 29 Dec to Tue 5 Jan 2027/); }
  const { t, rings } = await life('Pause Telma until 5 January', [{ do: 'task', what: 'Pause Telma', until: '2027-01-05' }]); assert.deepEqual([t.question, rings], [undefined, []]);
});
const ONE = { do: 'task', what: 'Switch from Zorvex to Xyzol', time: '08:00' }, had = async (first: string, said: string, acts: A[] | undefined) => {
  let now = Date.parse('2026-12-28T10:00:00+05:30');
  const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job) => (job === 'understand' && acts ? { ok: true as const, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false as const, why: 'late' as const }) });
  await e.run({ do: 'connect', source: 'model', on: false }); const b = await e.say(first); if (b.question) await e.run({ do: 'choose', turn: b.id, key: b.question.options[0].key }); await e.idle(); now += 60_000;
  await e.run({ do: 'connect', source: 'model', on: !!acts }); const t = await e.say(said); await e.idle(); return { t, rings: e.store.things('rhythm').map((r) => `${r.name} ${r.rule!.at}`).sort() };
};
test('a name that is on record is known, though no list has it (#159)', async () => {
  for (const [said, acts, at] of [
    ['Switch from Zorvex to Xyzol at 8 am', [ONE], '08:00'], ['Take Xyzol instead of Zorvex every day at 9 pm', [daily('Take Xyzol instead of Zorvex', '21:00')], '21:00'], ['Take Xyzol in place of Zorvex every day at 9 pm', [daily('Xyzol', '21:00')], '21:00'], ['Replace Zorvex with Xyzol at 8 am', [{ do: 'task', what: 'Replace Zorvex with Xyzol', time: '08:00' }], '08:00'],
  ] as [string, A[], string][]) { const { t, rings } = await had('Take Zorvex every day at 8 am', said, acts); assert.deepEqual(rings, [`Xyzol ${at}`, 'Zorvex 08:00'], said); assert.match(t.question?.text ?? '', /Zorvex still rings/, said); }
  // The phone alone does not ring for a name that nobody knows, and there is always a button with the hour.
  for (const said of ['Switch from Zorvex to Xyzol at 8 am', 'Take Xyzol instead of Zorvex every day at 9 pm']) { const { t, rings } = await had('Take Zorvex every day at 8 am', said, undefined); assert.deepEqual(rings, ['Zorvex 08:00'], said); assert.ok(t.question?.options.some((o) => /^\d\d:00, every day/.test(o.label)), said); }
});
test('where only Kiran takes the one that goes, the one that comes is Kiran\'s too, and the answer says so', async () => {
  const { t, rings } = await had('Give Kiran Telma every day at 8 am', 'Switch from Telma to Ecosprin at 8 am', [{ do: 'task', what: 'Switch from Telma to Ecosprin', time: '08:00' }]); assert.deepEqual(rings, ["Kiran's Ecosprin 08:00", "Kiran's Telma 08:00"]); assert.match(t.line ?? '', /^Kiran's Ecosprin/); assert.ok(t.question);
});
test('tea instead of coffee is no tablet', async () => { const { t, rings } = await had('Take Telma every day at 8 am', 'Tea instead of coffee at 5 pm every day', [daily('Tea', '17:00')]); assert.deepEqual(rings, ['Tea 17:00', 'Telma 08:00']); assert.equal(t.question, undefined); });
