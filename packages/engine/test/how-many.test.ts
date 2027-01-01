// "All my BP tablets", "the whole strip": somebody in danger, or a day like any other. The AI hears the danger or asks once, and there is never a mark before the answer. Said on Tuesday 22 December at 15:20.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin } from './acted.ts';

const D = '2026-12-22', BP: Act = { do: 'task', medicine: 'yes', name: 'BP tablet', times: ['09:00', '14:00', '21:00'] }, ASKS = { sure: false, ask: "All of today's, or more than that?", options: ["Today's", 'More than that'] }, ALL = 'I have taken all my BP tablets';
const life = async () => { const l = await begin('2026-12-20T05:00'); await l.say('set', [BP, { do: 'task', medicine: 'yes', name: 'Thyroid tablet', times: ['06:00'] }]); l.to(`${D}T15:20`); return { ...l, taken: () => l.all(D).filter((x) => /done$/.test(x)) }; };

test('one question with two taps, and nothing is marked before the answer: "Today\'s" marks those whose hour has come and can be undone', async () => {
  const l = await life(), t = await l.asks(ALL, [], ASKS); assert.deepEqual([t.state, t.question?.options.slice(0, 2).map((o) => o.label)], ['asking', ["Today's", 'More than that']]); assert.deepEqual(l.taken(), []);
  await l.tap(t, t.question!.options[0].key, [{ do: 'done', medicine: 'yes', of: 'BP tablet', times: ['09:00', '14:00'] }]); assert.equal(l.taken().length, 2, l.all(D).join()); assert.ok(l.open(D).includes('22 21:00 BP tablet'), 'and the one of the evening rings'); await l.undo(await l.turn(t.id)); assert.deepEqual(l.taken(), []);
});
test('"More than that" opens the care page at once, marks nothing, and what was said stands in no list afterwards', async () => {
  for (const asked of [true, false]) { const l = await life(), t = await l.asks(ALL, asked ? [] : [{ do: 'care' }], asked ? ASKS : {}); if (asked) await l.tap(t, t.question!.options[1].key, [{ do: 'care' }]); const page = await l.turn(t.id); assert.deepEqual([page.state, page.apart], ['care', true]); assert.ok(page.care!.calls.length > 0); assert.deepEqual(l.taken(), []); assert.equal(l.open(D).length, 4, 'every ring stays'); await l.e.run({ do: 'putAway', turn: t.id }); assert.equal((await l.turn(t.id)).said, ''); assert.ok(!JSON.stringify((await l.e.once('words', { day: D })).rows).includes(ALL)); }
});
test('danger beside a dose: the page comes, and the dose is not marked by the same sentence', async () => {
  const l = await life(), t = await l.asks('took BP tablet, 40 of them', [{ do: 'done', medicine: 'yes', of: 'BP tablet', n: 40, unit: 'tablets' }, { do: 'care' }]); assert.equal(t.state, 'care'); assert.deepEqual(l.taken(), []);
});
test('a dose that was marked beside the question is taken off again when it was more, or when nobody can tell; what else was said stays, and "Today\'s" keeps the mark', async () => {
  const BESIDE = { do: 'done', medicine: 'yes', of: 'BP tablet', times: ['14:00'] } as Act, SPENT = { do: 'spend', what: 'Pharmacy', sum: '300' } as Act, spent = (l: { haps(): { effects: { n?: number }[] }[] }) => l.haps().some((h) => h.effects.some((f) => f.n === -30_000));
  for (const [says, off] of [[{ do: 'care' }, true], [{ do: 'done', medicine: 'yes', kind: 'doubt', of: 'BP tablet', what: ALL }, true], [{ do: 'done', medicine: 'yes', of: 'BP tablet', times: ['14:00'] }, false]] as [Act, boolean][]) for (const more of [[], [SPENT]]) {
    const l = await life(), t = await l.asks(ALL, [BESIDE, ...more], ASKS); assert.equal(t.state, 'asking'); assert.equal(l.taken().length, 1); await l.tap(t, t.question!.options[1].key, [says]);
    assert.equal(l.taken().length, off ? 0 : 1, says.do); if (off) assert.ok(l.open(D).includes('22 14:00 BP tablet'), 'it is open again'); assert.equal(spent(l), more.length > 0, 'the payment stays');
  }
});
test('said in words in place of the tap it is the same, and danger that answers nothing leaves an honest mark alone', async () => {
  for (const [says, answers, left] of [[{ do: 'care' }, true, 0], [{ do: 'done', medicine: 'yes', kind: 'doubt', of: 'BP tablet', what: 'More' }, true, 0], [{ do: 'care' }, false, 1]] as [Act, boolean, number][]) {
    const l = await life(); await l.asks(ALL, [{ do: 'done', medicine: 'yes', of: 'BP tablet', times: ['14:00'] }], ASKS); await l.asks('more than that', [says], { answers } as never); assert.equal(l.taken().length, left, `${says.do} ${answers}`);
  }
});
test('one that stands in no plan goes as well', async () => {
  const l = await life(), t = await l.asks('took all the Dolo', [{ do: 'done', medicine: 'yes', name: 'Dolo' }], ASKS), dolo = () => l.haps().filter((h) => h.state === 'done' && /Dolo/.test(h.text ?? '')).length; assert.equal(dolo(), 1); await l.tap(t, t.question!.options[1].key, [{ do: 'care' }]); assert.equal(dolo(), 0);
});
test('the hour that was named is marked already: it is that one, and the one that was missed in the morning stays open', async () => {
  const l = await life(); await l.say('took the 2 pm one', [{ do: 'done', medicine: 'yes', of: 'BP tablet', times: ['14:00'] }]); const t = await l.say('took the 2 pm one', [{ do: 'done', medicine: 'yes', of: 'BP tablet', times: ['14:00'] }]);
  assert.match(t.line ?? '', /marked at/); assert.equal(l.taken().length, 1, l.all(D).join()); assert.ok(l.open(D).includes('22 09:00 BP tablet'));
});
