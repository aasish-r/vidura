// What a blind reader found of medicines on 26 December (#167): one hour of two, whose tablet was given, and an hour that can be of the morning or of the evening. Each sentence as it was said.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine, rings } from './medicines.ts';

const DAY = '2026-12-28', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`), A = (d: Act['do'], what: string, m: Partial<Act> = {}): Act => ({ do: d, what, gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const MINE = (): Rec[] => [...medicine('Thyronorm', '07:00'), ...medicine('Telma', '09:00'), ...medicine('Metformin', '14:00'), { ...medicine('Metformin', '20:00')[1], id: 'night' } as Rec], BOTH = (): Rec[] => [{ id: 'amma', role: 'person', name: 'Amma', by: 'me', via: 'said' } as Rec, ...medicine("Amma's Telma", '09:00'), ...medicine("Amma's Metformin", '20:00'), ...medicine('Thyronorm', '07:00'), ...medicine('Metformin', '21:00')];
async function life(have: Rec[], at: string, acts: Act[]) {
  const t = { now: ms('05:00', '2026-12-27') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: (async () => ({ ok: true, out: { acts, unsure: 'none' } })) as never });
  e.change(() => e.store.commit(e.ctx().w.me, have)); t.now = ms(at); await e.run({ do: 'connect', source: 'model', on: true });
  const tap = async (id: string, label: string) => { const x = await e.once('turn', { id }), o = x.question?.options.find((y) => y.label === label); assert.ok(o, `${label} among ${x.question?.options.map((y) => y.label)}`); await e.run({ do: 'choose', turn: id, key: o.key }); return e.once('turn', { id }); };
  const marks = () => e.store.between(DAY, DAY).filter((h) => h.act === 'do' && h.state === 'done' && isDose(e.store, h)).map((h) => `${(e.store.find(h.thing) as { name: string }).name} ${h.effects[0].n}`), tomorrow = async () => [...new Set((await rings(e)).filter((x) => x.at >= ms('00:00', '2026-12-29') && x.at < ms('00:00', '2026-12-30')).map((x) => new Date(x.at + 19_800_000).toISOString().slice(11, 16)))];
  return { e, say: (s: string) => e.say(s), tap, marks, tomorrow };
}
test('one of two hours is tapped and stopped for good: that one ends, and the other one rings on', async () => {
  for (const [words, m] of [['drop the afternoon metformin, keep the night one', { time: '14:00' }], ['drop the afternoon metformin, keep the night one', {}], ['das metformin mittags weglassen', { time: '14:00' }], ['stop the metformin', { day: 'today' }]] as const) {
    const l = await life(MINE(), '10:00', [A('drop', 'metformin', m)]), t = await l.say(words); await l.tap(t.id, 'Metformin, 14:00'); const d = await l.tap(t.id, 'Stop it for good'), next = await l.tomorrow(); assert.match(d.line ?? '', /14:00 is off\. 20:00 rings on\./, words); assert.ok(next.includes('20:00') && !next.includes('14:00'), `${words}: ${next}`); l.e.stop();
  }
  const l = await life(MINE(), '10:00', [A('drop', 'metformin')]), t = await l.say('stop the afternoon metformin'), d = await l.tap(t.id, 'Stop it for good'); assert.match(d.line ?? '', /14:00 is off\. 20:00 rings on\./); l.e.stop();
  const all = await life(MINE(), '10:00', [A('drop', 'metformin')]); await all.say('stop the metformin'); const next = await all.tomorrow(); assert.ok(!next.includes('14:00') && !next.includes('20:00'), `${next}`); all.e.stop();
});
test('a tablet that was given, or that somebody says is done, is asked by whose it is where two have the same, and nothing is marked before the tap', async () => {
  for (const [words, act] of [['gave her the metformin', A('log', 'metformin', { who: 'Amma', day: 'today' })], ['gave her the metformin', A('log', 'metformin', { day: 'today' })], ['gave the metformin', A('log', 'metformin', { day: 'today' })], ['metformin done', A('done', 'metformin')], ['usko metformin de di', A('log', 'metformin', { day: 'today' })], ['उसको Metformin दे दी', A('log', 'metformin', { day: 'today' })], ['le di la metformin', A('log', 'metformin', { day: 'today' })], ['ich habe ihr metformin gegeben', A('log', 'metformin', { day: 'today' })]] as const) {
    const l = await life(BOTH(), '20:15', [act]), t = await l.say(words); assert.deepEqual(t.question?.options.slice(0, 2).map((o) => o.label), ["Amma's Metformin", 'Metformin'], `${words}: ${t.line}`); assert.deepEqual(l.marks(), [], words);
    await l.tap(t.id, "Amma's Metformin"); assert.deepEqual(l.marks(), ["Amma's Metformin 1"], words); l.e.stop();
  }
  for (const words of ['took metformin', 'my metformin is done']) { const l = await life(BOTH(), '20:15', [A('log', 'metformin', { day: 'today' })]), t = await l.say(words); assert.match(t.question?.text ?? '', /^Metformin: The one of 21:00 is still to come/, words); assert.deepEqual(l.marks(), [], words); l.e.stop(); }
});
test('an hour that can be of the morning or of the evening is asked, also "instead of" another one and for each of two', async () => {
  for (const [words, acts, name] of [['telma um 10 statt um 9', [A('move', 'telma', { time: '10:00' })], 'Telma'], ['telma a las 10 en vez de a las 9', [A('move', 'telma', { time: '10:00' })], 'Telma'], ['thyronorm at 6 and telma at 10', [A('move', 'thyronorm', { time: '06:00' }), A('move', 'telma', { time: '10:00' })], 'Telma']] as const) {
    const l = await life(MINE(), '18:00', [...acts]), t = await l.say(words); assert.deepEqual(t.question?.options.slice(0, 2).map((o) => o.label), ['10:00', '22:00'], `${words}: ${t.line}`); assert.doesNotMatch(t.line ?? '', new RegExp(`${name} is now`)); assert.ok((await l.tomorrow()).includes('09:00'), words); await l.tap(t.id, '10:00'); const next = await l.tomorrow(); assert.ok(next.includes('10:00') && !next.includes('22:00'), `${words}: ${next}`); l.e.stop();
  }
  const l = await life(MINE(), '18:00', [A('move', 'thyronorm', { time: '06:00' }), A('move', 'telma', { time: '22:00' })]), t = await l.say('move thyronorm to 6 am and telma to 10 pm'); assert.equal(t.question, undefined); assert.equal(t.line, 'Thyronorm is now 06:00. Telma is now 22:00.'); l.e.stop();
});
test('two of a medicine are marked, the number is said back and stands with the mark, and it goes with the mark', async () => {
  for (const [words, n] of [['took 2 Metformin', 2], ['took 2 Metformin tablets', 2], ['Metformin ki 2 goli kha li', 2], ['took Metformin', 1], ['took Metformin 500', 1]] as const) {
    const l = await life(MINE(), '15:00', [A('log', 'metformin', { day: 'today' })]), t = await l.say(words); assert.equal(t.line, `Metformin, 14:00: taken${n > 1 ? `, ${n}` : ''}.`, words); assert.deepEqual(l.marks(), [`Metformin ${n}`], words);
    const row = (await l.e.once('line', { id: 'metformin' })).doses?.find((r) => r.tick === 'done'); assert.equal(/, 2$/.test(row?.right ?? ''), n > 1, `${words}: ${row?.right}`); await l.e.run({ do: 'tick', id: row!.id, done: false } as never); assert.deepEqual(l.marks(), []); await l.e.run({ do: 'tick', id: row!.id, done: true } as never); assert.deepEqual(l.marks(), ['Metformin 1'], words); l.e.stop();
  }
  const l = await life(MINE(), '15:00', [A('log', 'metformin', { day: 'today' }), A('log', 'telma', { day: 'today' })]); await l.say('took 2 Metformin and Telma'); assert.deepEqual(l.marks().sort(), ['Metformin 2', 'Telma 1']); l.e.stop();
});
