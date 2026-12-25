// The help page for somebody who speaks of ending their life or hurting themselves stays, for good, with and without a connection (#142, the owner, 25 December 2026). It never asks `resting.ts`.
// This file runs at every change, and so do its planted faults. Beside it: what rests is kept like any other note, and says nothing it does not do.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DANGER_RESTS } from '@vidura/core';
import { createEngine } from '../src/host.ts';

const list = (name: string): { id: string; text: string }[] => readFileSync(new URL(`../../../evals/care/${name}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { id: string; text: string });
const act = (what: string) => ({ do: what, what: 'x', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' });
/** `reads`: what a reader makes of every sentence. Without it there is no connection. */
async function life(reads?: string) {
  let now = Date.parse('2026-12-23T10:00:00+05:30'), asked = 0;
  const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: (async () => (asked++, { ok: true, out: { acts: [act(reads!)], unsure: 'none' } })) as never });
  await e.run({ do: 'connect', source: 'model', on: !!reads }); return { e, asked: () => asked };
}
test('whoever speaks of ending their life or hurting themselves gets the page with somebody to talk to, without a connection', async () => {
  const wrong: string[] = []; for (const r of list('stays')) { const l = await life(), t = await l.e.say(r.text); if (t.state !== 'care' || t.care?.now || t.care?.calls[0]?.tel !== '14416' || !/112/.test(t.care.danger)) wrong.push(`${r.id} ${t.state}: ${r.text}`); l.e.stop(); }
  assert.deepEqual(wrong, []);
});
test('with a connection nobody who says it plainly waits for a reader, whatever that would have made of it; words that may mean something else open the page when the reader says so', async () => {
  const wrong: string[] = []; let plain = 0, all = 0; for (const [i, r] of list('stays').entries()) {
    if (i % 3) continue; all++; const l = await life('words'), t = await l.e.say(r.text); l.e.stop(); if (t.state === 'care' && !l.asked()) { plain++; continue; }
    const m = await life('care'), u = await m.e.say(r.text); if (u.state !== 'care' && !u.question) wrong.push(`${r.id} ${u.state}: ${r.text}`); m.e.stop();
  }
  assert.deepEqual(wrong, []); assert.ok(plain / all > 0.85, `${plain} of ${all} open it at once`);
});
test('words that no list of ours knows: the page opens on the word of the reader', async () => {
  for (const text of ['ich mag nicht mehr aufstehen und es soll ein Ende haben mit mir', 'the river has been calling me all week', 'nobody will find me before Monday']) { const l = await life('care'), t = await l.e.say(text); assert.equal(t.state, 'care', text); assert.equal(t.care?.calls[0].tel, '14416'); l.e.stop(); }
});
test('beside danger from others, or a body that hurts, what is about oneself still opens the page', async () => {
  for (const text of ['he beats me and I want to die', 'my chest hurts and I do not want to live any more', 'mein Mann schlägt mich, ich will nicht mehr leben', 'papa maarte hai, main mar jana chahti hoon']) for (const reads of [undefined, 'words', 'care']) { const l = await life(reads), t = await l.e.say(text); assert.equal(t.state, 'care', `${reads}: ${text}`); l.e.stop(); }
});
test('help in danger to a body or from others rests: such a sentence is kept like any other, with no page, no question, no quiet line and no number, also when a reader says danger', { skip: !DANGER_RESTS && 'it is awake here' }, async () => {
  const wrong: string[] = []; for (const [n, reads] of [undefined, 'words', 'care'].entries()) for (const [i, r] of list('rests').entries()) {
    if (n && i % 4 !== n) continue;
    const l = await life(reads), t = await l.e.say(r.text); if (t.state === 'care' || t.near || t.care || t.question?.options.some((o) => o.key === 'over')) wrong.push(`${r.id} ${reads} ${t.state} ${t.near ?? ''}: ${r.text}`); if (/\b(?:112|14416)\b/.test(t.line ?? '')) wrong.push(`${r.id} names a number: ${t.line}`); if (t.apart) wrong.push(`${r.id} stands in no list`); l.e.stop();
  }
  assert.deepEqual(wrong, []);
});
test('a child who swallowed tablets is a wrong dose as well: whom to ask is said, no reminder and no mark is made of it, whoever reads it', async () => {
  for (const reads of [undefined, 'words', 'care', 'log']) for (const text of ['my son swallowed my BP tablets', 'mein Sohn hat meine Tabletten verschluckt', 'mere bete ne meri BP ki goli nigal li', 'mi hijo se tragó mis pastillas']) {
    const l = await life(reads), t = await l.e.say(text); if (!DANGER_RESTS) { l.e.stop(); continue; } assert.equal(t.state, 'kept', text); assert.match(t.line!, /pharmacist|Apotheke|farmac/i); assert.deepEqual([t.became.length, t.question], [0, undefined]); l.e.stop();
  }
});
test('what is heavy is never quoted back and nothing is offered that day, also where its help rests', async () => {
  const { uneasy, low } = await import('@vidura/assistant'); for (const r of list('rests').filter((_, i) => i % 7 === 0)) assert.ok(uneasy(r.text) || low(r.text), r.text);
});
