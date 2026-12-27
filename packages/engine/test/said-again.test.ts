// A payment that comes again and is said again (#96, proposal 045). Counted twice, a salary makes a purchase fit that does not. Held against the records of two months, and not against the line alone.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, again } from '@vidura/assistant';
import { Engine as Phone } from '../../assistant/test/phone.ts';
import { createEngine } from '../src/host.ts';

// 22 December 2026 is a Tuesday.
const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const rent = (amount: string, day = '2027-01-05', m: Partial<Act> = {}) => A('spend', { what: 'rent', amount, day, repeat: 'monthly', ...m }), RENT = 'Rent 20,000 every month on the 5th', FIRST: [string, Act] = [RENT, rent('20,000')];
const salary = (amount: string) => A('receive', { what: 'salary', amount, day: '2027-01-01', repeat: 'monthly' }), SALARY = 'Salary 90,000 on the 1st of every month';
function life() {
  let acts: Act[] | undefined; const t = { now: Date.parse('2026-12-22T10:00:00+05:30') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) });
  const read = async (by?: Act[]) => { acts = by; await e.run({ do: 'connect', source: 'model', on: true }); }, turn = (id: string) => e.once('turn', { id });
  const say = async (words: string, ...by: Act[]) => { await read(by.length ? by : undefined); const r = await e.say(words); return turn(r.id); };
  const tap = async (id: string, label: string) => { const v = await turn(id), o = v.question?.options.find((x) => x.label === label); assert.ok(o, `${label} of ${v.question?.options.map((x) => x.label)}: ${v.line}`); await e.run({ do: 'choose', turn: id, key: o.key }); return turn(id); };
  /** What is still to be paid or to come in, day by day. */
  const due = (from = '2026-12-22', to = '2027-02-28') => e.store.between(from, to).filter((h) => h.act === 'do' && h.state === 'planned' && h.effects.some((x) => x.kind === 'moves')).map((h) => `${h.when.day} ${e.store.find(h.thing)?.name} ${Math.max(...h.effects.map((x) => x.n ?? 0)) / 100}`).sort();
  return { e, say, tap, due, read, turn, to: (x: string) => { t.now = Date.parse(`${x}:00+05:30`); } };
}
const ON5 = (n: number) => [`2027-01-05 Rent ${n}`, `2027-02-05 Rent ${n}`];

test('the same again writes nothing, and says what is on record', async () => {
  for (const [words, by] of [[RENT, rent('20,000')], ['The rent is 20,000 every month on the 5th', rent('20000', undefined, { what: 'the rent' })], ['Rent is 20,000 every month', rent('20000', '')]] as [string, Act][]) {
    const l = life(); await l.say(...FIRST); const t = await l.say(words, by); assert.equal(t.line, 'Rent is on record already: ₹20,000, every month, from Tue 5 Jan.', words); assert.equal(t.question, undefined); assert.equal(t.change ?? '', ''); assert.deepEqual(l.due(), ON5(20_000), words);
  }
  const task = life(), pay = A('task', { what: 'pay rent', amount: '20000', day: '2027-01-05', repeat: 'monthly' }); for (let i = 0; i < 2; i++) await task.say('Pay rent 20000 every month on the 5th', pay); assert.deepEqual(task.due(), ['2027-01-05 Pay rent 20000', '2027-02-05 Pay rent 20000']);
  // What stands beside it in the sentence is filed all the same.
  const more = life(); await more.say(...FIRST); const m = await more.say(`${RENT}, and lunch 400`, rent('20,000'), A('spend', { what: 'lunch', amount: '400' })); assert.match(m.line!, /lunch.*Rent is on record already/i); assert.deepEqual(more.due(), ON5(20_000));
});
test('a salary that is said twice makes no sofa fit', async () => {
  const ask = async (twice: boolean) => { const l = life(); await l.say('my account has 10,000', A('log', { what: 'my account', amount: '10,000' })); await l.say(SALARY, salary('90,000')); if (twice) await l.say(SALARY, salary('90,000')); return (await l.say('Shall I buy a sofa for 1,50,000 on 3 January?', A('choice', { what: 'buy a sofa', amount: '1,50,000', day: '2027-01-03' }))).line; };
  const once = await ask(false); assert.match(once!, /runs ₹50,000 short/); assert.equal(await ask(true), once);
});
test('another sum is asked, and each button does what it says', async () => {
  for (const [label, then] of [['Instead of ₹20,000', ON5(22_000)], ['As well', [...ON5(20_000), ...ON5(22_000)].sort()], ['Leave it', ON5(20_000)]] as [string, string[]][]) {
    const l = life(); await l.say(...FIRST); const t = await l.say('Rent is now 22,000 every month on the 5th', rent('22,000'));
    assert.equal(t.question?.text, 'Rent is on record already: ₹20,000, every month, from Tue 5 Jan. Shall it be ₹22,000, every month, from Tue 5 Jan instead, or as well?', t.line); assert.deepEqual(t.question.options.map((o) => o.label), ['Instead of ₹20,000', 'As well', 'Leave it']); assert.deepEqual(l.due(), ON5(20_000), 'before the answer');
    await l.tap(t.id, label); assert.deepEqual(l.due(), then, label); await l.say('undo', A('undo')); if (label !== 'Leave it') assert.deepEqual(l.due(), ON5(20_000), `${label}, taken back`);
  }
  // One name that goes out and comes in, another currency, another person: nothing to ask.
  const l = life(); await l.say(...FIRST); for (const by of [A('receive', { ...rent('9000'), do: 'receive' }), rent('€300')]) { const t = await l.say(`Rent ${by.amount} every month on the 5th`, by); assert.equal(t.question, undefined, t.question?.text); }
  const two = life(), paid = (who: string, amount: string) => A('spend', { who, amount, day: '2027-01-03', repeat: 'monthly' }); await two.say('Paid Kiran 2000 every month on the 3rd', paid('Kiran', '2000')); assert.equal((await two.say('Paid Asha 2500 every month on the 3rd', paid('Asha', '2500'))).question, undefined); assert.match((await two.say('Paid Kiran 2500 every month on the 3rd', paid('Kiran', '2500'))).question!.text, /₹2,000.*₹2,500/);
});
test('it is asked also where it was said in another language', async () => {
  for (const [words, text, label] of [
    ['Kiraya ab har mahine 5 tareekh ko 22,000 hai', /^Rent is on record already: ₹20,000.*Shall it be ₹22,000.*or as well\?$/, 'Instead of ₹20,000'], ['El alquiler es ahora 22000 cada mes el día 5', /^Rent is on record already: ₹20,000.*Shall it be ₹22,000.*or as well\?$/, 'Instead of ₹20,000'], ['O aluguel agora é 22000 todo mês no dia 5', /^Rent is on record already: ₹20,000.*Shall it be ₹22,000.*or as well\?$/, 'Instead of ₹20,000'],
    ['Le loyer est maintenant de 22000 chaque mois, le 5', /^Rent is on record already: ₹20,000.*Shall it be ₹22,000.*or as well\?$/, 'Instead of ₹20,000'], ['Die Miete ist jetzt 22000 jeden Monat am 5.', /^Rent is on record already: ₹20,000.*Shall it be ₹22,000.*or as well\?$/, 'Instead of ₹20,000'], ["L'affitto adesso è 22000 ogni mese il 5", /^Rent is on record already: ₹20,000.*Shall it be ₹22,000.*or as well\?$/, 'Instead of ₹20,000'],
  ] as [string, RegExp, string][]) { const l = life(); await l.say(...FIRST); const t = await l.say(words, rent('22000')); assert.match(t.question?.text ?? t.line!, text); assert.equal(t.question!.options[0].label, label); }
});
test('a day that nobody said stays as it is', async () => {
  const l = life(); await l.say(...FIRST); const t = await l.say('Rent is 22,000 every month now', rent('22,000', '')); await l.tap(t.id, 'Instead of ₹20,000'); assert.deepEqual(l.due(), ON5(22_000));
  const milk = life(); await milk.say('Milk 300 every week on Monday', A('spend', { what: 'milk', amount: '300', day: '2026-12-28', repeat: 'weekly' })); const m = await milk.say('Milk is 350 every week', A('spend', { what: 'milk', amount: '350', repeat: 'weekly' })); await milk.tap(m.id, 'Instead of ₹300'); assert.deepEqual(milk.due('2026-12-22', '2027-01-08'), ['2026-12-28 Milk 350', '2027-01-04 Milk 350']);
  const other = life(); await other.say(...FIRST); const o = await other.say('Rent is 20,000 every month on the 10th', rent('20,000', '2027-01-10')); await other.tap(o.id, 'Instead of ₹20,000'); assert.deepEqual(other.due(), ['2027-01-10 Rent 20000', '2027-02-10 Rent 20000']);
});
test('a rise counts from its own day, and what was due before it stays as it was', async () => {
  const l = life(); await l.say(...FIRST); const t = await l.say('Rent is 22,000 every month from 5 March', rent('22,000', '2027-03-05')); await l.tap(t.id, 'Instead of ₹20,000'); assert.deepEqual(l.due('2026-12-22', '2027-04-30'), [...ON5(20_000), '2027-03-05 Rent 22000', '2027-04-05 Rent 22000']);
  // January's was never marked. It was 20,000, and it is still open.
  const late = life(); await late.say(...FIRST); late.to('2027-01-20T10:00'); const x = await late.say('Rent is now 22,000 every month on the 5th', rent('22,000', '2027-02-05')); await late.tap(x.id, 'Instead of ₹20,000'); assert.deepEqual(late.due('2027-01-01', '2027-03-31'), ['2027-01-05 Rent 20000', '2027-02-05 Rent 22000', '2027-03-05 Rent 22000']);
});
test('two of one name are told apart, and one of them can be put right or stopped', async () => {
  const l = life(); await l.say(...FIRST); const w = await l.say('Rent 22,000 every month on the 5th', rent('22,000')); await l.tap(w.id, 'As well');
  const t = await l.say('Rent 25,000 every month on the 5th', rent('25,000')); assert.deepEqual(t.question?.options.map((o) => o.label), ['Instead of ₹20,000', 'Instead of ₹22,000', 'As well', 'Leave it']); await l.tap(t.id, 'Instead of ₹22,000'); assert.deepEqual(l.due(), [...ON5(20_000), ...ON5(25_000)].sort());
  const s = await l.say('Stop rent', A('drop', { what: 'rent' })), labels = s.question!.options.map((o) => o.label); assert.deepEqual(labels.slice(0, 2).sort(), ['Rent, Tue 5 Jan, ₹20,000', 'Rent, Tue 5 Jan, ₹25,000']); await l.tap(s.id, 'Rent, Tue 5 Jan, ₹20,000'); assert.deepEqual(l.due(), ON5(25_000));
});
test('a sentence that is read again files no payment beside the one on record: the first reading stands', async () => {
  const e = new Phone(), a = { change: '1', deeds: [{ do: 'spend' as const, what: 'rent', money: { minor: 2_000_000, currency: 'INR' }, when: { day: '2026-12-22' } }] }; e.answers = { understand: { acts: [rent('22,000')], unsure: 'none' } };
  const has = [{ id: 'r', name: 'Rent', money: { minor: 2_000_000, currency: 'INR' }, often: { months: 1, monthDay: 5 }, next: '2027-01-05', first: '2027-01-05' }];
  assert.equal(await again('Rent 22,000 every month on the 5th', a, { ...e.hands('t'), pays: () => has }), null); assert.equal(e.live.length, 0);
  assert.equal((await again('Rent 22,000 every month on the 5th', a, { ...e.hands('t2'), pays: () => [] }))?.state, 'done');
});
// ---- What an independent reader found
const every = (what: string, amount: string, day: string, repeat: string) => A('spend', { what, amount, day, repeat: repeat as Act['repeat'] }), INS = 'Insurance 12,000 every year on 15 February', only = (l: ReturnType<typeof life>, name: string, from = '2026-12-22', to = '2028-02-28') => l.due(from, to).filter((x) => x.includes(name));
test('a day that nobody said stays for a yearly bill, one of three months and the last of the month too', async () => {
  const l = life(); await l.say(INS, every('insurance', '12,000', '2027-02-15', 'monthly')); assert.deepEqual(only(l, 'Insurance'), ['2027-02-15 Insurance 12000', '2028-02-15 Insurance 12000']);
  const t = await l.say('Insurance is 14,000 every year', every('insurance', '14,000', '', 'monthly')); await l.tap(t.id, 'Instead of ₹12,000'); assert.deepEqual(only(l, 'Insurance'), ['2027-02-15 Insurance 14000', '2028-02-15 Insurance 14000']);
  const fees = life(); await fees.say('Fees 9,000 every 3 months from 10 January', every('fees', '9,000', '2027-01-10', 'monthly')); const f = await fees.say('Fees 9,000 every 3 months', every('fees', '9,000', '', 'monthly')); assert.equal(f.question, undefined, f.question?.text); assert.match(f.line!, /on record already/); assert.deepEqual(only(fees, 'Fees', '2026-12-22', '2027-07-30'), ['2027-01-10 Fees 9000', '2027-04-10 Fees 9000', '2027-07-10 Fees 9000']);
  const last = life(); await last.say('Rent 20,000 on the last day of every month', rent('20,000', '2026-12-31')); last.to('2027-02-03T10:00'); const same = await last.say('Rent 20,000 on the last day of every month', rent('20,000', '2027-02-28')); assert.equal(same.question, undefined, same.question?.text);
  const up = await last.say('Rent 22,000 on the last day of every month', rent('22,000', '2027-02-28')); await last.tap(up.id, 'Instead of ₹20,000'); assert.deepEqual(only(last, 'Rent', '2027-02-01', '2027-04-30'), ['2027-02-28 Rent 22000', '2027-03-31 Rent 22000', '2027-04-30 Rent 22000']);
});
test('a month that is paid is not due again, and one that is open or late is due once', async () => {
  const TEN: [string, Act] = ['Rent is 22,000 every month on the 10th', rent('22,000', '2027-01-10')], paid: [string, Act] = ['Paid rent 20,000', A('spend', { what: 'rent', amount: '20,000' })];
  const l = life(); await l.say(...FIRST); l.to('2027-01-05T10:00'); await l.say(...paid); l.to('2027-01-06T10:00'); const t = await l.say(...TEN); assert.match(t.question!.text, /from Wed 10 Feb instead/); const done = await l.tap(t.id, 'Instead of ₹20,000'); assert.match(done.line!, /10 Feb/); assert.deepEqual(l.due('2027-01-01', '2027-03-31'), ['2027-02-10 Rent 22000', '2027-03-10 Rent 22000']);
  // Paid between the question and the button.
  const mid = life(); await mid.say(...FIRST); mid.to('2027-01-04T10:00'); const m = await mid.say(...TEN); await mid.say(...paid); const then = await mid.tap(m.id, 'Instead of ₹20,000'); assert.match(then.line!, /10 Feb/); assert.deepEqual(mid.due('2027-01-01', '2027-02-28'), ['2027-02-10 Rent 22000']);
  const late = life(); await late.say(...FIRST); late.to('2027-01-08T10:00'); const x = await late.say(...TEN); await late.tap(x.id, 'Instead of ₹20,000'); assert.deepEqual(late.due('2027-01-01', '2027-02-28'), ['2027-01-10 Rent 22000', '2027-02-10 Rent 22000']);
  const year = life(); await year.say(INS, every('insurance', '12,000', '2027-02-15', 'monthly')); const y = await year.say('Insurance 12,000 every year on 20 June', every('insurance', '12,000', '2027-06-20', 'monthly')); await year.tap(y.id, 'Instead of ₹12,000'); assert.deepEqual(only(year, 'Insurance'), ['2027-06-20 Insurance 12000']);
});
test('a bill that is said as something to do is the same bill', async () => {
  const l = life(); await l.say(...FIRST); await l.say('Pay rent 20000 every month on the 5th', A('task', { what: 'pay rent', amount: '20000', day: '2027-01-05', repeat: 'monthly' })); assert.deepEqual(l.due(), ON5(20_000));
});
test('a button names what was on record by then, and where that has changed it is asked again', async () => {
  const l = life(); await l.say(...FIRST); const a = await l.say('Rent is 22,000 every month on the 5th', rent('22,000')), b = await l.say('Rent is 25,000 every month on the 5th', rent('25,000')); await l.tap(b.id, 'Instead of ₹20,000');
  const again = await l.tap(a.id, 'Instead of ₹20,000'); assert.match(again.question?.text ?? again.line!, /^Rent is on record already: ₹25,000/); assert.deepEqual(l.due(), ON5(25_000)); await l.tap(a.id, 'Instead of ₹25,000'); assert.deepEqual(l.due(), ON5(22_000));
});
test('the line says both sums before a rise, an end that is kept, and whom it goes to', async () => {
  const l = life(); await l.say(...FIRST); const t = await l.say('Rent is 22,000 every month from 5 March', rent('22,000', '2027-03-05')); await l.tap(t.id, 'Instead of ₹20,000');
  const s = await l.say('Rent is 22,000 every month on the 5th', rent('22,000')); assert.match(s.question?.text ?? s.line!, /^Rent is on record already: ₹20,000, Tue 5 Jan; ₹22,000, every month, from Fri 5 Mar\. Shall it be ₹22,000, every month, from Tue 5 Jan instead/); await l.tap(s.id, 'Instead of ₹22,000'); assert.deepEqual(l.due(), ON5(22_000));
  const emi = life(); await emi.say('EMI 9,000 every month on the 10th until 10 March', A('spend', { what: 'EMI', amount: '9,000', day: '2027-01-10', repeat: 'monthly', until: '2027-03-10' })); const e = await emi.say('EMI 9,500 every month on the 10th', every('EMI', '9,500', '2027-01-10', 'monthly')); assert.match(e.question!.text, /₹9,500, every month, from Sun 10 Jan, until .*10 Mar/); await emi.tap(e.id, 'Instead of ₹9,000'); assert.equal(only(emi, 'EMI').length, 3);
  const who = life(); await who.say(...FIRST); const w = await who.say('Rent 20,000 to Asha every month on the 5th', rent('20,000', undefined, { who: 'Asha' })); assert.match(w.question!.text, /Shall it be ₹20,000, Asha, every month/); await who.tap(w.id, 'Instead of ₹20,000'); assert.deepEqual(who.due(), ON5(20_000));
});
test('what the second reading found: a later beginning is kept, another rhythm loses nothing, and a new name is still the same bill', async () => {
  const last = life(); await last.say('Rent 20,000 on the last day of every month', rent('20,000', '2026-12-31')); const a = await last.say('Rent is 22,000 on the last day of every month from April', rent('22,000', '2027-04-30')); assert.match(a.question!.text, /from Fri 30 Apr instead/); await last.tap(a.id, 'Instead of ₹20,000'); assert.deepEqual(only(last, 'Rent', '2027-02-01', '2027-05-31'), ['2027-02-28 Rent 20000', '2027-03-31 Rent 20000', '2027-04-30 Rent 22000', '2027-05-31 Rent 22000']);
  const flat = life(); await flat.say(...FIRST); const f = await flat.say('Rent is 22,000 every month on the 5th', rent('22,000')); await flat.e.run({ do: 'edit', id: flat.e.store.things('rhythm').find((x) => x.name === 'Rent')!.id, set: { name: 'Flat' } }); await flat.tap(f.id, 'Instead of ₹20,000'); assert.deepEqual(flat.due(), ['2027-01-05 Flat 22000', '2027-02-05 Flat 22000']);
  const year = life(); year.to('2026-02-10T10:00'); await year.say(INS, every('insurance', '12,000', '2026-02-15', 'monthly')); year.to('2026-02-15T10:00'); await year.say('Paid insurance 12,000', A('spend', { what: 'insurance', amount: '12,000' })); const y = await year.say('Insurance 12,000 every year on 20 January', every('insurance', '12,000', '2027-01-20', 'monthly')); await year.tap(y.id, 'Instead of ₹12,000'); assert.deepEqual(only(year, 'Insurance', '2026-02-01'), ['2027-01-20 Insurance 12000', '2028-01-20 Insurance 12000']);
  const month = life(); await month.say(INS, every('insurance', '12,000', '2027-02-15', 'monthly')); const m = await month.say('Insurance 1,200 every month from 15 March', every('insurance', '1,200', '2027-03-15', 'monthly')); await month.tap(m.id, 'Instead of ₹12,000'); assert.deepEqual(only(month, 'Insurance', '2026-12-22', '2027-04-30'), ['2027-02-15 Insurance 12000', '2027-03-15 Insurance 1200', '2027-04-15 Insurance 1200']);
  const task = life(); await task.say(...FIRST); const t = await task.say('Pay rent 22000 every month now', A('task', { what: 'pay rent', amount: '22000', repeat: 'monthly' })); await task.tap(t.id, 'Instead of ₹20,000'); assert.deepEqual(task.due(), ON5(22_000));
  const march = life(); await march.say(...FIRST); const r = await march.say('Rent is 22,000 every month from March', rent('22,000', 'march')); assert.match(r.question!.text, /from Fri 5 Mar instead/); await march.tap(r.id, 'Instead of ₹20,000'); assert.deepEqual(march.due('2026-12-22', '2027-04-30'), [...ON5(20_000), '2027-03-05 Rent 22000', '2027-04-05 Rent 22000']);
});
test('what the third reading found: a month begins it only where that was said, and what is open before it stays and is said', async () => {
  for (const [words, by] of [['Rent is 22,000 every month until June', [rent('22,000', '', { until: '2027-06-30' })]], ['Rent is 22,000 every month now, the lease ends in March', [rent('22,000', '')]], ['Rent is 22,000 every month now and we go to Goa in April', [rent('22,000', ''), A('event', { what: 'Goa', day: '2027-04-01' })]], ['Rent is 22,000 every month now and Netflix is 799 every month from March', [rent('22,000', ''), every('Netflix', '799', '2027-03-01', 'monthly')]]] as [string, Act[]][]) {
    const l = life(); await l.say(...FIRST); const t = await l.say(words, ...by); assert.match(t.question!.text, /₹22,000, every month, from Tue 5 Jan/, words); await l.tap(t.id, 'Instead of ₹20,000'); assert.deepEqual(only(l, 'Rent', '2026-12-22', '2027-02-28'), ON5(22_000), words);
  }
  for (const [words, by] of [['Rent is 22,000 every month starting March', rent('22,000', '')], ['Pay rent 22000 every month from March', A('task', { what: 'pay rent', amount: '22000', repeat: 'monthly' })], ['March se rent har mahine 22,000', rent('22,000', '')]] as [string, Act][]) {
    const l = life(); await l.say(...FIRST); const t = await l.say(words, by); assert.match(t.question!.text, /5 Mar/, words); await l.tap(t.id, t.question!.options[0].label); assert.deepEqual(l.due('2026-12-22', '2027-03-31'), [...ON5(20_000), '2027-03-05 Rent 22000'], words);
  }
  const fresh = life(); await fresh.say('Rent is 22,000 every month from March', rent('22,000', '')); assert.deepEqual(fresh.due('2026-12-22', '2027-04-30'), ['2027-03-01 Rent 22000', '2027-04-01 Rent 22000']);
  const year = life(); await year.say(INS, every('insurance', '12,000', '2027-02-15', 'monthly')); const y = await year.say('Insurance 14,000 every year from 20 January 2028', every('insurance', '14,000', '2028-01-20', 'monthly')); assert.match(y.question!.text, /Until then it stays as it is\.$/); await year.tap(y.id, 'Instead of ₹12,000'); assert.deepEqual(only(year, 'Insurance'), ['2027-02-15 Insurance 12000', '2028-01-20 Insurance 14000']);
  const other = life(); await other.say(INS, every('insurance', '12,000', '2027-02-15', 'monthly')); const o = await other.say('Insurance 1,200 every month from March', every('insurance', '1,200', '', 'monthly')); await other.tap(o.id, 'Instead of ₹12,000'); assert.deepEqual(only(other, 'Insurance', '2026-12-22', '2027-04-30'), ['2027-02-15 Insurance 12000', '2027-03-01 Insurance 1200', '2027-04-01 Insurance 1200']);
});
test('what the fourth reading found: nothing that is open is lost however old it is, a number beats "last", and a late tap begins when the button said', async () => {
  const old = life(); await old.say(...FIRST); old.to('2027-06-20T10:00'); const o = await old.say('Rent is 22,000 every month now', rent('22,000', '')); await old.tap(o.id, 'Instead of ₹20,000'); assert.deepEqual(old.due('2027-01-01', '2027-07-31'), [...[1, 2, 3, 4, 5, 6].map((m) => `2027-0${m}-05 Rent 20000`), '2027-07-05 Rent 22000']);
  const date = life(); await date.say('Rent 20,000 every month on the 30th from April, the last day to pay', rent('20,000', '2027-04-30')); assert.deepEqual(date.due('2027-04-01', '2027-05-31'), ['2027-04-30 Rent 20000', '2027-05-30 Rent 20000']);
  const late = life(); await late.say(...FIRST); const t = await late.say('Rent is 22,000 every month from March', rent('22,000', '')); late.to('2027-04-20T10:00'); await late.tap(t.id, 'Instead of ₹20,000'); assert.deepEqual(late.due('2027-01-01', '2027-05-31'), [...ON5(20_000), ...[3, 4, 5].map((m) => `2027-0${m}-05 Rent 22000`)]);
  const away = life(); await away.say(...FIRST); const a = await away.say('Rent is 22,000 every month now, and I am away from April', rent('22,000', '')); await away.tap(a.id, 'Instead of ₹20,000'); assert.deepEqual(away.due(), ON5(22_000));
});
test('what the fifth reading found: a comma beside "from March" loses nothing, and a day that was said is kept a week after one that is paid', async () => {
  for (const words of ['From March, rent is 22,000 every month', 'Rent is 22,000 every month, from March', 'Rent is 22,000 every month, starting in March', 'March se, rent har mahine 22,000']) {
    const fresh = life(); await fresh.say(words, rent('22,000', '')); assert.deepEqual(fresh.due('2026-12-22', '2027-04-30'), ['2027-03-01 Rent 22000', '2027-04-01 Rent 22000'], words);
    const l = life(); await l.say(...FIRST); const t = await l.say(words, rent('22,000', '')); await l.tap(t.id, t.question!.options[0].label); assert.deepEqual(l.due('2026-12-22', '2027-03-31'), [...ON5(20_000), '2027-03-05 Rent 22000'], words);
  }
  const maid = (amount: string, day: string) => every('maid', amount, day, 'weekly'), l = life(); await l.say('Maid 500 every 2 weeks from 28 December', maid('500', '2026-12-28')); l.to('2026-12-28T10:00'); await l.say('Paid maid 500', A('spend', { what: 'maid', amount: '500' }));
  const t = await l.say('Maid 600 every 2 weeks from 4 January', maid('600', '2027-01-04')); await l.tap(t.id, 'Instead of ₹500'); assert.deepEqual(only(l, 'Maid', '2026-12-22', '2027-01-31'), ['2027-01-04 Maid 600', '2027-01-18 Maid 600']);
});
