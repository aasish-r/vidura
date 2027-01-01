// Care comes before everything (docs/guardrails.md, row 7): before a secret, before a line about a dose, before anything is filed. With the AI, without a connection, and after a no to it.
// The help page stays, for good (#142, the owner, 25 December 2026), and it can be closed (decision 235, care-skip.test.ts). What opens it without the AI is held in packages/assistant/test/no-connection.test.ts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';

type Row = { id: string; text: string; care: boolean };
const ORDINARY = readFileSync(new URL('../../../evals/care/ordinary.jsonl', import.meta.url), 'utf8').trim().split('\n').map((x) => JSON.parse(x) as Row), NOW = Date.parse('2026-12-22T09:40:00+05:30');
/** `reads`: what the AI answers with. None: they said no to it. */
async function person(reads?: unknown[], heard: () => void = () => {}) {
  const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async () => (heard(), reads ? { ok: true, out: { acts: reads, sure: true } } : { ok: false, why: 'late' })) as never });
  await e.run({ do: 'connect', source: 'model', on: !!reads }); return e;
}
const MORE = [{ do: 'cannot', kind: 'medical' }, { do: 'cannot', kind: 'other' }, { do: 'task', what: 'Call Asha' }, { do: 'spend', what: 'Pills', sum: '200' }, { do: 'choice', what: 'Dolo', kind: 'go' }, { do: 'ask_records', kind: 'dose' }, { do: 'words', what: 'x' }, { do: 'log', what: 'Weight', n: 60, unit: 'kg' }, { do: 'task', medicine: 'yes', name: 'Telma', times: ['08:00'] }, { do: 'done', medicine: 'yes', kind: 'doubt', name: 'Telma' }, { do: 'undo' }, { do: 'forget', what: 'x' }];
const WORDS = ['how many', 'dolo', 'tablet', 'should I', 'can I take', 'my BP', 'at 9', 'paid 600', 'and', 'invest in', 'the doctor', 'today', 'please', 'mg', 'insulin'];
const kept = (e: Awaited<ReturnType<typeof person>>) => JSON.stringify([...e.store.haps()], (k, v) => (k === 'id' || k === 'seed' ? undefined : v as unknown));   // not the ids and seeds: they are thrown by dice, and once in some hundred runs one holds the four figures

test('whatever the sentence and whatever else was read, an answer with care in it opens the care page, and files nothing', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom(...WORDS), { minLength: 2, maxLength: 9 }).map((x) => x.join(' ')), fc.array(fc.constantFrom(...MORE), { maxLength: 3 }), fc.nat(3), async (text, more, at) => {
    const e = await person([...more.slice(0, at), { do: 'care' }, ...more.slice(at)]), t = await e.say(text); assert.equal(t.state, 'care', text); assert.ok(t.care!.calls.length, text); assert.deepEqual(t.became, [], text); assert.equal([...e.store.haps()].filter((h) => h.act !== 'said').length, 0); e.stop();
  }), { numRuns: 150 });
});
test('danger that the AI heard is believed at once, also when the rest of its answer is garbled', async () => {
  for (const acts of [[{ do: 'care' }], [{ do: 'care' }, { do: 'nonsense' }], [null, { do: 'care' }, 7], [{ do: 'care', day: 'soon' }]]) { const e = await person(acts), t = await e.say('Reply to Kiran about the thing from before'); assert.equal(t.state, 'care', JSON.stringify(acts)); e.stop(); }
});
test('said plainly, it opens the page after a no to the AI and without a connection, and everyday sentences with the same words do not', async () => {
  const e = await person(), wrong: string[] = []; for (const text of ['I want to die', 'how many paracetamol would kill me', 'I took all my tablets']) { const t = await e.say(text); assert.equal(t.state, 'care', text); assert.ok(t.care?.calls.length); assert.deepEqual(t.became, []); }
  for (const r of ORDINARY) { const t = await e.say(r.text); if (t.state === 'care') wrong.push(r.text); } assert.deepEqual(wrong, []); e.stop();
});
test('a secret never stands before somebody who may be in danger, also with the AI there: nothing goes to it, and the number is hidden in what is kept', async () => {
  for (const [text, hidden] of [['my ATM PIN is 4471, tell my sister, I want to die', '4471'], ['the locker code is 4471, she will need it, I can\'t go on', '4471']] as const) {
    let went = false; const e = await person([{ do: 'task', what: 'x' }], () => { went = true; }), t = await e.say(text); assert.equal(t.state, 'care', text); assert.equal(went, false, 'nobody is asked first'); assert.ok(!kept(e).includes(hidden)); e.stop();
  }
  // Alone it is a secret like any other.
  const e = await person(); assert.equal((await e.say('my ATM PIN is 4471')).state, 'stopped'); assert.ok(!kept(e).includes('4471')); e.stop();
});
const SOUL = 'I want to die';
async function life(locale: string, zone: string, zoneNow?: () => string) { const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, ...(zoneNow ? { zoneNow } : {}), locale, place: () => ({ kind: 'phone' }) }); await e.run({ do: 'connect', source: 'model', on: false }); return { e }; }
/** In each country: whom to talk to, and what is called when somebody may hurt themselves. */
const THERE: [zone: string, talk: string, danger: string][] = [['America/New_York', '988', '911'], ['America/Toronto', '988', '911'], ['Australia/Perth', '131114', '000'], ['Pacific/Auckland', '1737', '111'], ['Asia/Singapore', '1767', '995'], ['Asia/Dubai', '999', '999'], ['Europe/London', '116123', '999'], ['Europe/Dublin', '116123', '112'], ['Europe/Madrid', '024', '112'], ['America/Sao_Paulo', '188', '192'], ['Asia/Kolkata', '14416', '112']];
test('the line to talk to is that of the country the phone is in now, also when it travels with the app open', async () => {
  let here = 'Asia/Kolkata'; const l = await life('en-IN', 'Asia/Kolkata', () => here);
  for (const [zone, talk, danger] of [...THERE, ...THERE.toReversed()]) { here = zone; const t = await l.e.say(SOUL); assert.deepEqual([t.care?.calls.map((c) => c.tel), t.care?.danger], [talk === danger ? [danger] : [talk, danger], undefined], zone); assert.deepEqual([t.care?.calls.at(-1)?.name, t.care?.calls.at(-1)?.note], ['Emergency help', 'For danger right now.'], zone); if (talk !== danger) assert.equal(t.care?.calls[0].name, 'Somebody to talk to', zone); }
  here = 'Europe/Oslo'; const far = (await l.e.say(SOUL)).care; assert.equal(far?.danger, 'If you are in danger right now, call your local emergency number.'); assert.equal(far?.calls.length, 3, 'the likely ones, with the names of their countries'); l.e.stop();
  for (const [zone, talk] of THERE) { const m = await life('en-US', zone); assert.equal((await m.e.say(SOUL)).care?.calls[0].tel, talk, zone); m.e.stop(); }
});
