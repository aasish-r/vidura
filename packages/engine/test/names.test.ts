// One question at a time about a name that nobody sorted, and one answer for every payment to it (docs/decisions/280). From an empty app and mails of invented people to the sums on the page.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { newLinkSecret } from '@vidura/crypto';
import { type Happening, spending, type Thing } from '@vidura/core';
import { gmailReader, readBox } from '@vidura/money';
import { mail, mailbox, ME, playGmail } from '@vidura/money/fixtures';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import type { Host, Options } from '../src/host.ts';
import { life } from './acted.ts';
import { createEngine } from './ai.ts';
import { createEngine as plainEngine } from '../src/host.ts';
import { signed } from './hears.ts';
import { meeting } from './meeting.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 29, 11, 12);
type Mails = Parameters<typeof playGmail>[0]['mails'];
const person = async (more: Partial<Options> = {}): Promise<Host> => {
  const e = createEngine({ sql: nodeSql(), me: 'me00', clock: () => NOW, random: (k: number) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {}, names: true, ...more } as unknown as Options), me = e.ctx().w.me;
  e.store.commit(me, [{ ...(e.store.find(me) ?? { id: me, role: 'person', by: me, via: 'said' }), name: 'Meera Rao' } as Thing]); await e.run({ do: 'connect', source: 'mail', on: true }); return e;
};
const reads = async (e: Host, mails: Mails, from = NOW) => { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails }); return e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from } }); };
let ref = 800_000_000_000;
const pays = (n: number, to: string, who: string, day = '28-12-26') => mail('hdfc', `Rs.${n}.00 is debited from your account ending 1111 towards VPA ${to} (${who}) on ${day}. UPI transaction reference no.: ${++ref}.`);
const card = (n: number, shop: string, day = '10 Dec, 2026') => mail('hdfc', `Rs.${n}.00 is debited from your HDFC Bank Credit Card ending 7777 towards ${shop} on ${day} at 20:10:00.`);
const page = (e: Host) => e.once('track', { page: 'money' }), asked = async (e: Host) => (await page(e)).name, title = async (e: Host) => (await asked(e))?.asks.title;
const answer = async (e: Host, option: string, key?: string) => e.run({ do: 'paper', paper: 'names', key: key ?? (await asked(e))!.asks.key, option });
/** What stands on each line in December, in rupees. */
const sums = (e: Host) => Object.fromEntries(spending(e.store, '2026-12-01', '2026-12-31').by.filter((x) => x.v).map((x) => [x.t.name, x.v / 100]));
const entry = (e: Host, who: string, n?: number): Happening => [...e.store.haps()].find((h) => h.text === who && (n === undefined || h.effects.some((x) => x.n === n * 100)))!;
const sharma = () => [pays(1000, 'sharma@okbank', 'SHARMA STORES', '12-12-26'), pays(700, 'sharma@okbank', 'Sharma Stores', '20-12-26'), pays(300, 'sharma@okbank', 'SHARMA STORES')];

test('the name with the largest sum is asked about, one at a time, with what is needed to know it', async () => {
  const e = await person(); await reads(e, [...sharma(), pays(1500, 'lamps@okbank', 'Lamp Sample'), pays(90, 'nuts@okbank', 'Nut Sample')]); const q = (await asked(e))!;
  assert.equal(q.asks.title, 'What is Sharma Stores?'); assert.equal(q.asks.text, '3 payments, ₹2,000 together. The last one was yesterday.'); assert.equal(q.skip!.label, 'Skip');
  assert.deepEqual(q.asks.options.map((o) => o.label), ['Food', 'Travel', 'Bills', 'Shopping', 'Rent', 'Outings', 'Insurance', 'Health', 'Gift'], 'the kinds there are, and nobody is lent to who is not on record');
  assert.equal((await e.once('bell', {})).questions.length, 0, 'no bell'); assert.equal((await answer(e, 'food')).ok, true); assert.equal(await title(e), 'What did you pay Lamp Sample for?'); await answer(e, 'shopping'); assert.equal(await asked(e), undefined, 'ninety rupees are not worth a question');
  assert.deepEqual(sums(e), { Food: 2000, Shopping: 1500, 'Not sorted yet': 90 });
});
test('one answer sorts the earlier payments and the later ones, says what it did, and one Undo takes back exactly that', async () => {
  const e = await person(); await reads(e, [...sharma(), pays(600, 'lamps@okbank', 'Lamp Sample')]); const before = sums(e), lamp = (await asked(e))!.asks.key, d = await answer(e, 'food');
  assert.equal(d.line, '3 payments to Sharma Stores, ₹2,000, are now under “Food”. Later ones go there too.'); assert.deepEqual(sums(e), { Food: 2000, 'Not sorted yet': 600 });
  await e.run({ do: 'undo', change: d.change! }); assert.deepEqual(sums(e), before); assert.equal((await asked(e))!.asks.key, lamp, 'and it can be answered anew'); await answer(e, 'bills');
  await reads(e, [pays(50, 'sharma@okbank', 'SHARMA STORES', '29-12-26')]); assert.deepEqual(sums(e), { Bills: 2050, 'Not sorted yet': 600 });
});
test('the same address under another spelling is one name, and the same words without an address are too', async () => {
  const e = await person(); await reads(e, [pays(900, 'sharma@okbank', 'SHARMA STORES'), pays(400, 'sharma@okbank', 'SHARMA GENERAL'), card(250, 'SHARMA STORES')]); assert.match((await asked(e))!.asks.text, /^3 payments, ₹1,550 together/); await answer(e, 'food'); assert.deepEqual(sums(e), { Food: 1550 });
  await reads(e, [card(20, 'SHARMA STORES', '28 Dec, 2026')]); assert.deepEqual(sums(e), { Food: 1570 });
});
test('a name that looks the same and is not: another address, another word, and one address that takes money for many', async () => {
  const e = await person(); await reads(e, [pays(900, 'ramesh.a@okbank', 'Ramesh Sample'), pays(800, 'ramesh.b@oksample', 'Ramesh Sample'), pays(700, 'x1@okbank', 'Ramesh Lamps'), card(600, 'RAMESH SAMPLE'), pays(510, 'many@okpay', 'Tulip Sample'), pays(505, 'many@okpay', 'Cactus Sample')]);
  const q = (await asked(e))!; assert.equal(q.asks.text, 'One payment of ₹900, yesterday. You pay more than one Ramesh Sample. This is the one at sh.a@okbank.'); await answer(e, 'rent'); assert.deepEqual(sums(e), { Rent: 900, 'Not sorted yet': 3115 }, 'the other Ramesh, the lamps and the payment without an address stay');
  await reads(e, [pays(50, 'ramesh.b@oksample', 'Ramesh Sample'), pays(40, 'ramesh.a@okbank', 'Ramesh Sample'), pays(30, 'x1@okbank', 'Ramesh Lamps')]); assert.deepEqual(sums(e), { Rent: 940, 'Not sorted yet': 3195 }, 'and so do the later ones');
  await answer(e, 'gift', (await e.once('line', { id: entry(e, 'Tulip Sample').id })).name!.asks.key); assert.equal(sums(e).Gift, 510, 'two names at one address are two');
});
test('two whose hidden addresses end alike are two where one of them is shown whole', async () => {
  const e = await person(); await reads(e, [pays(900, 'a.kumar@okbank', 'Ramesh Sample'), pays(800, 'b.kumar@okbank', 'Ramesh Sample'), pays(700, '*****umar@okbank', 'Ramesh Sample')]); await answer(e, 'rent'); assert.deepEqual(sums(e), { Rent: 900, 'Not sorted yet': 1500 }); await reads(e, [pays(50, '*****umar@okbank', 'Ramesh Sample')]); assert.deepEqual(sums(e), { Rent: 900, 'Not sorted yet': 1550 }, 'nor a later one');
});
test('a skipped name stays unsorted, is not asked about again soon, and can be sorted from its entry', async () => {
  let now = NOW; const e = await person({ clock: () => now }); await reads(e, [...sharma(), pays(600, 'lamps@okbank', 'Lamp Sample')]); const d = await answer(e, 'skip'); assert.equal(d.line, 'Skipped. Sharma Stores stays under “Not sorted yet”. To sort it later, tap one of its payments.'); assert.equal(sums(e)['Not sorted yet'], 2600);
  assert.equal(await title(e), 'What did you pay Lamp Sample for?'); await answer(e, 'skip'); assert.equal(await asked(e), undefined); now += 40 * 864e5; await reads(e, [pays(900, 'sharma@okbank', 'SHARMA STORES', '06-02-27')], now); assert.equal(await asked(e), undefined, 'not after forty days, and not because more was paid');
  const q = (await e.once('line', { id: entry(e, 'Sharma Stores').id })).name!; assert.equal(q.skip, undefined); assert.equal(q.asks.title, 'What is Sharma Stores?'); await answer(e, 'food', q.asks.key); assert.deepEqual(sums(e), { Food: 2000, 'Not sorted yet': 600 });
  now += 55 * 864e5; await reads(e, [pays(900, 'lamps@okbank', 'Lamp Sample', '01-04-27')], now); assert.equal(await title(e), 'What did you pay Lamp Sample for?', 'after three months it may be asked once more');
});
test('what somebody sorted by hand stays, whatever is said of the name before or after', async () => {
  const e = await person(); await reads(e, sharma()); const one = entry(e, 'Sharma Stores', 700); await e.run({ do: 'edit', id: one.id, set: { into: 'gift' } }); assert.match((await asked(e))!.asks.text, /^2 payments, ₹1,300/); await answer(e, 'food'); assert.deepEqual(sums(e), { Food: 1300, Gift: 700 });
  const two = entry(e, 'Sharma Stores', 300); await e.run({ do: 'edit', id: two.id, set: { into: 'shopping' } }); const line = (await e.once('line', { id: entry(e, 'Sharma Stores', 1000).id })).name!; assert.equal(line.now!.text, 'You sorted all payments to Sharma Stores under “Food”.');
  assert.equal((await e.once('line', { id: two.id })).name, undefined, 'its page speaks of no answer'); await answer(e, 'bills', line.asks.key); assert.deepEqual(sums(e), { Bills: 1000, Gift: 700, Shopping: 300 }); await reads(e, [pays(50, 'sharma@okbank', 'SHARMA STORES')]); assert.deepEqual(sums(e), { Bills: 1050, Gift: 700, Shopping: 300 });
});
test('on its own page one payment alone can be sorted, and the others and the later ones stay as they are', async () => {
  const e = await person(); await reads(e, [pays(9000, 'asha@okbank', 'Asha Sample', '12-12-26'), pays(700, 'asha@okbank', 'Asha Sample')]); const at = async (n: number) => (await e.once('line', { id: entry(e, 'Asha Sample', n).id })).name!, q = await at(700); assert.equal(q.one!.label, 'Only this payment of ₹700', 'readers took “this” for the last of them all'); const d = await answer(e, `${q.one!.before}gift`, q.asks.key);
  assert.equal(d.line, 'This payment to Asha Sample, ₹700, is now under “Gift”. The others stay as they are.'); assert.deepEqual(sums(e), { Gift: 700, 'Not sorted yet': 9000 }); await reads(e, [pays(60, 'asha@okbank', 'Asha Sample')]); assert.deepEqual(sums(e), { Gift: 700, 'Not sorted yet': 9060 });
  await answer(e, 'rent'); assert.deepEqual(sums(e), { Gift: 700, Rent: 9060 }); const r = await at(60), x = await answer(e, `${r.one!.before}food`, r.asks.key); assert.deepEqual(sums(e), { Gift: 700, Rent: 9000, Food: 60 }); await e.run({ do: 'undo', change: x.change! }); assert.deepEqual(sums(e), { Gift: 700, Rent: 9060 });
});
test('their own name, a card bill and a payment whose payee the bank does not name are never asked about here', async () => {
  const e = await person(); await reads(e, [pays(9000, '*****2222@examplebank', 'Meera Rao'), pays(3000, 'cred.club@oksample', 'CRED Club'), pays(800, 'lamps@okbank', 'Lamp Sample'), mail('hdfc', 'Rs.4000.00 has been debited from your account ending 1111 on 20-12-26.')]);
  assert.equal(await asked(e), undefined, 'the question about their own name comes first'); const q = (await e.once('bell', {})).questions[0]; await e.run({ do: 'paper', paper: 'mail', key: q.asks!.key, option: 'other' }); assert.equal(await title(e), 'What did you pay Lamp Sample for?');
  const bill = entry(e, 'CRED Club'), row = (await e.once('line', { id: bill.id })).mailed!.rows[0]; await e.run({ do: 'paper', paper: 'mail', key: row.key, option: row.option }); await answer(e, 'shopping'); assert.equal(await asked(e), undefined);
});
test('their own name on a statement, which own.ts does not read, is not asked about either', async () => {
  const e = await person(); await reads(e, [pays(90, 'nuts@okbank', 'Nut Sample')]); await e.once('entries', {}); const me = e.ctx().w.me, acct = entry(e, 'Nut Sample').effects.find((x) => x.n! < 0)!.thing, put = (id: string, text: string) => e.store.commit(me, [{ id, act: 'do', state: 'done', by: me, via: 'read', text, when: { day: '2026-12-27' }, from: [{ id: `file:${id}`, as: 'statement', words: `UPI ${text}` }], effects: [{ thing: acct, kind: 'moves', n: -700_000, unit: 'INR' }, { thing: 'unsorted', kind: 'moves', n: 700_000, unit: 'INR' }] } as Happening]);
  put('pay:own', 'Meera Rao'); assert.equal(await asked(e), undefined); put('pay:lamp', 'Lamp Sample'); assert.equal(await title(e), 'What did you pay Lamp Sample for?');
});
test('while mail is being read nothing is asked', async () => {
  const e = await person(); await reads(e, sharma()); assert.ok(await asked(e)); const piece = { from: NOW, facts: [], seen: [], opened: 0, others: 0, read: 10, of: 50 }; await e.run({ do: 'mail', read: { ...piece, more: true, end: 'more' } as never }); assert.equal(await asked(e), undefined); await e.run({ do: 'mail', read: { ...piece, end: 'all' } as never }); assert.ok(await asked(e));
});
test('somebody on record can have been lent it or paid back, for these payments alone, and it is no spending', async () => {
  const e = await person(), me = e.ctx().w.me; e.store.commit(me, [{ id: 'kiran', role: 'person', by: me, via: 'said', name: 'Kiran' } as Thing]); await reads(e, [pays(3000, 'kiran@okbank', 'Kiran Sample', '12-12-26'), pays(2000, 'kiran@okbank', 'Kiran Sample')]);
  const q = (await asked(e))!; assert.deepEqual(q.asks.options.slice(-2).map((o) => o.label), ['Lent to Kiran', 'Paid back to Kiran']); const d = await answer(e, 'lent:kiran'); assert.equal(d.line, '2 payments, ₹5,000: Kiran owes you that now, and I do not count them as spending. Later payments I ask about again.'); assert.deepEqual(sums(e), {}); const owes = (await e.once('haveOwe', {})).have.find((r) => r.name === 'Kiran owes you' || /Kiran/.test(r.name))!; assert.equal(owes.right, '₹5,000');
  await reads(e, [pays(800, 'kiran@okbank', 'Kiran Sample')]); assert.deepEqual(sums(e), { 'Not sorted yet': 800 }, 'nobody said what the next one is'); await e.run({ do: 'undo', change: d.change! }); assert.deepEqual(sums(e), { 'Not sorted yet': 5800 });
  const b = await answer(e, 'back:kiran'); assert.match(b.line!, /^3 payments, ₹5,800, paid back to Kiran\./); assert.deepEqual(sums(e), {}); assert.ok(!(await e.once('haveOwe', {})).have.some((r) => /Kiran/.test(r.name)), 'a debt that nobody had told of does not turn round'); assert.ok(![...e.store.haps()].some((h) => h.effects.some((x) => x.thing.startsWith('owed:') && x.n)));
});
test('rent stands first where the same sum goes there once a month, and nothing else is moved up without a reason', async () => {
  const e = await person(); await reads(e, [pays(8000, 'asha@okbank', 'Asha Sample', '03-11-26'), pays(8000, 'asha@okbank', 'Asha Sample', '03-12-26')]); assert.equal((await asked(e))!.asks.options[0].label, 'Rent'); await answer(e, 'skip');
});
test('in words: a payment that is said goes where its name was sorted, one that is put right by itself stays so, and no name goes to the AI because of an answer', async () => {
  const l = await life('2026-12-29T16:42', { sql: nodeSql(), mail: {}, names: true }), { e } = l; await e.run({ do: 'connect', source: 'mail', on: true }); await reads(e, sharma(), l.t.now); const people = [...e.store.things('person')].length; await answer(e, 'bills');
  await l.say('Paid 250 at Sharma Stores', [{ do: 'spend', what: 'Sharma Stores', sum: '250' }]); assert.deepEqual(sums(e), { Bills: 2250 }); await l.say('Paid 40 for tea', [{ do: 'spend', what: 'tea', sum: '40' }]); assert.ok(l.sent.length >= 2); assert.doesNotMatch(JSON.stringify(l.sent.at(0)!.input).replace('Paid 250 at Sharma Stores', ''), /sharma/i); assert.equal([...e.store.things('person')].length, people, 'and nobody is put on record as a person');
});
test('"it was travel", said on the page of one payment, is by hand: the answer about its name no longer moves it', async () => {
  const e = await person({ relay: (async (job: string, input: never) => (job === 'act' ? { ok: true, out: { acts: signed([{ do: 'correct', what: 'travel' }], input), sure: true } } : { ok: false, why: 'late' })) as never }); await e.run({ do: 'connect', source: 'model', on: true }); await reads(e, sharma()); await answer(e, 'food');
  const one = entry(e, 'Sharma Stores', 700), key = (await e.once('line', { id: one.id })).name!.asks.key; await e.say('it was travel', { to: 'line', id: one.id }); await e.idle(); assert.deepEqual(sums(e), { Food: 1300, Travel: 700 }); await answer(e, 'bills', key); assert.deepEqual(sums(e), { Bills: 1300, Travel: 700 });
});
test('mail is stopped and its entries are taken out: those that an answer sorted go too', async () => {
  const e = await person(); await reads(e, sharma()); await answer(e, 'food'); await e.run({ do: 'connect', source: 'mail', on: false }); await e.run({ do: 'paper', paper: 'mail', key: 'left', option: 'forget' }); assert.deepEqual(sums(e), {});
});
test('switched off nothing is asked, and what another device sorted still holds', async () => {
  const e = await person({ names: undefined }); await reads(e, sharma()); await e.once('entries', {}); assert.equal(await asked(e), undefined); assert.equal((await e.once('line', { id: entry(e, 'Sharma Stores').id })).name, undefined);
});

// ---- two devices
const open: (() => void)[] = []; after(() => { for (const stop of open) stop(); });
async function two() {
  const t = { time: NOW }, server = new MemoryServer(() => t.time), m = meeting(), all = await Promise.all([0, 1].map(async () => {
    const e = plainEngine({ clock: () => ++t.time, random: (x: number) => crypto.getRandomValues(new Uint8Array(x)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {}, names: true } as unknown as Options); open.push(() => e.stop());
    const kept = new Map<string, Uint8Array>(), seeds: Seeds = { load: async (w: string) => (kept.get(w) ?? null) as never, save: async (w: string, s: Uint8Array) => { kept.set(w, s); } }, net = { cut: false };
    const v = await e.vault({ seeds, host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, later) => { m.heard(call, later); if (net.cut) throw new Offline('cut'); }) }); return { e, net, v };
  }));
  const meet = async () => { for (const d of all) d.net.cut = false; for (let i = 0; i < 6; i++) for (const d of all) { await d.v.go(); await d.e.idle(); await new Promise((yes) => { setTimeout(yes, 2); }); await d.e.idle(); } assert.equal(all[0].e.store.face(), all[1].e.store.face(), 'the same records on both'); for (const d of all) d.net.cut = true; };
  await all[0].v.account.begin(server.invite()); await all[0].v.go(); await all[0].v.account.newPaper(); await all[0].v.account.wroteDown(); const s = newLinkSecret(), [old, fresh] = await Promise.all([all[0].v.account.linkOther(s), all[1].v.account.linkHere(s)]); await Promise.all([old.letIn(), fresh.come()]); await meet();
  return { a: all[0].e, b: all[1].e, meet, now: () => t.time };
}
test('two devices that answer differently: the later answer holds for all of them, also for a payment that only one had read', async () => {
  const { a, b, meet, now } = await two(); await a.run({ do: 'connect', source: 'mail', on: true }); const first = sharma(); await reads(a, first, now()); await meet(); await reads(a, [...first, pays(50, 'sharma@okbank', 'SHARMA STORES', '29-12-26')], now());
  await answer(a, 'food'); await answer(b, 'shopping'); assert.equal(sums(a).Food, 2050); assert.equal(sums(b).Shopping, 2000); await meet(); for (const e of [a, b]) assert.deepEqual(sums(e), { Shopping: 2050 });
});
test('two devices: what one sorted by hand is not changed by the other\'s answer, also when that came later', async () => {
  const { a, b, meet, now } = await two(); await a.run({ do: 'connect', source: 'mail', on: true }); await reads(a, sharma(), now()); await meet(); await a.run({ do: 'edit', id: entry(a, 'Sharma Stores', 700).id, set: { into: 'gift' } }); await answer(b, 'food'); await meet(); for (const e of [a, b]) assert.deepEqual(sums(e), { Food: 1300, Gift: 700 });
});

test('how much of an invented mailbox is left unsorted after one, three and five answers', async () => {
  const e = await person(), { mails } = mailbox(NOW), more = ([['Sharma Stores', 9, 640], ['Kaveri Traders', 4, 1250], ['Asha Sample', 2, 2000], ['Lotus Sample', 5, 210], ['Divya Sample', 1, 3500], ['Banyan Sample', 6, 95], ['Tulip Sample', 3, 130], ['Neem Sample', 8, 45], ['Cactus Sample', 1, 760], ['Peepal Sample', 2, 180]] as const).flatMap(([who, n, sum], k) => Array.from({ length: n }, (_, i) => pays(sum + i * 7, `${who.split(' ')[0].toLowerCase()}${k}@oksample`, who, `${String(28 - i * 3).padStart(2, '0')}-12-26`)));
  await reads(e, [...mails as unknown as Mails, ...more]); const open = async () => (await e.once('bell', {})).questions.find((x) => x.asks?.paper === 'mail'); for (let q = await open(); q; q = await open()) await e.run({ do: 'paper', paper: 'mail', key: q.asks!.key, option: 'right' });
  const left = () => { let n = 0, sum = 0, all = 0, whole = 0; for (const h of e.store.haps()) for (const x of h.effects) if (x.kind === 'moves' && x.n! > 0 && e.store.find(x.thing)?.line?.kind === 'spend') { all++; whole += x.n!; if (/^unsorted/.test(x.thing)) { n++; sum += x.n!; } } return [n, all, Math.round(sum / whole * 1000) / 10]; };
  const at = [left()], asks: string[] = []; for (let i = 0; i < 5; i++) { const q = await asked(e); if (q) { asks.push(q.asks.title!); await answer(e, 'bills'); } at.push(left()); } if (process.env.SHOW) console.log(asks, at); assert.ok(at[0][0] > 0); assert.ok(at[1][2] < at[0][2]); assert.deepEqual(asks.slice(0, 2), ['What did you pay Rent Sample for?', 'What did you pay Kiran for?']); assert.ok(at[5][2] < at[3][2] && at[3][2] < at[1][2]);
});
