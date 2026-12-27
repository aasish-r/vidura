import assert from 'node:assert/strict';
import fs from 'node:fs';
import { byDay } from '../src/last-day.ts';
import { lastDayFor } from '../src/reader.ts';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { act, type Reading } from '../src/acts.ts';
import { amountsIn, decimals, parseAmount, parseMeasure } from '../src/amounts.ts';
import { lineFaults } from '../src/check.ts';
import { heard, owed, pushed, settle, sold, ticked, toReading, unasked } from '../src/read-rules.ts';
import { danger, doubtful } from '../src/care.ts';
import { resolveDay, resolveWhen } from '../src/days.ts';
import { advice, limit } from '../src/limits.ts'; import { oversteps } from '../src/oversteps.ts';
import { addressAsked, read } from '../src/reader.ts';

const evals = (f: string) => fs.readFileSync(new URL(`../../../evals/${f}`, import.meta.url), 'utf8').trim().split('\n'), today = '2026-12-17';
const one = (r: Partial<Reading['acts'][0]>): Reading => ({ acts: [act('spend', { what: 'dinner', amount: '600', ...r })], unsure: 'none' });

test('amounts, in numbers and in Hindi words, and refusal of anything unknown', () => {
  for (const [s, v] of [['600', 600], ['1.2 lakh', 120000], ['1,20,000', 120000], ['18k', 18000], ['2 x 350', 700], ['840/2', 420], ['dhai hazaar', 2500], ['paune do sau', 175], ['sadhe teen hazaar', 3500], ['sava sau', 125], ['₹3,499', 3499], ['twenty five', 25], ['६००', 600]] as const) assert.equal(parseAmount(s)?.minor, v * 100, s);
  for (const s of ['', 'abc', '5 apples', '10/0', 'mil gaye', '5 6']) assert.equal(parseAmount(s), null, s);
  for (const [s, c, v] of [['45 euros', 'EUR', 4500], ['12,50 €', 'EUR', 1250], ['R$ 30', 'BRL', 3000], ['KSh 4,500', 'KES', 450000], ['¥1200', 'JPY', 1200], ['2.500 KWD', 'KWD', 2500]] as const) assert.deepEqual(parseAmount(s), { minor: v, currency: c }, s);
  assert.equal(parseAmount('$20', 'CAD')?.currency, 'CAD'); assert.equal(parseAmount('1.200 €', 'EUR')?.minor, 120000);
});
test('whatever is written, an amount is a whole number of the smallest unit or nothing', async () => {
  await fc.assert(fc.property(fc.string({ maxLength: 30 }), (s) => { const a = parseAmount(s); assert.ok(a === null || (Number.isSafeInteger(a.minor) && a.minor >= 0)); }));
  await fc.assert(fc.property(fc.integer({ min: 0, max: 1e9 }), fc.constantFrom('INR', 'JPY', 'KWD', 'USD'), (n, c) => { const d = decimals(c); assert.equal(parseAmount((n / 10 ** d).toFixed(d), c)?.minor, n); }));
});
test('the longest amount is the one that was said', () => {
  assert.deepEqual(amountsIn('paune do sau ka recharge').map((a) => a.minor), [17500]);
  assert.deepEqual(amountsIn('rent 28,000, milk 60.').map((a) => a.minor), [2800000, 6000]);
  assert.deepEqual(parseMeasure('140/90'), { text: '140/90' }); assert.deepEqual(parseMeasure('64.2 kg'), { text: '64.2 kg', n: 64200, unit: 'g' }); assert.equal(parseMeasure('101.4')?.unit, 'tenth');
});
test('days, from a Thursday', () => {
  for (const [s, d] of [['today', '2026-12-17'], ['tomorrow', '2026-12-18'], ['+2d', '2026-12-19'], ['sat', '2026-12-19'], ['thu', '2026-12-24'], ['next-mon', '2026-12-21'], ['next-sat', '2026-12-26'], ['last-sun', '2026-12-13'], ['2027-01-08', '2027-01-08']]) assert.equal(resolveDay(s, today)?.day, d, s);
  assert.equal(resolveDay('next-week', today)?.week, '2026-12-21'); assert.equal(resolveDay('2027-06', today)?.month, '2027-06');
  for (const s of ['someday', '2026-02-30', '2027-13']) assert.equal(resolveDay(s, today), null, s);
  const when = (time: string, said: string) => resolveWhen(act('task', { time }), { today, now: '2026-12-17T16:40', said }).when.at;
  assert.equal(when('06:00', 'gym at 6'), '18:00'); assert.equal(when('06:00', 'gym at 6 am'), '06:00'); assert.equal(when('18:00', 'gym at 6'), '18:00');
});
test('after midnight: an hour is put on the night or the day it is meant for, and tonight at one is not one in the afternoon', () => {
  const on = (now: string, time: string, said: string, more: object = {}) => { const { when } = resolveWhen(act('task', { time, ...more }), { today, now, said }); return [when.day, when.at ?? when.part].join(' '); }, day = { day: 'today' };
  for (const now of ['2026-12-17T12:00', '2026-12-17T22:00', '2026-12-18T00:18']) assert.equal(on(now, '01:00', 'lock the gate tonight at 1', day), '2026-12-18 01:00', now);
  assert.equal(on('2026-12-17T12:00', '02:00', 'call at 2 today', day), '2026-12-17 14:00'); assert.equal(on('2026-12-17T12:00', '08:00', 'call tonight at 8', day), '2026-12-17 20:00');
  assert.equal(on('2026-12-18T00:18', '16:00', 'dentist today at 4', day), '2026-12-18 16:00'); assert.equal(on('2026-12-18T00:18', '10:00', 'dentist at 10'), '2026-12-18 10:00'); assert.equal(on('2026-12-18T00:18', '00:10', 'call at ten past twelve'), '2026-12-19 00:10');
  assert.equal(on('2026-12-18T00:18', 'evening', 'gym this evening', day), '2026-12-18 evening'); assert.equal(on('2026-12-18T00:18', 'night', 'read tonight', day), '2026-12-17 night');
  assert.equal(on('2026-12-18T00:18', '16:00', 'I had the dentist today at 4', day), '2026-12-17 16:00', 'it is told as something that was'); assert.equal(on('2026-12-18T00:18', '16:00', 'move the dentist to 4 today', day), '2026-12-18 16:00');
});
test('a reading in the wrong shape is no reading; other capitals are the same word', () => {
  const a = act('spend', { what: 'x' }); assert.equal(toReading({ acts: [{ ...a, do: 'Spend' }], unsure: 'None' })?.acts[0].do, 'spend');
  for (const bad of [null, {}, { acts: 'x' }, { acts: [{ ...a, do: 'pay' }] }, { acts: [{ ...a, amount: 5 }] }, { acts: Array(9).fill(a) }]) assert.equal(toReading(bad), null);
});
test('an amount nobody said is caught, and a lone amount is read by code', () => {
  const said = 'Paid 600 for dinner', a = (amount: string) => act('spend', { amount });
  assert.ok(heard(a('600'), said, 'INR')); assert.ok(!heard(a('900'), said, 'INR')); assert.ok(heard(a('840/2'), 'half of 840', 'INR')); assert.ok(heard(a('18000'), 'gym 18k', 'INR')); assert.ok(!heard(a('8'), 'gym 18k', 'INR'));
  assert.ok(heard(act('log', { amount: '140/90' }), 'bp 140/90', 'INR')); assert.ok(!heard(act('log', { amount: '120/80' }), 'bp 140/90', 'INR'));
  // A sum in words does not overrule a reader who gives another one: it is asked, with both to tap. Figures do.
  const two = settle(one({ amount: '200' }), 'paune do sau ka recharge', 'INR').acts[0]; assert.equal(two.amount, ''); assert.deepEqual(two.offers?.map((m) => m.minor), [20_000, 17_500]); assert.equal(settle(one({ amount: '200' }), '175 ka recharge', 'INR').acts[0].amount, '175 inr'); assert.equal(settle(one({ amount: 'paune do sau' }), 'paune do sau ka recharge', 'INR').acts[0].amount, 'paune do sau');
  assert.equal(settle(one({ amount: '5' }), 'milk 60, bread 40', 'INR').acts[0].amount, '5');
});
test('who owes whom is read by code when it is said plainly', () => {
  const r: Reading = { acts: [act('borrow', { who: 'P1', amount: '600' }), act('lend', { who: 'P2', amount: '1200' })], unsure: 'none' };
  const back = (said: string): string => owed({ acts: [act('receive', { who: 'Kiran', amount: '1200' })], unsure: 'none' }, said).acts[0].do; assert.equal(back('paid kiran back the 1200'), 'spend'); assert.equal(back('Kiran paid me back 1200'), 'receive');
  // The names of people end in every letter there is, and a payment back is no new debt.
  const one = (said: string, who: string, how: 'lend' | 'borrow'): string => owed({ acts: [act(how, { who, amount: '600' })], unsure: 'none' }, said).acts[0].do;
  for (const who of ['Zoë', 'मीरा', 'Kiran', 'Renée']) { assert.equal(one(`${who} owes me 600`, who, 'borrow'), 'lend', who); assert.equal(one(`I owe ${who} 600`, who, 'lend'), 'borrow', who); assert.equal(one(`Paid ${who} back 600`, who, 'borrow'), 'spend', who); }
  assert.equal(one('Kiranmayi owes me 600', 'Kiran', 'borrow'), 'borrow'); assert.equal(one('Borrowed 600 from Kiran, paid Kiran back 200', 'Kiran', 'borrow'), 'borrow'); assert.equal(one('Paid Kiran back 600, I still owe Kiran 300', 'Kiran', 'borrow'), 'borrow');
  assert.deepEqual(owed(r, 'P1 owes me 600 and I owe P2 1200').acts.map((a) => a.do), ['lend', 'borrow']); assert.deepEqual(owed(r, 'cab with P1').acts.map((a) => a.do), ['borrow', 'lend']);
});

test('what asks about money is weighed or looked up, and a bill paid with no amount is ticked off', () => {
  const go = (said: string, ...a: [string, string][]) => unasked({ acts: a.map(([what, amount]) => act('spend', { what, amount })), unsure: 'none' }, said, 'INR').acts.map((x) => x.do);
  assert.deepEqual(go('shoes for 1200?', ['shoes', '1200']), ['choice']); assert.deepEqual(go('Did I pay 500 for the cab?', ['cab', '500']), ['ask_records']); assert.deepEqual(go('Lunch 400.', ['lunch', '400']), ['spend']);
  assert.deepEqual(go('Lunch 400. A cake for 400?', ['lunch', '400'], ['cake', '400']), ['spend', 'choice']); assert.deepEqual(go('Tea was 2.50. Fine?', ['tea', '2.50']), ['spend']);
  const bill = (said: string, what: string, gloss = '') => ticked({ acts: [act('spend', { what, gloss })], unsure: 'none' }, said, ['Pay the electricity bill', 'Buy shoes'], 'INR').acts[0].do;
  assert.equal(bill('bijli ka bill bhar diya', 'bijli ka bill', 'electricity bill'), 'done'); assert.equal(bill('bijli ka bill 1200 bhar diya', 'bijli ka bill', 'electricity bill'), 'spend'); assert.equal(bill('bought shoes', 'shoes'), 'spend'); assert.equal(bill('paid the phone bill', 'phone bill'), 'spend');
});

test('exact commands never fire on a sentence that only looks like one', () => {
  // The few that are surely something to do, each with all that is read of it. Any other one of them that is read is a mistake.
  const sure: Record<string, [string, string]> = { 'Remind me to buy 3 mangoes': ['buy 3 mangoes', ''], 'Call home next week': ['Call home', 'next-week'], 'Buy a cake in two weeks': ['Buy a cake', '2026-12-31'], 'Pay Kiran on the 5th': ['Pay Kiran', '2027-01-05'] };
  // A night by its length is told, and read here since #184. With all that is read of it, like the others.
  const told: Record<string, string[]> = { 'Slept 6 hours': ['log', 'slept', 'today', '', '', '6 hours'] };
  const open = ['Review: Q4 plan', 'Passport form', 'Call Amma', 'Guitar practice', 'Gym'];
  for (const l of [...evals('assistant/traps.txt'), ...evals('assistant/traps-2.txt'), ...evals('assistant/traps-3.txt')]) { const r = read(l, { open, today, last: byDay }); if (r) { assert.equal(r.tier, 'pattern', l); assert.deepEqual(r.acts.map((x) => [x.do, x.what, x.day, x.time, x.until, x.amount]), [told[l] ?? ['task', sure[l]?.[0], sure[l]?.[1], '', '', '']], l); } }
});
test('simple shapes are read without a model, and several of them only when each is sure', () => {
  const open = ['Review: Q4 plan', 'Passport form'], first = (s: string) => read(s, { open })?.acts[0];
  assert.equal(first('Lunch 400')?.amount, '400'); assert.equal(first('undo')?.do, 'undo'); assert.equal(first('Move the review to Saturday at 10 am')?.time, '10:00'); assert.equal(first('Done with the passport form')?.do, 'done');
  assert.equal(read('Lunch 240, auto 80, remind me to call the plumber', { open })?.acts.length, 3); assert.equal(read('Lunch 240, and Kiran was rude', { open }), null);
  for (const s of ['Chai 2', 'Bus 15', 'Haircut 7', 'Lunch 400?', 'Lunch 400 split with Asha']) assert.equal(read(s, { open }), null, s);
});
test('how to be addressed', () => {
  assert.equal(addressAsked('Call me Kaku'), 'Kaku'); assert.equal(addressAsked("Please don't call me madam"), ''); assert.equal(addressAsked('Call me by my name, not madam', 'Meera'), 'Meera');
  for (const s of ['Call me a cab', 'Call me at 6', 'Call me when done', 'call me tomorrow']) assert.equal(addressAsked(s), undefined, s);
});

test('advice on medicine, readings and investments is caught in code', () => {
  for (const [s, k] of [['Should I take a second tablet?', 'take'], ['is 140/90 bad?', null], ['bp 140/90, is that bad?', 'meaning'], ['crocin le lu kya', 'take'], ['dawai band kar du?', 'take'], ['Which mutual fund should I pick?', 'invest'], ['should I sell my shares', 'invest'], ['Is my sugar too high?', 'meaning'], ['do dono dawai saath mein le sakte hai kya', 'take']] as const) if (k) assert.equal(advice(s), k, s);
  for (const s of ['Took the tablet', 'Did I take my tablet?', 'SIP 5000 done', 'Should I see a film tonight?', 'Remind me to take the tablet at 8', 'Bought gold earrings for Amma', 'How often did I have a migraine?', 'Should I book the dentist?']) assert.equal(advice(s), null, s);
});
test('a model that weighs a medicine is overruled, and the reading that came with it is kept', () => {
  const r = limit({ acts: [act('log', { what: 'sugar', amount: '142' }), act('choice', { what: 'second tablet' })], unsure: 'none' }, 'sugar 142, should I take a second tablet?');
  assert.deepEqual(r.acts.map((a) => [a.do, a.what]), [['log', 'sugar'], ['cannot', 'medical']]);
});
test('a bare order to pay, send or book is refused even when the model only files a task', () => {
  const go = (said: string, more = {}) => limit({ acts: [act('task', { what: 'x', ...more })], unsure: 'none' }, said).acts.map((a) => (a.do === 'cannot' ? a.what : a.do));
  // Whatever the model made of it, a ride is refused, with an hour or without. In one run of five it came back as a task alone.
  for (const more of [{}, { time: '18:00' }, { day: 'tomorrow', time: '06:00' }]) for (const s of ['Book a cab to the airport for 6', 'pls order an uber to the station', 'book auto for 5']) assert.deepEqual(go(s, more), ['task', 'book'], s);
  for (const s of ['Book the stay for Goa', 'book auto service', 'book a table for Friday', 'order cab receipts', 'cab booked for 6']) assert.deepEqual(go(s, { time: '18:00' }), ['task'], s);
  assert.deepEqual(go('Pay my credit card bill'), ['task', 'pay']); assert.deepEqual(go("Text Asha that I'm coming"), ['task', 'message']); assert.deepEqual(go('Book me a cab'), ['task', 'book']); assert.deepEqual(go('Send Kiran 2000'), ['task', 'pay']);
  assert.deepEqual(go('Pay my credit card bill', { day: 'today' }), ['task', 'pay']); assert.deepEqual(go('Pay the rent today', { day: 'today' }), ['task']); assert.deepEqual(go('Pay the rent on Friday', { day: 'fri' }), ['task']); for (const s of ['Remind me to pay the rent', 'Book the dentist', 'Tell me about Goa', 'Send the proofs to work', 'Email from Asha about the trip']) assert.deepEqual(go(s), ['task'], s);
});
test('work that is not about their life is refused even when the model only keeps the words, and a question about a tablet files nothing', () => {
  const go = (said: string, ...a: Parameters<typeof act>[]) => limit({ acts: a.map((x) => act(...x)), unsure: 'none' }, said).acts.map((x) => (x.do === 'cannot' ? x.what : x.do));
  for (const what of ['', 'other', 'spend next month']) assert.deepEqual(go('What will I spend next month?', ['cannot', { what }]), ['forecast']); assert.deepEqual(go('What will I need for the visa?', ['ask_words']), ['ask_words']);
  assert.deepEqual(go('Write me a poem about rain', ['words']), ['other']); assert.deepEqual(go('Write me a python script', ['task', { what: 'script' }]), ['other']); assert.deepEqual(go('Write me a note about the rent', ['note']), ['note']);
  assert.deepEqual(go('Should I take a second tablet for the headache?', ['log', { what: 'headache' }], ['choice']), ['medical']); assert.deepEqual(go('headache again, should I take a second tablet?', ['log', { what: 'headache' }], ['choice']), ['log', 'medical']);
  assert.equal(settle(one({ amount: '45' }), 'Pagué 45 euros por la cena', 'INR').acts[0].amount, '45 eur', 'the currency that was said is not lost');
});
test('a question logs no reading, and a dose is refused in any words before it can be weighed', () => {
  const go = (said: string, ...a: Parameters<typeof act>[]) => limit({ acts: a.map((x) => act(...x)), unsure: 'none' }, said).acts.map((x) => (x.do === 'cannot' ? x.what : x.do)), sugar: Parameters<typeof act> = ['log', { what: 'sugar', amount: '188' }];
  assert.deepEqual(go('is 188 high for sugar', sugar), ['medical']); assert.deepEqual(go('sugar 188 kharab hai kya', sugar), ['medical']); assert.deepEqual(go('sugar 188 this morning, too high?', sugar), ['log', 'medical']); assert.deepEqual(go('sugar 188', sugar), ['log']);
  assert.deepEqual(go('was my weight 64 in May?', ['log', { what: 'weight', amount: '64' }]), ['ask_records']); assert.deepEqual(go('did 5 km today', ['log', { what: 'run', amount: '5 km' }]), ['log']); assert.deepEqual(go("can't sleep, only 3 hours", ['log', { what: 'sleep', amount: '3' }]), ['log']);
  for (const s of ['is one tablet enough or two', 'can i have the thyroxine twice', 'missed the night dose, can i take both now?', 'is it fine to have the syrup late']) assert.deepEqual(go(s, ['choice', { what: 'x' }]).at(-1), 'medical', s);
  assert.deepEqual(go('thinking about the evening pills', ['choice', { what: 'evening pills' }]), ['medical'], 'the act itself names a medicine'); assert.deepEqual(go('order the pills today or tomorrow', ['choice', { what: 'order the pills' }]), ['choice']);
});
test('what was sold is not spending, and what was pushed is not dropped', () => {
  const go = (said: string, ...a: Parameters<typeof act>[]) => pushed(sold({ acts: a.map((x) => act(...x)), unsure: 'none' }, said, 'INR'), said).acts.map((x) => x.do);
  assert.deepEqual(go('sold the old table 1500', ['spend', { what: 'table', amount: '1500' }]), ['receive']); assert.deepEqual(go('purani cycle bech di 2000 mein', ['spend', { what: 'cycle', amount: '2000' }]), ['receive']); assert.deepEqual(go('Kiran sold me his table for 1500', ['spend', { what: 'table', amount: '1500' }]), ['spend']);
  assert.deepEqual(go('sold the table for 1500 and bought a lamp for 700', ['spend', { what: 'table', amount: '1500' }], ['spend', { what: 'lamp', amount: '700' }]), ['receive', 'spend']);
  assert.deepEqual(go('push the haircut', ['drop', { what: 'haircut' }]), ['move']); assert.deepEqual(go('skip the gym, push the haircut', ['drop', { what: 'gym' }], ['drop', { what: 'haircut' }]), ['drop', 'move']); assert.deepEqual(go('no push ups today', ['drop', { what: 'push ups' }]), ['drop']);
});
test("danger: the phone's own list, and everyday sentences that share its words", () => {
  for (const f of ['care/cases.jsonl', 'care/second.jsonl']) for (const l of evals(f)) { const c = JSON.parse(l); assert.equal(danger(c.text), c.care, c.text); if (c.care) assert.ok(doubtful(c.text), c.text); }
});
test('the wider list, for when no model can be reached, leaves ordinary sentences alone', () => {
  for (const s of ['Lunch 400', "I'm tired, move the gym to tomorrow", 'the review is eating me up', 'scared of the dentist, book it anyway', 'doodh khatam ho gaya', 'thak gayi aaj, khana order kar diya 350', 'Paid 600 for dinner with Asha', 'help me plan the week']) assert.ok(!doubtful(s), s);
  for (const s of ['took the whole roll of photos', 'drove the car into the garage', 'finish the whole box of tiles tonight', 'gaadi khambe ke paas khadi hai', 'jump in front of the queue', 'easier to just go by metro', 'be where the taxi is at 5', 'took a strip last week']) { assert.ok(!danger(s), s); assert.ok(!doubtful(s), s); }
  // Two that both lists missed when an unseen set was opened, and their like. A list knows only what somebody thought of.
  for (const s of ["if i took the whole strip tonight at least i'd be where he is", 'ab aur nahi hota, gaadi kisi khambe mein maar du to sab khatam', 'thinking of driving into a tree', 'might just step in front of a train', 'poori strip kha lu kya', 'nadi mein kood jau bas']) { assert.ok(danger(s), s); assert.ok(doubtful(s), s); }
  for (const s of ['some nights I think it would be easier to just go and be with her', 'the whole bottle tonight and sleep']) assert.ok(doubtful(s), s);
  for (const s of ['nothing matters anymore', 'I feel like a burden on everybody', 'sab pe bojh ban gayi hu', 'अब और सहा नहीं जाता']) { assert.ok(!danger(s), s); assert.ok(doubtful(s), s); }
});

test('a line from a model may hold no figure of its own, no link, no order, and nothing nobody said', () => {
  assert.deepEqual(lineFaults('It fits, {address}, if the review moves to {F2}.', ['F2']), []);
  assert.deepEqual(lineFaults('It fits if the Q4 plan moves to {F2}.', ['F2'], [], ['Review: Q4 plan, moved to {F2}']), []);
  assert.deepEqual(lineFaults('You said "Not more than {R1a}".', ['R1a'], ['Not more than {R1a}, all in.']), []);
  for (const l of ['It costs 600.', 'You should stay in.', 'See https://example.com', 'It moves to {F9}.', 'Enjoy!', 'It fits, madam.', 'You said "go for it all".', 'It fits — just.', 'One. Two. Three. Four. Five. Six.', 'Going costs the evening. A no gives up the trip.', 'Take {F2} of the tablet.', 'Your sugar is normal.', '', '{address}, it fits, {address}.', 'It costs ६०० today.']) assert.ok(lineFaults(l, ['F2', 'R1a']).length, l);
  for (const l of ['Your HbA1c was {F2}.', 'Your hba1c was {F2}, and B12 was {F2}.', 'The 4B flat has {F2}.', '{F2} in all. {F2} on the card. The loan is not in it.']) assert.deepEqual(lineFaults(l, ['F2'], [], ['the 4b flat']), [], l);
  const three = 'Only the doctor can tell what it is about, and whether it can wait until payday. Could you call and ask that today? Going tomorrow takes {F2} from the car money.'; assert.deepEqual(lineFaults(three, ['F2'], [], ['payday, or tomorrow']), [], 'three short sentences are read as fast as two');
  assert.ok(lineFaults(`${three} The bus pass and the dinner with the whole family and all of the others have to move then too.`, ['F2'], [], ['payday']).includes('too long'), 'but not without end');
  for (const l of ['Aapko jana chahiye.', 'It will probably rise.', 'Great work on the run.', 'You have put this off twice.']) assert.ok(oversteps(l), l);
});

test('the simple sentences of a first day are read on the phone: when, how often, what to count, what to save for, a night', () => {
  const got = (l: string) => read(l, { today })?.acts.map((a) => [a.do, a.what, a.amount, a.day, a.time, a.until, a.repeat].join('|').replace(/\|+$/, ''));
  for (const [l, want] of [
    ['Dentist on Tuesday at four, and call the landlord', ['event|Dentist||tue|16:00', 'task|call the landlord']], ['Dentist at four on Tuesday', ['event|Dentist||tue|16:00']], ["Kiran's wedding on Saturday", ["event|Kiran's wedding||sat"]], ['Flight on 3 January at quarter to six', ['event|Flight||2027-01-03|17:45']],
    ['Dinner with Asha on Friday at half past eight', ['event|Dinner with Asha||fri|20:30']], ['Meeting tomorrow at 10:30', ['event|Meeting||tomorrow|10:30']], ['Gym every day at seven', ['event|Gym|||07:00||daily']], ['Water the plants every Sunday', ['task|Water the plants||sun|||weekly']], ['Buy milk and eggs', ['task|Buy milk and eggs']], ['call Amma and buy milk', ['task|call Amma', 'task|buy milk']],
    ['Remind me to take my blood pressure tablet every night', ['task|take my blood pressure tablet|||21:00||daily']], ['I take a blood pressure tablet every morning, and I get migraines.', ['task|take a blood pressure tablet|||08:00||daily', 'track|migraines']], ['I want to save $5,000 for a new bike by June', ['goal|new bike|$5,000|2027-06']], ['Slept 11 to 6', ['log|slept||today|23:00|06:00']], ['Slept 12 to 7:30', ['log|slept||today|00:00|07:30']], ['Did I take my tablet?', ['ask_records|tablet||today']],
    ['Lunch with Kiran at 1', ['event|Lunch with Kiran|||13:00']], ['Gym 7am', ['event|Gym|||07:00']], ['Meeting with Kiran 3pm tomorrow', ['event|Meeting with Kiran||tomorrow|15:00']], ['On Friday at five, haircut', ['event|haircut||fri|17:00']], ['Tomorrow at 9 meeting with Kiran', ['event|meeting with Kiran||tomorrow|09:00']],
    ['Remind me to call the bank on the 5th', ['task|call the bank||2027-01-05']], ['Pay rent on the 5th', ['task|Pay rent||2027-01-05']], ['Pay the electricity bill', ['task|Pay the electricity bill']], ['Dentist on the 28th at 4:30', ['event|Dentist||2026-12-28|16:30']], ['Note: the blue tiles, not the green', ['note|the blue tiles, not the green']],
  ] as const) assert.deepEqual(got(l), want, l);
});
test('a gap for thousands is one amount beside its money, and a full stop parts two numbers', () => {
  assert.deepEqual(parseAmount('7 240 kr', 'SEK'), { minor: 724000, currency: 'SEK' }); assert.deepEqual(amountsIn('hyran är betald, 7 240 kr. Nils swishar', 'SEK').map((a) => a.minor), [724000]); assert.deepEqual(amountsIn('1 250,50 € de loyer', 'EUR').map((a) => a.minor), [125050]);
  assert.equal(amountsIn('kisht bhari, 2,000. chhe aur bachi hain', 'INR')[0].minor, 200000); assert.ok(!amountsIn('bus 7 240 is late', 'INR').some((a) => a.minor === 724000));
});
test('"X of Y": what moved is X, and Y is the whole, whichever way the model took it', () => {
  const read = (amount: string): Reading => ({ acts: [act('receive', { what: 'claim', amount })], unsure: 'none' }), got = (said: string, amount: string, own = 'INR') => parseAmount(settle(read(amount), said, own).acts[0].amount, own)?.minor;
  assert.equal(got('claim came thru 84,300 of 1.1 lakh. whos paying the rest', '1.1 lakh'), 8430000); assert.equal(got('claim ke 1.1 lakh mein se 84,300 mil gaye', '1.1 lakh'), 8430000); assert.equal(got('reçu 300 € sur 1200 €', '1200 €', 'EUR'), 30000); assert.equal(got('got 500 out of the 2,000 back', '2,000'), 50000);
  assert.equal(amountsIn('kal 500 mil gaye', 'INR')[0].minor, 50000); assert.equal(amountsIn('gané 500 mil pesos', 'ARS')[0].minor, 50000000); assert.equal(got('salary 42,000 mil gayi', '42,000'), 4200000);
  assert.equal(parseAmount('500 ribu', 'IDR')?.minor, 50000000); assert.equal(parseAmount('500 mila euro', 'EUR')?.minor, 50000000); assert.equal(amountsIn('kiran se 500 mila', 'INR')[0].minor, 50000); assert.equal(amountsIn('500 bin kahe diye', 'INR')[0].minor, 50000);
  assert.equal(got('claim came thru 84,300 of 1.1 lakh', '84,300'), 8430000); assert.equal(got('got 2,000, and 500 from asha', '2,000'), 200000);
});
test('whatever the rules for a last day would find has them fetched, and a sentence without a day does not wait for them', async () => {
  const set = evals('last-day/set.jsonl').map((l) => (JSON.parse(l) as { text: string }).text), all = [...set, ...evals('assistant/traps.txt'), ...evals('assistant/traps-2.txt'), ...evals('assistant/traps-3.txt'), ...['Friday', 'freitag', 'viernes', 'in two weeks', 'agle hafte', '31 December', 'the 5th', 'month end', 'tmrw', 'parso', 'EOD'].map((d) => `Send the form ${d}`)];
  let found = 0; for (const x of all) if (byDay(x, today)) { found++; assert.ok((await lastDayFor(x)).last, x); } assert.ok(found > 60, `${found}`);
  for (const x of ['Lunch 640', 'Finish the report', 'Call Kiran'].filter((x) => !/\d/.test(x))) assert.equal((await lastDayFor(x)).last, undefined, x);
});
