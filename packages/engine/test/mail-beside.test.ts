// A question about a payment shows the mail it is about, and a name is clean, also in what was read earlier (the owner, 2 January 2027). Invented people, sums and addresses.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spending, type Happening, type Thing } from '@vidura/core';
import { cleanName, withoutAddress } from '@vidura/money/clean-name';
import { gmailReader, readBox } from '@vidura/money';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import { tag } from '../../money/src/text.ts';
import type { Host, Options } from '../src/host.ts';
import { createEngine } from './ai.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 29, 11, 12); type Mails = Parameters<typeof playGmail>[0]['mails'];
const person = async (name = 'Meera Rao'): Promise<Host> => {
  const e = createEngine({ sql: nodeSql(), me: 'me00', clock: () => NOW, random: (k: number) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {}, names: true } as unknown as Options), me = e.ctx().w.me;
  e.store.commit(me, [{ ...(e.store.find(me) ?? { id: me, role: 'person', by: me, via: 'said' }), name } as Thing]); await e.run({ do: 'connect', source: 'mail', on: true }); return e;
};
const reads = async (e: Host, mails: Mails, me?: string) => { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails }); return e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, me, from: NOW } }); };
const bell = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.asks?.paper === 'mail'), pick = (e: Host, key: string, option: string) => e.run({ do: 'paper', paper: 'mail', key, option });
let n = 0xabc; const as = (m: Mails[number], id = `19a0c0de0000${(++n).toString(16)}`): Mails[number] => ({ ...m, id: `mail:${id}` });
const cells = (sum: string, who: string, day: string) => mail('hdfc', `Dear Customer,\n\nRs. ${sum} has been credited to your account **1111 on ${day}.\n\nSender: ${who}\n\nUPI Reference No.: 6000000${String(++n).padStart(5, '0')}`);
const pays = (sum: string, who: string, day: string, to = 'lamp@oksample') => mail('hdfc', `Rs.${sum} is debited from your account ending 1111 towards VPA ${to} (${who}) on ${day}. UPI transaction reference no.: 6000000${String(++n).padStart(5, '0')}.`);
/** As a reader before today left it on record. */
const before = (e: Host, was: string, text: string) => { for (const h of [...e.store.haps()].filter((x) => x.text === was)) e.store.commit('vidura', [{ ...h, text } as Happening]); };
const income = (e: Host) => [...e.store.touching('money-in')].filter((h) => !h.gone).length;

test('a name ends before the address and before whatever names the address', () => {
  for (const [a, b] of [['Meera Rao (vpa', 'Meera Rao'], ['Meera Rao [UPI ID:', 'Meera Rao'], ['MEERA RAO (A/c', 'MEERA RAO'], ['Meera Rao, UPI ID', 'Meera Rao'], ['Meera Rao - VPA', 'Meera Rao'], ['Meera Rao (', 'Meera Rao'], ['Meera Rao, a/c no.', 'Meera Rao'],
    // These are names.
    ['Tea Sample (Pune)', 'Tea Sample (Pune)'], ['Hotel Phone House', 'Hotel Phone House'], ['Arjun', 'Arjun'], ['Casino', 'Casino'], ['Savings Account', 'Savings Account'], ['UPI', 'UPI'], ['Mac', 'Mac'], ['मीरा राव', 'मीरा राव']] as const) assert.equal(cleanName(a), b);
  assert.equal(withoutAddress('MEERA RAO (VPA: meera@oksample)'), 'MEERA RAO'); assert.equal(withoutAddress('meera@oksample (Meera Rao)'), 'meera@oksample (Meera Rao)');
});
test('the question shows the sentence of each payment’s mail and its id in Gmail, the newest first, and plain answers', async () => {
  const e = await person('Meera'), a = as(cells('80000.00', 'MEERA RAO (VPA: meera@oksample)', '14-11-26')), b = as(cells('700.00', 'MEERA RAO (VPA: meera@oksample)', '10-11-26'), '41'); await reads(e, [b, a]);
  const [q] = await bell(e); assert.equal(q.title, 'Is Meera Rao you?'); assert.deepEqual(q.asks!.shown, ['₹80,000 from Meera Rao, Sat 14 Nov', '₹700 from Meera Rao, Tue 10 Nov']);
  assert.equal(q.asks!.mails!.length, 2); assert.match(q.asks!.mails![0]!.words!, /^(?:Dear Customer, )?Rs\. 80000\.00 has been credited/); assert.equal(`mail:${q.asks!.mails![0]!.gmail}`, a.id); assert.equal(q.asks!.mails![1]!.gmail, undefined, 'an id that Gmail does not write is no link'); assert.match(q.asks!.mails![1]!.words!, /700\.00/);
  assert.deepEqual(q.asks!.options.map((o) => o.label), ['Yes, from another account of mine', 'Yes, from an investment of mine', 'No, somebody else']);
  assert.deepEqual((await e.once('reads', {})).rows.find((r) => r.source === 'mail')!.asks!.mails, q.asks!.mails, 'the same on the page of money');
  const pay = [...e.store.haps()].find((h) => h.from?.[0]?.id === a.id)!, v = await e.once('line', { id: pay.id }); assert.equal(v.title, 'Meera Rao'); assert.deepEqual(v.mails, [q.asks!.mails![0]]);
});
test('what has no mail shows none', async () => {
  const e = await person(); await reads(e, [as(pays('900.00', 'LAMP SAMPLE', '10-12-26'))]); const was = [...e.store.haps()].find((h) => h.text === 'Lamp Sample')!; e.store.commit(e.ctx().w.me, [{ ...was, id: 'said00', via: 'said', from: [{ id: 'x', as: 'said' }] } as Happening]); assert.ok((await e.once('line', { id: 'said00' })).title); assert.equal((await e.once('line', { id: 'said00' })).mails, undefined);
});
test('a name that was read with a leftover is shown clean everywhere, and is known for the person’s own', async () => {
  const e = await person(); await reads(e, [as(cells('80000.00', 'ASHA SAMPLE (VPA: asha@oksample)', '14-12-26'))]); before(e, 'Asha Sample', 'Asha Sample (vpa');
  const pay = [...e.store.haps()].find((h) => h.text === 'Asha Sample (vpa')!; assert.equal((await e.once('line', { id: pay.id })).title, 'Asha Sample'); assert.equal((await e.once('track', { page: 'money' })).last!.rows[0].name, 'Asha Sample'); assert.equal((await e.once('entries', { month: '2026-12' })).groups[0].rows[0].name, 'Asha Sample');
  const f = await person(); await reads(f, [as(cells('900.00', 'MEERA RAO (VPA: meera@oksample)', '14-12-26'))]); assert.equal(income(f), 0); assert.equal((await bell(f))[0].title, 'A payment came from your own name. What is that account?');
});
test('an answer about a place still holds for payments whose name had the leftover, and for the next ones', async () => {
  for (const [option, counts] of [['own', 0], ['other', 3]] as const) {
    const e = await person('Meera'), one = (day: string) => as(cells('900.00', 'MEERA RAO (VPA: meera@oksample)', day)); await reads(e, [one('10-12-26'), one('12-12-26')]); before(e, 'Meera Rao', 'Meera Rao (vpa');
    await pick(e, (await bell(e))[0].asks!.key, option); await reads(e, [one('20-12-26')]); assert.deepEqual(await bell(e), [], option); assert.equal(income(e), counts, option);
  }
});
test('an answer about a name that was kept under the leftover still sorts earlier and later payments', async () => {
  const e = await person(); await reads(e, [as(pays('900.00', 'LAMP SAMPLE', '10-12-26'))]); before(e, 'Lamp Sample', 'Lamp Sample (vpa'); const me = e.ctx().w.me;
  const ask = (await e.once('track', { page: 'money' })).name!; assert.equal(ask.asks.title, 'What did you pay Lamp Sample for?'); assert.match(ask.asks.mails![0]!.words!, /900\.00/); await e.run({ do: 'paper', paper: 'names', key: ask.asks.key, option: ask.asks.options[0].key });
  // Only the record that an earlier version would have written stays.
  const all = [...e.store.things('service')].filter((t) => t.id.startsWith('payee:') && t.serves), to = all[0].serves!, old = [`lamp@oksample|lamp|INR`, `.@oksample|lamp sample vpa|INR`, `lamp@oksample|lamp sample vpa|INR`, '|lamp sample vpa|INR'].map((k) => `payee:${tag(k)}`); assert.ok(all.some((t) => old.includes(t.id)), 'the old key is among them');
  e.store.commit(me, all.filter((t) => t.id !== `payee:${tag('|lamp sample vpa|INR')}`).map((t) => ({ id: t.id, gone: true as const }))); await reads(e, [as(pays('50.00', 'LAMP SAMPLE', '20-12-26', 'lamp@oksample'))]);
  const late = [...e.store.haps()].find((h) => h.effects.some((x) => x.n === 5_000))!; assert.ok(late.effects.some((x) => x.thing === to), 'the next one goes there too'); assert.equal(spending(e.store, '2026-12-01', '2026-12-31').total, 95_000);
});
test('a name question about several payments has the newest mail in it, and the others to unfold', async () => {
  const e = await person(); await reads(e, [as(pays('900.00', 'LAMP SAMPLE', '10-12-26')), as(pays('300.00', 'LAMP SAMPLE', '20-12-26')), as(pays('200.00', 'LAMP SAMPLE', '12-12-26'))]); const { asks } = (await e.once('track', { page: 'money' })).name!;
  assert.match(asks.mails![0]!.words!, /300\.00/); assert.equal(asks.rest!.label, 'Show the 2 others'); assert.deepEqual(asks.rest!.rows, ['₹200, Sat 12', '₹900, Thu 10']); assert.match(asks.mails![1]!.words!, /200\.00/); assert.match(asks.mails![2]!.words!, /900\.00/);
});
test('opening a mail names the mailbox that it was read in, also for mails from before its address was kept, and the address goes when mail is stopped', async () => {
  const e = await person(), id = '19a0c0de0000aaa1', old = as(pays('900.00', 'LAMP SAMPLE', '10-12-26'), id), box = async () => (await e.once('track', { page: 'money' })).name?.asks.mails?.map((m) => m?.box), disk = () => JSON.stringify(e.ctx().sql!.all('SELECT * FROM kept')), A = 'meera@example.com', B = 'meera.work@example.com';
  await reads(e, [old]); assert.deepEqual(await box(), [undefined], 'nobody has learned it yet'); await reads(e, [old], 'no address'); assert.deepEqual(await box(), [undefined]);
  await reads(e, [old], A); assert.deepEqual(await box(), [A]); await reads(e, [old, as(pays('300.00', 'LAMP SAMPLE', '20-12-26'))], B); assert.deepEqual(await box(), [B, A], 'each opens where it was read');
  assert.ok(disk().includes(A)); assert.ok(!JSON.stringify([[...e.store.recs.values()], [...e.store.log.values()], e.ctx().sql!.all('SELECT * FROM rec'), e.ctx().sql!.all('SELECT * FROM log')]).includes('example.com'), 'it is in no record, so it goes to no server and no other device');
  await e.run({ do: 'connect', source: 'mail', on: false }); assert.ok(!disk().includes('example.com')); assert.deepEqual((await e.once('line', { id: [...e.store.haps()].find((h) => h.from?.[0]?.id === `mail:${id}`)!.id })).mails!.map((m) => [m.gmail, m.box]), [[undefined, undefined]], 'the sentence stays, and after a stop nothing asks Google for a new yes');
});
