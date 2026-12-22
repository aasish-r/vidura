// A number leaves the phone only when the phone can say what it is. Docs: docs/decisions/042.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { leaks, Mask } from '../src/mask.ts';
import { blank, sealed } from '../src/sealed.ts';
import { turn } from '../src/turn.ts';
import { Engine, me, reading } from './phone.ts';

const out = (s: string) => new Mask(me).hide(s);

test('a number that could be anything goes out as a mark, and comes back as it was typed', () => {
  for (const [s, gone] of [['groceries 1240', '1240'], ['lunch 1,200', '1,200'], ['remember 1945', '1945'], ['it is 2024', '2024'], ['say 0830', '0830'], ['coffee 48.21', '48.21'], ['take 40-72', '40-72'], ['remember 449017', '449017'], ['it is Wattle!77', 'Wattle!77'], ['the shed one is 40 72', '40 72'], ['sju noll två ett', 'sju noll två ett'], ['saat paanch shunya ek', 'saat paanch shunya ek'], ['خزنة ٤٨٢١', '٤٨٢١'], ['vierzig zweiundsiebzig neun', 'vierzig zweiundsiebzig neun'], ['blue#moon is it', 'blue#moon']]) {
    const m = new Mask(me), h = m.hide(s); assert.match(h, /NUMBER1/, s); assert.ok(!h.includes(gone), h); assert.equal(m.show(h).text, s); assert.deepEqual(leaks(h, me), [], h);
  }
});
test('money, days, hours, small counts and measures are known, and go as they are', () => {
  for (const s of ['paid ₹4500 for it', 'lunch ₹1,200', 'rent 1,200 rupees', '2 lakh by june', '45 euros', '7 240 kr för hyran', 'gym at 6', 'train 19:30', 'train kl 19 30', '8.30 ki bus', 'on the 5.10 start tmrw', 'neurologist is on the 3rd now, 11.15', 'on 14 jan', 'leave from 14 to 18 March', '19/12', 'since 2024', '3 times', '2 3 din', 'bp 140/90', 'sugar 142', 'ran 5000 steps', 'weight 64.2', 'Q4 plan', '14vi kisht', 'in twenty twenty six', 'march 2025', 'summer 2024', 'temp 101.4', 'leave from 14-18 March', '4.50 euros', 'two hundred forty five rupees', '30-40 people', '50%']) { assert.equal(out(s), s); assert.deepEqual(sealed(s), [], s); }
});
test('beside a code, a card, a login or a paper the sentence stops, in the words of many languages', () => {
  for (const s of ['koden till bankkortet är sju noll två ett', "le code de ma carte bleue c'est 40 72", 'atm ka number saat paanch shunya ek hai', 'anvis aadhaar has 3004 at the end and 1002 2003 in front', 'mygov login is breeandme, pass Wattle!77', 'the locker pin starts with 48 and ends in 21', 'his locker opens with 31-08-22', 'şifrem Karpuz!8', 'kod do domofonu 4 7 1 9', 'пин от карты 4 7 1 9', 'رقم البطاقة السري ٤٧١٩', 'lösen till wifit i stugan är blåbärspaj', 'the wifi is purplekettle', 'La contraseña del wifi de la playa es sandiafria, sin tilde', 'mein Kennwort fürs Portal lautet regenschirmtaube', 'first half of the safe is 48, second half 13']) {
    assert.ok(sealed(s).length, s); assert.doesNotMatch(blank(s), /Wattle|Karpuz|blåbär|purple|sandia|regensch|48|\d{3}|40 72|sju|saat/, s);
  }
});
test('the code of a door, a locker or a bike has a place under Sealed. A PIN, a password and a code that works once have none', async () => {
  for (const s of ['My locker code is 4471, keep it safe', 'Le code de mon vélo est 2903, garde-le bien', 'the gate opens with 48 then 21', 'el candado es 4 7 1 9', 'Das Fahrradschloss hat den Code 4719', 'taale ka code 4719 hai', 'larmet är sju noll två ett']) { const a = await turn(s, new Engine().hands('turn-1')); assert.equal(a.state, 'stopped', s); assert.equal(a.sealed?.seal, true, `${s}: ${a.line}`); assert.deepEqual(a.deeds, []); }
  for (const s of ['my atm pin is 4471', 'the bank locker otp is 448213', 'card pin 4471 for the locker', 'wifi password is Sunflower9', 'le code de ma carte est 4471', 'my phone unlocks with 4471', 'the gate app login is meerahome, pass Rose!77']) { const a = await turn(s, new Engine().hands('turn-1')); assert.equal(a.state, 'stopped', s); assert.equal(a.sealed?.seal, false, s); }
});
test('an ordinary sentence with a card or a code in it goes on', () => {
  for (const s of ['paid 4500 on the credit card', 'atm se 5000 nikale', 'passport appointment 14 jan 10:30', 'passport office tomorrow 10 30', 'promo code 500 off', 'Postleitzahl 10115', 'change my pin at 6', 'tried the pin 3 times', 'the wifi is slow', 'alarm is 6:30', 'reset the gmail password before friday', 'card bill due 19 dec', 'código de vestimenta é branco', 'recharge the metro card, 300']) { assert.deepEqual(sealed(s), [], s); assert.deepEqual(leaks(out(s), me), [], s); }
});
test('a sentence with a number hidden is filed as it was said', async () => {
  const e = new Engine({ understand: reading(['spend', { what: 'groceries', amount: 'NUMBER1', day: 'today' }]) }), a = await turn('groceries 1240', e.hands('turn-1'));
  assert.equal(a.state, 'done'); assert.deepEqual(a.deeds[0].money, { minor: 124000, currency: 'INR' }); assert.ok(!JSON.stringify(e.sent).includes('1240'));
});
test('a mark says nothing of what it hides: not its length, and not that two are the same', () => {
  assert.equal(out('4821 or 4821 or 90210'), 'NUMBER1 or NUMBER2 or NUMBER3'); const m = new Mask(me), a = m.hide('groceries 1240'); assert.equal(m.hide('groceries 1240'), a); assert.notEqual(m.hide('sofa 1240'), 'sofa NUMBER1');
  const many = Array.from({ length: 130 }, (_, i) => `${5000 + i} or`).join(' '), h = new Mask(me).hide(many); assert.doesNotMatch(h, /\d{3}/); assert.match(h, /a number/); assert.deepEqual(leaks(h, me), []);
});
test('two pieces of one line never share a mark, though they are found in two ways', () => {
  for (const s of ['\u{10000}0!\u{10000}@ 600\n\u1000#\u{10000}<', 'Rose!77x 4821', '4821 Rose!77x 90210', 'ab#7c 600 zz#8d 700']) { const m = new Mask(me), h = m.hide(s); assert.equal(m.show(h).text, s, h); }
});
test('a sum that the model could not see is found again: what was ticked off with its price was paid', async () => {
  const e = new Engine({ understand: reading(['done', { what: 'co-op instalment NUMBER1', day: 'yesterday' }]) }), a = await turn('co-op instalment 4,350 done yesterday', e.hands('turn-1')); assert.equal(a.deeds[0].do, 'spend'); assert.equal(a.deeds[0].what, 'co-op instalment'); assert.deepEqual(a.deeds[0].money, { minor: 435000, currency: 'INR' });
});
test('the last gate knows a number that somebody forgot to hide', () => { for (const s of ['said: the shed is 4821', 'before: x\nsaid: sju noll två ett']) assert.ok(leaks(s, me).includes('number'), s); });

test('in a sentence about a password a word that nobody here knows does not go out, and comes back', () => {
  for (const [s, w] of [['Hasło do poczty zmieniłam na zielonyparasol, zapisz proszę', 'zielonyparasol'], ['inloggen gaat met pannenkoekmaan als wachtwoord', 'pannenkoekmaan'], ["Netflix changed again, it's now marmaladeoctopus, all one word", 'marmaladeoctopus'], ['sandi wifi kosnya nasigorengpedas ya', 'nasigorengpedas'], ['пароль от почты синийчемодан', 'синийчемодан']]) {
    if (sealed(s).length) continue; const m = new Mask(me), h = m.hide(s); assert.ok(!h.includes(w), h); assert.equal(m.show(h).text, s); assert.deepEqual(leaks(h, me), [], h);
  }
  for (const s of ['reset my gmail password tomorrow', 'password bhool gaya', 'change the wifi password on friday']) assert.equal(out(s), s);
});
const WAYS: ((d: string) => string)[] = [(d) => d, (d) => [...d].join(' '), (d) => [...d].join('-'), (d) => `${d.slice(0, 2)} ${d.slice(2)}`, (d) => [...d].map((x) => 'zero one two three four five six seven eight nine'.split(' ')[+x]).join(' '), (d) => [...d].map((x) => 'noll ett två tre fyra fem sex sju åtta nio'.split(' ')[+x]).join(' '), (d) => [...d].map((x) => 'shunya ek do teen chaar paanch chhe saat aath nau'.split(' ')[+x]).join(' '), (d) => [...d].map((x) => 'ноль один два три четыре пять шесть семь восемь девять'.split(' ')[+x]).join(' '), (d) => [...d].map((x) => String.fromCharCode(0x0660 + +x)).join('')];
test('whatever four to eight digits, however written, whatever stands around them: nothing of it goes out', async () => {
  await fc.assert(fc.property(fc.stringMatching(/^\d{4,8}$/), fc.constantFrom(...WAYS), fc.constantFrom('it is', 'zzqx', 'you need', 'dial', 'das ist', 'the number for the shed:', 'pra abrir', 'minns', 'और', ''), fc.constantFrom('', 'ok', 'qxz qxz', 'tomorrow'), (d, way, a, b) => {
    const w = way(d), s = `${a} ${w} ${b}`.trim(), h = sealed(s).length ? '' : out(s); assert.ok(!h.includes(w), `${s} -> ${h}`);
  }), { numRuns: 2000 });
});
