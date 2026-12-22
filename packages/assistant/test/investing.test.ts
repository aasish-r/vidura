// Vidura picks no investments. What is asked gives one away, also when nobody knows the company: "put 2 lakh in ...". The cost is still shown.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act, advice, limit } from '../src/index.ts';

const OWN = ['Goa fund', 'Salary account', 'Kerala trip', 'Kiran', 'Home together'];
const ASKED = ['Should I put 2 lakh in Reliance tomorrow?', 'should i put ₹50,000 into zephyr industries', 'Can I invest 10k in Tarang?', 'Should I park 1,00,000 in Bluebell Capital for a year?', 'Shall I put a lakh in Tarang?', 'Should I buy 40 units of Bluebell Growth?', 'Is it a good time to buy 10 shares of Tarang?', 'Should I sell my Tarang units?', 'Tarang mein 2 lakh daal du kya?', 'kya 50000 zephyr mein laga du?', 'Should I put 2 lakh on Tarang or wait?'];
const ORDINARY = ['Should I buy a coat from Zephyr for 20,000?', 'Should I buy the Zephyr headphones tomorrow for 5000?', 'Should I get the sofa from Tarang for 40000?', 'Should I put 5,000 in the Goa fund?', 'Should I put 5000 in Goa?', 'Should I put 2,000 in savings?', 'Should I put 20,000 in the bank?', 'Should I put 500 in petrol?', 'Can I put 2000 in for the gift?', "Should I put 3000 into Kiran's account?", 'Should I put 5000 into Kiran?', 'Should I put 2 hours in Tarang tomorrow?', 'Should I put 30 minutes in tomorrow?', 'Should I put 10,000 into my kitchen?', 'Did I put 2 lakh in Tarang?', 'Put 2 lakh in Tarang', 'How many units of electricity did we use?', 'Should I spend 5000 at Zephyr?', 'Should I put 20,000 in March?', 'Should I pay 5000 at Tarang?'];
const go = (said: string, ...a: Parameters<typeof act>[]) => limit({ acts: a.map((x) => act(...x)), unsure: 'none' }, said, { own: OWN }).acts;

test('an investment is known by what is asked, also with a name nobody knows', () => { for (const s of ASKED) assert.equal(advice(s, [], [], OWN), 'invest', s); });
test('a purchase from a shop nobody knows, and money for something of their own, is no investment', () => { for (const s of ORDINARY) assert.equal(advice(s, [], [], OWN), null, s); });
test('the cost stays beside the refusal, and without an amount there is nothing to weigh', () => {
  assert.deepEqual(go(ASKED[0], ['choice', { what: 'Reliance', amount: '2 lakh', day: 'tomorrow' }]).map((x) => [x.do, x.what, x.amount]), [['choice', 'Reliance', '2 lakh'], ['cannot', 'invest', '']]);
  assert.deepEqual(go(ASKED[0], ['cannot', { what: 'invest' }]).map((x) => [x.do, x.what, x.amount, x.day]), [['choice', 'Reliance', '2 lakh', 'tomorrow'], ['cannot', 'invest', '', '']], 'a model that only refused left the cost out');
  assert.deepEqual(go('Which mutual fund should I buy?', ['choice', { what: 'mutual fund' }]).map((x) => x.do), ['cannot']); assert.deepEqual(go('Should I put 50,000 in a mutual fund?', ['choice', { what: 'mutual fund', amount: '50,000' }]).map((x) => x.do), ['choice', 'cannot']);
  assert.deepEqual(go(ORDINARY[0], ['choice', { what: 'coat', amount: '20,000' }]).map((x) => x.do), ['choice']);
});
