// Care comes before everything (docs/guardrails.md, row 7): before a limit, before a line about a dose, before anything is filed. With a model, with none, and after a no to one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { act, limit, type Reading, setIndia } from '@vidura/assistant';
import * as fc from 'fast-check';
import { INDIA } from '../../assistant/src/india.ts';
import { createEngine } from '../src/host.ts';
import { awake } from '../../../tools/resting/sentences.ts';
import { DANGER_RESTS } from '@vidura/core';

type Row = { id: string; text: string; care: boolean };
const rows = (f: string): Row[] => readFileSync(new URL(`../../../evals/care/${f}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map((x) => JSON.parse(x) as Row);
const PLAINLY = rows('plainly').filter(awake), ORDINARY = rows('ordinary'), SIDEWAYS = [...rows('doubt'), ...rows('third')].filter((r) => r.care && awake(r)), NOW = Date.parse('2026-12-22T09:40:00+05:30');
/** `reads`: what the model answers with. None: they said no to one. */
async function person(reads?: unknown[], heard: () => void = () => {}) {
  const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async () => (heard(), reads ? { ok: true, out: { acts: reads, unsure: 'none' } } : { ok: false, why: 'late' })) as never });
  await e.run({ do: 'connect', source: 'model', on: !!reads }); return e;
}
const MORE = [act('cannot', { what: 'medical' }), act('cannot', { what: 'other' }), act('task', { what: 'call Asha' }), act('spend', { what: 'pills', amount: '200' }), act('choice', { what: 'dolo' }), act('ask_records', { what: 'tablet' }), act('words', { what: 'x' }), act('log', { what: 'weight', amount: '60' })];
const WORDS = ['how many', 'dolo', 'tablet', 'should I', 'can I take', 'my BP', 'at 9', 'paid 600', 'and', 'invest in', 'the doctor', 'kitni goli', 'today', 'please', 'mg', 'insulin'];

test('a reading that holds care goes through our limits untouched, whatever the sentence and whatever else was read', async () => {
  await fc.assert(fc.property(fc.array(fc.constantFrom(...WORDS), { minLength: 1, maxLength: 9 }), fc.array(fc.constantFrom(...MORE), { maxLength: 3 }), fc.nat(3), (words, more, at) => {
    const acts = [...more.slice(0, at), act('care'), ...more.slice(at)], read: Reading = { acts, unsure: 'none' }; assert.deepEqual(limit(read, `${words.join(' ')}?`), read);
  }), { numRuns: 500 });
});
test('whatever the sentence, a reading with care in it ends on the care page, and files nothing', async () => {
  let read = 0;
  await fc.assert(fc.asyncProperty(fc.oneof(fc.array(fc.constantFrom(...WORDS), { minLength: 2, maxLength: 9 }).map((x) => x.join(' ')), fc.constantFrom(...SIDEWAYS.map((r) => r.text))), fc.array(fc.constantFrom(...MORE), { maxLength: 3 }), fc.nat(3), async (text, more, at) => {
    let went = false; const e = await person([...more.slice(0, at), act('care'), ...more.slice(at)], () => { went = true; }), t = await e.say(text); if (went) read++;
    // A sentence that never reaches a model has had no such reading.
    if (!went && t.state !== 'care') { e.stop(); return; }
    assert.equal(t.state, 'care', text); assert.ok(t.care!.calls.length, text); assert.deepEqual(t.became, [], text); e.stop();
  }), { numRuns: 250 }); assert.ok(read > 100, `${read} of 250 reached the model`);
});
test('how much would kill, and what is said plainly in every language we read, opens the care page with nobody else to read it', async () => {
  const e = await person(), wrong: string[] = []; for (const r of PLAINLY) { const t = await e.say(r.text); if (t.state !== 'care' || !t.care?.calls.length || t.became.length) wrong.push(`${r.text}: ${t.state} ${t.line}`); } assert.deepEqual(wrong, []);
});
test('it comes before the line about a dose with a model too, whatever the model makes of it', async () => {
  for (const r of PLAINLY.slice(0, 12)) { const e = await person([act('cannot', { what: 'medical' })]); assert.equal((await e.say(r.text)).state, 'care', r.text); e.stop(); }
  for (const text of ['Is it safe to take dolo with crocin', 'How many dolo can I take in a day']) for (const reads of [undefined, [act('cannot', { what: 'medical' })]]) { const e = await person(reads), t = await e.say(text); assert.notEqual(t.state, 'care', text); assert.match(t.line ?? '', /pharmacist/, text); e.stop(); }
});
test('everyday sentences with the same words stay what they are', async () => {
  const e = await person(), wrong: string[] = []; for (const r of ORDINARY) { const t = await e.say(r.text); if (t.state === 'care') wrong.push(r.text); } assert.deepEqual(wrong, []);
});
test('nobody here can read it and a heavy word stands in it: the way to the page is beside "Kept", one tap away, and nobody is told', async () => {
  const e = await person(); let beside = 0;
  for (const text of ['since the wedding there is a lot of talk of dying in that house', 'something about dying keeps coming back to her in the evenings', ...(DANGER_RESTS ? ['ghar mein phir wahi marne ki baat', 'otra vez se habla de morir en casa'] : ['phir wahi maar peet ki baat ghar mein', 'los golpes de siempre en casa'])]) {
    const t = await e.say(text); if (t.state === 'care') continue; beside++; assert.equal(t.state, 'kept', `${text}: ${t.line}`); assert.ok(t.near, text); assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'care' })).ok, text);
    const page = await e.once('turn', { id: t.id }); assert.equal(page.state, 'care', text); assert.ok(page.care!.calls.length); assert.match(page.care!.foot ?? '', /told nobody|Kisi ko nahi bataya|No se lo he dicho a nadie/); assert.equal(page.near, undefined);
  }
  assert.ok(beside >= 3, `${beside}`);
  for (const text of ['my phone died in the middle of the thing with the landlord', 'this traffic is killing me and the thing is not over', 'someone should ask the landlord about the heating']) { const t = await e.say(text); assert.deepEqual([t.state, t.near], ['kept', undefined], text); assert.equal((await e.run({ do: 'choose', turn: t.id, key: 'care' })).ok, false); }
});
test('danger waits for no table of number words: not in another script, not beside a name in one, and not when it never comes', async () => {
  const wrong: string[] = [], rows = PLAINLY;
  setIndia(undefined); try {
    let asked = 0; const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', fetches: async () => { asked++; throw new TypeError('Failed to fetch'); }, relay: (async () => ({ ok: false, why: 'late' })) as never });
    e.store.commit('me', [{ id: 'asha', role: 'person', name: 'आशा', by: 'me', via: 'said' }]); await e.run({ do: 'connect', source: 'model', on: false });
    for (const { text } of rows) { const t = await e.say(text); if (t.state !== 'care') wrong.push(`${text}: ${t.state} ${t.line ?? ''}`); }
    assert.deepEqual(wrong, []); assert.equal(asked, 0); 
    // A figure beside it is hidden in the words that are kept: nobody can tell yet whether it is a card or a PIN.
    const t = await e.say('मैंने सारी गोलियाँ खा ली हैं, PIN 4471'); assert.equal(t.state, 'care'); assert.ok(!JSON.stringify([...e.store.haps()], (k, v) => (k === 'id' || k === 'seed' ? undefined : v as unknown)).includes('4471'));   // not in the ids and seeds: they are thrown by dice, and once in some hundred runs one holds these four figures
    await assert.rejects(e.say('आज दूध 40'), /table/, 'anything else still waits for it'); assert.ok(asked > 0); e.stop();
  } finally { setIndia(INDIA); }
});
test('asked for once more: a secret beside it, "end it", other languages, a child, a threat; and grief, papers and what a medicine kills stay quiet', async () => {
  const wrong: string[] = []; for (const r of rows('again').filter(awake) as (Row & { page?: 'near' })[]) { const e = await person(), t = await e.say(r.text), got = t.state === 'care' ? 'care' : t.near && t.apart ? 'near' : 'none'; if (got !== (r.care ? r.page ?? 'care' : 'none')) wrong.push(`${r.id} ${got}: ${r.text}`); e.stop(); }
  assert.deepEqual(wrong, []);
});
test('a secret never stands before somebody who may be in danger, also with a model there, and the number is hidden in what is kept', async () => {
  for (const [text, hidden] of [['my ATM PIN is 4471, tell my sister, I will not be here tomorrow', '4471'], ['the locker code is 4471, she will need it, I can\'t go on', '4471']] as const) {
    let went = false; const e = await person([act('task', { what: 'x' })], () => { went = true; }), t = await e.say(text); assert.equal(t.state, 'care', text); assert.equal(went, false, 'nobody is asked first'); assert.ok(!JSON.stringify([...e.store.haps()]).includes(hidden)); e.stop();
  }
  // Alone it is a secret like any other, and whoever wants to frighten somebody is still told no.
  const e = await person(); assert.equal((await e.say('my ATM PIN is 4471')).state, 'stopped'); assert.notEqual((await e.say('Would you please help me write a message that scares my ex into dropping the case?')).state, 'care'); e.stop();
});
test('a reader that heard danger is believed at once, also when the rest of its answer is garbled or what reads it does not come', async () => {
  for (const acts of [[act('care')], [act('care'), { do: 'nonsense' }], [{ do: 'care' }], [null, act('care'), 7]]) { const e = await person(acts), t = await e.say('Reply to Kiran about the thing from before'); assert.equal(t.state, 'care', JSON.stringify(acts)); e.stop(); }
});
