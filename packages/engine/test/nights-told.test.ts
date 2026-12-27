// Somebody ill counts the nights they are up, and shows the number to a doctor (#180). The readings are what the real model made of such sentences on 27 December, given here as they were. No model is asked in this file.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

type A = Record<string, string>;
const BLANK = { do: 'log', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }, SET = "I want to count the nights I'm up and any blood, nothing else.";
/** Saturday 9 January, a quarter past ten in the morning. */
async function life(model: boolean, set = SET) {
  let t = Date.parse('2027-01-09T10:15:00Z'), acts: A[] = [], asked = 0; const e = createEngine({ rules: true, clock: () => (t += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Europe/London', locale: 'en-GB', place: () => ({ kind: 'phone' as const }), relay: (async (job: string) => { if (job !== 'understand') return { ok: false, why: 'late' }; asked++; return { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } }; }) as never });
  await e.run({ do: 'connect', source: 'model', on: false }); await e.say(set); if (model) await e.run({ do: 'connect', source: 'model', on: true });
  const on = (name: RegExp): string[] => { const s = e.ctx().s, line = [...s.things()].find((x) => x.line?.unit === 'count' && name.test(x.name)); return [...s.haps()].filter((h) => h.effects.some((f) => f.thing === line?.id)).map((h) => `${h.when.day.slice(5)} ${h.effects.find((f) => f.thing === line?.id)!.n}`).sort(); };
  return { e, say: async (s: string, a: A[] = []) => { acts = a; t += 60_000; const x = await e.say(s); await e.idle(); return x; }, nights: () => on(/^Nights/), blood: () => on(/^Blood/), asked: () => asked, others: () => [...e.ctx().s.things()].filter((x) => x.line && x.state !== 'dropped').map((x) => x.name).sort(), [Symbol.dispose]: () => e.stop() };
}
const UP: A = { what: 'up', day: 'yesterday' };

test('a night that was told stands on the counter somebody made, with a model and without one, and the question has the number', async () => {
  for (const model of [true, false]) {
    using l = await life(model);
    await l.say('Thursday I was up six times in the night, some blood, I was tired.', [{ what: 'woke up', amount: '6', day: 'thu', time: 'night' }, { what: 'blood', day: 'thu' }]); assert.deepEqual([l.nights(), l.blood()], [['01-07 1'], ['01-07 1']], `model ${model}`);
    await l.say('Last night I was up four times, no blood.', [{ what: 'up at night', amount: '4', day: 'yesterday', time: 'night' }]); assert.deepEqual([l.nights(), l.blood()], [['01-07 1', '01-08 1'], ['01-07 1']], 'four times is one night, and no blood is none');
    assert.match((await l.say('Friday I was up again, ten to four', [{ what: 'up', day: 'fri', time: '22:00', until: '04:00' }])).line!, /Fri 8 is counted already/); assert.equal(l.nights().length, 2);
    assert.equal((await l.say('How many nights have I been up this week?')).line, "Nights I'm up, this week: 2, counted from what you told me."); assert.deepEqual(l.others(), ['Blood', "Nights I'm up"], 'no line of its own beside the counter');
  }
});
test('a night is counted in the words people have for it, and two days are two nights', async () => {
  for (const [s, days] of [['Up again last night', ['01-08']], ['I woke up twice last night', ['01-08']], ['I got up four times in the night', ['01-08']], ['I was up at 3', ['01-08']], ['Thursday night I was up, ten to four', ['01-07']], ['I was up all night with the baby on Tuesday and Wednesday', ['01-05', '01-06']], ['I was up last night because of the heat', ['01-08']], ['I was up with no sleep last night', ['01-08']]] as const) for (const model of [true, false]) { using l = await life(model); await l.say(s, [UP]); assert.deepEqual(l.nights(), days.map((d) => `${d} 1`), `${s}, model ${model}`); }
});
test('what is no such night is not counted: another meaning, a no, somebody else, what is still to come, a morning', async () => {
  for (const s of ['I was up on the roof last night', 'I picked up milk last night', 'I was not up last night, no blood', "I wasn't up last night", 'Asha was up last night', 'I will be up tonight', 'I think I was up last night', 'I was up at 7 on Friday', 'If I was up last night I would say it', 'No way I was up last night', 'It is not true that I was up last night', 'Should I count that I was up last night?', 'I am usually up at night']) for (const model of [true, false]) { using l = await life(model); await l.say(s, [{ do: 'note', what: 'a note' }]); assert.deepEqual([l.nights(), l.blood()], [[], []], `${s}, model ${model}`); }
  using l = await life(true); assert.match((await l.say('I was up on Friday', [{ what: 'thing', day: 'today' }])).line!, /I have not counted that under “Nights I'm up”/, 'where nobody can tell, the answer says so'); assert.deepEqual(l.nights(), []);
});
test('the rest of the sentence is done as before, an Undo takes the night along, and the name of the counter goes to nobody', async () => {
  using l = await life(true); const t = await l.say('I was up last night and call Asha tomorrow', [UP, { do: 'task', what: 'call Asha', day: 'tomorrow' }]); assert.deepEqual(l.nights(), ['01-08 1']); assert.ok([...l.e.ctx().s.things('task')].some((x) => /Asha/.test(x.name))); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(l.nights(), []);
  using m = await life(true); await m.say('Last night I was up four times and my back hurt', [{ what: 'up at night', amount: '4', day: 'yesterday', time: 'night' }, { what: 'back pain', day: 'yesterday' }]); assert.deepEqual(m.nights(), ['01-08 1'], 'what the model made of the night is not counted beside it');
  const n = l.asked(); await l.say('Last night I was up four times, no blood.'); assert.equal(l.asked(), n, 'a sentence that is all about it needs nobody'); assert.deepEqual(l.nights(), ['01-08 1']);
});
test('beside a medicine the night is never in its way: the dose goes its own road, and the answer says that the night was not counted', async () => {
  using l = await life(false); await l.e.say('Metformin at 8 pm every day'); const t = await l.say('I was up last night and I took my Metformin'); assert.deepEqual(l.nights(), []); assert.match(`${t.line ?? ''} ${t.question?.text ?? ''}`, /Metformin|not counted the night/); assert.doesNotMatch(t.line ?? '', /did not understand “I took/);
});
test('who counts something else sees no difference', async () => {
  using l = await life(true, 'Count my coffees'); await l.say('I was up last night', [{ what: 'up at night', day: 'yesterday' }]); assert.deepEqual(l.nights(), []); assert.ok(l.asked() > 0);
});
