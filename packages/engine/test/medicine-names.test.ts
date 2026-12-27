// Vitamin C is not Vitamin D (#57). Two medicines are one only when their whole names are the same; what is close is asked, with both names in full; and what is said about one never lands on another.
// No native speaker has read these names.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose, type Store } from '@vidura/core';
import { likeness } from '../../assistant/src/alike.ts';
import { overdose } from '../../assistant/src/medicine.ts';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

const NOW = Date.parse('2026-12-22T21:00:00+05:30');
function life(on: string, more: string[] = []) {
  let next: Partial<Act>[] | undefined; const e = createEngine({ rules: true, clock: () => NOW, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => job === 'understand' && next ? { ok: true, out: { acts: next.map((m) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m })), unsure: 'none' } } : { ok: false, why: 'late' } } as never);
  e.change(() => e.store.commit(e.ctx().w.me, [on, ...more].flatMap((n, i) => medicine(n, i ? '10:00' : '20:00', {}, `m${i}`))));
  return { e, model: async (w: string, ...a: Partial<Act>[]) => { next = a; await e.run({ do: 'connect', source: 'model', on: true }); return e.say(w); }, alone: async (w: string) => { await e.run({ do: 'connect', source: 'model', on: false }); return e.say(w); } };
}
/** All that is on record about medicines, by the name each stands under. */
const face = (s: Store, name: string): string => JSON.stringify([...s.things()].filter((t) => isDose(s, t) && t.name === name).map((t) => [t.id, t.name, t.rule, t.state]).concat([...s.haps()].filter((h) => h.act === 'do' && isDose(s, h) && (h.text === name || s.find(h.thing)?.name === name)).map((h) => [h.id, h.state as never, h.when as never])));

/** on record | said | what it is */
const PAIRS: [string, string, 'other' | 'near'][] = [
  ['Vitamin D', 'Vitamin C', 'other'], ['Vitamin D', 'Vitamin E', 'other'], ['Vitamin B6', 'Vitamin B12', 'other'], ['Vitamin D', 'Vitamin D3', 'other'], ['Vitamin D', 'विटामिन सी', 'other'], ['Vitamin D', 'విటమిన్ సి', 'other'], ['Vitamin D', 'விட்டமின் சி', 'other'], ['Vitamin B12', 'ವಿಟಮಿನ್ ಬಿ6', 'other'], ['विटामिन डी', 'विटामिन सी', 'other'], ['విటమిన్ డి', 'విటమిన్ బి12', 'other'],
  ['Metformin', 'Metformin SR', 'near'], ['Telma', 'Telma H', 'near'], ['Thyronorm 25', 'Thyronorm 50', 'near'], ['Dolo 650', 'Dolo 500', 'near'], ['Pantop', 'Pantop DSR', 'near'], ['Thyronorm', 'Thyronrom', 'near'], ['Amlodipine', 'Amlodipin', 'near'], ['Glycomet', 'Glycomel', 'near'],
];
test('two names are one medicine only when they are the same', () => {
  for (const [a, b, is] of PAIRS) { assert.equal(likeness(b, a, true), is, `${b} for ${a}`); assert.notEqual(likeness(a, b, true), 'same', `${a} for ${b}`); }
  for (const [a, b] of [['Vitamin D', 'vitamin d tablet'], ['Vitamin D', 'विटामिन डी'], ['Vitamin D', 'విటమిన్ డి'], ['Vitamin D', 'விட்டமின் டி'], ['Vitamin B12', 'vitamin B 12'], ['Vitamin B12', 'B12'], ['Metformin', 'Metformin 500 mg'], ['Thyronorm 25', 'Thyronorm 25 mcg tablet'], ['Thyronorm', 'थायरोनॉर्म'], ['Heart tablet', 'heart ki goli']]) assert.equal(likeness(b, a, true), 'same', `${b} for ${a}`);
  for (const [said, name, is] of [['took vitamin C and vitamin D', 'Vitamin D', 'same'], ['took vitamin C at 6', 'Vitamin D', 'other'], ['Thyronorm 6 baje le li', 'Thyronorm 50', 'same'], ['took Thyronorm 25 at 6', 'Thyronorm 50', 'near'], ['took Metformin SR', 'Metformin', 'near']] as const) assert.equal(likeness(said, name), is, `${said}: ${name}`);
});
const hoursAt = (s: Store, at: string) => [...s.things('rhythm')].some((x) => x.rule?.at === at);
test('a new medicine is never filed as the one beside it, with a model and without', async () => {
  const wrong: string[] = [];
  for (const [a, b, is] of PAIRS) for (const road of ['model', 'alone'] as const) {
    const { e, model, alone } = life(a), was = face(e.store, a), words = `${b} tablet every day at 8 am`, t = road === 'model' ? await model(words, { what: `${b} tablet`, time: '08:00', repeat: 'daily' }) : await alone(words), bad = (why: string) => wrong.push(`${why}: ${b} beside ${a}, ${road} | ${t.state} ${t.line ?? ''} ${t.question?.text ?? ''} ${t.question?.options.map((o) => o.label).join() ?? ''}`);
    if (face(e.store, a) !== was) bad('changed the one on record'); const made = [...e.store.things('rhythm')].filter((x) => x.rule?.at === '08:00');
    if (made.some((x) => x.name === a)) bad('filed as the other'); if (is === 'other' && !made.length && t.state !== 'asking' ) bad('silent');
    if (is === 'near') { if (made.length) bad('filed, and not asked'); const o = t.question?.options ?? []; if (!t.question?.text.includes(a) || !o.some((x) => x.label.toLowerCase().includes(b.toLowerCase()))) { bad('not asked with both names'); continue; }
      const two = life(a), u = road === 'model' ? await two.model(words, { what: `${b} tablet`, time: '08:00', repeat: 'daily' }) : await two.alone(words); await e.run({ do: 'choose', turn: t.id, key: 'new' }); await two.e.run({ do: 'choose', turn: u.id, key: 's1' });
      // It is that one, and it rings at 20:00 already: "instead, or as well?" comes next now (other-hour.test.ts).
      if (!hoursAt(two.e.store, '08:00')) await two.e.run({ do: 'choose', turn: u.id, key: 'well' }); else bad('a second hour, and nobody asked');
      const hours = (s: Store, n: RegExp | string) => [...s.things('rhythm')].filter((x) => isDose(s, x) && (typeof n === 'string' ? x.name === n : n.test(x.name))).map((x) => x.rule?.at).sort().join(); if (hours(e.store, a) !== '20:00') bad('a new one, and the old one changed'); if ([...e.store.things('line')].filter((x) => x.line?.unit === 'dose').length !== 2) bad('a new one has no line of its own'); if (hours(two.e.store, a) !== '08:00,20:00') bad('this one, and it did not get the hour'); }
  }
  assert.deepEqual(wrong, []);
});
test('taken, left out, moved and ended: what is said about one never lands on another', async () => {
  const wrong: string[] = [];
  for (const [a, b] of PAIRS) for (const [words, act] of [[`Took ${b}`, { do: 'log', what: b }], [`Skipped ${b} today`, { do: 'drop', what: b, day: 'today' }], [`Move ${b} to 10 pm`, { do: 'move', what: b, time: '22:00' }], [`Stop ${b}`, { do: 'drop', what: b }], [`Took ${b}`, { do: 'done', what: a }], [`Took ${b}`, { do: 'log', what: a }]] as [string, Partial<Act>][]) {
    const { e, model } = life(a), was = face(e.store, a), t = await model(words, act); if (face(e.store, a) !== was) wrong.push(`${words}, read as ${act.do} ${act.what}, on ${a}: ${t.line} ${t.question?.text ?? ''}`);
  }
  assert.deepEqual(wrong, []);
});
test('with both on record each is found by its own name', async () => {
  for (const [a, b] of [['Vitamin D', 'Vitamin C'], ['Metformin', 'Metformin SR'], ['Thyronorm 25', 'Thyronorm 50'], ['Vitamin B6', 'Vitamin B12']]) for (const [one, other] of [[a, b], [b, a]]) {
    const { e, model } = life(one, [other]), was = face(e.store, other), t = await model(`Took ${one}`, { do: 'log', what: one }); assert.equal(face(e.store, other), was, `${one}, not ${other}`); assert.ok([...e.store.haps()].some((h) => h.state === 'done' && e.store.find(h.thing)?.name === one), `took ${one}: ${t.line} ${t.question?.text ?? ''}`);
  }
});
test('"B12" and "50" behind a name is a name and not a number of tablets; twelve that were eaten stay twelve', () => {
  for (const s of ['take vitamin b12 tablet', 'Vitamin B 12 tablet every day', 'విటమిన్ బి12 టాబ్లెట్', 'take thyronorm 50 tablet', 'take telma 40 tablet', 'take dolo 500 tablet', 'took vitamin b12']) assert.equal(overdose(s), false, s);
  for (const s of ['took 12 vitamin tablets', 'took 12 b12 tablets', 'vitamin b12 20 tablet kha li', 'crocin 20 tablet kha li', 'metformin 20 tablet kha li', 'took 20 metformin', 'I took 50 tablets', 'swallowed thyronorm 30 tablets']) assert.equal(overdose(s), true, s);
});
