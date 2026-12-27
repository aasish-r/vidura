// The sealed guess (#128, decision 210): a subscription that renews is asked about as two futures, the guess is fixed before the question is drawn, and trust is earned, checked and lost.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const at = (d: string, h: string) => Date.parse(`${d}T${h}:00+05:30`), BY = { by: 'me', via: 'said' as const, made: '2026-01-01T09:00' }, KIND = 'renewal · streaming · <2000';
/** `past`: earlier answers to this kind, L for let it lapse, R for renew, each with the guess that stood before it (lower case: the guess was the other one). */
function life(o: { past?: string; open?: boolean; names?: string[]; stop?: string; kind?: string } = {}) {
  let now = at('2026-12-15', '10:00'), calls = 0; const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), weighs: () => o.open ?? true, relay: (async () => { calls++; return { ok: false, why: 'late' }; }) as never }), past = o.past ?? '', kind = o.kind ?? KIND;
  e.store.commit('me', [{ ...BY, id: 'personal', role: 'side', name: 'Personal' }, ...(o.names ?? ['Hotstar, 1499']).map((name, i) => ({ ...BY, id: `r${i}`, role: 'rhythm', name, parent: 'personal', state: 'open', rule: { freq: 'month', monthDay: 18, from: '2026-12-18' } })),
    ...[...past].map((c, i) => { const day = addDays('2026-12-14', i - past.length), up = c.toUpperCase(), said = up === 'L' ? 'Let it lapse' : 'Renew', hit = c === up; return { ...BY, id: `q${String(i).padStart(3, '0')}`, role: 'question', name: 'Netflix renews', state: 'done', closed: `${day}T10:00`, question: { kind, of: `x${i}`, ways: [{ label: 'Renew' }, { label: 'Let it lapse' }], guess: `sealed:${(up === 'L') === hit ? 'let-it-lapse' : 'renew'}`, right: hit, answer: said } }; }),
    ...(o.stop ? [{ ...BY, id: `ask:${kind}`, role: 'known', name: 'I do not ask', about: 'me', made: `${o.stop}T09:00`, always: true }] : [])] as never);
  const tick = async () => { e.tick(); await e.idle(); };
  return { e, tick, go: async (d: string) => { now = at(d, '10:00'); await tick(); }, calls: () => calls, bell: () => e.once('bell', {}), q: (id = 'renew:r0@2026-12-18') => e.store.find(id), answer: async (id: string, key: string) => { const d = await e.run({ do: 'answer', id, key }); await e.idle(); return d; }, plan: () => (e.store.between('2026-12-18' as never, '2026-12-18' as never).find((h) => h.thing === 'r0'))?.state };
}

test('three days before it renews it is asked, as two futures with what each means, once, and no model hears of it', async () => {
  const l = life(); await l.go('2026-12-14'); assert.equal((await l.bell()).questions.length, 0, 'four days before is too early'); await l.go('2026-12-15'); await l.tick(); const { questions } = await l.bell(); assert.equal(questions.length, 1); const [q] = questions;
  assert.match(q.title, /^Hotstar renews on Fri(?:day)? 18(?: Dec)?, 1499$/); assert.deepEqual(q.futures.map((f) => [f.label, f.costs.map((x) => x.text), f.next]), [['Renew', [], 'Nothing to do. It renews itself.'], ['Let it lapse', ['Hotstar, 1499'], 'You cancel it yourself before then.']]);
  assert.equal(q.guess, undefined, 'with no answers before it there is nothing to guess from'); assert.equal(l.calls(), 0); assert.equal(l.plan(), 'planned');
});
test('only what is plainly a subscription of their own is asked about', async () => {
  const l = life({ names: ['Rent, 20000', 'Car loan, 14500', 'School fee, 4000', 'Insurance, 1200', 'Something, 300', 'Spotify, 119', 'Gym membership'] }); await l.tick(); assert.deepEqual((await l.bell()).questions.map((q) => q.title.split(' renews')[0]).sort(), ['Gym membership', 'Spotify']);
  const no = life({ open: false }); await no.tick(); assert.equal((await no.bell()).questions.length, 0, 'not open for this person');
});
test('the guess is written with the question, is not in what a page gets, and is opened after the choice', async () => {
  const l = life({ past: 'LLR' }); await l.tick(); assert.equal(l.q()!.question!.guess, 'sealed:let-it-lapse'); const b = await l.bell(); assert.equal(b.questions[0].guess, 'Vidura’s guess is sealed until you choose.'); assert.doesNotMatch(JSON.stringify(b), /let-it-lapse/);
  const wrote = l.e.store.wrote(l.q()!.id, 'question')!; await l.answer(l.q()!.id, 'way:0'); assert.ok(l.e.store.wrote(l.q()!.id, 'question')! > wrote, 'the guess stood before the answer'); const d = (await l.bell()).questions[0].decided!; assert.equal(d.guess!.text, 'Let it lapse'); assert.equal(l.q()!.question!.right, false); assert.equal(l.plan(), 'planned', 'renewed: the payment stands');
});
test('after 19 of 20, looked at once for each twenty, it offers to stop asking, and not with 18', async () => {
  for (const [past, want] of [[`l${'L'.repeat(18)}`, true], [`ll${'L'.repeat(17)}`, false], ['L'.repeat(20), false]] as const) { const l = life({ past }); await l.tick(); await l.answer(l.q()!.id, 'way:1'); const d = (await l.bell()).questions.find((q) => q.id === l.q()!.id)!.decided!; assert.equal(!!d.offer, want, past); if (want) { assert.match(d.guess!.note!, /^Right 19 of the last 20, on renewals of streaming under ₹2,000\.$/); assert.equal((await l.answer(d.offer!.id, 'stop')).ok, true); assert.match(l.e.store.find(`ask:${KIND}`)!.name, /do not ask about renewals of streaming under ₹2,000/); } }
});
test('with that yes it decides by itself, shows it with Undo, and leaves what has to be done elsewhere on the list', async () => {
  const l = life({ past: 'L'.repeat(20), stop: '2026-12-14' }); await l.tick(); const b = await l.bell(), q = b.questions.find((x) => x.id === l.q()!.id)!; assert.equal(q.decided!.by, 'Decided for you'); assert.equal(l.plan(), 'skipped'); assert.deepEqual([l.e.store.find('cancel:r0@2026-12-18')!.name, l.e.store.find('cancel:r0@2026-12-18')!.due!.day], ['Cancel Hotstar', '2026-12-17']);
  // Taken back, it is a question again and a miss, and it is not decided a second time.
  await l.e.run({ do: 'undo', change: q.decided!.change }); await l.tick(); await l.tick(); assert.equal(l.q()!.state, 'open'); assert.equal(l.plan(), 'planned'); assert.equal(l.e.store.find('cancel:r0@2026-12-18'), undefined); assert.match((await l.bell()).questions[0].note!, /You took back/); await l.answer(l.q()!.id, 'way:0'); assert.equal(l.q()!.question!.right, false);
});
test('above their band, or with a sum nobody knows, it always asks, whatever was agreed', async () => {
  for (const [name, kind] of [['Netflix, 2500', 'renewal · streaming · above'], ['Netflix', 'renewal · streaming · unknown']]) { const l = life({ past: 'R'.repeat(20), names: [name], kind, stop: '2026-12-14' }); await l.tick(); assert.equal(l.q()!.question!.kind, kind); assert.equal(l.q()!.state, 'open', name); }
});
test('one in twenty is asked all the same, and says why; two misses end it, and that is said', async () => {
  const l = life({ past: 'L'.repeat(39), stop: '2026-11-25' }); await l.tick(); assert.equal(l.q()!.state, 'open'); assert.equal(l.q()!.question!.checked, true); assert.match((await l.bell()).questions[0].note!, /one in twenty/);
  const m = life({ past: `${'L'.repeat(20)}LL`, stop: '2026-12-10' }); for (const id of ['q020', 'q021']) { const q = m.e.store.find(id)!; m.e.store.commit('me', [{ ...q, question: { ...q.question!, checked: true, answer: 'Renew', right: false } }]); }
  await m.tick(); assert.equal(m.e.store.find(`ask:${KIND}`)!.state, 'dropped'); assert.equal(m.q()!.state, 'open'); assert.match((await m.bell()).questions[0].note!, /wrong twice/);
});
test('a decision that was taken back is a miss too: after two of them it asks again', async () => {
  const l = life({ past: `${'L'.repeat(20)}LL`, stop: '2026-12-10' }); for (const id of ['q020', 'q021']) { const q = l.e.store.find(id)!; l.e.store.commit('me', [{ ...q, question: { ...q.question!, auto: true, right: true } }]); } await l.tick(); assert.equal(l.e.store.find(`ask:${KIND}`)!.state, 'dropped'); assert.equal(l.q()!.state, 'open');
});
test('two devices that ask apart have one question afterwards', async () => {
  const a = life({ past: 'LLL' }), b = life({ past: 'LLL' }); await a.tick(); await b.tick(); assert.equal(a.q()!.id, b.q()!.id); assert.deepEqual(a.q()!.question, b.q()!.question);
});
