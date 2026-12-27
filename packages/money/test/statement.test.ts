import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/pdf-thread.ts';
import { DE, IN } from '../src/packs/index.ts';
import { readPaper } from '../src/read.ts';
import type { Paper, Statement } from '../src/statement.ts';
import { accountPages, accountPdf, appPdf, cardPdf, germanPdf, SHAPES, type Account } from './make/banks.ts';
import { writePdf } from './make/pdf-writer.ts';

const ok = (p: Paper): Statement[] => { assert.ok(p.ok, JSON.stringify(p)); return p.statements; };
export const ACCOUNT: Account = { opening: 5_500_000, ends: '1234', from: '2026-12-01', to: '2026-12-31', txs: [
  { day: '2026-12-14', n: -36_000, words: 'UPI-BLUE TOKAI COFFEE-bluetokai@okbank-SMPL0000001-600000000101-COFFEE', ref: '600000000101' },
  { day: '2026-12-14', n: -50_000, words: 'POS 432100XXXXXX4321 NAMMA METRO', ref: '000000511202' },
  { day: '2026-12-15', n: -500_000, words: 'ACH D- SAMPLE MUTUAL FUND SIP-9000000201' },
  { day: '2026-12-16', n: 126_050, words: 'UPI-REFUND-BIGBASKET-600000000104 FOR AN ORDER THAT RUNS ON TO A SECOND AND EVEN A THIRD LINE', ref: '600000000104' },
  { day: '2026-12-16', n: -200_000, words: 'ATW-432100XXXXXX4321-SAMPLE BRANCH', ref: '0000000003010' },
  { day: '2026-12-17', n: -42_000, words: 'UPI-राम किशन स्टोर-600000000105', ref: '600000000105' },
  { day: '2026-12-17', n: 100, words: 'UPI/P2A/600000000107/ASHA SAMPLE/ONE RUPEE', ref: '600000000107' },
] };
const same = (s: Statement, a: Account) => { assert.deepEqual(s.lines.map((l) => [l.day, l.n]).sort(), a.txs.map((t) => [t.day, t.n]).sort()); assert.equal(s.opening, a.opening); assert.equal(s.closing, a.opening + a.txs.reduce((t, x) => t + x.n, 0)); assert.equal(s.ends, a.ends); assert.equal(s.proof, 'balance'); };

for (const shape of SHAPES) test(`account, ${shape}: read whole, and it adds up`, async () => {
  const [s, more] = ok(await readPaper(accountPdf(ACCOUNT, shape), { thread: 'here', pack: IN, today: '2027-01-20' })); assert.equal(more, undefined); same(s, ACCOUNT);
  const by = (n: number) => s.lines.find((l) => l.n === n)!;
  assert.equal(by(-36_000).payee, 'Blue Tokai Coffee'); assert.equal(by(-36_000).ref, '600000000101'); assert.equal(by(-42_000).payee, 'राम किशन स्टोर'); assert.equal(by(126_050).kind, 'refund'); assert.equal(by(-200_000).kind, 'cash'); assert.equal(by(-500_000).kind, 'save'); assert.equal(by(100).kind, 'receive'); assert.equal(by(100).person, true);
  assert.match(by(126_050).words, /SECOND AND EVEN A THIRD LINE/, 'the wrapped words belong to their own line'); assert.equal(s.holder, 'MEERA SAMPLE');
});
for (const shape of SHAPES) test(`account, ${shape}: one altered figure anywhere, and nothing is read`, async () => {
  for (let i = 0; i < ACCOUNT.txs.length; i++) for (const what of ['amount', 'balance'] as const) {
    if (shape === 'daily' && what === 'balance' && ACCOUNT.txs[i + 1]?.day === ACCOUNT.txs[i].day) continue;          // that balance is not printed
    const p = await readPaper(accountPdf(ACCOUNT, shape, { alter: (w, k, n) => (w === what && k === i ? n + 100 : n) }), { thread: 'here', pack: IN, today: '2027-01-20' });
    assert.deepEqual([p.ok, !p.ok && p.why], [false, 'unread'], `${what} of line ${i}`);
  }
});
test('two currencies in one file are two statements', async () => {
  const usd: Account = { unit: 'USD', opening: 100_000, ends: '1234', from: '2026-12-01', to: '2026-12-31', txs: [{ day: '2026-12-10', n: -2_000, words: 'SAMPLE SOFTWARE' }, { day: '2026-12-11', n: 50_000, words: 'WIRE IN' }] };
  const [a, b, c] = ok(await readPaper(writePdf({ pages: [...accountPages(ACCOUNT, 'lined'), ...accountPages(usd, 'lined')] }), { thread: 'here', pack: IN, today: '2027-01-20' })); assert.equal(c, undefined); assert.deepEqual([a.unit, b.unit], ['INR', 'USD']); same(a, ACCOUNT); same(b, usd);
});
const CARD = { previous: 864_000, ends: '4321', from: '2026-11-18', to: '2026-12-17', by: '2027-01-05', txs: [
  { day: '2026-11-20', n: 864_000, words: 'NETBANKING PAYMENT RECEIVED, THANK YOU' }, { day: '2026-12-05', n: -184_240, words: 'SAMPLE SOFTWARE SAN FRANCISCO USD 20.00' }, { day: '2026-12-05', n: -663, words: 'IGST ON MARKUP FEE' }, { day: '2026-12-16', n: -349_900, words: 'ZARA BENGALURU' }, { day: '2026-12-16', n: 99_900, words: 'SAMPLE SHOP' }] };
test('card: owed before, plus the lines, is owed now', async () => {
  const [s] = ok(await readPaper(cardPdf(CARD), { thread: 'here', pack: IN, today: '2027-01-20' })); assert.deepEqual([s.kind, s.proof, s.opening, s.closing, s.ends], ['card', 'totals', -864_000, -434_903, '4321']); assert.deepEqual(s.due, { n: 434_903, least: 21_745, by: '2027-01-05' });
  assert.deepEqual(s.lines.map((l) => l.kind), ['card-payment', 'spend', 'fee', 'spend', 'refund']); assert.deepEqual(s.lines[1].foreign, { n: -2_000, unit: 'USD' });
});
test('card that does not add up: only what is owed, the least and the day', async () => {
  const p = await readPaper(cardPdf(CARD, { alter: (i, n) => (i === 3 ? n + 1 : n) }), { thread: 'here', pack: IN, today: '2027-01-20' }); assert.ok(!p.ok); assert.equal(p.why, 'unread'); assert.deepEqual(p.due, { n: 434_903, least: 21_745, by: '2027-01-05' }); assert.equal(p.ends, '4321');
});
test('payment app: proven by its own totals; without them it can only explain', async () => {
  const txs = [{ day: '2026-12-17', n: -42_000, words: '', who: 'Swiggy', ref: '600000000105' }, { day: '2026-12-16', n: 235_000, words: '', who: 'Asha Sample', ref: '600000000110' }, { day: '2026-12-15', n: -12_000, words: '', who: 'सब्ज़ी वाला', ref: '600000000111' }], a = { from: '2026-12-01', to: '2026-12-31', ends: '1234', txs };
  const [s] = ok(await readPaper(appPdf(a), { thread: 'here', pack: IN, today: '2027-01-20' })); assert.deepEqual([s.kind, s.proof], ['app', 'totals']); assert.deepEqual(s.lines.map((l) => [l.day, l.n, l.payee, l.ref, l.ends]), txs.map((t) => [t.day, t.n, t.who, t.ref, '1234']));
  assert.equal(ok(await readPaper(appPdf({ ...a, totals: false }), { thread: 'here', pack: IN, today: '2027-01-20' }))[0].proof, 'none');
});
test('another country: comma for decimals, points in dates, S and H, and the code did not change', async () => {
  const a: Account = { opening: 123_456, ends: '5678', from: '2026-11-30', to: '2026-12-31', txs: [{ day: '2026-12-01', n: -8_999, words: 'KARTENZAHLUNG REWE MUSTERSTADT' }, { day: '2026-12-02', n: 250_000, words: 'GEHALT MUSTERFIRMA GMBH' }, { day: '2026-12-31', n: -400_000, words: 'ÜBERWEISUNG MIETE' }] };
  const [s] = ok(await readPaper(germanPdf(a), { thread: 'here', pack: DE, today: '2027-01-20' })); same(s, a); assert.equal(s.unit, 'EUR'); assert.deepEqual(s.lines.map((l) => l.kind), ['spend', 'salary', 'spend']); assert.equal(s.lines[0].payee, 'Rewe Musterstadt');
  assert.ok(!(await readPaper(germanPdf(a), { thread: 'here', pack: IN, today: '2027-01-20' })).ok, 'the Indian pack does not guess at it');
});
