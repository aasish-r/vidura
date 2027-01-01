// Which account a bank's mail is about (docs/decisions/275): asked only where it is open, and then with what is needed to answer. Each way begins on an empty app and goes through to the page. Mails, people and sums are invented.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leg } from '../../money/src/draft.ts';
import { spending, type Thing } from '@vidura/core';
import { gmailReader, readBox } from '@vidura/money';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import type { Done } from '../src/api.ts';
import type { Host, Options } from '../src/host.ts';
import type { MailBody } from '../src/phone.ts';
import { keep, kept } from '../src/saved.ts';
import { createEngine } from './ai.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 29, 11, 12);
const empty = (more: Partial<Options> = {}): Host => createEngine({ sql: nodeSql(), me: 'me00', clock: () => NOW, random: (k: number) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {}, ...more } as unknown as Options);
type Mails = Parameters<typeof playGmail>[0]['mails'];
const reads = async (e: Host, mails: Mails, more: Partial<MailBody> = {}): Promise<Done> => { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails }); return e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from: NOW, ...more } }); };
const on = (e: Host) => e.run({ do: 'connect', source: 'mail', on: true }), row = async (e: Host) => (await e.once('reads', {})).rows.find((r) => r.source === 'mail')!, bell = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.asks?.paper === 'mail');
const known = (e: Host, ...all: [string, string?][]) => e.store.commit(e.ctx().w.me, all.map(([name, ends]) => ({ id: `acc:${name}`, role: 'line', name, by: e.ctx().w.me, via: 'said', made: '2026-12-01T10:00', ...(ends ? { ends: [ends] } : {}), line: { kind: /card/i.test(name) ? 'loan' : 'account', unit: 'INR', shape: 'level' } }) as Thing));
const pick = (e: Host, key: string, option: string) => e.run({ do: 'paper', paper: 'mail', key, option });
/** HDFC names the account, or does not. */
const numbered = (n: string, shop: string, ends: string, day = '28-12-26') => mail('hdfc', `Rs.${n} has been debited from account **${ends} to VPA a@okbank ${shop} on ${day}.`), bare = (n: string, shop: string, day = '28-12-26') => mail('hdfc', `Rs.${n} has been debited from your account to VPA a@okbank ${shop} on ${day}.`);
const came = (n: string, who: string, day: string) => mail('hdfc', `Rs.${n} has been credited to your account from ${who} on ${day}.`), card = (n: string, shop: string, ends: string, day = '28 Dec, 2026') => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending ${ends} towards ${shop} on ${day} at 20:10:00.`);
/** What left or reached an account, by the name it has. */
const sumOn = (e: Host, name: string): number => { const t = [...e.store.things('line')].find((x) => x.name === name); assert.ok(t, name); return [...e.store.haps()].filter((h) => h.state === 'done').reduce((n, h) => n + leg(h, t.id, 'INR'), 0); };

test('an empty app: one account at the bank, and a mail without a number is filed there and not asked about, whichever of the two comes first', async () => {
  for (const order of [[0, 1], [1, 0]]) for (const pieces of [false, true]) {
    const e = empty(), mails = [numbered('450.00', 'ZOMATO SAMPLE', '1234'), bare('120.00', 'CHAI SAMPLE')]; await on(e); let d: Done | undefined;
    if (!pieces) d = await reads(e, order.map((i) => mails[i])); else { await reads(e, [mails[order[0]]], { more: true, end: 'later' }); d = await reads(e, [mails[order[1]]]); }
    assert.deepEqual(await bell(e), []); assert.equal((await row(e)).waits, undefined); assert.equal(sumOn(e, 'HDFC account ending 1234'), -57_000); assert.ok(d.ok); const { text, accounts } = (await row(e)).made!; assert.equal(text, 'I added this account, because your bank writes to you about it. If it is not yours, tap its name and then “Not mine”.'); assert.deepEqual(accounts.map((x) => x.name), ['HDFC account ending 1234']); assert.equal([...e.store.things('line')].filter((t) => t.line!.kind === 'account').length, 1);
    const track = await e.once('track', { page: 'money' }); assert.equal(track.groups[0].cards[0].value, '₹570 in Dec');
  }
});
test('only an account without a number ever wrote: it is made once, and gets its number when a mail has one', async () => {
  const e = empty(); await on(e); await reads(e, [bare('120.00', 'CHAI SAMPLE')]); assert.equal(sumOn(e, 'HDFC account'), -12_000); await reads(e, [bare('30.00', 'TEA SAMPLE')]); assert.equal(sumOn(e, 'HDFC account'), -15_000);
  await reads(e, [numbered('450.00', 'ZOMATO SAMPLE', '1234')]); assert.equal(sumOn(e, 'HDFC account'), -60_000); assert.deepEqual([...e.store.things('line')].filter((t) => t.line!.kind === 'account').map((t) => t.ends), [['1234']]); assert.deepEqual(await bell(e), []);
});
test('an account of another bank is never offered, and never taken', async () => {
  const e = empty(); await on(e); known(e, ['ICICI account', '9999'], ['ICICI salary']); await reads(e, [bare('120.00', 'CHAI SAMPLE')]); assert.deepEqual(await bell(e), []); assert.equal(sumOn(e, 'HDFC account'), -12_000); assert.equal(sumOn(e, 'ICICI account'), 0);
  // The same number at two banks is two accounts.
  await reads(e, [numbered('50.00', 'TEA SAMPLE', '9999')]); assert.equal(sumOn(e, 'ICICI account'), 0);
  const f = empty(); await on(f); known(f, ['HDFC account', '1111'], ['HDFC savings', '2222'], ['ICICI account', '9999']); await reads(f, [bare('120.00', 'CHAI SAMPLE')]); const [q] = await bell(f); assert.doesNotMatch(JSON.stringify(q), /ICICI/); assert.deepEqual(q.asks!.options.map((o) => o.label), ['HDFC account ending 1111', 'HDFC savings ending 2222', 'Another one. Add HDFC account', 'Not mine. Never count it']);
});
test('two accounts at the bank: the question shows the payments, to whom, how much and when, three of them and the rest behind a tap, and what each answer does', async () => {
  const e = empty(); await on(e); const two = [numbered('10.00', 'TEA SAMPLE', '1111'), numbered('20.00', 'RICE SAMPLE', '2222')]; await reads(e, [...two, bare('450.00', 'ZOMATO SAMPLE'), bare('80.00', 'KIRANA SAMPLE', '27-12-26'), came('500.00', 'KIRAN SAMPLE', '26-12-26'), bare('60.00', 'BOOK SAMPLE', '25-12-26'), bare('70.00', 'PEN SAMPLE', '24-12-26')]);
  const [q, ...more] = await bell(e), a = q.asks!; assert.equal(more.length, 0); assert.equal(q.title, 'Which of your accounts at HDFC do these 5 payments belong to?'); assert.equal(a.text, 'HDFC wrote to you about them, but the mails do not say which one. Until you tell me, I do not count them.');
  assert.deepEqual(a.shown, ['₹450 to Zomato Sample, yesterday', '₹80 to Kirana Sample, Sun 27', '₹500 from Kiran Sample, Sat 26']); assert.equal(a.rest!.label, 'Show 2 more'); assert.equal(a.rest!.rows.length, 2);
  assert.deepEqual(a.options.map((o) => o.label), ['HDFC account ending 1111', 'HDFC account ending 2222', 'Another one. Add HDFC account', 'Not mine. Never count them']); assert.equal(a.note, 'Your answer also holds for later mails of HDFC that do not name an account. To change it later, tap one of these payments and then the account that it names.');
  const r = await row(e); assert.deepEqual([r.waits, r.asks], [q.title, a], 'the page of money asks the same');
  const second = a.options[1].key, d = await pick(e, a.key, second); assert.ok(d.ok && d.change); assert.equal(sumOn(e, 'HDFC account ending 2222'), -2_000 - 45_000 - 8_000 + 50_000 - 6_000 - 7_000); assert.deepEqual(await bell(e), []);
  await reads(e, [bare('90.00', 'LATER SAMPLE')]); assert.deepEqual(await bell(e), [], 'it holds for later ones'); assert.equal(sumOn(e, 'HDFC account ending 1111'), -1_000);
});
test('an answer can be changed on the page of the account: what was filed by it moves, and later mails follow; "not mine" leaves them out, and can be taken back', async () => {
  const e = empty(); await on(e); await reads(e, [numbered('10.00', 'TEA SAMPLE', '1111'), numbered('20.00', 'RICE SAMPLE', '2222'), bare('450.00', 'ZOMATO SAMPLE')]); const a = (await bell(e))[0].asks!, [one, two] = a.options.map((o) => o.key); await pick(e, a.key, one); assert.equal(sumOn(e, 'HDFC account ending 1111'), -46_000);
  const page = async (id: string) => (await e.once('line', { id })).mailed!.rows.find((r) => r.option === 'again')!, at = await page(one); assert.equal(at.text, 'Some mails of HDFC do not say which account they mean. I count them here: 1 payment so far.'); assert.equal(at.label, 'Choose again');
  const again = await pick(e, at.key, at.option); assert.ok(again.asks); assert.deepEqual(again.asks!.shown, ['₹450 to Zomato Sample, yesterday']); assert.match(again.asks!.text, /it stays where it is now/); assert.equal(sumOn(e, 'HDFC account ending 1111'), -46_000, 'nothing has moved yet');
  const moved = await pick(e, again.asks!.key, two); assert.equal(sumOn(e, 'HDFC account ending 1111'), -1_000); assert.equal(sumOn(e, 'HDFC account ending 2222'), -47_000); await reads(e, [bare('50.00', 'PEN SAMPLE')]); assert.equal(sumOn(e, 'HDFC account ending 2222'), -52_000);
  // An Undo brings them back, and they can still be asked about from there.
  await e.run({ do: 'undo', change: moved.change! }); assert.equal(sumOn(e, 'HDFC account ending 1111'), -46_000); const third = await pick(e, (await page(one)).key, 'again'), d = await pick(e, third.asks!.key, 'not mine'); assert.match(d.line!, /^Then I leave it out/); assert.equal(sumOn(e, 'HDFC account ending 1111'), -1_000); assert.equal(sumOn(e, 'HDFC account ending 2222'), -2_000);
  await reads(e, [bare('60.00', 'CUP SAMPLE')]); assert.deepEqual(await bell(e), []); const [out] = (await row(e)).outs!; assert.match(out.text, /HDFC, mails that do not name an account/); await pick(e, out.key, 'mine'); await reads(e, [bare('65.00', 'BAG SAMPLE')]); assert.equal((await bell(e)).length, 1);
});
test('a card beside an account: a mail says which it means, and where it does not, both are offered', async () => {
  const e = empty(); await on(e); await reads(e, [numbered('10.00', 'TEA SAMPLE', '1111'), card('20.00', 'RICE SAMPLE', '7777'), bare('450.00', 'ZOMATO SAMPLE'), mail('hdfc', 'Rs.90.00 is debited from your HDFC Bank Credit Card towards BOOK SAMPLE on 28 Dec, 2026.')]);
  assert.deepEqual(await bell(e), []); assert.equal(sumOn(e, 'HDFC account ending 1111'), -46_000); assert.equal(sumOn(e, 'HDFC card ending 7777'), -11_000);
  await reads(e, [mail('hdfc', 'You have spent Rs.33.00 at PEN SAMPLE on 28-12-26.')]); const [q] = await bell(e); assert.ok(q, 'asked'); assert.deepEqual(q.asks!.options.slice(0, 2).map((o) => o.label).sort(), ['HDFC account ending 1111', 'HDFC card ending 7777']);
});
test('an account that they told of without its bank or its number is asked about with the number, once', async () => {
  const e = empty(); await on(e); known(e, ['Salary account']); await reads(e, [numbered('10.00', 'TEA SAMPLE', '1111')]); const [q] = await bell(e); assert.equal(q.title, 'Which of your accounts ends in 1111?'); assert.deepEqual(q.asks!.options.map((o) => o.label), ['Salary account', 'Another one. Add HDFC account ending 1111', 'Not mine. Never count it']);
  await pick(e, q.asks!.key, 'acc:Salary account'); await reads(e, [numbered('20.00', 'RICE SAMPLE', '1111'), bare('5.00', 'PEN SAMPLE')]); assert.deepEqual(await bell(e), []); assert.equal(sumOn(e, 'Salary account'), -3_500);
  // With the bank in its name, and no other of that bank, it is that one.
  const f = empty(); await on(f); known(f, ['HDFC salary']); await reads(f, [numbered('10.00', 'TEA SAMPLE', '1111')]); assert.deepEqual(await bell(f), []); assert.equal(sumOn(f, 'HDFC salary'), -1_000);
  // Two numbers at once, and nobody knows which of them it is.
  const g = empty(); await on(g); known(g, ['HDFC salary']); await reads(g, [numbered('10.00', 'TEA SAMPLE', '1111'), numbered('20.00', 'RICE SAMPLE', '2222')]); const [x] = await bell(g); assert.ok(x); await pick(g, x.asks!.key, 'acc:HDFC salary'); assert.deepEqual(await bell(g), [], 'the other is another one'); assert.equal(spending(g.store, '2026-12-01', '2026-12-31').total, 3_000);
});
test('while the reading goes on nothing is asked that the next mails may answer', async () => {
  const e = empty(); await on(e); await reads(e, [bare('450.00', 'ZOMATO SAMPLE')], { more: true, end: 'later' }); assert.deepEqual(await bell(e), []); assert.ok(![...e.store.things('line')].some((t) => t.line!.kind === 'account'), 'and no account is made that may be another');
});
test('the question of the version before, which showed nothing and offered other banks, is worked out anew when the app opens', async () => {
  const sql = nodeSql(), e = empty({ sql }); await on(e); known(e, ['HDFC account', '1111'], ['ICICI account', '9999']); await reads(e, [bare('450.00', 'ZOMATO SAMPLE')], { more: true, end: 'later' }); e.stop();
  const old = kept<Record<string, unknown>>(sql, 'mail')!; assert.equal((old.waiting as unknown[]).length, 1); const { banks: _, loose: __, ask: ___, ...rest } = old; sql.transaction([keep('mail', { ...rest, needs: [{ key: 'account:old', about: 'which', kind: 'account', issuer: 'HDFC', options: [{ key: 'acc:HDFC account', name: 'HDFC account' }, { key: 'acc:ICICI account', name: 'ICICI account' }, { key: 'new' }, { key: 'not mine' }] }] })]);
  const f = empty({ sql }); await f.idle(); assert.deepEqual(await bell(f), []); assert.equal(sumOn(f, 'HDFC account'), -45_000);
});
