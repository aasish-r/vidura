// Money that only moves between one's own pockets is no spending, and a card's bill is not counted twice (docs/decisions/276). From an empty app and mails of invented people through to the page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spending, type Thing } from '@vidura/core';
import { gmailReader, readBox } from '@vidura/money';
import { nameFits, placeIn } from '../../money/src/own.ts';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import type { Host, Options } from '../src/host.ts';
import { createEngine } from './ai.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 29, 11, 12);
type Mails = Parameters<typeof playGmail>[0]['mails'];
/** Somebody new, with mail switched on. `name`: what stands on their own record. */
const person = async (name = 'Meera Rao'): Promise<Host> => {
  const e = createEngine({ sql: nodeSql(), me: 'me00', clock: () => NOW, random: (k: number) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {} } as unknown as Options), me = e.ctx().w.me;
  e.store.commit(me, [{ ...(e.store.find(me) ?? { id: me, role: 'person', by: me, via: 'said' }), name } as Thing]); await e.run({ do: 'connect', source: 'mail', on: true }); return e;
};
const reads = async (e: Host, mails: Mails) => { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails }); return e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from: NOW } }); };
const bell = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.asks?.paper === 'mail'), pick = (e: Host, key: string, option: string) => e.run({ do: 'paper', paper: 'mail', key, option });
const spent = (e: Host) => (spending(e.store, '2026-12-01', '2026-12-31').total ?? 0) / 100, page = async (e: Host) => e.once('track', { page: 'money' });
let ref = 600_000_000_000;
const pays = (n: string, to: string, who: string, day = '28-12-26', r = ++ref, bank = 'hdfc', ends = '1111') => mail(bank, `Rs.${n} is debited from your account ending ${ends} towards VPA ${to} (${who}) on ${day}. UPI transaction reference no.: ${r}.`);
const comes = (n: string, who: string, day = '28-12-26', r?: number, bank = 'icici', ends = '9999') => mail(bank, `Rs.${n} has been credited to your account ending ${ends} from ${who} on ${day}.${r ? ` UPI transaction reference no.: ${r}.` : ''}`);
const card = (n: string, shop: string, day: string, ends = '7777') => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending ${ends} towards ${shop} on ${day} at 20:10:00.`);

test('whose name it is: the whole name in any order is theirs, a part of it is asked about, and a sister with the same family name is somebody else', () => {
  for (const [a, b, is] of [['Meera Rao', 'RAO MEERA', 'yes'], ['Meera Rao', 'Ms. Meera Rao', 'yes'], ['Meera Rao', 'Asha Rao', 'no'], ['Meera Rao', 'Rao Stores', 'no'], ['Meera', 'Meera Rao', 'maybe'], ['Meera Rao', 'M Rao', 'maybe'], ['Meera Rao', 'Meera R', 'maybe'], ['Meera Anil Rao', 'Meera Rao', 'maybe'], ['', 'Meera Rao', 'no'], ['Meera Rao', 'Kiran', 'no'], ['Meera Rao', 'Anil Kumar Rao', 'no']] as const) assert.equal(nameFits(a, b), is, `${a} / ${b}`);
  assert.equal(placeIn('towards VPA *****2222@examplebank (Meera Rao) on'), '2222@examplebank'); assert.equal(placeIn('to meera.rao@okbank'), '.rao@okbank'); assert.equal(placeIn('to a/c XX9921 from your account ending 1111', ['1111']), 'ending 9921'); assert.equal(placeIn('write to help@bank.example now'), undefined);
});
test('a payment to their own name is no spending, stands there, and is asked about once for each place, with what is needed to answer', async () => {
  const e = await person(); await reads(e, [pays('2500.00', '*****2222@examplebank', 'Meera Rao'), pays('700.00', '*****2222@examplebank', 'MEERA RAO', '20-12-26'), pays('90.00', '*****33@oksample', 'Asha Rao'), pays('60.00', '*****44@oksample', 'Tea Sample')]);
  assert.equal(spent(e), 150, 'hers alone is left out, and her sister\'s is not'); const [q, ...more] = await bell(e); assert.equal(more.length, 0);
  assert.equal(q.title, '2 payments went to your own name. What is that account?'); assert.equal(q.asks!.text, 'The mails show only this of where the money went: 2222@examplebank. It is the end of a UPI address, and your bank’s app has the whole of it. I do not count them as spending.'); assert.deepEqual(q.asks!.shown, ['₹2,500 to Meera Rao, yesterday', '₹700 to Meera Rao, Sun 20']); assert.deepEqual(q.asks!.options.map((o) => o.label), ['Another account of mine', 'An investment of mine', 'Something else. Count it as spending']);
  const row = (await e.once('reads', {})).rows.find((r) => r.source === 'mail')!; assert.equal(row.waits, q.title); const last = (await page(e)).last!.rows; assert.ok(last.some((r) => r.name === 'Meera Rao' && r.right === '₹2,500' && r.note === 'your own money, yesterday'), 'visible, and told apart');
  await pick(e, q.asks!.key, 'own'); assert.deepEqual(await bell(e), []); assert.equal(spent(e), 150); await reads(e, [pays('40.00', '*****2222@examplebank', 'Meera Rao')]); assert.deepEqual(await bell(e), [], 'asked once'); assert.equal(spent(e), 150);
  await reads(e, [pays('80.00', '*****5555@otherbank', 'Meera Rao')]); assert.equal((await bell(e)).length, 1, 'another place is another question'); assert.equal(spent(e), 150);
});
test('an investment is put away: what was sent there less what came back, never income, and never called its worth', async () => {
  const e = await person(); await reads(e, [pays('5000.00', '*****2222@examplebank', 'Meera Rao', '10-12-26'), pays('3000.00', '*****2222@examplebank', 'Meera Rao', '20-12-26')]); await pick(e, (await bell(e))[0].asks!.key, 'invest');
  const lane = async () => (await page(e)).groups[0].cards.find((k) => k.name.startsWith('Investment'))!; assert.deepEqual([(await lane()).value, (await lane()).note], ['₹8,000', 'sent there, not its worth today']); assert.equal(spent(e), 0);
  // What comes back names no place. That is asked, and the investment is among the answers.
  await reads(e, [mail('hdfc', 'Rs.1000.00 has been credited to your account ending 1111 from MEERA RAO on 27-12-26.')]); const [q] = await bell(e); assert.equal(q.title, 'A payment came from your own name. What is that account?'); assert.match(q.asks!.text, /^The sentence I kept of the mail does not show which account it came from\. I do not count it as income\.$/); assert.deepEqual(q.asks!.options.map((o) => o.label), ['My investment (2222@examplebank)', 'Another account of mine', 'Something else. Count it as income']); const back = q.asks!.options[0]; await pick(e, q.asks!.key, back.key);
  assert.equal((await lane()).value, '₹7,000'); assert.ok(!e.store.find('money-in') || ![...e.store.touching('money-in')].some((h) => !('gone' in h && h.gone)), 'no income');
});
test('the answer holds for what went there before, and can be changed on the page of the account, which the payment opens', async () => {
  const e = await person(); await reads(e, [pays('2500.00', '*****2222@examplebank', 'Meera Rao')]); const key = (await bell(e))[0].asks!.key, d = await pick(e, key, 'other'); assert.equal(spent(e), 2_500); await e.run({ do: 'undo', change: d.change! }); assert.equal(spent(e), 0); assert.equal((await bell(e)).length, 1); await pick(e, key, 'other');
  const pay = [...e.store.haps()].find((h) => h.text === 'Meera Rao')!, link = (await e.once('line', { id: pay.id })).links!.find((r) => r.id === key)!; assert.ok(link); const at = (await e.once('line', { id: key })).mailed!.rows[0]; assert.match(at.text, /count like any other/); const again = await pick(e, at.key, at.option); assert.ok(again.asks); assert.equal(spent(e), 0); await pick(e, key, 'invest'); assert.equal(spent(e), 0); assert.deepEqual(await bell(e), []);
});
test('somebody who never told their name: the bank writes it beside their address, and that is enough', async () => {
  const to = (m: Mails[number], name: string): Mails[number] => ({ ...m, headers: m.headers.map(([k, v]) => [k, k === 'To' ? `${name} <${ME}>` : v] as [string, string]) }), e = await person(''); await reads(e, [to(pays('2500.00', '*****2222@examplebank', 'Meera Rao'), '"MEERA RAO"')]); assert.equal(spent(e), 0); assert.equal((await bell(e)).length, 1);
  const f = await person(''); await reads(f, [to(pays('2500.00', '*****2222@examplebank', 'Meera Rao'), 'Valued Customer')]); assert.equal(spent(f), 2_500, 'nobody knows that it is theirs'); assert.deepEqual(await bell(f), []);
});
test('a name that is only a part of theirs is asked about, and counts until then', async () => {
  const e = await person('Meera'); await reads(e, [pays('2500.00', '*****2222@examplebank', 'Meera Rao')]); assert.equal(spent(e), 2_500); const [q] = await bell(e); assert.equal(q.title, 'Is Meera Rao you?'); assert.match(q.asks!.text, /Until you tell me, I count it as spending\. If it is your own money that moved, I do not\./); assert.deepEqual(q.asks!.options.map((o) => o.label), ['Yes, to another account of mine', 'Yes, to an investment of mine', 'No, somebody else']); await pick(e, q.asks!.key, 'own'); assert.equal(spent(e), 0);
  const f = await person('Meera'); await reads(f, [pays('2500.00', '*****2222@examplebank', 'Meera Rao')]); await pick(f, (await bell(f))[0].asks!.key, 'other'); await reads(f, [pays('100.00', '*****2222@examplebank', 'Meera Rao')]); assert.equal(spent(f), 2_600); assert.deepEqual(await bell(f), []);
});
test('where the other account is known and tells of the same number, it is one transfer and nobody is asked, now or for the next one', async () => {
  for (const order of [[0, 1], [1, 0]]) for (const apart of [false, true]) {
    const e = await person(), both = [pays('2500.00', '*****2222@examplebank', 'Meera Rao', '28-12-26', 600000000777), comes('2500.00', 'MEERA RAO', '28-12-26', 600000000777)], mails = order.map((i) => both[i]); if (apart) for (const m of mails) await reads(e, [m]); else await reads(e, mails);
    const all = [...e.store.haps()].filter((h) => h.act === 'do'); assert.equal(all.length, 1, `${order} ${apart}`); assert.equal(spent(e), 0); assert.deepEqual(await bell(e), []);
    await reads(e, [pays('300.00', '*****2222@examplebank', 'Meera Rao', '29-12-26')]); assert.equal(spent(e), 0); assert.deepEqual(await bell(e), [], 'the place is known by now'); await reads(e, [comes('300.00', 'MEERA RAO', '29-12-26')]); assert.equal([...e.store.haps()].filter((h) => h.act === 'do').length, 2, 'and its other half is no second one');
  }
});
test('a card\'s bill is not counted beside the purchases on it, and counts as what it is where they are not known, until they are', async () => {
  const bill = () => pays('3000.00', 'cred.club@oksample', 'CRED Club'), e = await person(); await reads(e, [bill()]); assert.equal(spent(e), 3_000, 'it does not vanish'); const v = await page(e); assert.ok(v.went!.bars.some((b) => b.label === 'Card bills')); assert.match(v.went!.note!, /I do not know what was bought with that card/);
  await reads(e, [card('1800.00', 'SHOP SAMPLE', '10 Dec, 2026'), card('1200.00', 'BOOK SAMPLE', '12 Dec, 2026')]); assert.equal(spent(e), 3_000, 'the purchases, and not both'); assert.equal((await page(e)).went!.note, undefined);
  const f = await person(); await reads(f, [card('1800.00', 'SHOP SAMPLE', '10 Dec, 2026'), bill()]); assert.equal(spent(f), 1_800);
  // One can pay other things there.
  const pay = [...f.store.haps()].find((h) => /cred/i.test(h.text ?? ''))!, row = (await f.once('line', { id: pay.id })).mailed!.rows[0]; assert.match(row.text, /I count the purchases on the card and not the bill/); assert.ok((await pick(f, row.key, row.option)).ok); assert.equal(spent(f), 4_800); await reads(f, [card('10.00', 'PEN SAMPLE', '28 Dec, 2026')]); assert.equal(spent(f), 4_810, 'and it stays so');
});
