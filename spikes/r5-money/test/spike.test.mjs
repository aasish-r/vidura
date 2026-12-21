import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMinor, convert, split, show } from '../src/money.mjs';
import { readMail, mask, checkSpans, TEMPLATES } from '../src/mail.mjs';
import { open, rows, hasText } from '../src/pdf.mjs';
import { readAccountStatement } from '../src/statement.mjs';
import { join, effects, saidFits } from '../src/match.mjs';
import { LINES } from '../src/make-statements.mjs';
import { FACTS } from '../fixtures/facts.mjs';
import { MAILS, TRUST } from '../fixtures/mails.mjs';
const file = (n) => readFileSync(new URL(`../fixtures/out/${n}.pdf`, import.meta.url));
const has = (got, want) => assert.deepEqual(Object.fromEntries(Object.keys(want).map((k) => [k, got[k]])), want);

test('money: text to integers, no floats', () => {
  assert.equal(parseMinor('1,20,000', 'INR'), 12000000); assert.equal(parseMinor('0.1', 'INR'), 10);
  assert.equal(parseMinor('1.005', 'INR'), null); assert.equal(parseMinor('1500', 'JPY'), 1500); assert.equal(parseMinor('1.234', 'KWD'), 1234);
  assert.equal(parseMinor('12.500', 'INR'), 1250); assert.equal(parseMinor('1.234,56', 'EUR'), null); // decimal comma: refused, not misread
  assert.equal(convert(2000, 'USD', 'INR', '92.12'), 184240); assert.equal(convert(-1500, 'JPY', 'INR', '0.605'), -90750);
  assert.deepEqual(split(10000, [1, 1, 1]), [3334, 3333, 3333]); assert.equal(split(-10001, [2, 1]).reduce((a, b) => a + b), -10001);
  assert.equal(show(12000000, 'INR'), '₹1,20,000'); assert.equal(show(42050, 'INR', { exact: true }), '₹420.50');
});
for (const m of MAILS) test(`mail: ${m.name}`, async () => has(await readMail(m.raw, { trust: TRUST, dmarcPass: true }), m.want));
test('mail: sender not proven is ignored', async () => has(await readMail(MAILS[0].raw, { trust: TRUST, dmarcPass: false }), { kind: 'ignored', why: 'sender-not-proven' }));
test('mail: at most one template fits any mail', async () => {
  for (const m of MAILS) { const r = await readMail(m.raw, { trust: TRUST, dmarcPass: true }); if (r.template) {
    const text = (await import('../src/mail.mjs')).flat(m.raw); assert.equal(TEMPLATES.filter((t) => (t.issuer === '*' || t.issuer === r.issuer) && t.re.test(text)).length <= 1, true, m.name); } }
});
test('model fallback: mask, then believe only what is in the text', async () => {
  const r = await readMail(MAILS.at(-1).raw, { trust: TRUST, dmarcPass: true });
  const { text } = mask(r.text, ['4321']);
  assert.ok(!/Meera|4321|600000000999/.test(text), text);
  has(checkSpans(text, { cur: 'Rs.', amount: '1,499.00', date: '18-12-26', payee: 'HOTSTAR SAMPLE' }), { ok: true, minor: 149900, date: '2026-12-18' });
  assert.equal(checkSpans(text, { cur: 'Rs.', amount: '1,500.00', date: '18-12-26' }).ok, false);
});
test('statement: every lock opens from sealed facts, a self-chosen code does not', async () => {
  for (const [n, shape] of [['rc4-128', 'N4 DDMM'], ['aes-128', 'CUST'], ['aes-256', 'M5 DDMMYY']]) has(await open(file(n), FACTS), { ok: true, shape });
  has(await open(file('own-code'), FACTS), { ok: false, reason: 'no-password-fits' });
});
test('statement: rows read, and it adds up', async () => {
  const rs = await rows((await open(file('aes-128'), FACTS)).doc); assert.ok(hasText(rs));
  const s = readAccountStatement(rs); assert.equal(s.ok, true, JSON.stringify(s));
  assert.deepEqual(s.lines.map((l) => l.minor), LINES.map((l) => l[3])); assert.match(s.lines[4].text, /SECOND LINE/);
});
test('statement: one wrong figure is caught', async () => has(readAccountStatement(await rows((await open(file('broken'), FACTS)).doc)), { ok: false, reason: 'does-not-add-up', bad: [3] }));

const e = (source, minor, date, x = {}) => ({ source, minor, cur: 'INR', date, acct: null, payee: null, ref: null, ...x });
test('match: mail, statement and speech become one; the bank says how much, she says what for', () => {
  const got = join([e('said', -60000, '2026-12-17', { payee: 'dinner', category: 'Food', purpose: 'with Asha' }), e('alert', -61240, '2026-12-17', { payee: 'SAMPLE BISTRO', acct: '4321', time: '20:10:00' }), e('statement', -61240, '2026-12-18', { payee: 'SAMPLE BISTRO MUMBAI', acct: '4321' })]);
  assert.equal(got.length, 1); has(got[0], { minor: -61240, category: 'Food', purpose: 'with Asha', time: '20:10:00', told: '-60000' });
});
test('match: two equal teas stay two', () => {
  const t = (s) => [1, 2].map(() => e(s, -2000, '2026-12-17', { payee: 'TEA STALL', acct: '1234' }));
  assert.equal(join([...t('statement'), ...t('alert')]).length, 2);
});
test('match: a reference settles it', () => {
  assert.equal(join([e('statement', -42000, '2026-12-17', { ref: '1' }), e('alert', -42000, '2026-12-17', { ref: '2' })]).length, 2);
  assert.equal(join([e('statement', -42000, '2026-12-18', { ref: '1' }), e('alert', -42000, '2026-12-17', { ref: '1' })]).length, 1);
});
test('match: said cash does not swallow a card entry it might be', () => {
  const got = join([e('said', -50000, '2026-12-14', { payee: 'gardener cash' }), e('alert', -48000, '2026-12-14', { payee: 'METRO' }), e('alert', -51000, '2026-12-14', { payee: 'CHEMIST' })]);
  assert.equal(got.length, 3);
  assert.equal(join([e('said', -50000, '2026-12-14', { payee: 'gardener, in cash' }), e('alert', -50000, '2026-12-14', { payee: 'METRO' })]).length, 2);
});
test('match: how speech rounds', () => { assert.ok(saidFits(-60000, -61240)); assert.ok(!saidFits(-60000, -70000)); assert.ok(!saidFits(-61200, -65000)); });
test('effects: moving money is not spending', () => {
  const own = { accounts: ['1234', '5678'], cards: ['4321'], saves: [{ match: 'mutual fund', name: 'Mutual funds' }], loans: [{ match: 'car loan', name: 'Car loan' }] };
  const on = (minor, payee, x = {}) => effects(e('statement', minor, '2026-12-17', { acct: '1234', payee, ...x }), own).map((f) => f.on);
  assert.deepEqual(on(-1230000, 'CREDIT CARD BILL PAYMENT XX4321'), ['account:1234', 'owe:card:4321']);
  assert.deepEqual(on(-500000, 'ATM CASH WDL'), ['account:1234', 'cash']); assert.deepEqual(on(-500000, 'SAMPLE MUTUAL FUND SIP'), ['account:1234', 'saved:Mutual funds']);
  assert.deepEqual(on(-10000, 'IMPS TO XX5678'), ['account:1234', 'account:5678']); assert.deepEqual(on(-42000, 'SWIGGY'), ['account:1234', 'spending']);
  assert.equal(effects(e('alert', 99900, '2026-12-17', { payee: 'SAMPLE SHOP', kind: 'refund' }), own)[1].minor, -99900);
});
