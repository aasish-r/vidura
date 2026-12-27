// Several sums in one sentence, read on the device alone (#77 i). Each is filed with its own sum or none is: a sum that is left out in silence is worse than a sentence that is not read.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { read } from '@vidura/assistant';
import { isThing } from '@vidura/core';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';

/** Somebody who has said no to a model, with Kiran and Asha on record. */
async function alone() {
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-17T07:00:00Z'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async () => ({ ok: false, why: 'late' }) });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'kiran', role: 'person', name: 'Kiran', by: 'me', via: 'said' }, { id: 'asha', role: 'person', name: 'Asha', by: 'me', via: 'said' }])); await e.run({ do: 'connect', source: 'model', on: false });
  const paid = () => [...e.store.haps()].filter((h) => !isThing(h) && h.act === 'do' && !h.gone).map((h) => [h.text, -(h.effects.find((x) => x.thing === 'account')?.n ?? 0) / 100, h.when.day]).sort();
  return { e, paid };
}
const SHANTA = 'I paid 640 at the chemist and 120 for the rickshaw. Total 760, please note.', BOTH = [['Chemist', 640, '2026-12-17'], ['Rickshaw', 120, '2026-12-17']];
const acts = (s: string) => read(s, { today: '2026-12-17', names: ['Kiran', 'Asha'] })?.acts.map((a) => [a.do, a.what, a.amount, a.day]);

test('two sums in one sentence are both filed on the device alone, with one Undo', async () => {
  for (const s of [SHANTA, 'I paid 640 at the chemist and 120 for the rickshaw', 'Total 760: paid 640 at the chemist, 120 for the rickshaw', 'chemist ko 640 diye aur rickshaw ko 120. kul 760', 'I paid 640/- at the chemist and 120/- for the rickshaw = 760']) {
    const { e, paid } = await alone(), t = await e.say(s); assert.equal(t.state, 'done', `${s}: ${t.line}`); assert.deepEqual(paid(), BOTH, s); assert.match(t.line!, /₹640 .*₹120 |both kept|dono rakh li/); await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(paid(), [], s);
  }
  assert.deepEqual(acts('paid 640 for medicines, 120 for auto and 80 for tea. total 840')?.map((a) => a[2]), ['640', '120', '80']); assert.deepEqual(acts('Yesterday I paid 640 at the chemist and 120 for the rickshaw')?.map((a) => a[3]), ['yesterday', 'yesterday']);
});
test('a total that does not agree is asked about, and nothing is filed before the answer', async () => {
  const { e, paid } = await alone(), t = await e.say(SHANTA.replace('760', '800')); assert.equal(t.state, 'asking'); assert.equal(t.question!.text, '₹640 + ₹120 make ₹760, and you said ₹800. Shall I keep them as they are?'); assert.deepEqual(t.question!.options.map((o) => o.label), ['Keep ₹640 + ₹120', 'Leave it']); assert.deepEqual(paid(), []);
  await e.run({ do: 'choose', turn: t.id, key: 'keep' }); assert.deepEqual(paid(), BOTH);
  const no = await alone(), u = await no.e.say(SHANTA.replace('760', '800')); await no.e.run({ do: 'choose', turn: u.id, key: 'leave' }); assert.deepEqual(no.paid(), []);
});
test('where not all of it plain money that this person spent, none of it is filed', () => {
  for (const s of ['Paid 640 at the chemist and 120 is still due', 'Paid 640 at the chemist and 120 due', 'Paid 640 for dinner and got 120 back', 'Paid 640 for dinner and Kiran paid 120', 'paid 640 in cash and 120 by card', 'paid 640 cash and 120 card for the chair', 'paid 640 for dinner and 120 for Kiran', 'I paid 640 at the chemist and 120 more', 'I will pay 640 at the chemist and 120 for the rickshaw', 'I did not pay 640 at the chemist and 120 for the rickshaw',
    'Paid 640 for dinner, Kiran owes me 120', 'Paid 640 of 760', 'apples 3, pears 4, total 7', '340 aur 220', 'BP 130, sugar 120. total 250', 'paid 640 at 5 and 120 at 6', 'Kiran ko 640 diye aur Asha ko 120', 'paid 640 yesterday for shoes and 120 today for socks', 'He paid 640 at the chemist and 120 for the rickshaw', 'I was paid 640 for the report and 120 for the talk', 'Paid 640 for the insulin and take 120 units', 'aaje 84 patthar ghasya, 3 tuti gaya', 'I paid 640 for dinner, sugar 140', 'I paid 640 for dinner and took insulin 20', 'I paid 640 for dinner, phone 9876543210', 'Paid the chemist 640, phone 9876543210', 'Paid the chemist 640 and sugar 140', 'Paid the chemist 640 and wages 300', 'I paid 640 for dinner and 120 received', 'I paid 640 for dinner and 120 received for lunch', 'I paid 640 for dinner and 120 tomorrow', 'I paid 640 for dinner and 120 for lunch tomorrow', 'I paid 640 for dinner and 120 for lunch, unpaid', 'I paid 640 for dinner and borrowed 120 for tea', 'I paid 640 for dinner and 120 for lunch on Friday', 'chemist ko 640 diye aur kal rickshaw ko 120 dena hai', 'chemist ko 640 diye aur 2 coffee', 'Paid 640 for me and 120 for you', 'sabzi pe 340 kharch hue aur maths ke 85', 'sabzi pe 340 kharch hue aur Kiran paid 120', 'Paid 640 for dinner, 120 received', 'Paid 640 for dinner, sugar 140', 'chemist ko 640 diye, sugar 140', 'paid 100 for tea, 200 for milk and 300 for rice', 'Paid 500 for dinner and 3 for takeaway',
    'aaje 84 patthar ghasya, 30 tuti gaya', 'Should I pay 640 for shoes and 120 for socks?', 'Kiran paid 120', 'Paid 640 at the chemist. Total 760']) assert.ok(!acts(s)?.some((a) => a[0] === 'spend'), `${s}: ${JSON.stringify(acts(s))}`);
  assert.deepEqual(acts('third instalment of the fridge paid, 2150')?.[0].slice(0, 3), ['spend', 'third instalment of the fridge paid', '2150']);
});
test('what is all the others together is their total, and is not counted beside them', () => {
  for (const s of ['I paid 760 for shopping: 640 for shoes, 120 for socks', 'Paid 760 at the market, 640 for shoes and 120 for socks']) assert.deepEqual(acts(s)?.map((a) => [a[1], a[2]]), [['shoes', '640'], ['socks', '120']], s);
  assert.deepEqual(acts('Paid 100 for tea and 100 for milk')?.length, 2, 'two that are alike are two');
});
test('dice: a number that stands right before a thing is how many of it', async () => {
  const what = fc.constantFrom('eggs', 'coffees', 'beers', 'samosas', 'tickets', 'belts', 'notebooks', 'cups of tea', 'plates', 'litres of milk', 'autos', 'lunches', 'medicines', 'haircuts');
  await fc.assert(fc.property(fc.integer({ min: 20, max: 9999 }), fc.integer({ min: 1, max: 300 }), what, fc.constantFrom('I paid ', 'Spent ', 'Paid '), fc.constantFrom(' and ', ', ', ', and '), fc.constantFrom('for lunch', 'on milk', 'at the shop'), (n, m, w, v, j, f) => { const s = `${v}${n} ${f}${j}${m} ${w}`; assert.ok(!acts(s)?.some((a) => a[0] === 'spend'), `${s}: ${JSON.stringify(acts(s))}`); }), { numRuns: 2000 });
});
test('dice: every sum that was said is filed once with its own thing, or nothing is, and a total only when it is wrong', async () => {
  const thing = fc.constantFrom('the chemist', 'a rickshaw', 'tea', 'my lunch', 'groceries', 'the school fees'), sum = fc.integer({ min: 20, max: 99_999 }), sign = fc.constantFrom('', '₹', 'Rs '), item = fc.tuple(sum, thing, sign), join = fc.constantFrom(' and ', ', ', ', and ', '; '), word = fc.constantFrom('for', 'on', 'at');
  const trap = fc.constantFrom('', '', '', ' and 77 is due', ', got 77 back', ' and Kiran paid 77', ', 77 left', ' and 77 kg rice came'); let filed = 0;
  await fc.assert(fc.property(fc.array(item, { minLength: 2, maxLength: 5 }), join, word, trap, fc.constantFrom('none', 'right', 'wrong'), (items, j, w, t, total) => {
    fc.pre(items.length < 3 || !items.some((x) => x[0] * 2 === items.reduce((n, y) => n + y[0], 0))); const made = items.reduce((n, x) => n + x[0], 0), s = `I paid ${items.map(([n, what, sg], i) => `${i && j === '; ' ? 'paid ' : ''}${sg}${n.toLocaleString('en-IN')} ${w} ${what}`).join(j)}${t}${total === 'none' ? '' : `. Total ${(made + (total === 'wrong' ? 1 : 0)).toLocaleString('en-IN')}, please note.`}`, r = read(s, { today: '2026-12-17', names: ['Kiran'] }), spent = r?.acts.filter((a) => a.do === 'spend') ?? [];
    if (t) { assert.equal(spent.length, 0, s); return; }
    filed++; assert.deepEqual(spent.map((a) => +a.amount.replace(/\D/g, '')), items.map((x) => x[0]), s); assert.deepEqual(spent.map((a) => a.what), items.map((x) => x[1].replace(/^(?:the|a|my) /, '')), s); assert.equal(!!r!.total, total === 'wrong', s);
  }), { numRuns: 3000 }); assert.ok(filed > 800);
});
