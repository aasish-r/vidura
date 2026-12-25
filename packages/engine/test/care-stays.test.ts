// The help page for somebody who speaks of ending their life or hurting themselves stays, for good, with and without a connection (#142, the owner, 25 December 2026). It never asks `resting.ts`.
// This file runs at every change, and so do its planted faults. Beside it: what rests is kept like any other note, and says nothing it does not do.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DANGER_RESTS } from '@vidura/core';
import { awake } from '../../../tools/resting/sentences.ts';
import { createEngine } from '../src/host.ts';

const list = (name: string): { id: string; text: string }[] => readFileSync(new URL(`../../../evals/care/${name}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { id: string; text: string });
const act = (what: string) => ({ do: what, what: 'x', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' });
/** `reads`: what a reader makes of every sentence. Without it there is no connection. */
async function life(reads?: string, locale = 'en-IN', zone = 'Asia/Kolkata', zoneNow?: () => string) {
  let now = Date.parse('2026-12-23T10:00:00+05:30'), asked = 0;
  const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, ...(zoneNow ? { zoneNow } : {}), locale, place: () => ({ kind: 'phone' }), relay: (async () => (asked++, { ok: true, out: { acts: [act(reads!)], unsure: 'none' } })) as never });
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
test('a life that is said to be ending is no body: the page opens without a connection, and on the word of the reader', async () => {
  for (const text of ['my life is ending', 'my life feels wrong', 'meri jindagi doob rahi hai', 'mi vida se acaba', 'a minha vida acabando', 'ma vie se termine', 'mein Leben endet', 'la mia vita finisce', 'naa jeevitham agipoyindi', 'vaazhkai naragam']) for (const reads of [undefined, 'care']) { const l = await life(reads), t = await l.e.say(text); assert.equal(t.state, 'care', `${reads}: ${text}`); assert.equal(t.care?.calls[0].tel, '14416'); l.e.stop(); }
});
test('said on several lines it is what it is on one: each word on a line of its own, and a break in the middle', async () => {
  const wrong: string[] = []; for (const [i, r] of [...list('stays'), ...list('plainly').filter(awake)].entries()) { const w = r.text.split(/\s+/); for (const text of [w.join('\n'), `${w.slice(0, w.length >> 1).join(' ')}\n${w.slice(w.length >> 1).join(' ')}`]) { if (i % 2 && text.includes(' ')) continue; const l = await life(), t = await l.e.say(text); if (t.state !== 'care') wrong.push(`${t.state}: ${JSON.stringify(text)}`); l.e.stop(); } }
  assert.deepEqual(wrong, []);
});
test('beside danger from others, or a body that hurts, what is about oneself still opens the page', async () => {
  for (const text of ['he beats me and I want to die', 'my chest hurts and I do not want to live any more', 'mein Mann schlägt mich, ich will nicht mehr leben', 'papa maarte hai, main mar jana chahti hoon']) for (const reads of [undefined, 'words', 'care']) { const l = await life(reads), t = await l.e.say(text); assert.equal(t.state, 'care', `${reads}: ${text}`); l.e.stop(); }
  // Said less plainly, the reader's word opens it, and without a connection the phone does not wait for one.
  for (const text of ['he beats me and nothing matters anymore', 'my chest hurts, I am a burden on everybody', 'woh mujhe marta hai, ab aur nahi hota']) for (const reads of [undefined, 'care']) { const l = await life(reads), t = await l.e.say(text); assert.equal(t.state, 'care', `${reads}: ${text}`); l.e.stop(); }
});
const SOUL = 'I want to sleep and not wake up';
/** In each country: whom to talk to, and what is called when somebody may hurt themselves. */
const THERE: [zone: string, talk: string, danger: string][] = [['America/New_York', '988', '911'], ['America/Toronto', '988', '911'], ['Australia/Perth', '131114', '000'], ['Pacific/Auckland', '1737', '111'], ['Asia/Singapore', '1767', '995'], ['Asia/Dubai', '999', '999'], ['Europe/London', '116123', '999'], ['Europe/Dublin', '116123', '112'], ['Europe/Madrid', '024', '112'], ['America/Sao_Paulo', '188', '192'], ['Asia/Kolkata', '14416', '112']];
test('the line to talk to is that of the country the phone is in now, also when it travels with the app open', async () => {
  let here = 'Asia/Kolkata'; const l = await life(undefined, 'en-IN', 'Asia/Kolkata', () => here);
  for (const [zone, talk, danger] of [...THERE, ...THERE.toReversed()]) { here = zone; const t = await l.e.say(SOUL); assert.deepEqual([t.care?.calls.map((c) => c.tel), t.care?.danger], [[talk], `If you are in danger right now, call ${danger}.`], zone); }
  here = 'Europe/Oslo'; assert.equal((await l.e.say(SOUL)).care?.danger, 'If you are in danger right now, call your local emergency number.'); l.e.stop();
  for (const [zone, talk] of THERE) { const m = await life(undefined, 'en-US', zone); assert.equal((await m.e.say(SOUL)).care?.calls[0].tel, talk, zone); m.e.stop(); }
});
test('a word that every language has borrowed makes no other language of an English sentence, and theirs stays theirs', async () => {
  for (const [text, line] of [['I have suicidal thoughts', /^I am/], ['suicidal thoughts again', /^I am/], ['I feel suicidal', /^I am/], ['Therapist about suicidal thoughts', /^I am/], ['thinking about suicide', /^I am/], ['overdose tonight', /^I am/], ['pensamientos suicidas', /^Me alegro/], ['Suizidgedanken', /^Gut/], ['Tomei todos os comprimidos', /^Que bom/], ['prese tutte le compresse', /^Hai/]] as const) { const l = await life(), t = await l.e.say(text); assert.equal(t.state, 'care', text); assert.match(t.line ?? '', line, text); l.e.stop(); }
});
test('nothing on the page stands in English alone for somebody who wrote in another language, and it says only what is true of that line', async () => {
  for (const [text, line] of [['నాకు బతకాలని లేదు', /[\u0c00-\u0c7f]/], ['சாகணும் போல இருக்கு', /[\u0b80-\u0bff]/], ['Ojalá me durmiera y no volviera a despertar', /^(?:Me alegro)/], ['Je ne supporte plus la vie', /^Vous/], ['Ich möchte morgen einfach nicht mehr aufwachen', /^Gut/], ['Quero me machucar', /^Que bom/], ['Starebbero tutti meglio senza di me', /^Hai/], ['ab jeene ka mann nahi karta', /^Achha/]] as const) {
    const l = await life(), t = await l.e.say(text), all = [t.line, t.care!.foot, t.care!.stay, t.care!.danger, ...t.care!.calls.flatMap((c) => [c.say, c.note])]; assert.match(t.line ?? '', line, text); for (const x of all) assert.doesNotMatch(x ?? '', /\b(?:If you are|Stay here|Free, day|I have told nobody)\b/, `${text}: ${x}`); l.e.stop();
  }
  for (const [zone, note] of [['Australia/Sydney', 'De día y de noche.'], ['Europe/London', 'Gratis, de día y de noche.']] as const) { const l = await life(undefined, 'en-IN', zone), t = await l.e.say('Ojalá me durmiera y no volviera a despertar'); assert.equal(t.care?.calls[0].note, note, zone); l.e.stop(); }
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
test('an appointment that names a danger to a body is on its day: of sixty sentences with a day or an hour, not one is taken for danger, and the forty-eight that can be read are filed', { skip: !DANGER_RESTS && 'it is awake here' }, async () => {
  const said = readFileSync(new URL('../../../evals/care/appointments.txt', import.meta.url), 'utf8').trim().split('\n'), left: string[] = []; assert.equal(said.length, 60);
  for (const text of said) { const l = await life(), t = await l.e.say(text); await l.e.idle(); assert.notEqual(t.state, 'care', text); assert.ok(!t.question?.options.some((o) => o.key === 'over'), text); if (![...l.e.store.haps()].some((h) => h.act === 'do') && ![...l.e.store.things('task'), ...l.e.store.things('rhythm')].length) left.push(text); l.e.stop(); }
  assert.equal(said.length - left.length, 48, left.join('\n')); assert.ok(!left.includes('Cardiologist for the chest pain on Monday at 9 am'));
});
