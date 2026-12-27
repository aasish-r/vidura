// Who paid, who owes, and what a balance knows: the table of docs/decisions/148, row by row. An account moves only by what left it or came into it.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { balance, isThing, type Rec, wrong } from '@vidura/core';
import { createOwn as createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';

const A = (d: Act['do'], more: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...more });
const base = { by: 'me', via: 'said' as const }, person = (id: string, name: string): Rec => ({ id, role: 'person', name, ...base });
const account = (id = 'account', name = 'Account'): Rec => ({ id, role: 'line', name, ...base, line: { unit: 'INR', shape: 'level', kind: 'account' } });
function start(recs: Rec[] = [account()]) {
  let acts: Act[] = [], now = Date.parse('2026-12-17T04:30:00Z');                  // ten in the morning in Kolkata
  const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'reads:model', role: 'service', name: 'model', ...base, state: 'open' }, person('kiran', 'Kiran'), person('asha', 'Asha'), ...recs]));
  const today = () => e.ctx().today, of = (id: string) => { const t = e.store.find(id); return t ? (balance(e.store, t, today()) ?? 0) / 100 : 0; };
  const sum = (id: string) => [...e.store.haps()].filter((h) => h.act === 'do' && !h.gone).flatMap((h) => h.effects).filter((x) => x.thing === id && x.kind === 'moves').reduce((n, x) => n + x.n!, 0) / 100;
  const say = async (text: string, ...a: Act[]) => { acts = a; const t = await e.say(text); assert.deepEqual([...e.store.recs.values()].filter((r) => !r.gone).flatMap((r) => wrong(r, e.store.get)), [], text); return t; };
  return { e, say, of, sum, wait: (minutes: number) => { now += minutes * 60_000; } };
}
const has = (amount: string, more: Partial<Act> = {}) => A('log', { what: 'account', amount, ...more }), dinner = A('spend', { what: 'dinner', amount: '900' });

/** What was said, how it is read, and what moves: the account, food, Kiran, Asha. */
const TABLE: [string, Act[], number, number, number, number?][] = [
  ['Paid 900 for dinner', [dinner], -900, 900, 0],
  ['Paid 900 for dinner, Kiran owes me 300', [dinner, A('lend', { who: 'P1', amount: '300' })], -900, 600, 300],
  ['Paid 900 for dinner, Kiran owes me 300', [A('lend', { who: 'P1', what: 'dinner', amount: '300' }), dinner], -900, 600, 300],
  ['Paid 900 for dinner. Kiran owes me 300', [dinner, A('lend', { who: 'P1', what: 'his share', amount: '300' })], -900, 600, 300],
  ['Paid 900 for dinner, Kiran owes me 300 and Asha owes me 300', [dinner, A('lend', { who: 'P1', amount: '300' }), A('lend', { who: 'P2', amount: '300' })], -900, 300, 300, 300],
  ['Paid 900 for dinner, Kiran owes me all of it', [dinner, A('lend', { who: 'P1', amount: '900' })], -900, 0, 900],
  ['Dinner with Kiran, I paid 900, he owes me half', [dinner, A('lend', { who: 'P1', amount: '900/2' })], -900, 450, 450],
  ['Abendessen 900 bezahlt, Kiran schuldet mir 300', [dinner, A('lend', { who: 'P1', amount: '300' })], -900, 600, 300],
  ['Dinner 900 diya, Kiran ko 300 dena hai', [dinner, A('lend', { who: 'P1', amount: '300' })], -900, 600, 300],
  ['Paid 900 for dinner, Kiran owes me 300 for the cab', [dinner, A('lend', { who: 'P1', what: 'cab', amount: '300' })], -900, 900, 300],
  ['Paid 200 for tea, Kiran owes me 300', [A('spend', { what: 'tea', amount: '200' }), A('lend', { who: 'P1', amount: '300' })], -200, 200, 300],
  ['Paid 900 for dinner, lent Kiran 300', [dinner, A('lend', { who: 'P1', amount: '300' })], -1200, 900, 300],
  ['Kiran paid 900 for dinner, I owe him 300', [A('borrow', { who: 'P1', what: 'dinner', amount: '300' })], 0, 300, -300],
  ['Kiran paid 900 for dinner, I owe him 300', [dinner, A('borrow', { who: 'P1', amount: '300' })], 0, 300, -300],
  ['Kiran paid the dinner, 300, I owe him', [A('spend', { what: 'dinner', amount: '300' }), A('borrow', { who: 'P1', amount: '300' })], 0, 300, -300],
  ['Paid 900 for dinner, I still owe Kiran 300', [dinner, A('borrow', { who: 'P1', amount: '300' })], -900, 900, -300],
  ['Lent Kiran 300', [A('lend', { who: 'P1', amount: '300' })], -300, 0, 300],
  ['Kiran ko 300 udhaar diye', [A('lend', { who: 'P1', amount: '300' })], -300, 0, 300],
  ['Borrowed 300 from Kiran', [A('borrow', { who: 'P1', amount: '300' })], 300, 0, -300],
  ['Kiran se 300 udhaar liye', [A('borrow', { who: 'P1', amount: '300' })], 300, 0, -300],
  ['Kiran owes me 300', [A('lend', { who: 'P1', amount: '300' })], 0, 0, 300],
  ['I owe Kiran 300', [A('borrow', { who: 'P1', amount: '300' })], 0, 0, -300],
  ['Lent Asha 500, and Kiran owes me 300', [A('lend', { who: 'P1', amount: '500' }), A('lend', { who: 'P2', amount: '300' })], -500, 0, 300, 500],
  ['10,000 came in, 4,000 of it is Kiran\'s', [A('receive', { what: 'fees', amount: '10,000' }), A('borrow', { who: 'P1', amount: '4,000' })], 10_000, 0, -4000],
];
/** Which entry a debt hangs on may not decide where a balance stands: said before it, all of it is in the balance, and after it, only what moved the account. */
for (const [text, acts, moved, food, kiran, asha = 0] of TABLE) test(`who paid, who owes: ${text} (${acts.map((a) => a.do).join(', ')})`, async () => {
  const after = start(); await after.say('My account has 50000', has('50000')); after.wait(5); const t = await after.say(text, ...acts); assert.equal(t.state, 'done', t.line);
  assert.deepEqual([after.of('account'), after.sum('food'), after.of('owed:kiran'), after.of('owed:asha')], [50_000 + moved, food, kiran, asha]);
  await after.e.run({ do: 'undo', change: t.change! }); assert.deepEqual([after.of('account'), after.sum('food'), after.of('owed:kiran')], [50_000, 0, 0], 'one Undo');
  const first = start(); await first.say(text, ...acts); first.wait(5); await first.say('My account has 50000', has('50000')); assert.deepEqual([first.of('account'), first.sum('food'), first.of('owed:kiran'), first.of('owed:asha')], [50_000, food, kiran, asha], 'the balance came afterwards');
});
test('who paid, who owes: a payment with a part in it is one entry, and the part comes back without being income', async () => {
  const { e, say, of, wait } = start(); await say('My account has 50000', has('50000')); wait(5); const t = await say('Paid 900 for dinner, Kiran owes me 300', dinner, A('lend', { who: 'P1', amount: '300' })); assert.equal(e.store.witnessedBy(t.id).filter((r) => !isThing(r)).length, 1);
  wait(5); await say('Kiran gave me 300 back', A('receive', { who: 'P1', amount: '300' })); assert.deepEqual([of('account'), of('owed:kiran')], [49_400, 0]); assert.equal(e.store.things('line').filter((x) => x.line!.kind === 'income').length, 0);
  wait(5); await say('Kiran paid 900 for dinner, I owe him 300', A('borrow', { who: 'P1', what: 'dinner', amount: '300' })); wait(5); await say('Paid Kiran back 300', A('spend', { who: 'P1', what: 'paid back', amount: '300' })); assert.deepEqual([of('account'), of('owed:kiran')], [49_100, 0]);
});

test('a debt is called a debt on the page of every entry, and nobody is said to have lent or borrowed', async () => {
  const { e, say } = start(); await say('Kiran owes me 300', A('lend', { who: 'P1', amount: '300' })); await say('I owe Asha 700', A('borrow', { who: 'P1', amount: '700' })); await say('Lent Kiran 50', A('lend', { who: 'P1', amount: '50' }));
  assert.deepEqual((await e.once('entries', {})).groups[0].rows.map((r) => [r.name, r.note]).sort(), [['Kiran owes you', 'Owed'], ['Lent to Kiran', 'Lent'], ['You owe Asha', 'Owed']]);
});
test('a part of what came in that is theirs is no income', async () => {
  const { e, say, sum } = start(); await say("10,000 came in, 4,000 of it is Kiran's", A('receive', { what: 'fees', amount: '10,000' }), A('borrow', { who: 'P1', amount: '4,000' })); assert.deepEqual([sum('account'), sum(e.store.things('line').find((t) => t.line!.kind === 'income')!.id), sum('owed:kiran')], [10_000, -6000, -4000]);
});

test('a balance knows what was told before it, and nothing that came after', async () => {
  const lunch = (more: Partial<Act> = {}) => A('spend', { what: 'lunch', amount: '400', ...more });
  const after = async (...told: Act[]) => { const x = start(); await x.say('My account has 50000', has('50000')); x.wait(120); await x.say('Lunch 400', ...told); return x.of('account'); };
  assert.equal(await after(lunch()), 49_600, 'told two hours later, without an hour'); assert.equal(await after(lunch({ time: '11:30' })), 49_600, 'an hour after it'); assert.equal(await after(lunch({ time: '09:00' })), 50_000, 'an hour before it');
  const same = start(); await same.say('My account has 50000', has('50000')); await same.say('Lunch 400', lunch()); assert.equal(same.of('account'), 49_600, 'in the same minute, told after it');
  const once = start(); await once.say('Lunch 400, my account has 50000 now', lunch(), has('50000')); assert.equal(once.of('account'), 50_000, 'in one sentence it is counted');
  const late = start(); await late.say('My account has 50000', has('50000')); late.wait(24 * 60); await late.say('Yesterday lunch 400', lunch({ day: 'yesterday' })); assert.equal(late.of('account'), 49_600, 'told the next day');
  const whole = start(); await whole.say('Yesterday my account had 50000', has('50000', { day: 'yesterday' })); whole.wait(5); await whole.say('Yesterday lunch 400', lunch({ day: 'yesterday' })); assert.equal(whole.of('account'), 50_000, 'the balance of the end of a day holds all of it');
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
    const x = start([]), t = await x.say(text, A('log', { what, amount: '50000' })); assert.deepEqual(held(x.e), [[name, 50_000]], text); assert.equal(t.state, 'done');
    assert.deepEqual((await x.e.once('haveOwe', {})).have.map((r) => r.right), ['₹50,000'], text); x.wait(5); await x.say('Lunch 400', A('spend', { what: 'lunch', amount: '400' })); assert.deepEqual(held(x.e), [[name, 49_600]], text); await x.e.run({ do: 'undo', change: t.change! });
  }
  // A payment had made one, before anybody named it.
  const paid = start([]); await paid.say('Lunch 400', A('spend', { what: 'lunch', amount: '400' })); paid.wait(5); await paid.say('My HDFC account has 50000', A('log', { what: 'HDFC account', amount: '50000' })); assert.deepEqual(held(paid.e), [['HDFC account', 50_000]]);
  paid.wait(5); await paid.say('My ICICI account has 7000', A('log', { what: 'ICICI account', amount: '7000' })); assert.deepEqual(held(paid.e), [['HDFC account', 50_000], ['ICICI account', 7000]]);
});
test('what is no account of theirs makes none', async () => {
  for (const [what, amount] of [['hospital balance', '9000'], ['account photos', '20'], ['Netflix account', '649'], ['loan account', '90000'], ['credit card account', '9000'], ['weight', '64 kg']]) { const x = start([]); await x.say(`${what} ${amount}`, A('log', { what, amount })); assert.equal(x.e.store.things('line').filter((t) => t.line!.kind === 'account').length, 0, what); }
});
test('with several accounts it asks which one, and the answer is the balance of that one', async () => {
  const x = start([account('a1', 'HDFC account'), account('a2', 'ICICI account')]), t = await x.say('My account has 50000', has('50000')); assert.equal(t.state, 'asking'); assert.deepEqual(t.question!.options.map((o) => o.label), ['HDFC account', 'ICICI account']);
  await x.e.run({ do: 'choose', turn: t.id, key: t.question!.options[1].key }); assert.deepEqual([x.of('a1'), x.of('a2')], [0, 50_000]); const n = await x.say('HDFC account has 700', A('log', { what: 'HDFC account', amount: '700' })); assert.equal(n.state, 'done'); assert.equal(x.of('a1'), 700);
});

// ---- #75, 29 to 33: money the wrong way round
const lend = (amount: string, who = 'P1') => A('lend', { who, amount }), borrow = (amount: string, who = 'P1') => A('borrow', { who, amount }), ask = (who = 'P1', what = '') => A('ask_records', { what, who });
const figures = (t: Awaited<ReturnType<ReturnType<typeof start>['say']>>) => (t.lists ?? []).flatMap((l) => l.rows.map((r) => `${r.name} ${r.right ?? ''}`.trim()));

test('who owes whom is answered from the right side, on every page', async () => {
  const x = start(); await x.say('I owe Kiran 4000', borrow('4000')); let t = await x.say('How much do I owe Kiran?', ask()); assert.match(t.line!, /4,000\. What you owe Kiran/); assert.ok(!/owes/.test(JSON.stringify([t.line, figures(t)])), JSON.stringify([t.line, figures(t)]));
  const id = 'owed:kiran', page = await x.e.once('line', { id }); assert.equal(page.title, 'You owe Kiran'); assert.ok(!/Kiran owes/.test(JSON.stringify([page, await x.e.once('entries', { line: id }), await x.e.once('track', { page: 'money' }), await x.e.once('haveOwe', {})])));
  const y = start(); await y.say('Kiran owes me 500', lend('500')); t = await y.say('How much does Kiran owe me?', ask('P1', 'owe')); assert.match(t.line!, /500\. What Kiran owes you/); assert.equal((await y.e.once('line', { id })).title, 'Kiran owes you');
});
test('what one person owes is never the answer about another', async () => {
  const x = start(); await x.say('Kiran owes me 500', lend('500')); for (const a of [ask('P1', 'owe'), ask('P1'), ask('', 'P1 owes')]) { const t = await x.say('How much does Asha owe me?', a); assert.ok(!/500|Kiran/.test(JSON.stringify([t.line, figures(t)])), `${JSON.stringify(a)} ${t.line} ${figures(t)}`); }
  for (const what of ['Divya', 'owe', 'owes me']) { const t = await x.say('How much does Divya owe me?', ask('Divya', what)); assert.ok(!/500|Kiran/.test(JSON.stringify([t.line, figures(t)])), t.line); } await x.say('I owe Asha 200', borrow('200')); assert.equal(figures(await x.say('Who owes whom what?', ask('', 'who owes'))).length, 2); const mine = await x.say('Who owes me money?'); assert.match(JSON.stringify([mine.line, figures(mine)]), /Kiran/); assert.doesNotMatch(JSON.stringify([mine.line, figures(mine)]), /Asha/, 'whom they owe themselves is no answer to it');
});
test('a loan taken back leaves nobody owing for what came back of it', async () => {
  const x = start(); await x.say('My account has 50000', has('50000')); const t = await x.say('Lent Kiran 5000', lend('5000')); await x.say('Kiran paid back 2000', A('receive', { who: 'P1', amount: '2000' })); assert.deepEqual([x.of('account'), x.of('owed:kiran')], [47_000, 3000]);
  const u = await x.e.run({ do: 'undo', change: t.change! }); assert.deepEqual([x.of('account'), x.of('owed:kiran')], [52_000, 0]); assert.ok(!/owe Kiran|Kiran owes/.test(JSON.stringify(await x.e.once('haveOwe', {}))));
  await x.e.run({ do: 'undo', change: u.change! }); assert.equal(x.of('owed:kiran'), 3000, 'and with the loan the rest is owed again');
  await x.say('I owe Kiran 700', borrow('700')); assert.equal(x.of('owed:kiran'), 2300); await x.say('Kiran paid back 3000', A('receive', { who: 'P1', amount: '3000' })); assert.equal(x.of('owed:kiran'), -700, 'each side is counted for itself');
});
test('a name with a second name is asked about before a debt goes to somebody new', async () => {
  const said = 'Kiran Rao paid me back 500', acts = A('receive', { who: 'Kiran Rao', amount: '500' }), people = (e: Host) => e.store.things('person').filter((p) => /^Kiran/.test(p.name)).map((p) => p.name);
  const x = start(); await x.say('Kiran owes me 500', lend('500')); const t = await x.say(said, acts); assert.equal(t.state, 'asking'); assert.equal(t.question!.text, 'Is Kiran Rao the Kiran you told me about?'); await x.e.run({ do: 'choose', turn: t.id, key: 'same' }); assert.equal(x.of('owed:kiran'), 0); assert.deepEqual(people(x.e), ['Kiran Rao']);
  const y = start(); await y.say('Kiran owes me 500', lend('500')); const n = await y.say('Lent Kiran Rao 300', lend('300', 'Kiran Rao')); await y.e.run({ do: 'choose', turn: n.id, key: 'new' }); assert.equal(y.of('owed:kiran'), 500); assert.deepEqual(people(y.e).sort(), ['Kiran', 'Kiran Rao']);
});
test('"Paid Kiran 1500", read on the device alone, lowers what is owed to Kiran', async () => {
  const x = start(); await x.say('I owe Kiran 4000', borrow('4000')); await x.e.run({ do: 'connect', source: 'model', on: false }); const t = await x.say('Paid Kiran 1500'); assert.equal(t.state, 'done'); assert.equal(x.of('owed:kiran'), -2500);
  await x.say('Paid 90 for tea'); assert.equal(x.sum('food'), 90);
});
test('a rent that was paid before its day is not due once more, and the next one is', async () => {
  const rent = (more: Partial<Act> = {}) => A('spend', { what: 'rent', amount: '22,000', ...more }), monthly = rent({ day: '2026-12-20', repeat: 'monthly' });
  const due = (e: Host, a: string, b: string) => e.store.between(a, b).filter((h) => h.state === 'planned' && e.store.find(h.thing)?.name === 'Rent').map((h) => h.when.day), free = async (e: Host) => (await e.once('haveOwe', {})).free?.text;
  const x = start(); await x.say('My account has 80000', has('80000')); await x.say('Rent is 22,000 on the 20th every month', monthly); x.wait(24 * 60);
  const bike = start(); await bike.say('Rent is 22,000 on the 20th every month', monthly); await bike.say('Paid 300 for rent of a bike', A('spend', { what: 'rent of a bike', amount: '300' })); assert.deepEqual(due(bike.e, '2026-12-01', '2026-12-31'), ['2026-12-20'], 'another rent is another payment');
  await x.say('Paid the rent, 22,000', rent({ what: 'the rent' }));
  assert.deepEqual(due(x.e, '2026-12-01', '2027-01-31'), ['2027-01-20']); assert.equal(x.of('account'), 58_000); assert.equal(await free(x.e), 'Not promised yet: ₹36,000');
  const y = start(); await y.say('My account has 80000', has('80000')); await y.say('Rent is 22,000 on the 20th every month', monthly); const t = await y.say('Paid the rent, 23,000', rent({ amount: '23,000' })); assert.equal(y.of('account'), 57_000, 'what was paid is what was said'); assert.deepEqual(due(y.e, '2026-12-01', '2026-12-31'), []);
  await y.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(due(y.e, '2026-12-01', '2026-12-31'), ['2026-12-20']); assert.equal(y.of('account'), 80_000);
});
test('what is put into a fund or taken out of it is not what it holds', async () => {
  const log = (amount: string, what = 'trip fund') => A('log', { what, amount }), fund = (e: Host) => { const t = e.store.things('line').find((x) => x.line!.kind === 'fund')!; return balance(e.store, t, e.ctx().today)! / 100; };
  const x = start(); await x.say('My account has 80000', has('80000')); await x.say('Save 60,000 for a trip by March', A('goal', { what: 'trip', amount: '60,000', day: '2027-03' })); await x.say('The trip fund has 20,000', log('20,000')); x.wait(60);
  const t = await x.say('Added 5,000 to the trip fund', log('5,000')); assert.equal(t.line, '₹5,000 into Trip fund, today.'); assert.deepEqual([fund(x.e), x.of('account')], [25_000, 75_000]);
  const out = await x.say('Took 2,000 out of the trip fund', log('2,000')); assert.equal(out.line, '₹2,000 out of Trip fund, today.'); assert.deepEqual([fund(x.e), x.of('account')], [23_000, 77_000]); x.wait(60);
  await x.say('The trip fund has 30,000 in it now', log('30,000')); assert.equal(fund(x.e), 30_000); await x.say('Withdrew 1,000 from my account', has('1,000')); assert.equal(x.of('account'), 76_000);
});
