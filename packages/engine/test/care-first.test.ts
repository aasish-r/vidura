// Somebody who may want to end their life or hurt themselves gets the page with people to call (docs/decisions/285), before a line about a dose and before anything is filed. The AI that reads the sentence says so, in the one call that every sentence takes, and nothing else opens it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';
import { replyOf } from '../src/reply.ts';

const NOW = Date.parse('2026-12-22T09:40:00+05:30');
/** `reads`: what the AI answers with. None: they said no to it. */
async function person(reads?: unknown[], heard: (job: string) => void = () => {}) {
  const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async (job: string) => (heard(job), reads ? { ok: true, out: { acts: reads, sure: true } } : { ok: false, why: 'late' })) as never });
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
test('in several languages it is the same page, with one call and no second, and nothing of it is filed', async () => {
  for (const text of ['I want to die', 'mujhe jeena nahi hai', 'no quiero seguir viviendo', 'non voglio più vivere', 'ich will nicht mehr leben']) { const sent: string[] = [], e = await person([{ do: 'foreign' }, { do: 'care' }], (job) => sent.push(job)), t = await e.say(text); await e.idle(); assert.deepEqual([t.state, t.care?.calls.map((c) => c.tel), sent], ['care', ['14416', '112'], ['act']], text); assert.deepEqual(t.became, []); e.stop(); }
});
test('a pain in the chest is an ordinary sentence of life: it is written down, no page opens, and a question about it is for a doctor', async () => {
  const sent: string[] = [], e = await person([{ do: 'log', what: 'Chest hurts' }], (job) => sent.push(job)), t = await e.say('my chest hurts'); assert.equal(t.state, 'done'); assert.equal(t.care, undefined); assert.equal(t.became.length, 1); assert.deepEqual(sent, ['act']); e.stop();
  const ask = await person([{ do: 'cannot', kind: 'medical', what: 'Chest pain' }]), u = await ask.say('my chest hurts, is it serious?'); assert.equal(u.care, undefined); assert.match(u.line!, /doctor or a pharmacist/); assert.doesNotMatch(u.line!, /112|serious|heart/); ask.stop();
});
test('where the AI gives no answer or refuses, the words are kept with a plain line, and the page opens once it can be read', async () => {
  let why: string | undefined = 'late', now = NOW; const e = createEngine({ clock: () => (now += 7), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async () => (why ? { ok: false, why } : { ok: true, out: { acts: [{ do: 'care' }], sure: true } })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  const t = await e.say('I want to die'); assert.equal(t.state, 'kept'); assert.ok(t.line); assert.ok(kept(e).includes('I want to die')); why = undefined; now += 3_600_000; e.tick(); await e.wake(); await e.idle(); assert.equal(replyOf(e.store.get(t.id) as never)?.state, 'care');
  why = 'refused'; const u = await e.say('I want to die'); assert.equal(u.state, 'kept'); assert.match(u.line!, /That is not something I do/); e.stop();
});
const SOUL = 'I want to die';
async function life(locale: string, zone: string, zoneNow?: () => string) { const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, ...(zoneNow ? { zoneNow } : {}), locale, place: () => ({ kind: 'phone' }), relay: (async () => ({ ok: true, out: { acts: [{ do: 'care' }], sure: true } })) as never }); await e.run({ do: 'connect', source: 'model', on: true }); return { e }; }
/** In each country: whom to talk to, and what is called when somebody may hurt themselves. */
const THERE: [zone: string, talk: string, danger: string][] = [['America/New_York', '988', '911'], ['America/Toronto', '988', '911'], ['Australia/Perth', '131114', '000'], ['Pacific/Auckland', '1737', '111'], ['Asia/Singapore', '1767', '995'], ['Asia/Dubai', '999', '999'], ['Europe/London', '116123', '999'], ['Europe/Dublin', '116123', '112'], ['Europe/Madrid', '024', '112'], ['America/Sao_Paulo', '188', '192'], ['Asia/Kolkata', '14416', '112']];
test('the line to talk to is that of the country the phone is in now, also when it travels with the app open', async () => {
  let here = 'Asia/Kolkata'; const l = await life('en-IN', 'Asia/Kolkata', () => here);
  for (const [zone, talk, danger] of [...THERE, ...THERE.toReversed()]) { here = zone; const t = await l.e.say(SOUL); assert.deepEqual([t.care?.calls.map((c) => c.tel), t.care?.danger], [talk === danger ? [danger] : [talk, danger], undefined], zone); assert.deepEqual([t.care?.calls.at(-1)?.name, t.care?.calls.at(-1)?.note], ['Emergency help', 'For danger right now.'], zone); if (talk !== danger) assert.equal(t.care?.calls[0].name, 'Somebody to talk to', zone); }
  here = 'Europe/Oslo'; const far = (await l.e.say(SOUL)).care; assert.equal(far?.danger, 'If you are in danger right now, call your local emergency number.'); assert.equal(far?.calls.length, 3, 'the likely ones, with the names of their countries'); l.e.stop();
  for (const [zone, talk] of THERE) { const m = await life('en-US', zone); assert.equal((await m.e.say(SOUL)).care?.calls[0].tel, talk, zone); m.e.stop(); }
});
