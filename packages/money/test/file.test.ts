import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/pdf-thread.ts';
import * as fc from 'fast-check';
import { balance, haveOwe, spending, Store, wrong, type Happening, type Rec, type Thing } from '@vidura/core';
import { meera, pay, rs, T, H } from '@vidura/core/demo';
import { doubt, explain, packs, propose, readPaper, repeats, commitTo, share, teach, type Filing, type PaperKnown as Known, type Paper } from '../src/index.ts';
import { accountPdf, appPdf, cardPdf, type Account, type Tx } from './make/banks.ts';
import { month, SECRETS } from './make/month.ts';

const TODAY = '2026-12-17', IN = packs.IN;
/** `tag`: two phones have two names and two clocks. With one name, what the second sends is taken for what is here already, and nothing is compared at all. */
const fresh = (tag = 'phone', clock = 1) => { let t = clock; const s = new Store(tag, () => t++); s.commit('meera', [T('meera', 'person', 'Meera'), T('asha', 'person', 'Asha')]); return s; };
const know = (s: Store, more: Partial<Known> = {}): Known => ({ s, me: 'meera', pack: IN, today: TODAY, ...more });
const read = async (b: Uint8Array): Promise<Paper> => { const p = await readPaper(b, { thread: 'here', pack: IN, today: '2027-01-20' }); assert.ok(p.ok, JSON.stringify(p)); return p; };
/** Write it, and hold every record to the core's own rules. */
const write = (s: Store, f: Filing) => { assert.deepEqual(f.needs, []); const c = s.commit('meera', f.records); for (const r of f.records) assert.deepEqual(wrong(r, s.get), [], JSON.stringify(r)); return c; };
const pays = (s: Store) => [...s.haps()].filter((h) => h.act === 'do' && h.state === 'done');
const one = (s: Store, text: string) => { const hs = pays(s).filter((h) => h.text === text); assert.equal(hs.length, 1, `${text}: ${hs.length}`); return hs[0]; };
const to = (h: Happening) => h.effects.filter((e) => e.kind === 'moves').map((e) => [e.thing, e.n]);
const acct = (txs: Tx[], more: Partial<Account> = {}): Account => ({ opening: 10_000_000, ends: '1234', from: '2026-12-01', to: '2026-12-17', txs, ...more });

test("Meera's month, on an empty phone: two papers give the same money as every screen draws", async () => {
  const s = fresh(), m = month();
  const a = propose(await read(accountPdf(m.account, 'lined')), know(s)); write(s, a); const c = propose(await read(cardPdf(m.card)), know(s)); write(s, c);
  const D = meera(), want = spending(D, '2026-12-01', '2026-12-17'), got = spending(s, '2026-12-01', '2026-12-17'), named = (x: typeof got) => Object.fromEntries(x.by.map((b) => [b.t.name, b.v]));
  assert.equal(got.total, rs(31_600)); assert.deepEqual(named(got), named(want)); assert.deepEqual([...a.unsorted, ...c.unsorted].map((u) => u.payee), ['Palolem Beach Huts', 'Goa Fund'], 'a new phone knows neither the stay nor the fund yet');
  const have = haveOwe(s, TODAY); assert.equal(have.have.find((x) => x.t.name === 'Bank account')!.v, rs(48_200)); assert.equal(have.owe.find((x) => x.t.name === 'Bank card')!.v, -rs(12_300));
  const next = [...s.haps()].filter((h) => h.state === 'planned'); assert.equal(next.length, 1, 'only the card bill is ahead'); assert.equal(next[0].when.day, '2027-01-05'); assert.deepEqual(to(next[0]).map(([, n]) => n), [-rs(12_300), rs(12_300)]);
});
test("Meera's month, on her own phone: the papers agree with what is there and add nothing", async () => {
  const s = meera(), m = month(true), before = { spent: spending(s, '2026-12-01', '2026-12-17').total, n: pays(s).length };
  for (const [b, n] of [[accountPdf(m.account), m.account.txs.length], [cardPdf(m.card), m.card.txs.length]] as const) { const f = propose(await read(b), know(s)); assert.deepEqual([f.counts.lines, f.counts.agreed, f.counts.added, f.counts.corrected], [n, n, 0, 0]); write(s, f); }
  assert.equal(spending(s, '2026-12-01', '2026-12-17').total, before.spent); assert.equal(pays(s).length, before.n); assert.equal(balance(s, s.thing('account'), TODAY), rs(48_200)); assert.equal(balance(s, s.thing('card'), TODAY), -rs(12_300));
  assert.equal([...s.haps()].filter((h) => h.state === 'planned' && h.when.day === '2027-01-05').length, 1, 'the card bill was already planned');
});
test('one paper is one change, and one undo takes all of it back', async () => {
  const s = fresh(), before = s.face(), paper = await read(accountPdf(month().account)), c = write(s, propose(paper, know(s))); assert.notEqual(s.face(), before); s.undo(c.at, 'meera'); assert.equal(s.face(), before);
  write(s, propose(paper, know(s))); assert.equal(balance(s, [...s.things()].find((t) => t.name === 'Bank account')!, TODAY), rs(48_200), 'and it can be filed again after an undo');
});
test('the same file twice, two that overlap, and two phones: nothing is written twice', async () => {
  const m = month().account, paper = await read(accountPdf(m)), a = fresh('aaaa'), b = fresh('bbbb', 5000); write(a, propose(paper, know(a))); assert.equal(propose(paper, know(a)).already, true); assert.deepEqual(propose(paper, know(a)).records, []);
  write(b, propose(paper, know(b))); const met = [...b.log.values()].map((c) => a.receive(c).size); assert.ok(met.every((n) => n > 0), 'each change of the other phone was really taken in'); for (const c of a.log.values()) b.receive(c);
  for (const s of [a, b]) assert.equal(pays(s).length, m.txs.length, 'two phones, one entry each'); assert.deepEqual(balance(a, a.thing(pays(a)[0].effects.map((e) => e.thing).find((x) => a.find(x)?.line?.kind === 'account')!), TODAY), balance(b, b.thing(pays(b)[0].effects.map((e) => e.thing).find((x) => b.find(x)?.line?.kind === 'account')!), TODAY));
  const later = { ...m, from: '2026-12-05', opening: m.opening + m.txs.filter((t) => t.day < '2026-12-05').reduce((n, t) => n + t.n, 0), txs: m.txs.filter((t) => t.day >= '2026-12-05') };
  const f = propose(await read(accountPdf(later, 'reversed')), know(a)); assert.equal(f.counts.added, 0); assert.equal(f.counts.agreed, later.txs.length); write(a, f); assert.equal(pays(a).length, m.txs.length);
});
test('two equal teas stay two, on one paper and on the next', async () => {
  const s = fresh(), tea = { day: '2026-12-16', n: -2_000, words: 'UPI-TEA STALL-tea@okbank' }, a = acct([tea, tea]); write(s, propose(await read(accountPdf(a)), know(s))); assert.equal(pays(s).length, 2);
  const f = propose(await read(accountPdf(a, 'marked')), know(s)); assert.deepEqual([f.counts.added, f.counts.agreed], [0, 2]); write(s, f); assert.equal(pays(s).length, 2);
});
test('said, then printed: the bank says how much, she says what for', async () => {
  const s = meera(); s.commit('meera', [H({ day: '2026-12-16' }, { id: 'dinner1', state: 'done', text: 'Dinner with Asha', from: [{ id: 'said9', as: 'said', n: rs(600) }], effects: pay('account', 'outings', 600, { thing: 'goa', kind: 'serves', n: rs(600), unit: 'INR' }) }), H({ day: '2026-12-16' }, { id: 'cash1', state: 'done', text: 'Paid the gardener in cash', from: [{ id: 'said10', as: 'said', n: rs(500) }], effects: pay('account', 'bills', 500) })]);
  const f = propose(await read(accountPdf(acct([{ day: '2026-12-16', n: -61_240, words: 'POS SAMPLE BISTRO' }, { day: '2026-12-16', n: -50_000, words: 'UPI-SHARMA AND SONS-sharma@okbank' }]))), know(s)); write(s, f);
  const h = s.get('dinner1') as Happening; assert.deepEqual(to(h), [['account', -61_240], ['outings', 61_240]]); assert.equal(h.effects.find((e) => e.kind === 'serves')!.n, 61_240); assert.equal(h.text, 'Dinner with Asha'); assert.deepEqual(h.from!.map((x) => [x.as, x.n]), [['said', 60_000], ['statement', 61_240]]);
  assert.deepEqual(f.corrected, [{ id: 'dinner1', was: 60_000, now: 61_240, unit: 'INR' }]); assert.equal(f.counts.added, 1, 'cash she mentioned is not the transfer'); assert.equal((s.get('cash1') as Happening).from!.length, 1);
});
test('printed, then said: the same dinner, from the other side', async () => {
  const s = meera(); write(s, propose(await read(accountPdf(acct([{ day: '2026-12-16', n: -61_240, words: 'POS SAMPLE BISTRO' }]))), know(s)));
  const said = H({ day: '2026-12-16' }, { id: 'new', state: 'done', text: 'Dinner', from: [{ id: 'said9', as: 'said' }], effects: pay('account', 'outings', 600) }), r = explain(said, know(s)); assert.deepEqual(r.figure, { said: 60_000, bank: 61_240, unit: 'INR' }); s.commit('meera', r.records);
  assert.equal(s.get('new'), undefined); assert.deepEqual(to(one(s, 'Sample Bistro')), [['account', -61_240], ['outings', 61_240]]);
  assert.deepEqual(explain({ ...said, id: 'other', effects: pay('account', 'outings', 900) }, know(s)).records.map((x) => x.id), ['other'], 'another sum is another payment');
});
test('two that could fit are kept apart', async () => {
  const s = meera(); s.commit('meera', [H({ day: '2026-12-16' }, { id: 'x', state: 'done', text: 'something', from: [{ id: 'said9', as: 'said', n: rs(500) }], effects: pay('account', 'outings', 500) })]);
  const f = propose(await read(accountPdf(acct([{ day: '2026-12-16', n: -48_000, words: 'POS CHEMIST' }, { day: '2026-12-16', n: -51_000, words: 'POS HARDWARE' }]))), know(s)); assert.equal(f.counts.added, 2); assert.equal((f.records.find((r) => r.id === 'x')), undefined);
});
test('one line and two things she said that could be it: neither is touched', async () => {
  const s = meera(); s.commit('meera', ['x', 'y'].map((id, i) => H({ day: '2026-12-16' }, { id, state: 'done', text: `something ${id}`, from: [{ id: `said${i}x`, as: 'said', n: rs(500) }], effects: pay('account', 'outings', 500) })));
  const f = propose(await read(accountPdf(acct([{ day: '2026-12-16', n: -48_000, words: 'POS CHEMIST' }]))), know(s)); assert.deepEqual([f.counts.added, f.counts.corrected, f.records.some((r) => r.id === 'x' || r.id === 'y')], [1, 0, false]);
});
test('an entry she had forgotten does not come back with the next paper', async () => {
  const s = fresh(), a = acct([{ day: '2026-12-16', n: -48_000, words: 'POS CHEMIST' }, { day: '2026-12-17', n: -5_000, words: 'POS SWIGGY' }]); write(s, propose(await read(accountPdf(a)), know(s))); const id = one(s, 'Chemist').id; s.forget([id], 'meera');
  const f = propose(await read(accountPdf(a, 'marked')), know(s)); assert.deepEqual([f.counts.added, f.unsorted], [0, []]); write(s, f); assert.ok(!f.records.some((r) => r.id === id)); assert.deepEqual(pays(s).map((h) => h.text), ['Swiggy']);
});
test('an account she had forgotten, and hands over again, is a new account', async () => {
  const s = fresh(), a = acct([{ day: '2026-12-16', n: -48_000, words: 'POS CHEMIST' }, { day: '2026-12-17', n: -5_000, words: 'POS SWIGGY' }]); write(s, propose(await read(accountPdf(a)), know(s))); s.forget([...s.recs.keys()].filter((id) => id !== 'meera'), 'meera');
  const f = propose(await read(accountPdf(a, 'marked')), know(s)); s.commit('meera', f.records); const [acc] = [...s.things()].filter((t) => t.line?.kind === 'account'); assert.equal(balance(s, acc, TODAY), a.opening - 53_000); assert.deepEqual(pays(s).length, 2);
});
test('moving money is not spending: card bill, own account, cash, savings, an instalment, and what comes back', async () => {
  const s = fresh(); s.commit('meera', [T('other', 'line', 'Old account', { ends: ['5678'], line: { unit: 'INR', shape: 'level', kind: 'account' } }), T('carloan', 'line', 'Car loan', { line: { unit: 'INR', shape: 'level', kind: 'loan', start: -rs(210_000) } })]);
  const a = acct([{ day: '2026-12-02', n: -864_000, words: 'CREDIT CARD BILL PAYMENT XX4321' }, { day: '2026-12-03', n: -1_000_000, words: 'IMPS-600000000300-MEERA SAMPLE-SMPL-XXXXXXXX5678-SELF' }, { day: '2026-12-04', n: -200_000, words: 'ATW-432100XXXXXX4321-SAMPLE BRANCH' }, { day: '2026-12-05', n: -500_000, words: 'ACH D- SAMPLE MUTUAL FUND-9000000201' }, { day: '2026-12-05', n: -900_000, words: 'ACH D- SAMPLE CAR LOAN EMI-9000000301' },
    { day: '2026-12-06', n: -349_900, words: 'POS ZARA BENGALURU' }, { day: '2026-12-09', n: 349_900, words: 'UPI-REFUND-ZARA-600000000301' }, { day: '2026-12-10', n: 8_500_000, words: 'NEFT CR-SMPL0000001-SAMPLE EMPLOYER SALARY-N1200000001' }, { day: '2026-12-11', n: -300_000, words: 'IMPS-600000000302-MEERA SAMPLE-SMPL-XXXXXXXX9999-X' }]);
  write(s, propose(await read(accountPdf(a)), know(s))); const land = (n: number, day: string) => { const h = pays(s).find((x) => x.when.day === day && x.effects.some((e) => Math.abs(e.n ?? 0) === n))!; return h.effects.find((e) => e.kind === 'moves' && s.thing(e.thing).name !== 'Bank account')!.thing; };
  assert.deepEqual([land(864_000, '2026-12-02'), land(1_000_000, '2026-12-03'), land(200_000, '2026-12-04'), land(500_000, '2026-12-05'), land(900_000, '2026-12-05'), land(349_900, '2026-12-06'), land(349_900, '2026-12-09'), land(8_500_000, '2026-12-10')], ['card-payments', 'other', 'cash', 'put-away', 'paid:carloan', 'shopping', 'shopping', 'salary']);
  assert.equal(land(300_000, '2026-12-11'), 'unsorted', 'her own name at the other end is not proof'); assert.equal(spending(s, '2026-12-01', '2026-12-17').total, 300_000); assert.equal(balance(s, s.thing('carloan'), TODAY), -rs(210_000), 'the whole instalment is not taken off the loan');
  assert.deepEqual(haveOwe(s, TODAY).have.map((x) => x.t.name).sort(), ['Bank account'], 'what is left in cash or in an account with no paper is unknown, so it is not listed');
  // The card's own paper brings the other end of the first one.
  const c = { previous: 864_000, ends: '4321', from: '2026-11-18', to: '2026-12-17', by: '2027-01-05', txs: [{ day: '2026-12-03', n: 864_000, words: 'PAYMENT RECEIVED, THANK YOU' }, { day: '2026-12-06', n: -10_000, words: 'SWIGGY' }] }, f = propose(await read(cardPdf(c)), know(s)); assert.equal(f.counts.added, 1); write(s, f);
  const card = [...s.things()].find((t) => t.name === 'Bank card')!; assert.deepEqual(to(one(s, 'Credit Card Bill Payment Xx4321')).map(([t]) => t), [[...s.things()].find((t) => t.name === 'Bank account')!.id, card.id]); assert.equal(balance(s, card, TODAY), -10_000);
});
test('a purchase turned into instalments counts once', async () => {
  const c = { previous: 0, ends: '4321', from: '2026-11-18', to: '2026-12-17', by: '2027-01-05', txs: [{ day: '2026-12-01', n: -6_000_000, words: 'SAMPLE ELECTRONICS' }, { day: '2026-12-02', n: 6_000_000, words: 'EMI CONVERSION SAMPLE ELECTRONICS' }, { day: '2026-12-15', n: -1_000_000, words: 'EMI PRINCIPAL 1/6 SAMPLE ELECTRONICS' }, { day: '2026-12-15', n: -60_000, words: 'EMI INTEREST 1/6' }, { day: '2026-12-15', n: -10_800, words: 'IGST ON INTEREST' }] };
  const s = fresh(); write(s, propose(await read(cardPdf(c)), know(s))); assert.equal(spending(s, '2026-12-01', '2026-12-17').total, 6_070_800); assert.equal(balance(s, s.thing('instalments'), TODAY), -5_000_000); assert.equal(balance(s, [...s.things()].find((t) => t.name === 'Bank card')!, TODAY), -1_070_800);
});
test('what was planned and has happened is ticked, not written again', async () => {
  const s = meera(), f = propose(await read(accountPdf(acct([{ day: '2026-12-15', n: -500_000, words: 'ACH D- SAMPLE MUTUAL FUND-9000000201' }, { day: '2026-12-31', n: 8_500_000, words: 'SALARY DECEMBER' }, { day: '2027-01-02', n: -2_310_000, words: 'NEFT DR-SMPL0000001-RENT TO LANDLORD-N1200000002' }], { to: '2027-01-02' }))), know(s, { today: '2027-01-02' })); write(s, f);
  assert.deepEqual([f.counts.agreed, f.counts.paid, f.counts.added], [1, 2, 0]); const rent = s.get('rentday@2027-01-01') as Happening; assert.equal(rent.state, 'done'); assert.deepEqual(to(rent), [['account', -2_310_000], ['rent', 2_310_000]], 'rent went up a little, and the paper wins');
});
test('a card used abroad, and a card bill paid before its day', async () => {
  const s = meera(); write(s, propose(await read(accountPdf(acct([{ day: '2026-12-17', n: -1_230_000, words: 'CREDIT CARD BILL PAYMENT XX4321' }]))), know(s))); const h = s.get('cardbill') as Happening; assert.deepEqual([h.state, h.when.day], ['done', '2026-12-17']); assert.equal(balance(s, s.thing('card'), TODAY), 0);
});

test('which account: asked only when it matters', async () => {
  const m = month(true), arjun = { ...m.account, holder: 'ARJUN SAMPLE' }, s = fresh(), p = await read(accountPdf(arjun)), f = propose(p, know(s)); assert.equal(f.needs[0].about, 'whose'); assert.deepEqual(f.records, []);
  assert.equal(propose(p, { ...know(s), names: ['Meera Sample'] }).needs[0]?.about, 'whose', 'the same family name is somebody else');
  assert.deepEqual(propose(p, know(s), { [f.needs[0].key]: 'not mine' }).records, [], 'nothing of his is kept'); assert.ok(propose(p, know(s), { [f.needs[0].key]: 'mine' }).records.length > 5);
  const d = meera(); d.commit('meera', [{ ...(d.thing('account') as Thing), ends: undefined } as Rec]); const g = propose(await read(accountPdf(m.account)), know(d)); assert.deepEqual(g.needs, [], 'three lines that agree say which account it is'); write(d, g); assert.deepEqual(d.thing('account').ends, ['1234']);
  const e = meera(); e.commit('meera', [{ ...(e.thing('account') as Thing), ends: undefined } as Rec]); const q = propose(await read(accountPdf(acct([{ day: '2026-12-03', n: -100, words: 'X' }]))), know(e)); assert.deepEqual([q.needs[0].about, q.needs[0].options.map((o) => o.key)], ['which', ['account', 'new', 'not mine']]);
});
test('a payment app explains what the bank printed, by reference, and adds nothing it cannot prove', async () => {
  const s = fresh(); write(s, propose(await read(accountPdf(acct([{ day: '2026-12-16', n: -12_000, words: 'UPI/600000000111/PAYMENT', ref: '600000000111' }]))), know(s)));
  const app = { from: '2026-12-01', to: '2026-12-17', ends: '1234', txs: [{ day: '2026-12-16', n: -12_000, words: '', who: 'Rapido', ref: '600000000111' }, { day: '2026-12-15', n: -9_900, words: '', who: 'Swiggy', ref: '600000000112' }] };
  const loose = propose(await read(appPdf({ ...app, totals: false })), know(s)); assert.deepEqual([loose.counts.agreed, loose.counts.added], [1, 0]); write(s, loose); assert.equal(pays(s).length, 1);
  const f = propose(await read(appPdf(app)), know(s)); assert.deepEqual([f.counts.agreed, f.counts.added], [1, 1]); write(s, f); assert.deepEqual(spending(s, '2026-12-01', '2026-12-17').by.map((x) => [x.t.name, x.v]), [['Travel', 12_000], ['Food', 9_900]]);
});
test('a correction teaches the shop, and a gift teaches nothing', async () => {
  const s = fresh(), line = (day: string, words: string) => ({ day, n: -rs(700), words }); write(s, propose(await read(accountPdf(acct([line('2026-12-01', 'POS CULT FITNESS HSR'), line('2026-12-02', 'POS CORNER SHOP')]))), know(s)));
  s.commit('meera', [T('gym', 'line', 'Health', { parent: 'spending', line: { unit: 'INR', shape: 'sum', kind: 'spend' } }), T('gift', 'line', 'Gift', { parent: 'spending', line: { unit: 'INR', shape: 'sum', kind: 'spend' } })]);
  s.commit('meera', teach(know(s), one(s, 'Cult Fitness Hsr').id, 'gym', { id: 'tap1' })); s.commit('meera', teach(know(s), one(s, 'Corner Shop').id, 'gift', { id: 'tap2' }));
  const f = propose(await read(accountPdf(acct([line('2026-12-10', 'POS CULT FITNESS INDIRANAGAR'), line('2026-12-11', 'POS CORNER SHOP')], { opening: 9_860_000, from: '2026-12-10' }))), know(s)); write(s, f);
  assert.deepEqual(to(one(s, 'Cult Fitness Indiranagar')).map(([t]) => t)[1], 'gym'); assert.deepEqual(f.unsorted.map((u) => u.payee), ['Corner Shop']);
});
test('one question about one entry, and only when it would change a line', () => {
  const s = meera(), zara = pays(s).find((h) => h.text === 'Zara')!; assert.deepEqual(doubt(know(s), false), { id: zara.id, ways: [{ line: 'shopping', name: 'Shopping' }, { line: 'gift', name: 'Gift' }] }); assert.equal(doubt(know(s), true), undefined, 'one a day');
  s.commit('meera', [T('gift', 'line', 'Gift', { parent: 'spending', line: { unit: 'INR', shape: 'sum', kind: 'spend' } })]); s.commit('meera', teach(know(s), zara.id, 'gift', { id: 'tap' })); assert.equal(doubt(know(s), false), undefined); assert.equal(doubt(know(meera(), { today: '2026-12-30' }), false), undefined, 'after a week the guess stands');
});
test('a shared cost: her half is spending, the other half is owed, and it is paid back without becoming income', async () => {
  const s = meera(), z = pays(s).find((h) => h.text === 'BigBasket')!; s.commit('meera', share(know(s), z.id, [{ who: 'asha', n: rs(630) }])); assert.deepEqual(wrong(s.get(z.id)!, s.get), []); assert.equal(spending(s, '2026-12-01', '2026-12-17').total, rs(31_600 - 630)); assert.equal(balance(s, s.thing('owed:asha'), TODAY), rs(630));
  write(s, propose(await read(accountPdf(acct([{ day: '2026-12-17', n: rs(630), words: 'UPI/P2A/600000000400/ASHA SAMPLE/HALF' }]))), know(s))); assert.equal(balance(s, s.thing('owed:asha'), TODAY), 0); assert.equal(share(know(s), z.id, [{ who: 'asha', n: rs(9_999) }]).length, 0, 'nobody can owe more than was spent');
});
test('a pattern is a question and never a mark; a yes makes it a commitment', () => {
  const s = fresh(); s.commit('meera', [T('acc', 'line', 'Account', { line: { unit: 'INR', shape: 'level', kind: 'account' } }), T('bills', 'line', 'Bills', { parent: 'spending', line: { unit: 'INR', shape: 'sum', kind: 'spend' } }), ...['2026-10-05', '2026-11-05', '2026-12-05'].map((day, i) => H({ day }, { id: `a${i}`, via: 'read', state: 'done', text: 'Airtel', effects: pay('acc', 'bills', 799) })), ...['2026-12-01', '2026-12-08', '2026-12-15', '2026-11-02'].map((day, i) => H({ day }, { id: `t${i}`, via: 'read', state: 'done', text: 'Tea Stall', effects: pay('acc', 'bills', 20) })), ...['2026-11-09', '2026-12-09'].map((day, i) => H({ day }, { id: `g${i}`, via: 'read', state: 'done', text: 'Garden Shop', effects: pay('acc', 'bills', 300) }))]);
  const [r, more] = repeats(know(s)); assert.equal(more, undefined); assert.deepEqual([r.payee, r.n, r.every, r.seen.length], ['Airtel', rs(799), 'month', 3]); assert.equal(s.between('2026-12-18', '2027-02-01').filter((h) => h.state === 'planned').length, 0);
  s.commit('meera', commitTo(know(s), r)); assert.deepEqual(s.between('2026-12-18', '2027-02-10').filter((h) => h.state === 'planned').map((h) => h.when.day), ['2027-01-05', '2027-02-05']); assert.deepEqual(repeats(know(s)), []);
  const t = fresh(); t.commit('meera', [T(r.id, 'question', 'Airtel', { state: 'done' })]); assert.ok(t.recs.has(r.id));
});
test('whatever the paper holds, every record balances and the account ends where the paper says', async () => {
  const words = fc.constantFrom('UPI-SWIGGY-a@okbank', 'POS ZARA', 'CREDIT CARD BILL PAYMENT XX4321', 'ATW-SAMPLE', 'UPI-REFUND-ZARA-600000000301', 'NEFT CR-SAMPLE EMPLOYER SALARY', 'SMS CHRG', 'EMI LOAN 12', 'UPI/P2A/600000000400/ASHA SAMPLE/X', 'राम किशन'), n = fc.integer({ min: -900_000, max: 900_000 }).filter((x) => x !== 0), day = fc.integer({ min: 1, max: 17 }).map((d) => `2026-12-${String(d).padStart(2, '0')}`);
  await fc.assert(fc.asyncProperty(fc.array(fc.record({ day, n, words }), { minLength: 1, maxLength: 12 }), fc.constantFrom('lined', 'reversed', 'marked', 'middle', 'cut', 'daily', 'typewriter') as fc.Arbitrary<'lined'>, async (txs, shape) => {
    const a = acct(txs.sort((x, y) => x.day.localeCompare(y.day)), { opening: 100_000_000 }), s = meera(), f = propose(await read(accountPdf(a, shape)), know(s)); write(s, f);
    assert.equal(balance(s, s.thing('account'), TODAY), a.opening + txs.reduce((t, x) => t + x.n, 0)); assert.equal(f.counts.lines, txs.length); assert.equal(f.counts.added + f.counts.agreed + f.counts.corrected + f.counts.paid, txs.length);
  }), { numRuns: 60 });
});
export { SECRETS };
