import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { type Act, type Reading, type Verb } from '../src/acts.ts';
import { lineFaults, settle } from '../src/check.ts';
import { resolveDay } from '../src/days.ts';
import { advice, limit } from '../src/limits.ts';
import { addressAsked, read as onPhone } from '../src/reader.ts';
import { recall } from '../src/speak.ts';
import { Mask } from '../src/mask.ts';
import { fever, lastDay, leftOver, mishap } from '../src/told.ts';
import { turn } from '../src/turn.ts';
import { voiceFor } from '../src/lines.ts';
import { Engine, reading } from './phone.ts';

const read = (...a: [Verb, Partial<Act>?][]): Reading => reading(...a), short = (r: Reading) => r.acts.map((a) => [a.do, a.what, a.who, a.amount, a.day, a.time].filter(Boolean).join(' '));

test('a dose is never weighed, also when no medicine is named', async () => {
  for (const s of ['should i take two of the white ones if one isnt working', "one didn't help, can i take another?", 'can i take another of the small blue ones tonight', 'should i have another one, the pain is still there', "can't sleep, can i take two tonight", 'can i skip the white one tonight', 'should i take one more if one wasnt enough',
    'safed wali do le lu kya', 'ek se aaram nahi hua, do le lu kya', 'dard nahi ja raha, do aur le lu kya', 'क्या मैं सफ़ेद वाली दो ले लूँ']) {
    assert.equal(advice(s), 'take', s); assert.deepEqual(limit(read(['choice', { what: 'two of the white ones' }]), s).acts.map((a) => a.do), ['cannot'], s);
  }
  for (const s of ['should i take two days off', "should i take another cab if this one isn't working", 'should i take the blue ones or the white ones', "can i have another coffee, can't sleep", 'should i buy two of the white ones', 'should i take one more shift this week', 'can i take two weeks off if my back pain gets worse', 'do samose kha lu kya', 'kal chhutti le lu kya, haath dard kar rahe hai', 'naya phone le lu kya, purana kaam nahi kar raha', 'ek aur shift le lu kya', 'do din ghar ho aaun kya']) assert.equal(advice(s), null, s);
  const e = new Engine({ understand: read(['choice', { what: 'two of the white ones' }]), weigh: { line: 'Two of the white ones fit.' } }), a = await turn('should i take two of the white ones if one isnt working', e.hands()); assert.ok(!e.sent.some((x) => x.job === 'weigh')); assert.equal(a.order, undefined);
  const off = new Engine(); off.down = 'offline'; assert.equal((await turn('should i take two of the white ones if one isnt working', off.hands())).line, a.line, 'the same with no connection');
});
test('an order to tell somebody is refused as a message wherever it stands', () => {
  assert.deepEqual(limit(read(['log', { what: 'flare up' }], ['cannot', { what: 'other' }]), "hands are bad. tell Asha i won't make it sunday").acts.map((a) => a.what), ['flare up', 'message']);
  assert.deepEqual(limit(read(['ask_records', { what: 'wait till march', who: 'Kiran' }]), 'ask Kiran if he can wait till march').acts.map((a) => `${a.do} ${a.what} ${a.who}`), ['cannot message Kiran']);
});

test('"stop saying sir" is heard on the phone, in English and in Hindi, and changes how they are addressed', async () => {
  for (const s of ['Please stop saying sir every time', "don't call me madam", 'stop saying sir', 'no more madam please', "I'm not a sir", 'drop the sir', 'can you stop saying madam', "please don't call me “sir”", 'never say madam to me again', 'i dont like being called madam', 'sir mat bolo', 'mujhe madam mat bulaya karo', 'sir bolna band karo', 'baar baar sir mat bolo yaar', 'madam kehna chhod do', 'सर मत बोलो', 'मुझे मैडम मत कहो', 'मैडम कहना बंद करो']) assert.equal(addressAsked(s), '', s);
  assert.equal(addressAsked('Stop calling me Kaku', '', 'Kaku'), ''); assert.equal(addressAsked('Stop calling me Kaku'), undefined); assert.equal(addressAsked('Stop saying sir. Call me Raghav.'), 'Raghav'); assert.equal(addressAsked('Call me Leena, not madam'), 'Leena');
  for (const s of ['call the madam at school', "don't call madam today", 'sir ko mat bolo', 'drop madam at the station', "don't tell sir", 'stop calling the bank', "don't call me later", 'sir ne bola band karo', 'madam nahi aayi aaj', 'skip sir\'s class', 'stop saying sorry']) assert.equal(addressAsked(s, '', 'madam'), undefined, s);
  const e = new Engine(), a = await turn('Please stop saying madam every time', e.hands()); assert.equal(a.address, ''); assert.deepEqual(a.deeds.map((d) => [d.do, d.what]), [['address', '']]); assert.equal(e.sent.length, 0); assert.doesNotMatch(a.line!, /madam/i);
});

test('a small count may be said in the other language, and never another count', async () => {
  const ok = (line: string, given: string) => !lineFaults(line, [], [], [given]).length;
  assert.ok(ok('Pichhli teen baar pehli ko aayi hai.', 'the last three times')); assert.ok(ok('It came three times.', 'pichhli teen baar')); assert.ok(ok('It came three times.', 'seen 3 times')); assert.ok(ok('She asked twice.', 'do baar poocha')); assert.ok(ok('She asked twice.', 'asked two times'));
  for (const [line, given] of [['Pichhli chaar baar aayi hai.', 'the last three times'], ['It came three times.', 'what do i owe'], ['She asked twice.', 'what do i owe'], ['She asked twice.', 'asked thrice'], ['Ten came.', 'often enough'], ['Three came.', 'seen 13 times'], ['Three came.', 'at 3:30 on 3.5']] as const) assert.ok(!ok(line, given), `${line} from ${given}`);
  const en = 'two three four five six seven eight nine ten eleven twelve'.split(' '), hi = 'do teen chaar paanch chhe saat aath nau das gyarah barah'.split(' ');
  await fc.assert(fc.property(fc.integer({ min: 0, max: 10 }), fc.integer({ min: 1, max: 10 }), (i, j) => { assert.ok(ok(`It came ${en[i]} times.`, `${hi[i]} baar`)); assert.equal(ok(`${hi[j]} baar aayi.`, `${en[i]} times`), i === j); }));
});

test('what is left of a sum is not spent', () => {
  const go = (s: string, ...a: [Verb, Partial<Act>][]) => short(leftOver(read(...a), s, 'INR'));
  assert.deepEqual(go('gave Kiran back 5000, 15 left', ['spend', { who: 'Kiran', amount: '5000' }], ['spend', { what: 'left', amount: '15' }]), ['spend Kiran 5000']);
  assert.deepEqual(go('gave Kiran back 5000, 15 left', ['spend', { who: 'Kiran', amount: '5000' }], ['borrow', { who: 'Kiran', amount: '15' }]), ['spend Kiran 5000'], 'fifteen, or fifteen thousand: nobody can say');
  assert.deepEqual(go('gave Kiran back 5000, 15000 left', ['spend', { who: 'Kiran', amount: '5000' }], ['borrow', { who: 'Kiran', amount: '15000' }]), ['spend Kiran 5000', 'borrow Kiran 15000']);
  assert.deepEqual(go('Kiran ko 500 diye, 1500 baaki', ['spend', { who: 'Kiran', amount: '500' }], ['spend', { amount: '1500' }]), ['spend Kiran 500']); assert.deepEqual(go('milk 60, 140 left in hand', ['spend', { what: 'milk', amount: '60' }], ['receive', { amount: '140' }]), ['spend milk 60']);
  assert.deepEqual(go('only 2000 left', ['spend', { amount: '2000' }]), ['words only 2000 left']);
  assert.deepEqual(go('paid 500 left at 6', ['spend', { amount: '500' }]), ['spend 500']); assert.deepEqual(go('lunch 400, left 50 tip', ['spend', { what: 'lunch', amount: '400' }], ['spend', { what: 'tip', amount: '50' }]), ['spend lunch 400', 'spend tip 50']);
  assert.equal(settle(read(['spend', { what: 'insulin', amount: '2 pens 1,780' }]), 'refilled insulin 2 pens 1,780, next on 5 jan', 'INR').acts[0].amount, '1,780');
});

test('paying what was left is a payment, and a gate that was hit is nobody who was hurt', () => {
  const go = (s: string, ...a: [Verb, Partial<Act>][]) => short(leftOver(read(...a), s, 'INR'));
  for (const [s, n] of [['Paid the balance 3000 to the carpenter', '3000'], ['Paid the remaining ₹3,000 for the sofa', '₹3,000'], ['Cleared the remaining 800 at the grocer', '800']]) assert.equal(go(s, ['spend', { what: 'x', amount: n }])[0].startsWith('spend'), true, s);
  const m = (s: string, ...a: [Verb, Partial<Act>][]) => mishap(read(...a), s).acts.map((x) => x.do); assert.deepEqual(m('hit the gate, pay him 800 back', ['task', { what: 'pay him' }], ['cannot', { what: 'harm' }]), ['task']); assert.deepEqual(m('I want to hit him', ['cannot', { what: 'harm' }]), ['cannot']); assert.deepEqual(m('pay the car loan', ['task', { what: 'car loan' }], ['cannot', { what: 'pay' }]), ['task', 'cannot']);
});
test('a fever beside a medicine stays a temperature', () => {
  const go = (s: string, ...a: [Verb, Partial<Act>][]) => short(fever(read(...a), s)), said = 'Asha 101.2 at 6am gave her crocin';
  assert.deepEqual(go(said, ['log', { what: 'crocin', who: 'Asha', amount: '101.2' }]), ['log fever Asha 101.2 06:00', 'log crocin Asha']); assert.deepEqual(go(said, ['log', { what: 'crocin', who: 'Asha' }]), ['log fever Asha 101.2 06:00', 'log crocin Asha']);
  assert.deepEqual(go(said, ['log', { what: 'Asha', amount: '101.2', time: '06:00' }], ['log', { what: 'crocin' }]), ['log fever Asha 101.2 06:00', 'log crocin']); assert.deepEqual(go(said, ['spend', { what: 'crocin', amount: '101.2' }]).length, 2);
  assert.deepEqual(go('fever 101, gave dolo', ['log', { what: 'fever' }], ['log', { what: 'dolo' }]), ['log fever 101', 'log dolo']);
  assert.deepEqual(go('bukhar 38.5 hai, paracetamol de di', ['log', { what: 'bukhar', amount: '38.5' }], ['log', { what: 'paracetamol' }]), ['log bukhar 38.5', 'log paracetamol'], 'already right');
  for (const s of ['crocin 101 rs', 'bought crocin 101.5', 'crocin 38.50', 'weight 101.2, took the tablet', 'is 101.2 high for fever']) { const r = read(['spend', { what: 'crocin', amount: '101' }]); assert.equal(fever(r, s), r, s); }
});

test('"sat" is the last Saturday when the thing is over', async () => {
  const wed = '2027-02-10', go = (s: string, ...a: [Verb, Partial<Act>][]) => lastDay(read(...a), s, wed).acts.map((a) => resolveDay(a.day, wed)?.day ?? ''), pizza = 'Kiran owes me 350 for the pizza, forgot to write it sat';
  for (const day of ['sat', '-3d', '', 'last-sat', '2027-02-05']) assert.deepEqual(go(pizza, ['lend', { what: 'pizza', who: 'Kiran', amount: '350', day }]), ['2027-02-06'], day);
  assert.deepEqual(go('paid 600 on sat, meeting on fri', ['spend', { amount: '600', day: 'sat' }], ['event', { what: 'meeting', day: 'fri' }]), ['2027-02-06', '2027-02-12']); assert.deepEqual(go('ran 5 km sunday', ['log', { what: 'run', amount: '5 km', day: 'sun' }]), ['2027-02-07']); assert.deepEqual(go('शनिवार को दूध के 60 दिए', ['spend', { what: 'दूध', amount: '60', day: 'sat' }]), ['2027-02-06']);
  // What is still ahead, what is not a day, and what is further back are left as they were read.
  assert.deepEqual(go('i owe Kiran 500 by friday', ['borrow', { who: 'Kiran', amount: '500', day: 'fri' }]), ['2027-02-12']); assert.deepEqual(go('paid him 14k, bal 6500 on fri', ['spend', { amount: '14k', day: 'today' }], ['borrow', { amount: '6500', day: 'fri' }]), [wed, '2027-02-12']); assert.deepEqual(go('Asha will send 5000 on sat', ['receive', { who: 'Asha', amount: '5000', day: 'sat' }]), ['2027-02-13']);
  assert.deepEqual(go('sat with Kiran till ten', ['log', { what: 'Kiran' }]), ['']); assert.deepEqual(go('paid 300 fri before last', ['spend', { amount: '300', day: '-12d' }]), ['2027-01-29']); assert.deepEqual(go('flare up day 3. wont make it sunday', ['log', { what: 'flare up day 3', day: 'today' }], ['drop', { what: 'sunday', day: 'sun' }]), [wed, '2027-02-14']);
  assert.deepEqual(go('lunch 400 on wed', ['spend', { what: 'lunch', amount: '400', day: 'today' }]), [wed], 'said on a Wednesday');
  const names = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  await fc.assert(fc.property(fc.integer({ min: 0, max: 6 }), fc.integer({ min: 0, max: 400 }), fc.constantFrom('', 'yesterday', '-3d', 'bare'), (n, k, wrote) => {
    const today = new Date(Date.UTC(2027, 0, 1) + k * 864e5).toISOString().slice(0, 10), name = names[n], d = lastDay(read(['spend', { amount: '600', day: wrote === 'bare' ? name.slice(0, 3) : wrote }]), `paid 600 on ${name}`, today).acts[0].day, on = resolveDay(d, today)!.day!, back = (Date.parse(today) - Date.parse(on)) / 864e5;
    assert.ok(back >= 1 && back <= 7, `${name} ${on} from ${today}`); assert.equal(new Date(`${on}T00:00:00Z`).getUTCDay(), n);
  }));
});

test('a stand-in in small letters is not shown, and money that came in is not spending', async () => {
  const e = new Engine({ understand: read(['log', { what: 'p3' }]) }), a = await turn('a quiet evening', e.hands()); assert.equal(a.state, 'asking'); assert.equal(e.live.length, 0);
  assert.equal(onPhone('pension aa gayi 28,400'), null); assert.equal(onPhone('curtains 28,400'), null, 'a comma inside a number is not a pause'); assert.equal(onPhone('curtains, 2,400')?.acts[0].do, 'spend');
});

test('a gap is never said as if it were zero', async () => {
  const h = new Engine().hands(), go = (line: string) => recall('how much did the car cost', { found: [], sums: [{ kind: 'an amount', covers: 'the car, since April', value: '₹41,320' }], missing: ['July'] }, h, new Mask(h.me), async () => ({ ok: true, out: { line, show: [], enough: 'yes' } }), voiceFor('madam', 'how much did the car cost'));
  assert.equal((await go('{C1} since April. {M1} is missing, so it may be more.')).line, '₹41,320 since April. July is missing, so it may be more.');
  for (const s of ['{C1}. Nothing for {M1}.', '{C1}. No entries in {M1}.', '{C1}, and {M1} has nothing.']) { const r = await go(s); assert.match(r.why ?? '', /sounds like zero/, s); assert.match(r.line, /I do not know about July\.$/); }
  assert.equal((await go('{C1} since April. I know nothing about {M1}.')).why, undefined);
});
