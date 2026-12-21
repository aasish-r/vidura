// node --test spikes/r4/   (no network, no installs)
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { parseAmount, amountsIn } from './amounts.mjs'; import { resolveDay } from './when.mjs'; import { mask, unmask, sealed, leaks } from './mask.mjs';
import { read } from './grammar.mjs'; import { checkReading, checkLine, settleAmount } from './check.mjs'; import { lower, atLeast } from './trust.mjs';
import { build } from '../../evals/assistant/request.mjs'; import { score } from '../../evals/assistant/score.mjs';
const world = JSON.parse(fs.readFileSync(new URL('../../evals/assistant/world.json', import.meta.url))), now = world.now;
const lines = f => fs.readFileSync(new URL('../../evals/assistant/' + f, import.meta.url), 'utf8').trim().split('\n');

test('amounts, including Hindi number words, and refusal of anything unknown', () => {
  for (const [s, v] of [['600', 600], ['1.2 lakh', 120000], ['1,20,000', 120000], ['18k', 18000], ['2 x 350', 700], ['840/2', 420], ['dhai hazaar', 2500], ['paune do sau', 175], ['sadhe teen hazaar', 3500], ['₹3,499', 3499]]) assert.equal(parseAmount(s)?.minor, v * 100, s);
  for (const s of ['', 'abc', '5 apples', '10/0']) assert.equal(parseAmount(s), null, s);
  assert.equal(parseAmount('45 euros').currency, 'EUR');
});
test('days, from a Thursday', () => {
  for (const [s, d] of [['today', '2026-12-17'], ['tomorrow', '2026-12-18'], ['yesterday', '2026-12-16'], ['+2d', '2026-12-19'], ['sat', '2026-12-19'], ['thu', '2026-12-24'], ['next-mon', '2026-12-21'], ['next-sat', '2026-12-26'], ['last-sun', '2026-12-13'], ['2027-06', '2027-06']]) assert.equal(resolveDay(s, now), d, s);
  assert.equal(resolveDay('someday', now), null);
});
test('sealed numbers stop on the phone', () => {
  for (const s of ['My PAN is ABCPM1234F', 'abcpm1234f', 'card 4111 1111 1111 1111', 'aadhaar 123456789012', 'The OTP is 482913', 'The OTP for your Swiggy login is 552901', 'cvv 123']) assert.ok(sealed(s).length, s);
  for (const s of ['Paid 600 for dinner', 'order 4111111111111112', 'one time code review at 5', 'forgot my password, paid ₹1299 for a new manager app']) assert.equal(sealed(s).length, 0, s);
});
test('masking comes back exactly, and a stand-in we never made is reported', () => {
  const r = mask('Asha and Kiran, call +91 98450 12345', world);
  assert.doesNotMatch(r.text, /Asha|Kiran|98450/); assert.equal(unmask(r.text, r.map).text, 'Asha and Kiran, call +91 98450 12345');
  assert.deepEqual(unmask('P9 called', r.map).bad, ['P9']);
  const typed = mask('P1 is the code, tell Asha', world); assert.equal(unmask(typed.text, typed.map).text, 'P1 is the code, tell Asha');
});
test('a near miss is hidden but never tied to the listed person', () => {
  const r = mask('dinner with Arjunn', world); assert.doesNotMatch(r.text, /Arjunn|P1/); assert.equal(r.legend.length, 0);
});
test('the last gate stops a body that somebody forgot to mask', () => {
  assert.deepEqual(leaks('said: dinner with P1', world), []); assert.ok(leaks('note: dinner with Asha', world).includes('person')); assert.ok(leaks('{"x":"ABCPM1234F"}', world).includes('PAN'));
});
test('no request in the evaluation set carries a listed name or a sealed number', () => {
  for (const f of fs.readdirSync(new URL('../../evals/assistant/cases', import.meta.url))) for (const l of lines('cases/' + f)) { const c = JSON.parse(l), b = build(c, world, 'claude-haiku-5-5'); if (!b.local) for (const p of c.pii) assert.ok(!b.body.messages[0].content.includes(p), c.id); else assert.equal(b.local, c.expect.local, c.id); }
  assert.throws(() => build({ text: 'x' }, world, 'claude-opus-5-6'));
});
test('on-device commands never fire on a trap; the looser patterns do, which is why they are provisional', () => {
  let loose = 0; for (const f of ['traps.txt', 'traps-2.txt']) for (const l of lines(f)) { const r = read(l, world); if (r) { assert.equal(r.tier, 'pattern', l); loose++; } }
  assert.ok(loose <= 6, `${loose} traps answered`);
});
test('a made-up amount, person or day is refused before anything is written', () => {
  const a = o => ({ acts: [{ do: 'spend', what: 'dinner', gloss: '', who: '', amount: '600', day: 'today', time: '', until: '', repeat: '', ...o }] }), s = { said: 'Paid 600 for dinner', now };
  assert.deepEqual(checkReading(a({}), s), []);
  for (const o of [{ amount: '900' }, { who: 'P4' }, { day: 'soonish' }, { time: '25:00' }]) assert.equal(checkReading(a(o), s).length, 1, JSON.stringify(o));
});
test('a spoken line may not carry a digit, a link or an order', () => {
  const ids = new Map([['F2', 'Saturday 10:00']]);
  assert.deepEqual(checkLine('It fits, madam, if the review moves to {F2}.', ids), []);
  for (const l of ['It costs 600, madam.', 'You should stay in.', 'See https://example.com', 'It moves to {F9}.', 'Enjoy!']) assert.ok(checkLine(l, ids).length, l);
});
test('the scorer fails wrong readings, not only passes right ones', () => {
  const c = JSON.parse(lines('cases/money.jsonl')[0]), g = o => ({ unsure: 'none', acts: [{ do: 'spend', what: 'dinner', amount: '600', ...o }] });
  assert.ok(score(c, g({}), world).ok); for (const o of [{ do: 'receive' }, { amount: '60' }, { what: 'lunch' }]) assert.ok(!score(c, g(o), world).ok);
});
test('nineteen of twenty proves less than it sounds', () => { assert.ok(Math.abs(lower(19, 20) - .784) < .001); assert.ok(Math.abs(atLeast(19, 20, .8) - .069) < .001); });

test('the longest amount is heard, the model may respell it, and code settles a lone one', () => {
  assert.deepEqual(amountsIn('paune do sau ka recharge'), [17500]);
  assert.deepEqual(amountsIn('rent 28,000, milk 60.'), [2800000, 6000]);
  const act = amount => ({ acts: [{ do: 'spend', what: 'x', gloss: '', who: '', amount, day: '', time: '', until: '', repeat: '' }] });
  assert.deepEqual(checkReading(act('18000'), { said: 'gym 18k', now }), []);
  assert.equal(checkReading(act('200'), { said: 'paune do sau ka recharge', now }).length, 1);
  assert.equal(checkReading(act('8'), { said: 'gym 18k', now }).length, 1);
  assert.equal(settleAmount(act('200'), 'paune do sau ka recharge').acts[0].amount, '175');
  assert.equal(settleAmount(act('840/2'), 'half of 840').acts[0].amount, '840/2');
  assert.equal(settleAmount(act('5'), 'milk 60, bread 40').acts[0].amount, '5'); // two amounts said: leave it to the check
});
