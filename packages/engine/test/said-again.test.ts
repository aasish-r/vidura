// A payment that comes again and is said again (#96, proposal 045). Counted twice, a salary makes a purchase fit that does not. Held against the records of two months, and not against the line alone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { hearing, type Said } from './read-as.ts';

// 22 December 2026 is a Tuesday.
const every = (what: string, sum: string, day?: string, m: Partial<Said> = {}): Said => ({ do: 'spend', what, sum, every: 'month', ...(day ? { day } : {}), ...m }), rent = (sum: string, day: string | undefined = '2027-01-05', m: Partial<Said> = {}) => every('Rent', sum, day, m), RENT = 'Rent 20,000 every month on the 5th', FIRST: [string, Said] = [RENT, rent('20000')];
const salary: Said = { do: 'receive', what: 'Salary', sum: '90000', day: '2027-01-01', every: 'month' }, SALARY = 'Salary 90,000 on the 1st of every month', YEAR = { every: 'year' } as const, INS = 'Insurance 12,000 every year on 15 February', insurance = (sum: string, day?: string, m: Partial<Said> = YEAR) => every('Insurance', sum, day, m);
function life() {
  const t = { now: Date.parse('2026-12-22T10:00:00+05:30') }, m = hearing(), e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: m.relay }); let on = false;
  const turn = (id: string) => e.once('turn', { id }), say = async (words: string, ...acts: Said[]) => { if (!on) { on = true; await e.run({ do: 'connect', source: 'model', on: true }); } return turn((await m.say(e, words, ...acts)).id); };
  const tap = async (id: string, label: string) => { const v = await turn(id), o = v.question?.options.find((x) => x.label === label); assert.ok(o, `${label} of ${v.question?.options.map((x) => x.label)}: ${v.line}`); await e.run({ do: 'choose', turn: id, key: o.key }); return turn(id); };
  /** What is still to be paid or to come in, day by day. */
  const due = (from = '2026-12-22', to = '2027-02-28') => e.store.between(from, to).filter((h) => h.act === 'do' && h.state === 'planned' && h.effects.some((x) => x.kind === 'moves')).map((h) => `${h.when.day} ${e.store.find(h.thing)?.name} ${Math.max(...h.effects.map((x) => x.n ?? 0)) / 100}`).sort();
  return { e, say, tap, due, turn, to: (x: string) => { t.now = Date.parse(`${x}:00+05:30`); }, only: (name: string, from = '2026-12-22', to = '2028-02-28') => due(from, to).filter((x) => x.includes(name)) };
}
const ON5 = (n: number) => [`2027-01-05 Rent ${n}`, `2027-02-05 Rent ${n}`], OLD = 'Instead of ₹20,000';

test('the same again writes nothing, and says what is on record', async () => {
  for (const [words, by] of [[RENT, rent('20000')], ['Rent is 20,000 every month', every('Rent', '20000')], ['Pay rent 20000 every month on the 5th', { do: 'task', what: 'Pay rent', sum: '20000', day: '2027-01-05', every: 'month' }]] as [string, Said][]) {
    const l = life(); await l.say(...FIRST); const t = await l.say(words, by); assert.equal(t.line, 'Rent is on record already: ₹20,000, every month, from Tue 5 Jan.', words); assert.equal(t.question, undefined); assert.equal(t.change ?? '', ''); assert.deepEqual(l.due(), ON5(20_000), words);
  }
  const task = life(); for (let i = 0; i < 2; i++) await task.say('Pay rent 20000 every month on the 5th', { do: 'task', what: 'Pay rent', sum: '20000', day: '2027-01-05', every: 'month' }); assert.deepEqual(task.due(), ['2027-01-05 Pay rent 20000', '2027-02-05 Pay rent 20000']);
  // What stands beside it in the sentence is filed all the same.
  const more = life(); await more.say(...FIRST); const m = await more.say(`${RENT}, and lunch 400`, rent('20000'), { do: 'spend', what: 'Lunch', sum: '400' }); assert.match(m.line!, /lunch.*Rent is on record already/i); assert.deepEqual(more.due(), ON5(20_000)); assert.ok([...more.e.store.haps()].some((h) => h.state === 'done' && h.effects.some((x) => x.n === 40_000)));
});
test('a salary that is said twice makes no sofa fit', async () => {
  const ask = async (twice: boolean) => { const l = life(); await l.say('my account has 10,000', { do: 'log', what: 'My account', sum: '10000', kind: 'balance' }); await l.say(SALARY, salary); if (twice) await l.say(SALARY, salary); const t = await l.say('Shall I buy a sofa for 1,50,000 on 3 January?', { do: 'choice', what: 'Buy a sofa', sum: '150000', day: '2027-01-03', kind: 'buy' }); return { due: l.due(), line: t.line, cards: t.cards }; };
  const once = await ask(false); assert.deepEqual(once.due, ['2027-01-01 Salary 90000', '2027-02-01 Salary 90000']); assert.match(JSON.stringify(once), /short/); assert.deepEqual(await ask(true), once);
});
test('another sum is asked, and each button does what it says', async () => {
  for (const [label, then] of [[OLD, ON5(22_000)], ['As well', [...ON5(20_000), ...ON5(22_000)].sort()], ['Leave it', ON5(20_000)]] as [string, string[]][]) {
    const l = life(); await l.say(...FIRST); const t = await l.say('Rent is now 22,000 every month on the 5th', rent('22000'));
    assert.equal(t.question?.text, 'Rent is on record already: ₹20,000, every month, from Tue 5 Jan. Shall it be ₹22,000, every month, from Tue 5 Jan instead, or as well?', t.line); assert.deepEqual(t.question.options.map((o) => o.label), [OLD, 'As well', 'Leave it']); assert.deepEqual(l.due(), ON5(20_000), 'before the answer');
    const d = await l.tap(t.id, label); assert.deepEqual(l.due(), then, label); if (label !== 'Leave it') { await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(l.due(), ON5(20_000), `${label}, taken back`); }
  }
  // One name that goes out and comes in, another currency, another person: nothing to ask.
  const l = life(); await l.say(...FIRST); for (const by of [{ ...rent('9000'), do: 'receive' }, rent('300', undefined, { currency: 'EUR' })] as Said[]) { const t = await l.say(`Rent ${by.sum} every month on the 5th`, by); assert.equal(t.question, undefined, t.question?.text); }
  const two = life(), paid = (who: string, sum: string): Said => ({ do: 'spend', who, sum, day: '2027-01-03', every: 'month' }); await two.say('Paid Kiran 2000 every month on the 3rd', paid('Kiran', '2000')); assert.equal((await two.say('Paid Asha 2500 every month on the 3rd', paid('Asha', '2500'))).question, undefined); assert.match((await two.say('Paid Kiran 2500 every month on the 3rd', paid('@', '2500'))).question!.text, /₹2,000.*₹2,500/);
});
test('a day that nobody said stays as it is, also for a yearly bill, one of three months and the last of the month', async () => {
  const l = life(); await l.say(...FIRST); const t = await l.say('Rent is 22,000 every month now', every('Rent', '22000')); await l.tap(t.id, OLD); assert.deepEqual(l.due(), ON5(22_000));
  const milk = life(); await milk.say('Milk 300 every week on Monday', every('Milk', '300', '2026-12-28', { every: 'week' })); const m = await milk.say('Milk is 350 every week', every('Milk', '350', undefined, { every: 'week' })); await milk.tap(m.id, 'Instead of ₹300'); assert.deepEqual(milk.due('2026-12-22', '2027-01-08'), ['2026-12-28 Milk 350', '2027-01-04 Milk 350']);
  const other = life(); await other.say(...FIRST); const o = await other.say('Rent is 20,000 every month on the 10th', rent('20000', '2027-01-10')); await other.tap(o.id, OLD); assert.deepEqual(other.due(), ['2027-01-10 Rent 20000', '2027-02-10 Rent 20000']);
  const y = life(); await y.say(INS, insurance('12000', '2027-02-15')); assert.deepEqual(y.only('Insurance'), ['2027-02-15 Insurance 12000', '2028-02-15 Insurance 12000']); const z = await y.say('Insurance is 14,000 every year', insurance('14000')); await y.tap(z.id, 'Instead of ₹12,000'); assert.deepEqual(y.only('Insurance'), ['2027-02-15 Insurance 14000', '2028-02-15 Insurance 14000']);
  const fees = life(); await fees.say('Fees 9,000 every 3 months from 10 January', every('Fees', '9000', '2027-01-10', { each: 3 })); const f = await fees.say('Fees 9,000 every 3 months', every('Fees', '9000', undefined, { each: 3 })); assert.equal(f.question, undefined, f.question?.text); assert.match(f.line!, /on record already/); assert.deepEqual(fees.only('Fees', '2026-12-22', '2027-07-30'), ['2027-01-10 Fees 9000', '2027-04-10 Fees 9000', '2027-07-10 Fees 9000']);
  const last = life(); await last.say('Rent 20,000 on the last day of every month', rent('20000', '2026-12-31', { on: [31] })); last.to('2027-02-03T10:00'); const same = await last.say('Rent 20,000 on the last day of every month', rent('20000', '2027-02-28', { on: [31] })); assert.equal(same.question, undefined, same.question?.text);
  const up = await last.say('Rent 22,000 on the last day of every month', rent('22000', '2027-02-28', { on: [31] })); await last.tap(up.id, OLD); assert.deepEqual(last.only('Rent', '2027-02-01', '2027-04-30'), ['2027-02-28 Rent 22000', '2027-03-31 Rent 22000', '2027-04-30 Rent 22000']);
});
test('a rise counts from its own day, and what was due before it stays as it was, however old it is', async () => {
  const l = life(); await l.say(...FIRST); const t = await l.say('Rent is 22,000 every month from 5 March', rent('22000', '2027-03-05')); await l.tap(t.id, OLD); assert.deepEqual(l.due('2026-12-22', '2027-04-30'), [...ON5(20_000), '2027-03-05 Rent 22000', '2027-04-05 Rent 22000']);
  // The next one that is said names both sums, and what is due before it stays as it is.
  const s = await l.say('Rent is 22,000 every month on the 5th', rent('22000')); assert.match(s.question?.text ?? s.line!, /^Rent is on record already: ₹20,000, Tue 5 Jan; ₹22,000, every month, from Fri 5 Mar\. Shall it be ₹22,000, every month, from Tue 5 Jan instead/); await l.tap(s.id, 'Instead of ₹22,000'); assert.deepEqual(l.due(), ON5(22_000));
  // None of them was ever marked. They were 20,000, and they are still open.
  const old = life(); await old.say(...FIRST); old.to('2027-06-20T10:00'); const o = await old.say('Rent is 22,000 every month now', every('Rent', '22000')); await old.tap(o.id, OLD); assert.deepEqual(old.due('2027-01-01', '2027-07-31'), [...[1, 2, 3, 4, 5, 6].map((m) => `2027-0${m}-05 Rent 20000`), '2027-07-05 Rent 22000']);
  // Tapped late, it begins when the button said.
  const late = life(); await late.say(...FIRST); const x = await late.say('Rent is 22,000 every month from March', rent('22000', '2027-03-05')); late.to('2027-04-20T10:00'); await late.tap(x.id, OLD); assert.deepEqual(late.due('2027-01-01', '2027-05-31'), [...ON5(20_000), ...[3, 4, 5].map((m) => `2027-0${m}-05 Rent 22000`)]);
  const year = life(); await year.say(INS, insurance('12000', '2027-02-15')); const y = await year.say('Insurance 14,000 every year from 20 January 2028', insurance('14000', '2028-01-20')); assert.match(y.question!.text, /Until then it stays as it is\.$/); await year.tap(y.id, 'Instead of ₹12,000'); assert.deepEqual(year.only('Insurance'), ['2027-02-15 Insurance 12000', '2028-01-20 Insurance 14000']);
  const month = life(); await month.say(INS, insurance('12000', '2027-02-15')); const m = await month.say('Insurance 1,200 every month from 15 March', insurance('1200', '2027-03-15', {})); await month.tap(m.id, 'Instead of ₹12,000'); assert.deepEqual(month.only('Insurance', '2026-12-22', '2027-04-30'), ['2027-02-15 Insurance 12000', '2027-03-15 Insurance 1200', '2027-04-15 Insurance 1200']);
});
test('two of one name are told apart, and one of them can be put right or stopped', async () => {
  const l = life(); await l.say(...FIRST); const w = await l.say('Rent 22,000 every month on the 5th', rent('22000')); await l.tap(w.id, 'As well');
  const t = await l.say('Rent 25,000 every month on the 5th', rent('25000')); assert.deepEqual(t.question?.options.map((o) => o.label), [OLD, 'Instead of ₹22,000', 'As well', 'Leave it']); await l.tap(t.id, 'Instead of ₹22,000'); assert.deepEqual(l.due(), [...ON5(20_000), ...ON5(25_000)].sort());
});
test('a month that is paid is not due again, and one that is open or late is due once', async () => {
  const TEN: [string, Said] = ['Rent is 22,000 every month on the 10th', rent('22000', '2027-01-10')], paid: [string, Said] = ['Paid rent 20,000', { do: 'spend', what: 'Rent', sum: '20000' }];
  const l = life(); await l.say(...FIRST); l.to('2027-01-05T10:00'); await l.say(...paid); l.to('2027-01-06T10:00'); const t = await l.say(...TEN); assert.match(t.question!.text, /from Wed 10 Feb instead/); const done = await l.tap(t.id, OLD); assert.match(done.line!, /10 Feb/); assert.deepEqual(l.due('2027-01-01', '2027-03-31'), ['2027-02-10 Rent 22000', '2027-03-10 Rent 22000']);
  // Paid between the question and the button.
  const mid = life(); await mid.say(...FIRST); mid.to('2027-01-04T10:00'); const m = await mid.say(...TEN); await mid.say(...paid); const then = await mid.tap(m.id, OLD); assert.match(then.line!, /10 Feb/); assert.deepEqual(mid.due('2027-01-01', '2027-02-28'), ['2027-02-10 Rent 22000']);
  const late = life(); await late.say(...FIRST); late.to('2027-01-08T10:00'); const x = await late.say(...TEN); await late.tap(x.id, OLD); assert.deepEqual(late.due('2027-01-01', '2027-02-28'), ['2027-01-10 Rent 22000', '2027-02-10 Rent 22000']);
  const year = life(); await year.say(INS, insurance('12000', '2027-02-15')); const y = await year.say('Insurance 12,000 every year on 20 June', insurance('12000', '2027-06-20')); await year.tap(y.id, 'Instead of ₹12,000'); assert.deepEqual(year.only('Insurance'), ['2027-06-20 Insurance 12000']);
  // A day that was said is kept, also a week after one that is paid.
  const maid = (sum: string, day: string) => every('Maid', sum, day, { every: 'week', each: 2 }), w = life(); await w.say('Maid 500 every 2 weeks from 28 December', maid('500', '2026-12-28')); w.to('2026-12-28T10:00'); await w.say('Paid maid 500', { do: 'spend', what: 'Maid', sum: '500' }); const v = await w.say('Maid 600 every 2 weeks from 4 January', maid('600', '2027-01-04')); await w.tap(v.id, 'Instead of ₹500'); assert.deepEqual(w.only('Maid', '2026-12-22', '2027-01-31'), ['2027-01-04 Maid 600', '2027-01-18 Maid 600']);
});
test('a button names what was on record by then, and where that has changed it is asked again', async () => {
  const l = life(); await l.say(...FIRST); const a = await l.say('Rent is 22,000 every month on the 5th', rent('22000')), b = await l.say('Rent is 25,000 every month on the 5th', rent('25000')); await l.tap(b.id, OLD);
  const again = await l.tap(a.id, OLD); assert.match(again.question?.text ?? again.line!, /^Rent is on record already: ₹25,000/); assert.deepEqual(l.due(), ON5(25_000)); await l.tap(a.id, 'Instead of ₹25,000'); assert.deepEqual(l.due(), ON5(22_000));
  // Called by another name since, it is still the same bill.
  const flat = life(); await flat.say(...FIRST); const f = await flat.say('Rent is 22,000 every month on the 5th', rent('22000')); await flat.e.run({ do: 'edit', id: flat.e.store.things('rhythm').find((x) => x.name === 'Rent')!.id, set: { name: 'Flat' } }); await flat.tap(f.id, OLD); assert.deepEqual(flat.due(), ['2027-01-05 Flat 22000', '2027-02-05 Flat 22000']);
});
test('an end that is on record is kept and said, and so is whom it goes to', async () => {
  const emi = life(); await emi.say('EMI 9,000 every month on the 10th until 10 March', every('EMI', '9000', '2027-01-10', { until: '2027-03-10' })); const e = await emi.say('EMI 9,500 every month on the 10th', every('EMI', '9500', '2027-01-10')); assert.match(e.question!.text, /₹9,500, every month, from Sun 10 Jan, until .*10 Mar/); await emi.tap(e.id, 'Instead of ₹9,000'); assert.equal(emi.only('EMI').length, 3);
  const who = life(); await who.say(...FIRST); const w = await who.say('Rent 20,000 to Asha every month on the 5th', rent('20000', undefined, { who: 'Asha' })); assert.match(w.question!.text, /Shall it be ₹20,000, Asha, every month/); await who.tap(w.id, OLD); assert.deepEqual(who.due(), ON5(20_000));
});
