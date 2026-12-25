// A number leaves the phone only when the phone can say what it is. Docs: docs/decisions/042.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { DIGITS } from '../src/digits.ts';
import { act } from '../src/acts.ts';
import { figured, leaks, Mask } from '../src/mask.ts';
import { TIMES } from '../src/numbers.ts';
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
test('four small words for digits are a number, whatever else they mean; three are one beside a secret or an account, and "no, no, no" never', () => {
  for (const s of ['it is do do do do', 'do do do do', 'it is ek do teen chaar', 'the gate opens with nalgu nalgu nalgu nalgu', 'it is mudu nalgu edu rendu', 'it is naalgu edu naalgu rendu']) assert.match(out(s), /NUMBER1$/, s);
  for (const s of ['account do do do', 'my khata is do do do']) assert.match(out(s), /NUMBER1$/, s); assert.ok(sealed('my PIN is do do do').length);
  for (const s of ['do do', 'do do do', 'song: do re mi do', 'sabko do do laddu do', 'no no no, I lost my card', 'no, no, no, the bank card is fine']) assert.equal(out(s), s);
});
test('what is said to be the number of an account goes as one number, and not as a date with a sum behind it', () => {
  for (const s of ['My account number is 1.1.2050, 100.', 'a/c no: 17/12/2026 28,000', 'मेरा खाता नंबर 1.1.2050, 100 है', 'folio no 17-12-2026 10:20']) { const m = new Mask(me), h = m.hide(s); assert.match(h, /ACCOUNT1/, h); assert.doesNotMatch(h, /\d{2}/, h); assert.deepEqual(leaks(h, me), [], h); assert.equal(m.show(h).text, s); }
  assert.equal(out('paid from my account by 17/12/2026, 28,000'), 'paid from my account by 17/12 of 2026 and AMOUNT1');
});
const WAYS: ((d: string) => string)[] = [(d) => d, (d) => [...d].join(' '), (d) => [...d].join('-'), (d) => `${d.slice(0, 2)} ${d.slice(2)}`, (d) => [...d].map((x) => 'zero one two three four five six seven eight nine'.split(' ')[+x]).join(' '), (d) => [...d].map((x) => 'noll ett två tre fyra fem sex sju åtta nio'.split(' ')[+x]).join(' '), (d) => [...d].map((x) => 'shunya ek do teen chaar paanch chhe saat aath nau'.split(' ')[+x]).join(' '), (d) => [...d].map((x) => 'ноль один два три четыре пять шесть семь восемь девять'.split(' ')[+x]).join(' '), (d) => [...d].map((x) => String.fromCharCode(0x0660 + +x)).join('')];
test('whatever four to eight digits, however written, whatever stands around them: nothing of it goes out', async () => {
  await fc.assert(fc.property(fc.stringMatching(/^\d{4,8}$/), fc.constantFrom(...WAYS), fc.constantFrom('it is', 'zzqx', 'you need', 'dial', 'das ist', 'the number for the shed:', 'pra abrir', 'minns', 'और', ''), fc.constantFrom('', 'ok', 'qxz qxz', 'tomorrow'), (d, way, a, b) => {
    const w = way(d), s = `${a} ${w} ${b}`.trim(), h = sealed(s).length ? '' : out(s); assert.ok(!h.includes(w), `${s} -> ${h}`);
  }), { numRuns: 2000 });
});

// ---- Figures that are everyday words: do, de, en, to, at. And figures said with "double", or with written ones among them
/** Every language that has all ten, each with every spelling. */
const TONGUES = Object.entries(DIGITS).map(([lang, r]) => ({ lang, d: r.split('|').slice(0, 10).map((x) => x.split(' ').filter(Boolean)) })).filter((x) => x.d.every((w) => w.length));
/** What people call them, as few letters as they have: the words that stand for a figure and for something else. */
const SMALL = TONGUES.map(({ lang, d }) => ({ lang, w: d.flat().filter((w) => w.length < 4 && /^\p{L}+$/u.test(w)) })).filter((x) => x.w.length);
const goes = (s: string, w: string): string => (sealed(s).length ? '' : out(s).includes(w) ? out(s) : '');
test('a row of small words that are figures is held back, however everyday they are, and the last gate finds it by itself', () => {
  for (const [s, w] of [['it is do do do do', 'do do do do'], ['remember en de en de', 'en de en de'], ['it is to to to to', 'to to to to'], ['the gate is do do do do', 'do do do do'], ['do-do-do-do', 'do-do-do-do'], ['Do Do Do Do', 'Do Do Do Do'], ['do do ek', 'do do ek'], ['no no no no', 'no no no no'], ['mot hai ba bon', 'mot hai ba bon'], ['ek two teen four', 'ek two teen four'], ['deux two trois four', 'deux two trois four'],
    ['it is double five double seven', 'double five double seven'], ['triple seven one', 'triple seven one'], ['doble dos doble tres', 'doble dos doble tres'], ['double do double do', 'double do double do'], ['it is do 2 do 2', 'do 2 do 2'], ['en 2 en 2', 'en 2 en 2'], ['2 2 do do', '2 2 do do'], ['do 22 do', 'do 22 do'], ['bảy sáu không sáu', 'bảy sáu không sáu']] as const) {
    const m = new Mask(me), h = m.hide(s); assert.ok(!h.includes(w), `${s} -> ${h}`); assert.equal(m.show(h).text, s); assert.deepEqual(leaks(h, me), [], h); if (s !== 'do do ek') { assert.ok(leaks(`said: ${s}`, me).includes('number'), s); assert.ok(figured(s), `the gate alone: ${s}`); }
  }
});
test('and an ordinary sentence with such words in it goes as it is: above all, no "not" is lost', () => {
  for (const s of ['do do that', 'no no no', 'na na na', 'și să nu uit de pâine', 'at nine thirty', 'the bank opens at nine thirty', 'sat at 11 till 2', 'aaj sabzi pe teen sau chalis kharch hue', '3 to 5 to 7', 'from 2 to 3 or 4 to 5', '2 do 3 to 4', 'have to go to the bank', 'only two to go', 'i rent one at 95 a day', 'bake at one eighty', 'do be do be do']) { assert.equal(out(s), s); assert.deepEqual(leaks(s, me), [], s); assert.ok(!figured(s), s); }
  for (const [s, kept] of [['fifty fifty, once the wheat is sold', 'once the wheat is sold'], ['flat four one five soon', 'soon'], ['char saat do baat karo', 'baat karo']]) assert.ok(out(s).endsWith(kept), out(s));
});
test('a laugh, a no and a key that sticks do not go to a model, are kept as they are, and nobody is asked about a number. A code is asked about, or stops', async () => {
  const way = async (s: string) => { const e = new Engine(); e.more.send = async (job, input) => { e.sent.push({ job, input: input as Record<string, string> }); return { ok: true, out: { acts: [act('remember', { what: (input as { said: string }).said })], unsure: 'none' } }; }; const a = await turn(s, e.hands('turn-1')); return { a, sent: JSON.stringify(e.sent) }; };
  for (const s of ['ha ha ha ha', 'no no no no', 'to to to to', 'do do do do do do']) { const { a, sent } = await way(s); assert.equal(a.question, undefined, s); assert.equal(a.keep, s); assert.ok(!sent.includes(s), sent); }
  for (const s of ['to to to', 'two two']) { const { a } = await way(s); assert.equal(a.question, undefined, s); assert.equal(a.keep, s); }
  for (const [s, w] of [['it is do do do do', 'do do do do'], ['it is double five double seven', 'double five double seven'], ['it is do 2 do 2', 'do 2 do 2']]) { const { a, sent } = await way(s); assert.ok(a.question, s); assert.equal(a.keep, 'it is •••'); assert.ok(!sent.includes(w), sent); }
  for (const [s, keep] of [['the gate is double five double seven', 'the gate is •••'], ['pan A A A A A 0 0 en de N', 'pan •••']]) { const { a, sent } = await way(s); assert.equal(a.state, 'stopped', s); assert.equal(a.keep, keep); assert.equal(sent, '[]'); }
});
test('the dice: only such small words, in rows of three to sixteen, the same or mixed, and nothing says that it is a code', async () => {
  const calls = /^(?:no|na|nah|ha|he|ho|so|go|do|to|ok|yo|hey|nee|ne|si|da|ja)$/i; let four = 0;
  await fc.assert(fc.property(fc.constantFrom(...SMALL), fc.array(fc.nat(999), { minLength: 3, maxLength: 16 }), fc.boolean(), fc.constantFrom('it is', 'zzqx', 'the gate', ''), ({ lang, w }, picks, same, before) => {
    const row = picks.map((p) => w[(same ? picks[0] : p) % w.length]), said = row.join(' '), s = `${before} ${said}`.trim(); if (row.length === 3 && row.every((x) => x === row[0]) && calls.test(row[0].normalize('NFD').replace(/\p{M}/gu, ''))) return;
    assert.equal(goes(s, said), '', `${lang}: ${s}`); if (row.length > 3) { four++; assert.ok(figured(s), `the gate alone, ${lang}: ${s}`); }
  }), { numRuns: +(process.env.THROWS ?? 3000) }); assert.ok(four > 1500);
});
test('the dice: a number said in any language with "double" and written figures among it, and what the mask left never stops at the gate', async () => {
  const many = [...TIMES.keys()].filter((w) => /^[a-z]+$/.test(w));
  await fc.assert(fc.property(fc.constantFrom(...TONGUES), fc.array(fc.tuple(fc.nat(9), fc.nat(9), fc.nat(5)), { minLength: 4, maxLength: 9 }), fc.nat(2), ({ lang, d }, picks, way) => {
    const said = picks.map(([n, p, x], i) => (way === 1 && i % 2 ? String(n) : `${way === 2 && x < 2 ? `${x ? many[p % many.length] : 'double'} ` : ''}${d[n][p % d[n].length]}`)).join(' '), s = `it is ${said}`;
    assert.equal(goes(s, said), '', `${lang}: ${s}`); assert.ok(figured(s), `the gate alone, ${lang}: ${s}`); if (!sealed(s).length) assert.deepEqual(leaks(out(s), me), [], `${lang}: ${s} -> ${out(s)}`);
  }), { numRuns: +(process.env.THROWS ?? 2000) });
});
