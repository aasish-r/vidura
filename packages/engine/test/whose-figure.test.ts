// Whose figure it is. What is told of somebody else carries their name and stands on no line of the person's own, whichever act holds it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isThing } from '@vidura/core';
import * as fc from 'fast-check';
import { demoEngine } from '../src/demo.ts';
import { hearing, type Said } from './read-as.ts';

async function life(is?: string) {
  const m = hearing(), e = demoEngine({ relay: m.relay }); e.change(() => { e.store.commit('meera', [{ id: 'tara', role: 'person', name: 'Tara', by: 'meera', via: 'said', ...(is === undefined ? {} : { text: is }) } as never]); });
  /** What stands on lines that are about nobody else. */
  const own = () => [...e.store.haps()].flatMap((h) => h.effects.filter((x) => x.kind === 'reads' && ((t) => !!t && t.about !== 'tara')(e.store.find(x.thing))).map((x) => `${h.id} ${x.thing} ${x.n}`)).sort();
  return { e, own, say: (text: string, ...acts: Said[]) => m.say(e, text, ...acts), filed: (id: string) => e.store.witnessedBy(id).filter((r) => r.id !== id).map((r) => ({ name: isThing(r) ? r.name : r.text ?? '', about: r.about, n: isThing(r) ? [] : r.effects.map((x) => ('n' in x ? x.n : undefined)) })) };
}
const KG = (n: number) => ({ what: 'Weight', n, unit: 'kg' }), FIGURES: [string, Partial<Said>][] = [['Tara weighed 21 kg today', KG(21)], ['Tara slept 7 hours', { what: 'Sleep', n: 7, unit: 'hours' }], ["Tara's sugar was 240 this morning", { what: 'Sugar', n: 240 }], ['Tara walked 4000 steps', { what: 'Steps', n: 4000, unit: 'steps' }], ['Tara slept from eleven to six', { what: 'Sleep', day: '2026-12-16', time: '23:00', end: '06:00' }]];

test('a figure of somebody else stands under their name, and the own line stays as it was', async () => {
  for (const is of ['daughter', 'mother']) for (const [said, a] of FIGURES) { const p = await life(is), was = p.own(), t = await p.say(said, { do: 'log', who: '@', ...a }); assert.deepEqual(p.own(), was, said); assert.deepEqual(p.filed(t.id).map((r) => r.about), ['tara'], said); assert.match(t.line ?? '', /Tara/, `${said}: ${t.line}`); p.e.stop(); }
});
test('asked for, it gets a line of theirs, and the next figure goes there', async () => {
  const p = await life('daughter'), was = p.own(); await p.say("Keep track of Tara's weight", { do: 'track', what: 'Weight', who: '@' }); const line = p.e.store.things('line').find((l) => l.about === 'tara'); assert.ok(line, 'a line that is about her'); await p.say('Tara weighed 21 kg today', { do: 'log', who: '@', ...KG(21) });
  assert.deepEqual(p.e.store.touching(line.id).flatMap((h) => h.effects.map((x) => [x.thing, 'n' in x ? x.n : 0])), [[line.id, 21_000]]); assert.deepEqual(p.own(), was); p.e.stop();
});
test('two figures in one sentence, one of each: each goes to its own', async () => {
  const p = await life('daughter'), was = p.own(); await p.say('Slept 7 hours, Tara weighed 20 kg', { do: 'log', what: 'Sleep', n: 7, unit: 'hours' }, { do: 'log', who: '@', ...KG(20) }); assert.deepEqual(p.own().filter((x) => !was.includes(x)).map((x) => x.split(' ').slice(1)), [['sleep', '420']]); p.e.stop();
});
test('whatever the acts are, one that names somebody else puts nothing on a line of the person\'s own, and one of their own is not lost', async () => {
  await fc.assert(fc.asyncProperty(fc.constantFrom('daughter', 'mother', 'wife', undefined), fc.constantFrom('Weight', 'My weight', 'Sleep', 'Slept', 'Steps', 'Run', 'Walk', 'Tara weight', ''), fc.constantFrom({ n: 71, unit: 'kg' }, { n: 71 }, { n: 7, unit: 'hours' }, { n: 4000, unit: 'steps' }, { n: 5, unit: 'km' }, {}), fc.constantFrom('log', 'track' as const), fc.constantFrom('who', 'whose' as const), async (is, what, amount, verb, field) => {
    const p = await life(is), was = p.own(); await p.say('What Tara did today', { do: verb, what, ...amount, ...(field === 'who' ? { who: '@' } : { whose: 'P6' }) }); assert.deepEqual(p.own(), was); await p.say('Weight 72 kg', { do: 'log', ...KG(72) }); assert.equal(p.own().length, was.length + 1); p.e.stop();
  }), { numRuns: 80 });
});
