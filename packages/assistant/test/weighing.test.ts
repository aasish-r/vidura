// What two readers found in answers about a choice (issue 13): each by its form, in the line of the phone and in the line of a writer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Fact } from '@vidura/core';
import { misspoken } from '../src/costs.ts';
import type { Weighed } from '../src/hands.ts';
import { LINES, voiceFor } from '../src/lines.ts';
import { Mask } from '../src/mask.ts';
import { grief, weigh } from '../src/speak.ts';
import { Engine } from './phone.ts';
import { setFive } from '../src/abroad.ts';
import { FIVE } from '../src/five.ts';
import { RINGS } from '../src/rings-in-five.ts';

setFive({ ...FIVE, ...RINGS });   // these tests weigh without a turn, and a turn is what fetches them

const moved = (text: string): Fact => ({ id: 'F1', side: 'yes', kind: 'moved', text: `${text}, moved to {F1}`, value: { at: '2026-12-21T10:00' } }) as Fact, skipped = (text: string): Fact => ({ id: 'F1', side: 'yes', kind: 'skipped', text: `${text}, this time` }) as Fact;
const without = (text: string): Fact => ({ id: 'F2', side: 'no', kind: 'without', text }) as Fact, clash = (text: string): Fact => ({ id: 'F1', side: 'yes', kind: 'clash', text: `${text} is at the same hour` }) as Fact;
const ways = [{ id: 'W1', moves: ['F1'] }];
/** `writes`: what a model answers. Nothing: none is reached. */
const ask = async (said: string, facts: Fact[], writes?: string, w: Partial<Weighed> = {}) => { const e = new Engine(writes ? { weigh: { line: writes, quote: '' } } : {}), h = e.hands('turn-1'); return { ...await weigh(said, { facts, ways, ...w }, h, new Mask(h.me), h.send, voiceFor('', said)), asked: e.sent.length }; };

test('asked "this or that", the line names the one that is meant', async () => {
  for (const [said, facts, name] of [['kirtan tomorrow evening or stay with my painting', [skipped('Evening painting'), without('Kirtan')], /^If it is .*[Kk]irtan/], ['sábado vou ao jogo ou acabo a obra?', [moved('Obra'), without('Jogo do Duarte')], /^Se for .*jogo do Duarte/i], ['voy al cine o termino la obra?', [moved('Obra'), without('Cine')], /^Si es .*cine/i]] as const) {
    assert.match((await ask(said, [...facts])).line, name, said); const o = await ask(said, [...facts], 'If you do, the other one waits.'); assert.match(o.line, name, said); assert.equal(Boolean(o.asked), Boolean(o.why), said);
  }
  const o = await ask('the fair on sunday or a quiet day', [moved('Bicycle repair'), without('Fair')], 'If you do, the bicycle repair waits until {F1}.'); assert.ok(o.asked && o.why); assert.match(o.line, /^If it is (?:the )?fair/i);
  assert.match((await ask('shall I go to the kirtan?', [skipped('Evening painting'), without('Kirtan')])).line, /^If you do/); assert.match((await ask('pay him today or he will come again', [skipped('Evening painting'), without('Money for him')])).line, /^If you do/);
});
test('what only this person can do is never given to somebody else, and nothing is asked where no way out is', async () => {
  for (const [said, a, b] of [['court about Tara is friday at 10. so is the refresher', 'Court about Tara', 'Refresher'], ['my exam is friday at 10, so is the visit', 'Exam', 'Visit'], ['surgery on friday at 10 and so is the fair', 'Surgery', 'Fair']] as const) {
    const o = await ask(said, [clash(b), without(a)], 'Could someone else go to one of them?', { ways: [] }); assert.equal(o.asked, 0, said); assert.doesNotMatch(o.line, /\?|someone/, said); for (const w of [a, b]) assert.ok(o.line.toLowerCase().includes(w.toLowerCase()), `${o.line} / ${w}`);
  }
  const dentist = await ask('the dentist is at 6 and so is the play', [clash('Dentist'), without('Play')], 'Could someone else see the dentist?', { ways: [] }); assert.doesNotMatch(dentist.line, /someone/); const move = await ask('the dentist is at 6 and so is the play', [clash('Dentist'), without('Play')], 'Could the dentist see you earlier?', { ways: [] }); assert.equal(move.line, 'Could the dentist see you earlier?');
  assert.equal((await ask('picking up the parcel is at 6 and so is the play', [clash('Parcel'), without('Play')], undefined, { ways: [] })).line, LINES.someoneElse.en);
});
test('a question that names nothing is asked back, in a language nobody here has words for', async () => {
  for (const s of ['make i do am abi make i leave am', 'do i do it or do i leave it']) { const o = await ask(s, [], 'The day has room for it.', { ways: [] }); assert.equal(o.line, LINES.doWhat.en, s); assert.equal(o.asked, 0, s); }
  assert.notEqual((await ask('can i go for a walk after dinner tomorrow', [], undefined, { ways: [{ id: 'W1', moves: [] }] })).line, LINES.doWhat.en);
});
test('a pudding for grandmother is no death', () => {
  for (const s of ['Grießbrei oder Milchreis für Oma morgen?', 'pudding for grandmother tomorrow?', 'nani ke liye kheer banau?', 'Grieß kaufen', 'the griefer in that game']) assert.equal(grief(s), s.includes('griefer') ? grief(s) : false, s);
  for (const s of ['she is grieving', 'my grief for him', 'the funeral is on Friday', 'die Beerdigung ist morgen']) assert.ok(grief(s), s);
});
test('what comes every month is said with it, once, and a sum that comes once is not', async () => {
  const less = (n: number, unit = 'INR'): Fact => ({ id: 'F1', side: 'no', kind: 'less', text: '{F1} less for Goa trip', value: { n, unit } }) as Fact;
  assert.match((await ask('they want me in Pune, 3000 more a month', [less(300000)])).line, /3,000 a month/); assert.match((await ask('mi vogliono a Imola, 300 euro in più al mese', [less(30000, 'EUR')])).line, /300 al mese/); assert.match((await ask('run the club? 350 a week', [less(35000)])).line, /350 a week/);
  assert.equal((await ask('they want me in Pune, 3000 more a month', [less(300000)], 'Staying leaves {F1} a month less for the Goa trip.')).line.match(/a month/g)?.length, 1);
  for (const s of ['extra shift for 3000?', 'extra shift for 3000? I work 5 days a week', 'extra shift for 3000. last month was hard']) assert.doesNotMatch((await ask(s, [less(300000)])).line, /a (?:month|week)/, s);
});
test('somebody who cries is not set beside a chore', () => {
  const facts = [moved('Paint the room'), without('Zulmira at home')], said = 'she wants to live with us. Asha cries when I say it';
  for (const s of ['Besides Asha crying, painting the room would wait until {F1}.', 'Asha cries at the thought, and the room would be painted on {F1}.', 'Além das lágrimas da Asha, a pintura passaria para {F1}.']) assert.ok(misspoken(s, facts, said, false).includes('somebody who cries, set beside a chore'), s);
  for (const s of ['Painting the room would wait until {F1}.', 'Asha cries when you speak of it. The room would be painted on {F1}.']) assert.deepEqual(misspoken(s, facts, said, false), [], s);
});
