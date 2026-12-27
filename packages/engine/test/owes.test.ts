// Who paid, who owes, and what a balance knows: the table of docs/decisions/148, row by row. An account moves only by what left it or came into it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { life as begin } from './acted.ts';
import { balance, isThing, type Rec, wrong } from '@vidura/core';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';
import type { Host } from '../src/host.ts';

const A = (d: Told['do'], more: Partial<Told> = {}): Told => ({ do: d, ...more });
const base = { by: 'me', via: 'said' as const }, person = (id: string, name: string): Rec => ({ id, role: 'person', name, ...base });
const account = (id = 'account', name = 'Account'): Rec => ({ id, role: 'line', name, ...base, line: { unit: 'INR', shape: 'level', kind: 'account' } });
function start(recs: Rec[] = [account()]) {
  const h = hands(); let now = Date.parse('2026-12-17T04:30:00Z');                  // ten in the morning in Kolkata
  const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: h.relay });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'reads:model', role: 'service', name: 'model', ...base, state: 'open' }, person('kiran', 'Kiran'), person('asha', 'Asha'), ...recs]));
  const today = () => e.ctx().today, of = (id: string) => { const t = e.store.find(id); return t ? (balance(e.store, t, today()) ?? 0) / 100 : 0; };
  const sum = (id: string) => [...e.store.haps()].filter((h) => h.act === 'do' && !h.gone).flatMap((h) => h.effects).filter((x) => x.thing === id && x.kind === 'moves').reduce((n, x) => n + x.n!, 0) / 100;
  const say = async (text: string, ...a: Told[]) => { h.hear(...a); const t = await e.say(text); assert.deepEqual([...e.store.recs.values()].filter((r) => !r.gone).flatMap((r) => wrong(r, e.store.get)), [], text); return t; };
  return { e, h, say, of, sum, wait: (minutes: number) => { now += minutes * 60_000; } };
}
const has = (sum: string, more: Partial<Told> = {}) => A('log', { what: 'Account', sum, ...more }), dinner = A('spend', { what: 'Dinner', sum: '900' });

/** What was said, how the AI reads it, and what moves: the account, food, Kiran, Asha. */
const TABLE: [string, Told[], number, number, number, number?][] = [
  ['Paid 900 for dinner', [dinner], -900, 900, 0],
  ['Paid 900 for dinner, Kiran owes me 300', [dinner, A('lend', { who: 'Kiran', what: 'Dinner', sum: '300', kind: 'share' })], -900, 600, 300],
  ['Kiran owes me 300 of the 900 I paid for dinner', [A('lend', { who: 'Kiran', what: 'Dinner', sum: '300', kind: 'share' }), dinner], -900, 600, 300],
  ['Paid 900 for dinner. Kiran owes me his 300', [dinner, A('lend', { who: 'Kiran', what: 'His share', sum: '300', kind: 'share' })], -900, 600, 300],
  ['Paid 900 for dinner, Kiran owes me 300 and Asha owes me 300', [dinner, A('lend', { who: 'Kiran', what: 'Dinner', sum: '300', kind: 'share' }), A('lend', { who: 'Asha', what: 'Dinner', sum: '300', kind: 'share' })], -900, 300, 300, 300],
  ['Paid 900 for dinner, Kiran owes me all of it', [dinner, A('lend', { who: 'Kiran', what: 'Dinner', sum: '900', kind: 'share' })], -900, 0, 900],
  ['Dinner with Kiran, I paid 900, he owes me half', [dinner, A('lend', { who: 'Kiran', what: 'Dinner', sum: '900/2', kind: 'share' })], -900, 450, 450],
  ['Paid 900 for dinner, Kiran owes me 300 for the cab', [dinner, A('lend', { who: 'Kiran', what: 'Cab', sum: '300', kind: 'owed' })], -900, 900, 300],
  ['Paid 200 for tea, Kiran owes me 300', [A('spend', { what: 'Tea', sum: '200' }), A('lend', { who: 'Kiran', sum: '300', kind: 'owed' })], -200, 200, 300],
  ['Paid 900 for dinner, lent Kiran 300', [dinner, A('lend', { who: 'Kiran', sum: '300', kind: 'apart' })], -1200, 900, 300],
  ['Kiran paid 900 for dinner, I owe him 300', [A('borrow', { who: 'Kiran', what: 'Dinner', sum: '300', kind: 'owed' })], 0, 300, -300],
  ['Kiran paid 900 for dinner, my share is 300', [A('borrow', { who: 'Kiran', what: 'Dinner', sum: '300', kind: 'share' })], 0, 300, -300],
  ['Paid 900 for dinner, I still owe Kiran 300', [dinner, A('borrow', { who: 'Kiran', sum: '300', kind: 'owed' })], -900, 900, -300],
  ['Lent Kiran 300', [A('lend', { who: 'Kiran', sum: '300' })], -300, 0, 300],
  ['Borrowed 300 from Kiran', [A('borrow', { who: 'Kiran', sum: '300' })], 300, 0, -300],
  ['Kiran owes me 300', [A('lend', { who: 'Kiran', sum: '300', kind: 'owed' })], 0, 0, 300],
  ['I owe Kiran 300', [A('borrow', { who: 'Kiran', sum: '300', kind: 'owed' })], 0, 0, -300],
  ['Lent Asha 500, and Kiran owes me 300', [A('lend', { who: 'Asha', sum: '500' }), A('lend', { who: 'Kiran', sum: '300', kind: 'owed' })], -500, 0, 300, 500],
  ['10,000 came in, 4,000 of it is Kiran\'s', [A('receive', { what: 'Fees', sum: '10000' }), A('borrow', { who: 'Kiran', what: 'Fees', sum: '4000', kind: 'owed' })], 10_000, 0, -4000],
];
/** Which entry a debt hangs on may not decide where a balance stands: said before it, all of it is in the balance, and after it, only what moved the account. */
for (const [text, acts, moved, food, kiran, asha = 0] of TABLE) test(`who paid, who owes: ${text} (${acts.map((a) => a.do).join(', ')})`, async () => {
  const after = start(); await after.say('My account has 50000', has('50000')); after.wait(5); const t = await after.say(text, ...acts); assert.equal(t.state, 'done', t.line);
  assert.deepEqual([after.of('account'), after.sum('food'), after.of('owed:kiran'), after.of('owed:asha')], [50_000 + moved, food, kiran, asha]);
  await after.e.run({ do: 'undo', change: t.change! }); assert.deepEqual([after.of('account'), after.sum('food'), after.of('owed:kiran')], [50_000, 0, 0], 'one Undo');
  const first = start(); await first.say(text, ...acts); first.wait(5); await first.say('My account has 50000', has('50000')); assert.deepEqual([first.of('account'), first.sum('food'), first.of('owed:kiran'), first.of('owed:asha')], [50_000, food, kiran, asha], 'the balance came afterwards');
});
test('who paid, who owes: a payment with a part in it is one entry, and the part comes back without being income', async () => {
  const { e, say, of, wait } = start(); await say('My account has 50000', has('50000')); wait(5); const t = await say('Paid 900 for dinner, Kiran owes me 300', dinner, A('lend', { who: 'Kiran', what: 'Dinner', sum: '300', kind: 'share' })); assert.equal(e.store.witnessedBy(t.id).filter((r) => !isThing(r)).length, 1);
  wait(5); await say('Kiran gave me 300 back', A('receive', { who: 'Kiran', sum: '300', kind: 'back' })); assert.deepEqual([of('account'), of('owed:kiran')], [49_400, 0]); assert.equal(e.store.things('line').filter((x) => x.line!.kind === 'income').length, 0);
  wait(5); await say('Kiran paid 900 for dinner, I owe him 300', A('borrow', { who: 'Kiran', what: 'Dinner', sum: '300', kind: 'owed' })); wait(5); await say('Paid Kiran back 300', A('spend', { who: 'Kiran', what: 'Paid back', sum: '300', kind: 'back' })); assert.deepEqual([of('account'), of('owed:kiran')], [49_100, 0]);
});

test('a debt is called a debt on the page of every entry, and nobody is said to have lent or borrowed', async () => {
  const { e, say } = start(); await say('Kiran owes me 300', A('lend', { who: 'Kiran', sum: '300', kind: 'owed' })); await say('I owe Asha 700', A('borrow', { who: 'Asha', sum: '700', kind: 'owed' })); await say('Lent Kiran 50', A('lend', { who: 'Kiran', sum: '50' }));
  assert.deepEqual((await e.once('entries', {})).groups[0].rows.map((r) => [r.name, r.note]).sort(), [['Kiran owes you', 'Owed'], ['Lent to Kiran', 'Lent'], ['You owe Asha', 'Owed']]);
});
test('a part of what came in that is theirs is no income', async () => {
  const { e, say, sum } = start(); await say("10,000 came in, 4,000 of it is Kiran's", A('receive', { what: 'Fees', sum: '10000' }), A('borrow', { who: 'Kiran', what: 'Fees', sum: '4000', kind: 'share' })); assert.deepEqual([sum('account'), sum(e.store.things('line').find((t) => t.line!.kind === 'income')!.id), sum('owed:kiran')], [10_000, -6000, -4000]);
});

test('a balance knows what was told before it, and nothing that came after', async () => {
  const lunch = (more: Partial<Told> = {}) => A('spend', { what: 'lunch', sum: '400', ...more });
  const after = async (...told: Told[]) => { const x = start(); await x.say('My account has 50000', has('50000')); x.wait(120); await x.say('Lunch 400', ...told); return x.of('account'); };
  assert.equal(await after(lunch()), 49_600, 'told two hours later, without an hour'); assert.equal(await after(lunch({ time: '11:30' })), 49_600, 'an hour after it'); assert.equal(await after(lunch({ time: '09:00' })), 50_000, 'an hour before it');
  const same = start(); await same.say('My account has 50000', has('50000')); await same.say('Lunch 400', lunch()); assert.equal(same.of('account'), 49_600, 'in the same minute, told after it');
  const once = start(); await once.say('Lunch 400, my account has 50000 now', lunch(), has('50000')); assert.equal(once.of('account'), 50_000, 'in one sentence it is counted');
  const late = start(); await late.say('My account has 50000', has('50000')); late.wait(24 * 60); await late.say('Yesterday lunch 400', lunch({ in: -1 })); assert.equal(late.of('account'), 49_600, 'told the next day');
  const whole = start(); await whole.say('Yesterday my account had 50000', has('50000', { in: -1 })); whole.wait(5); await whole.say('Yesterday lunch 400', lunch({ in: -1 })); assert.equal(whole.of('account'), 50_000, 'the balance of the end of a day holds all of it');
  const two = start(); await two.say('My account has 50000', has('50000')); two.wait(60); await two.say('Lunch 400', lunch()); two.wait(60); await two.say('My account has 49000', has('49000')); two.wait(60); await two.say('Lunch 400', lunch({ what: 'tea' })); assert.equal(two.of('account'), 48_600, 'two balances on one day'); 
  const page = await two.e.once('line', { id: 'account' }); assert.match(page.text, /₹48,600/);
});
test('a balance and a bill that is ticked after it', async () => {
  const bill = [{ id: 'bill', role: 'task', name: 'Electricity bill', ...base, state: 'open', does: [{ thing: 'account', kind: 'moves', n: -181_400, unit: 'INR' }, { thing: 'bills', kind: 'moves', n: 181_400, unit: 'INR' }] }, { id: 'plan:bill', act: 'do', ...base, thing: 'bill', state: 'planned', effects: [], when: { day: '2026-12-17' } }, { id: 'bills', role: 'line', name: 'Bills', ...base, line: { unit: 'INR', shape: 'sum', kind: 'spend' } }] as Rec[];
  const x = start([account(), ...bill]); await x.say('My account has 50000', has('50000')); x.wait(60); await x.e.run({ do: 'tick', id: 'bill', done: true }); assert.equal(x.of('account'), 48_186);
  const y = start([account(), ...bill]); await y.e.run({ do: 'tick', id: 'bill', done: true }); y.wait(60); await y.say('My account has 50000', has('50000')); assert.equal(y.of('account'), 50_000);
});

test('the first word about an account makes it, with its balance', async () => {
  const held = (e: Host) => e.store.things('line').filter((t) => t.line!.kind === 'account').map((t) => [t.name, (balance(e.store, t, e.ctx().today) ?? NaN) / 100]);
  for (const [text, what, name] of [['My account has 50000', 'account', 'Account'], ['Bank balance is 50000', 'bank balance', 'Account'], ['Mere khate mein 50000 hai', 'mere khate', 'Account'], ['Mera khata 50000', 'khata', 'Account'], ['My HDFC account has 50000', 'HDFC account', 'HDFC account'], ['My hdfc bank account has 50000', 'my hdfc bank account', 'HDFC account'], ['Savings account 50000', 'savings account', 'Savings account']] as const) {
    const x = start([]), t = await x.say(text, A('log', { what, sum: '50000' })); assert.deepEqual(held(x.e), [[name, 50_000]], text); assert.equal(t.state, 'done');
    assert.deepEqual((await x.e.once('haveOwe', {})).have.map((r) => r.right), ['₹50,000'], text); x.wait(5); await x.say('Lunch 400', A('spend', { what: 'lunch', sum: '400' })); assert.deepEqual(held(x.e), [[name, 49_600]], text); await x.e.run({ do: 'undo', change: t.change! });
  }
  // A payment had made one, before anybody named it.
  const paid = start([]); await paid.say('Lunch 400', A('spend', { what: 'lunch', sum: '400' })); paid.wait(5); await paid.say('My HDFC account has 50000', A('log', { what: 'HDFC account', sum: '50000' })); assert.deepEqual(held(paid.e), [['HDFC account', 50_000]]);
  paid.wait(5); await paid.say('My ICICI account has 7000', A('log', { what: 'ICICI account', sum: '7000' })); assert.deepEqual(held(paid.e), [['HDFC account', 50_000], ['ICICI account', 7000]]);
});
test('what is no account of theirs makes none', async () => {
  for (const [what, amount] of [['hospital balance', '9000'], ['account photos', '20'], ['Netflix account', '649'], ['loan account', '90000'], ['credit card account', '9000'], ['weight', '64 kg']]) { const x = start([]); await x.say(`${what} ${amount}`, A('log', { what, ...(amount === '64 kg' ? { n: 64, unit: 'kg' } : { sum: amount }) })); assert.equal(x.e.store.things('line').filter((t) => t.line!.kind === 'account').length, 0, what); }
});
test('with several accounts a balance that names none of them moves none of them, and one that is named goes to that one', async () => {
  const x = start([account('a1', 'HDFC account'), account('a2', 'ICICI account')]); await x.say('My account has 50000', has('50000')); assert.deepEqual([x.of('a1'), x.of('a2'), x.e.store.things('line').filter((t) => t.line!.kind === 'account').length], [0, 0, 2]);
  await x.say('ICICI account has 50000', has('50000', { what: 'ICICI account' })); const n = await x.say('HDFC account has 700', has('700', { what: 'HDFC account' })); assert.equal(n.state, 'done'); assert.deepEqual([x.of('a1'), x.of('a2')], [700, 50_000]);
});

// ---- #75, 29 to 33: money the wrong way round
const lend = (sum: string, who = 'Kiran') => A('lend', { who, sum, kind: 'owed' }), borrow = (sum: string, who = 'Kiran') => A('borrow', { who, sum, kind: 'owed' }), back = (sum: string) => A('receive', { who: 'Kiran', sum, kind: 'back' }), ask = (who?: string) => A('ask_records', { kind: 'owed', ...(who ? { who } : {}) });
const figures = (t: Awaited<ReturnType<ReturnType<typeof start>['say']>>) => (t.lists ?? []).flatMap((l) => l.rows.map((r) => `${r.name} ${r.right ?? ''}`.trim()));

test('who owes whom is answered from the right side, on every page', async () => {
  const x = start(); await x.say('I owe Kiran 4000', borrow('4000')); let t = await x.say('How much do I owe Kiran?', ask('Kiran')); assert.match(t.line!, /4,000\. What you owe Kiran/); assert.ok(!/owes/.test(JSON.stringify([t.line, figures(t)])), JSON.stringify([t.line, figures(t)]));
  const id = 'owed:kiran', page = await x.e.once('line', { id }); assert.equal(page.title, 'You owe Kiran'); assert.ok(!/Kiran owes/.test(JSON.stringify([page, await x.e.once('entries', { line: id }), await x.e.once('track', { page: 'money' }), await x.e.once('haveOwe', {})])));
  const y = start(); await y.say('Kiran owes me 500', lend('500')); t = await y.say('How much does Kiran owe me?', ask('Kiran')); assert.match(t.line!, /500\. What Kiran owes you/); assert.equal((await y.e.once('line', { id })).title, 'Kiran owes you');
});
test('what one person owes is never the answer about another', async () => {
  const x = start(); await x.say('Kiran owes me 500', lend('500')); for (const who of ['Asha', 'Divya']) { const t = await x.say(`How much does ${who} owe me?`, ask(who)); assert.ok(!/500|Kiran/.test(JSON.stringify([t.line, figures(t)])), `${t.line} ${figures(t)}`); }
  await x.say('I owe Asha 200', borrow('200', 'Asha')); const all = await x.say('Who owes whom what?', ask()), told = JSON.stringify([all.line, figures(all)]); assert.match(told, /500.*Kiran|Kiran.*500/); assert.match(told, /200.*Asha|Asha.*200/); assert.ok(!/Asha owes/.test(told), told);
});
test('a loan taken back leaves nobody owing for what came back of it', async () => {
  const x = start(); await x.say('My account has 50000', has('50000')); const t = await x.say('Lent Kiran 5000', A('lend', { who: 'Kiran', sum: '5000' })); await x.say('Kiran paid back 2000', back('2000')); assert.deepEqual([x.of('account'), x.of('owed:kiran')], [47_000, 3000]);
  const u = await x.e.run({ do: 'undo', change: t.change! }); assert.deepEqual([x.of('account'), x.of('owed:kiran')], [52_000, 0]); assert.ok(!/owe Kiran|Kiran owes/.test(JSON.stringify(await x.e.once('haveOwe', {}))));
  await x.e.run({ do: 'undo', change: u.change! }); assert.equal(x.of('owed:kiran'), 3000, 'and with the loan the rest is owed again');
  await x.say('I owe Kiran 700', borrow('700')); assert.equal(x.of('owed:kiran'), 2300); await x.say('Kiran paid back 3000', back('3000')); assert.equal(x.of('owed:kiran'), -700, 'each side is counted for itself');
});
test('"Paid Kiran 1500" lowers what is owed to Kiran, also when nobody said that it is paid back', async () => {
  const x = start(); await x.say('I owe Kiran 4000', borrow('4000')); const t = await x.say('Paid Kiran 1500', A('spend', { who: 'Kiran', sum: '1500' })); assert.equal(t.state, 'done'); assert.equal(x.of('owed:kiran'), -2500);
  const bare = start(); await bare.say('I owe Kiran 4000', borrow('4000')); await bare.say('Paid Kiran 1500', A('spend', { what: 'Kiran', sum: '1500' })); assert.equal(bare.of('owed:kiran'), -2500, 'a person on record, given as what it was for, is a person');
});
test('a rent that was paid before its day is not due once more, and the next one is', async () => {
  const rent = (more: Partial<Told> = {}) => A('spend', { what: 'rent', sum: '22000', ...more }), monthly = rent({ day: '2026-12-20', on: [20], every: 'month' });
  const due = (e: Host, a: string, b: string) => e.store.between(a, b).filter((h) => h.state === 'planned' && e.store.find(h.thing)?.name === 'Rent').map((h) => h.when.day), free = async (e: Host) => (await e.once('haveOwe', {})).free?.text;
  const x = start(); await x.say('My account has 80000', has('80000')); await x.say('Rent is 22,000 on the 20th every month', monthly); x.wait(24 * 60);
  const bike = start(); await bike.say('Rent is 22,000 on the 20th every month', monthly); await bike.say('Paid 300 for rent of a bike', A('spend', { what: 'rent of a bike', sum: '300' })); assert.deepEqual(due(bike.e, '2026-12-01', '2026-12-31'), ['2026-12-20'], 'another rent is another payment');
  await x.say('Paid the rent, 22,000', rent({ what: 'the rent' }));
  assert.deepEqual(due(x.e, '2026-12-01', '2027-01-31'), ['2027-01-20']); assert.equal(x.of('account'), 58_000); assert.equal(await free(x.e), 'Not promised yet: ₹36,000');
  const y = start(); await y.say('My account has 80000', has('80000')); await y.say('Rent is 22,000 on the 20th every month', monthly); const t = await y.say('Paid the rent, 23,000', rent({ sum: '23000' })); assert.equal(y.of('account'), 57_000, 'what was paid is what was said'); assert.deepEqual(due(y.e, '2026-12-01', '2026-12-31'), []);
  await y.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(due(y.e, '2026-12-01', '2026-12-31'), ['2026-12-20']); assert.equal(y.of('account'), 80_000);
});
test('what is put into a fund or taken out of it is not what it holds', async () => {
  const log = (sum: string) => A('log', { of: 'Trip', sum }), fund = (e: Host) => { const t = e.store.things('line').find((x) => x.line!.kind === 'fund')!; return balance(e.store, t, e.ctx().today)! / 100; };
  const x = start(); await x.say('My account has 80000', has('80000')); await x.say('Save 60,000 for a trip by March', A('goal', { what: 'Trip', sum: '60000', until: '2027-03-31' })); await x.say('The trip fund has 20,000', log('20000')); x.wait(60);
  const t = await x.say('Added 5,000 to the trip fund', A('put_in', { of: 'Trip', sum: '5000' })); assert.match(t.line!, /^₹5,000 into Trip/); assert.deepEqual([fund(x.e), x.of('account')], [25_000, 75_000]);
  const out = await x.say('Took 2,000 out of the trip fund', A('take_out', { of: 'Trip', sum: '2000' })); assert.match(out.line!, /^₹2,000 out of Trip/); assert.deepEqual([fund(x.e), x.of('account')], [23_000, 77_000]); x.wait(60);
  await x.say('The trip fund has 30,000 in it now', log('30000')); assert.equal(fund(x.e), 30_000);
});
test('"Who owes me money?" names whoever owes something, and nobody to whom something is owed', async () => {
  const l = await begin('2026-12-17T10:00'); await l.say('I lent Asha 500', [{ do: 'lend', who: 'Asha', sum: '500' }]); await l.say('I borrowed 300 from Kiran', [{ do: 'borrow', who: 'Kiran', sum: '300' }]);
  const t = await l.say('Who owes me money?', [{ do: 'ask_records', kind: 'owed', what: 'owes me' }]), all = `${t.line} ${JSON.stringify(t.lists)}`; assert.match(all, /Asha/); assert.doesNotMatch(all, /Kiran/);
});
