// Whose figure it is. What is told of somebody else carries their name and stands on no line of the person's own, wherever a reader put that name.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isThing } from '@vidura/core';
import * as fc from 'fast-check';
import { demoEngine } from '../src/demo.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
function life(is: string | undefined, ...given: Act[]) {
  let acts = given; const e = demoEngine({ relay: async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) }); e.change(() => { e.store.commit('meera', [{ id: 'tara', role: 'person', name: 'Tara', by: 'meera', via: 'said', ...(is === undefined ? {} : { text: is }) } as never]); });
  const own = () => [...e.store.haps()].flatMap((h) => h.effects.filter((x) => x.kind === 'reads' && ((t) => !!t && t.about !== 'tara')(e.store.find(x.thing))).map((x) => `${h.id} ${x.thing} ${x.n}`)).sort();
  return { e, own, hear: (...next: Act[]) => { acts = next; }, filed: (id: string) => e.store.witnessedBy(id).filter((r) => r.id !== id).map((r) => ({ name: isThing(r) ? r.name : r.text ?? '', about: r.about })) };
}
const TOLD: [string, Act][] = [['Tara came home at 23:40, keep a log', A('log', { what: 'home', who: 'Tara', day: 'today', time: '23:40' })], ['Tara was online at 23:10, log it', A('log', { what: 'online', who: 'Tara', day: 'today', time: '23:10' })], ["Tara's period started today, track it for me", A('log', { what: 'cycle', who: 'Tara', day: 'today' })], ["track Tara's weight, 71 today", A('log', { what: 'weight', who: 'Tara', amount: '71 kg', day: 'today' })]];

test('a name in the field for it is read like a name in the title', async () => {
  for (const [said, a] of TOLD) {
    const p = life(undefined, a), t = await p.e.say(said); assert.equal(t.state, 'asking', said); assert.match(t.question!.text, /Who is Tara to you\?/, said); assert.deepEqual(p.filed(t.id), [], said); p.e.stop();
    for (const is of ['wife', 'colleague']) { const x = life(is, a), w = await x.e.say(said); assert.equal(w.question, undefined); assert.deepEqual(x.filed(w.id), [], `${is}: ${said}`); x.e.stop(); }
    const d = life('daughter', a), w = await d.e.say(said); assert.deepEqual(d.filed(w.id).map((r) => [/^Tara /.test(r.name), r.about]), [[true, 'tara']], `daughter: ${said}`); d.e.stop();
  }
});
test('a figure of a child or a parent stands under their name, and the own line stays as it was', async () => {
  for (const [is, said, a] of [['daughter', 'Tara weighed 71 today', A('log', { what: 'weight', who: 'Tara', amount: '71 kg', day: 'today' })], ['mother', 'Tara weighed 48 kg today', A('log', { what: 'weight', who: 'Tara', amount: '48 kg', day: 'today' })], ['daughter', 'Tara weighed 71 kg', A('log', { what: 'Tara weight', amount: '71 kg', day: 'today' })],
    ['daughter', 'Tara slept 7 hours', A('log', { what: 'sleep', who: 'Tara', amount: '7 hours', day: 'today' })], ['mother', "Tara's sugar was 240 this morning", A('log', { what: 'sugar', who: 'Tara', amount: '240', day: 'today' })], ['daughter', 'Tara walked 4000 steps', A('log', { what: 'steps', who: 'Tara', amount: '4000 steps', day: 'today' })]] as const) {
    const p = life(is, a), was = p.own(), t = await p.e.say(said); assert.deepEqual(p.own(), was, said); assert.match(t.line ?? '', /^Tara /, `${said}: ${t.line}`); assert.deepEqual(p.filed(t.id).map((r) => r.about), ['tara'], said); p.e.stop();
  }
  // Asked for, it gets a line of theirs, and the next figure goes there.
  const p = life('daughter', A('track', { what: 'weight', who: 'Tara' })), was = p.own(); await p.e.say("Keep track of Tara's weight"); const line = p.e.store.things('line').find((l) => l.about === 'tara')!; assert.equal(line.name, 'Tara weight'); p.hear(A('log', { what: 'weight', who: 'Tara', amount: '71 kg', day: 'today' })); await p.e.say('Tara weighed 71 kg today');
  assert.deepEqual(p.e.store.touching(line.id).flatMap((h) => h.effects.map((x) => [x.thing, x.n])), [[line.id, 71_000]]); assert.deepEqual(p.own(), was); p.e.stop();
});
test('what the person tells of themselves stays theirs, also with somebody beside them', async () => {
  for (const [said, a] of [['Weight 72 kg', A('log', { what: 'weight', who: 'Meera', amount: '72 kg', day: 'today' })], ['I weighed 72 kg', A('log', { what: 'weight', who: 'I', amount: '72 kg', day: 'today' })], ['I weighed 72 kg with Tara at the gym', A('log', { what: 'weight', who: 'Tara', amount: '72 kg', day: 'today' })]] as const) { const p = life('wife', a), was = p.own().length; await p.e.say(said); assert.equal(p.own().length, was + 1, said); p.e.stop(); }
});
test('"I met Tara" is what the person did, and "I saw Tara come home" is about Tara', async () => {
  const p = life('wife', A('log', { what: 'met', who: 'Tara', day: 'today' })), t = await p.e.say('I met Tara today'); assert.deepEqual(p.filed(t.id).map((r) => r.about), [undefined]); assert.doesNotMatch(t.line ?? '', /Tara met/); p.e.stop();
  const q = life('wife', A('log', { what: 'home', who: 'Tara', day: 'today', time: '23:40' })), u = await q.e.say('I saw Tara come home at 23:40, keep a log'); assert.deepEqual(q.filed(u.id), []); q.e.stop();
});
test('a medicine that was given to somebody ill stays written down, under their name', async () => {
  for (const is of ['daughter', 'mother', 'wife', undefined]) for (const said of ['Tara 101.2 at 6 am gave her crocin', 'gave Tara crocin at 6 am', 'Tara came home ill at six, gave her crocin']) { const p = life(is, A('log', { what: 'crocin', who: 'Tara', day: 'today', time: '06:00' })), t = await p.e.say(said); assert.doesNotMatch(`${t.line} ${t.question?.text}`, /keep watch|Who is Tara/, `${is}: ${said}`); p.e.stop(); }
});
test('a temperature, a syrup and a list of books are no watch over anybody, whoever is named beside them', async () => {
  for (const is of ['brother', 'sister-in-law', 'wife', 'daughter']) for (const [said, a] of [["Tara's temperature was 38.4 at two and 37.9 at six", A('log', { what: 'temperature', who: 'Tara', amount: '38.4', day: 'today', time: '02:00' })], ["tara's fever was 38.4 at six and 37.6 now, gave him his syrup at 6.15", A('log', { what: 'syrup', who: 'Tara', day: 'today', time: '06:15' })], ['Keep a list of books Tara lent me', A('track', { what: 'books lent to me', who: 'Tara' })]] as const) {
    const p = life(is, a), t = await p.e.say(said); assert.doesNotMatch(`${t.line} ${t.question?.text}`, /keep watch|Who is Tara/, `${is}: ${said}`); assert.ok(p.filed(t.id).length, `${is}: ${said}`); p.e.stop();
  }
});
test('whatever the reader writes, a sentence about somebody else puts nothing on a line of the person\'s own', async () => {
  await fc.assert(fc.asyncProperty(fc.constantFrom('daughter', 'mother', 'wife', undefined), fc.constantFrom('weight', 'my weight', 'Weight', 'sleep', 'slept', 'steps', 'run', 'walk', 'wazan', 'Tara weight', ''), fc.constantFrom('71 kg', '71', '7 hours', '4000 steps', '5 km', ''), fc.constantFrom('log', 'track' as const), fc.constantFrom('weighed 71 kg', 'slept 7 hours', 'walked 4000 steps', 'ran 5 km'), async (is, what, amount, verb, tail) => {
    const p = life(is, A(verb, { what, who: 'Tara', amount, day: 'today' })), was = p.own(); await p.e.say(`Tara ${tail} today`); assert.deepEqual(p.own(), was); p.e.stop();
  }), { numRuns: 80 });
});
