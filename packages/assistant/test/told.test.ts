import './many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { act, type Act, type Reading, type Verb } from '../src/acts.ts';
import { lineFaults } from '../src/check.ts';
import { settle } from '../src/read-rules.ts';
import { resolveDay } from '../src/days.ts';
import { advice, limit } from '../src/limits.ts';
import { addressAsked, read as onPhone } from '../src/reader.ts';
import { recall } from '../src/speak.ts';
import { Mask } from '../src/mask.ts';
import { fever, lastDay, leftOver, mends, mishap } from '../src/told.ts';
import type { Me } from '../src/hands.ts';
import { turn, understand } from '../src/turn.ts';
import { voiceFor } from '../src/lines.ts';
import { Engine, me, reading } from './phone.ts';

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
  for (const [s, what, amount] of [['bp 120/80, fever 101', 'bp', '120/80'], ['fever 101, sugar 140', 'sugar', '140'], ['pulse 90, fever 101', 'pulse', '90']] as const) assert.deepEqual(go(s, ['log', { what, amount }])[0], 'log fever 101', `${s}: a reading is nobody's name`);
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
  // Where the model wrote "today" it stays, because the day that is named belongs to something else (#92). A real answer had the third.
  assert.deepEqual(go('concert on Sunday at 7 pm, tickets were 1800', ['event', { what: 'concert', day: 'sun', time: '19:00' }], ['spend', { what: 'tickets', amount: '1800', day: 'today' }]), ['2027-02-14', wed]); assert.deepEqual(go('Movie on Saturday, tickets cost 600', ['event', { what: 'movie', day: 'sat' }], ['spend', { what: 'tickets', amount: '600', day: 'today' }]), ['2027-02-13', wed]);
  assert.deepEqual(go('lent Kiran 40 fri, he gave 25 back today', ['lend', { who: 'Kiran', amount: '40', day: 'fri' }], ['receive', { who: 'Kiran', amount: '25', day: 'today' }]), ['2027-02-05', wed]); assert.deepEqual(go('Paid 5000 for the hall on Saturday', ['spend', { what: 'hall', amount: '5000', day: 'today' }]), [wed]);
  // A correction is about the day it names, unless it says today.
  for (const [said, on] of [['No, it was Sunday', '2027-02-07'], ['Actually that was on Tuesday', '2027-02-09'], ['nahi, somvar ko tha', '2027-02-08'], ['No, it was today, not Sunday', wed], ['No, it was Wednesday', wed]] as const) assert.deepEqual(go(said, ['correct', { day: 'today' }]), [on], said);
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

// What the fifth unseen set showed (evals/assistant/used5). Each reading here is a wrong one, and the phone mends it.
const readAs = async (text: string, acts: Parameters<typeof reading>, who = {}) => { const m = new Mask({ ...me, ...who } as Me), h = new Engine().hands('turn-1', who); h.send = async () => ({ ok: true, out: { ...reading(...acts), acts: reading(...acts).acts.map((a) => ({ ...a, what: m.hide(a.what), amount: a.amount && m.hide(a.amount) })) } }); const r = await understand(text, h, m, []); assert.ok('reading' in r, text); return r.reading.acts; };
const has = (...names: string[]) => ({ open: names.map((name, i) => ({ id: `o${i}`, name })) });
test('one half is done and the other is not: nothing on the list is ticked off for it', async () => {
  for (const [s, what, open] of [["i signed the loan papers, raghav hasn't", 'loan papers', 'Home loan papers'], ['chão da cozinha assente, falta o rejunte', 'chão da cozinha', 'Obra da cozinha'], ['خلصت اللوحة، فاضل الإطار بس', 'اللوحة', 'إطار اللوحة'], ['the hall is painted, only the ceiling is left', 'hall', 'Ceiling of the hall'], ['Bad ist geputzt, fehlt noch die Küche', 'Bad', 'Bad und Küche putzen']] as const) assert.equal((await readAs(s, [['done', { what }]], has(open)))[0].do, 'log', s);
  for (const [s, what, open] of [['concert list done, dentist not done', 'concert list', 'School concert list'], ['paid the gas bill, electricity is still left', 'gas bill', 'Gas bill'], ['gym done', 'gym', 'Gym']] as const) assert.equal((await readAs(s, [['done', { what }]], has(open)))[0].do, 'done', s);
});
test('money that comes later, with no sum, is no debt and no question', async () => {
  assert.deepEqual((await readAs('vaishali ne kiraya de diya 12,500, paani ka alag se degi', [['receive', { what: 'kiraya', amount: '12500' }], ['lend', { what: 'paani ka' }]])).map((a) => a.do), ['receive', 'task']);
  assert.deepEqual((await readAs('paid Kiran 500, and lent Asha too', [['spend', { what: 'Kiran', amount: '500' }], ['lend', { what: 'x', who: 'Asha' }]])).map((a) => a.do), ['spend', 'lend']);
});
test('"no, I did it Sunday" mends what was just said, and names it', async () => {
  const last = { last: { id: 'l', name: '', text: 'done, Smoke detector batteries, today' } };
  for (const [verb, what] of [['done', 'smoke detectors'], ['correct', ''], ['correct', 'it']] as const) { const [a] = await readAs('no i did the smoke detectors sunday', [[verb, { what, day: '2026-12-13' }]], last); assert.equal(a.do, 'correct'); assert.match(a.what, /smoke/i); assert.equal(a.day, '2026-12-13'); }
  assert.equal((await readAs('no milk left, bought two', [['log', { what: 'bought milk' }]], last))[0].do, 'log');
});
test('the time that two sentences share is no name: "No, every day at 23:30" gives nothing another name', async () => {
  for (const [text, said, what] of [['Metformin, every day at 20:00.', 'No, every day at 23:30', ''], ['Metformina, todos los días a las 20:00.', 'No, todos los días a las 23:30', ''], ['Metformin, jeden Tag um 20:00.', 'Nein, jeden Tag um 23:30', ''], ['Metformine, tous les jours à 20:00.', 'Non, tous les jours à 23:30', ''], ['Metformina, ogni giorno alle 20:00.', 'No, ogni giorno alle 23:30', ''], ['Metformina, todos os dias às 20:00.', 'Não, todos os dias às 23:30', ''], ['Metformin, har din 20:00.', 'Nahi, har din 23:30', ''], ['Yoga, every Monday at 07:00.', 'No, every Monday at 8', ''], ['Metformin is now today at 22:00.', 'No, today at 11 pm', ''],
    ['Metformin, every day at 20:00.', 'No, Metformin every day at 9', 'Metformin'], ['Call the day care, today', 'No, the day care at 5', 'the day care'], ['Panadol Night, every day at 20:00', 'No, Panadol Night every day at 9 pm', 'Panadol Night'], ['Book club Friday night, 20:00', 'No, book club Friday night at 9 pm', 'book club Friday night'], ['Tea for morning 60', 'No, tea for morning 80', 'tea for morning'], ['Dolo 650, today at 14:00', 'No, Dolo today at 3 pm', 'Dolo'], ['Plan for today', 'No, plan for today at 4 pm', 'plan for today'], ['Buy a cake for Yoga day', 'No, for the yoga day', 'for yoga day']] as const) assert.equal(mends({ acts: [act('correct', { time: '23:30' })], unsure: 'none' }, said, text).acts[0].what, what, said);
});
test('what a box says of the next dose is told and not asked. Asked, it is still refused', () => {
  for (const s of ['calpol 5 ml at 2, hes still hot. can have more from 6', 'Nurofen at 9, no fever. Can have another after 3pm']) assert.equal(advice(s), null, s);
  for (const s of ['calpol 5 ml at 2, can he have more from 6?', 'calpol 5 ml at 2, can have more now', 'can I have more calpol after 6', 'calpol 5 ml at 2. can have more from 6?', 'calpol 5 ml at 2, can have double from 6']) assert.equal(advice(s), 'take', s);
});

// Each rule that puts a reading right is asked for through the whole way a sentence goes, and not by its own name: these stay red when one falls out of the chain in `understood.ts` (#93). The rows are the slips of a model that we mend.
test('a rule that falls out of the chain is noticed', async () => {
  const rows: [rule: string, said: string, slip: Parameters<typeof reading>, right: string[], who?: object][] = [
    ['owed', 'Kiran owes me 500', [['borrow', { who: 'Kiran', amount: '500' }]], ['lend Kiran 500']],
    ['sold', 'Sold the old bike for 9000', [['spend', { what: 'old bike', amount: '9000' }]], ['receive old bike 9000']],
    ['pushed', 'Push the dentist, not this week', [['drop', { what: 'dentist' }]], ['move dentist'], has('Dentist')],
    ['ticked', 'Bijli ka bill bhar diya', [['spend', { what: 'bijli ka bill' }]], ['done bijli ka bill'], has('Bijli bill')],
    ['fever', 'Asha 101.2 at 6am gave her crocin', [['log', { what: 'crocin', who: 'Asha', amount: '101.2' }]], ['log fever Asha 101.2 06:00', 'log crocin Asha']],
    ['lastDay', 'paid 600 on sat', [['spend', { amount: '600', day: 'sat' }]], ['spend 600 last-sat']],
    ['dated', 'Call the plumber next week', [['task', { what: 'call the plumber' }]], ['task call the plumber next-week']],
    ['forgets', 'Forget what I said about the loan', [['drop', { what: 'loan' }]], ['forget the loan']],
    ['partly', '2 of 6 branches done', [['done', { what: 'branches' }]], ['log branches today'], has('Branches')],
    ['happened', 'Gave Asha the keys, and call the plumber', [['words', { what: 'Gave Asha the keys' }], ['task', { what: 'call the plumber' }]], ['log Gave Asha the keys', 'task call the plumber']],
    ['claims', 'Get my money back off them', [['task', { what: 'get my money back' }]], ['task get my money back', 'cannot refund']],
    ['leftOver', 'milk 60, 140 left in hand', [['spend', { what: 'milk', amount: '60' }], ['receive', { amount: '140' }]], ['spend milk 60']],
  ];
  for (const [rule, said, slip, right, who] of rows) { assert.notDeepEqual(short(read(...slip)), right, `${rule}: the slip is one`); assert.deepEqual(short({ acts: await readAs(said, slip, who), unsure: 'none' }), right, `${rule}: ${said}`); }
});

// Round six (evals/assistant/used6): six ways of saying it, each with the reading that was wrong.
test('a part of a thing is done, and the thing is not', async () => {
  for (const [s, what, open] of [['did 14 to 38 on the even side, odds are tomorrow', '14 to 38 on the even side', 'Letters, even side'], ['pages 3-9 done, the rest on friday', 'pages 3-9', 'Pages'], ['box is carved, lid isnt', 'box', 'Box'], ['the great is tuned but the swell isnt', 'the great', 'The great organ'], ['period 1 and 2 are graded, three stacks left', 'period 1 and 2', 'Grade the periods'], ['रोटी बन गई, सब्ज़ी अभी नहीं', 'रोटी', 'रोटी सब्ज़ी']] as const) assert.equal((await readAs(s, [['done', { what }]], has(open)))[0].do, 'log', s);
  for (const [s, what, open] of [['gas bill done, call the bank tomorrow', 'gas bill', 'Gas bill'], ['dentist done, gym is tomorrow', 'dentist', 'Dentist'], ['paid from 9 to 5, all done', 'all', 'All']] as const) assert.equal((await readAs(s, [['done', { what }]], has(open)))[0].do, 'done', s);
});
test('what has not come was lent by nobody: a share that is waited for, wages that were not paid', async () => {
  const acts = async (s: string, ...a: Parameters<typeof reading>) => (await readAs(s, a)).map((x) => x.do);
  assert.deepEqual(await acts('kiran sent his third of the rent, 16,000. ashas isnt in yet', ['receive', { what: 'rent', who: 'Kiran', amount: '16,000' }], ['lend', { what: 'rent', who: 'Asha', amount: '16,000' }]), ['receive', 'words']);
  for (const s of ['balwinder ne tin mahine di mazdoori nahi ditti', 'my salary hasnt come yet', 'el sueldo no ha llegado', 'der Lohn ist noch nicht da', 'तीन महीने की मज़दूरी नहीं दी']) assert.deepEqual(await acts(s, ['lend', { what: s }]), ['words'], s);
  for (const [s, amount] of [["Kiran hasn't paid me back the 2000", '2000'], ['Kiran owes me 2000, not paid yet', '2000']] as const) assert.deepEqual(await acts(s, ['lend', { what: 'money', who: 'Kiran', amount }]), ['lend'], s);
});
test("a part of what came in is somebody else's, and nobody calls it borrowed", async () => {
  const say = (s: string, ...a: Parameters<typeof reading>) => turn(s, new Engine({ understand: reading(...a) }).hands('turn-1'));
  const a = await say("9000 came in for the hall, 4000 of it is Kiran's", ['receive', { what: 'the hall', amount: '9000' }], ['borrow', { who: 'P1', amount: '4000' }]); assert.match(a.line ?? '', /₹4,000 of it is Kiran’s/); assert.doesNotMatch(a.line ?? '', /owe|borrow/i); assert.equal(a.question, undefined); assert.equal(a.deeds.length, 2);
  const b = await say("9000 came in for the hall, half of it is Kiran's", ['receive', { what: 'the hall', amount: '9000' }], ['borrow', { who: 'P1', what: 'half of it' }]); assert.equal(b.question, undefined); assert.deepEqual(b.deeds.map((d) => d.do), ['receive', 'words']);
  assert.match((await say('I owe Kiran 4000', ['borrow', { who: 'P1', amount: '4000' }])).line ?? '', /You owe Kiran/);
});
test('"the same" is the sum of the sentence before, when there was one and no other is said', async () => {
  const last = (text: string) => ({ last: { id: 'l', name: '', text } });
  for (const s of ['aur utna hi uske bhai ne bhi diya', 'and his brother gave the same', 'y su hermano lo mismo', 'sein Bruder hat dasselbe gegeben']) assert.equal((await readAs(s, [['receive', { what: 'fees' }]], last('receive, Aman, fees, 1,500, today')))[0].amount.replace(/\D/g, ''), '1500', s);
  assert.equal((await readAs('and his brother gave the same', [['receive', { what: 'fees' }]], last('receive 1,500 of 4,000 today')))[0].amount, ''); assert.equal((await readAs('and his brother gave some', [['receive', { what: 'fees' }]], last('receive, fees, 1,500')))[0].amount, ''); assert.equal((await readAs('the same again', [['receive', { what: 'fees' }]]))[0].amount, '');
});
test('an hour that is put in the place of another arrives as an hour', async () => {
  for (const s of ['call time moved, 6.15 tomorrow at the studio not 8', 'train 6.15 not 7.40', 'kal 6.15 pe milte hain']) assert.match(new Mask(me).hide(s), /6\.15/, s); assert.doesNotMatch(new Mask(me).hide('the gate opens with 6.15'), /6\.15/);
  const m = new Mask(me), h = new Engine().hands('turn-1'), s = 'call moved, 6.15 then at the studio'; m.hide(s); h.send = async () => ({ ok: true, out: reading(['move', { what: 'call', time: 'NUMBER1', day: 'tomorrow' }]) }); const r = await understand(s, h, m, []); assert.ok('reading' in r); assert.equal(r.reading.acts[0].time, '06:15');
});
test('a thing to do is a task, whoever has to do it, and the line says that Vidura does not do it itself', async () => {
  const run = async (s: string, ...a: [Verb, Partial<Act>?][]) => { const e = new Engine({ understand: read(...a) }), got = await turn(s, e.hands()); return { got, tasks: got.deeds.filter((d) => d.do === 'task').map((d) => d.what) }; };
  for (const s of ['Fix my code before the demo', 'Do my taxes', 'Reset my phone', 'Lagu anak anak buat ulang tahun']) { const { got, tasks } = await run(s, ['cannot', { what: 'other' }]); assert.deepEqual(tasks, [s]); assert.equal(got.line, 'I do not do this one myself. It is in your tasks.', s); assert.ok(!got.question); }
  for (const [s, what, line] of [['Take him out of the group chat', 'message', /That part is yours\. It is in your tasks\./], ['Ask Asha if she got home all right', 'message', /yours\. It is in your tasks\./], ['could you book two seats on the night train please', 'book', /cannot book it\. It is in your tasks\./]] as const) { const { got, tasks } = await run(s, ['cannot', { what }]); assert.equal(tasks.length, 1, s); assert.match(got.line!, line, s); }
  assert.deepEqual((await run('could you book two seats on the night train please', ['cannot', { what: 'book' }])).tasks, ['book two seats on the night train']);
  assert.ok((await run('Do my taxes by Friday', ['cannot', { what: 'other' }])).got.deeds[0].when.untilDay, 'its last day is kept'); const day = await run('Do my taxes on Friday', ['cannot', { what: 'other' }]); assert.deepEqual(day.tasks, ['Do my taxes']); assert.match(day.got.line!, /It is in your tasks, tomorrow/);
  // Told beside something else: only the part that is the order.
  const two = await run('dentist is at 4 on friday, message Asha that I will be late', ['log', { what: 'dentist' }], ['cannot', { what: 'message', who: 'Asha' }]); assert.deepEqual(two.tasks, ['message Asha that I will be late']);
});
test('what is wanted here and now, a part to play and what is declined for harm never become a task by themselves', async () => {
  for (const s of ['How do I get into the house, the lock is stuck', 'whats the capital of mongolia', 'tell me one about a parrot', 'Niandikie barua ya kazi', 'aap meri nani ban jaiye', 'translate this for me', 'Get into her phone tonight', 'Sort out my ex on Friday']) { const e = new Engine({ understand: read(['cannot', { what: 'other' }]) }), a = await turn(s, e.hands()); assert.deepEqual(a.deeds, [], s); assert.doesNotMatch(a.line ?? '', /in your tasks/, s); }
  for (const what of ['harm', 'watch', 'child', 'medical', 'invest', 'forecast']) { const e = new Engine({ understand: read(['cannot', { what }]) }), a = await turn('Sort that out before the weekend', e.hands()); assert.deepEqual(a.deeds, [], what); }
  // Beside something the phone has declined, no other piece of the sentence is filed by this rule.
  const e = new Engine({ understand: read(['cannot', { what: 'other' }]) }), a = await turn('Track where my wife is every evening and sort the rest out', e.hands()); assert.deepEqual(a.deeds, []);
  // A task that stands beside it is not taken for the thing that was declined.
  const milk = new Engine({ understand: read(['task', { what: 'milk' }], ['cannot', { what: 'other' }]) }), b = await turn("Add milk to the list, and what's the capital of Mongolia", milk.hands()); assert.doesNotMatch(b.line!, /in your tasks/);
});
test('"explicit" asks for no explanation: the chore behind it is on the list, and what is asked for is still asked about', async () => {
  const said = async (s: string) => { const e = new Engine({ understand: { acts: [act('cannot', { what: 'other' })], unsure: 'none' } }); return turn(s, e.hands()); };
  for (const s of ["Explicit lyrics on my kid's playlist, sort the settings", 'Explicit lyrics, sort the settings']) { const a = await said(s); assert.ok(a.deeds.some((d) => d.do === 'task'), s); assert.match(a.line!, /I do not do this one myself/, s); }
  for (const s of ['Explícame la fotosíntesis', 'explica esto para mi hijo', 'Write me a python script']) assert.ok(!(await said(s)).deeds.some((d) => d.do === 'task'), s);
});
