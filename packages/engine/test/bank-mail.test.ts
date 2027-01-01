// Bank mail in the engine: what a reading writes, what it asks, how it is taken back, and how it ends. The mails are invented and read by @vidura/money's own reader.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spending, Store, type Thing } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { gmailReader, readBox } from '@vidura/money';
import { accountPdf, mail, ME, playGmail } from '@vidura/money/fixtures';
import type { Done } from '../src/api.ts';
import { createEngine } from './ai.ts';
import type { Host, Options } from '../src/host.ts';
import type { MailBody } from '../src/phone.ts';
import { keep, kept } from '../src/saved.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';
import { own } from '../../../tools/safe/own-time.ts';

const NOW = Date.UTC(2026, 11, 17, 11, 12);
const engine = (records: Store = meera(), more: Partial<Options> = {}): Host => createEngine({ records, sql: nodeSql(), me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, mail: {}, ...more });
type Mails = Parameters<typeof playGmail>[0]['mails'];
const box = async (e: Host, mails: Mails, more: Partial<MailBody> = {}): Promise<MailBody> => { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails }); return { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from: NOW, ...more }; };
const reads = async (e: Host, mails: Mails, more?: Partial<MailBody>): Promise<Done> => e.run({ do: 'mail', read: await box(e, mails, more) }), on = (e: Host) => e.run({ do: 'connect', source: 'mail', on: true });
const card = (n: string, shop: string, day = '16 Dec, 2026', ends = '4321') => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending ${ends} towards ${shop} on ${day} at 20:10:00.`);
/** HDFC tells of a payment and names no account, and there are two that could be meant. */
const bare = (n: string, shop: string, day = '16-12-26') => mail('hdfc', `Rs.${n} has been debited from your account to VPA a@okbank ${shop} on ${day}.`), TWO = (): Thing[] => [account('HDFC account', { ends: ['1111'] }), account('HDFC savings', { ends: ['2222'] })];
const row = async (e: Host) => (await e.once('reads', {})).rows.find((r) => r.source === 'mail'), bell = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.asks?.paper === 'mail'), spent = (e: Host) => spending(e.store, '2026-12-01', '2026-12-31').total ?? 0;
const pick = (e: Host, d: { asks?: Done['asks'] }, option: string) => e.run({ do: 'paper', paper: d.asks!.paper, key: d.asks!.key, option });

test('where mail cannot be read nobody is offered it, and nothing of it is taken', async () => {
  const e = engine(meera(), { mail: undefined }); assert.equal(await row(e), undefined); assert.equal((await e.run({ do: 'mail', read: { from: NOW, facts: [], seen: [], opened: 0, others: 0, end: 'all' } })).ok, false); assert.ok(await row(engine()));
});
test('before a yes nothing is written, and after it one reading is one change that one undo takes back', async () => {
  const e = engine(), before = whole(e.store), two = [card('612.40', 'SAMPLE BISTRO'), card('90.00', 'TEA SAMPLE')], early = await box(e, two); assert.equal((await e.run({ do: 'mail', read: early })).ok, false); assert.equal(whole(e.store), before);
  await on(e); const was = spent(e), d = await reads(e, two); assert.ok(d.ok && d.change); assert.equal(d.line, 'HDFC wrote to you. 2 new entries from your mail.'); assert.equal(spent(e) - was, 70_240); assert.equal(onDisk(e.ctx().sql!), whole(e.store)); assert.equal((await row(e))!.note, '2 entries, last read today');
  const why = (await e.once('entries', { month: '2026-12' })).groups.flatMap((g) => g.rows).find((r) => r.name === 'Tea Sample')!.why!; assert.match(why, /^Read on your device in a mail of .*: “Rs\.90\.00 is debited from your HDFC Bank Credit Card ending 4321 towards TEA SAMPLE/);
  assert.equal((await reads(e, two)).line, 'Nothing new from your bank.'); assert.equal(spent(e) - was, 70_240, 'read twice, counted once');
  await e.run({ do: 'undo', change: d.change! }); assert.equal(spent(e), was); assert.equal((await reads(e, two)).change, undefined, 'and it does not come back by itself');
});
test('the same payment told by the person, the mail and the statement is one entry, and the statement has the last word', async () => {
  const r = meera(); r.commit('meera', [{ ...(r.thing('account') as Thing), ends: ['1234'] }, { id: 'tea', act: 'do', by: 'meera', via: 'said', state: 'done', text: 'Sample Bistro', when: { day: '2026-12-16' }, effects: [{ thing: 'account', kind: 'moves', n: -60_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 60_000, unit: 'INR' }] }]);
  const e = engine(r); await on(e); const was = spent(e), d = await reads(e, [mail('hdfc', 'Rs.612.40 has been debited from account **1234 to VPA s@okbank SAMPLE BISTRO on 16-12-26. Your UPI transaction reference number is 600000000105.'), mail('phonepe.com', 'Paid ₹612.40 to SAMPLE BISTRO on 16 Dec 2026. UPI transaction ID: 600000000105')]);
  assert.ok(d.change); assert.equal(spent(e) - was, 1_240); const n = [...e.store.haps()].length;
  await e.run({ do: 'file', name: 'd.pdf', type: 'application/pdf', bytes: accountPdf({ opening: 10_000_000, ends: '1234', from: '2026-12-16', to: '2026-12-16', txs: [{ day: '2026-12-16', n: -61_240, words: 'UPI-SAMPLE BISTRO-s@okbank-600000000105' }] }) });
  assert.equal(spent(e) - was, 1_240); assert.ok([...e.store.haps()].length - n <= 2, 'only its balances are new'); assert.deepEqual(new Set(e.store.get('tea')!.from!.map((s) => s.as)).has('statement'), true);
});
test('a payment that only an app tells of is no entry, and is counted', async () => { const e = engine(); await on(e); const was = spent(e), d = await reads(e, [mail('phonepe.com', 'Paid ₹50.00 to TEA SAMPLE on 16 Dec 2026. UPI transaction ID: 600000000177')]); assert.equal(d.change, undefined); assert.equal(spent(e), was); assert.match(d.line!, /One payment is told by an app alone/); assert.deepEqual(await bell(e), [], 'and no account of the app is asked about'); });
test('an account that a bank writes about is theirs: it is added without a question, by its bank and number, that is said, and one Undo takes all of it back', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }); await on(e); const was = spent(e), mails = [card('50.00', 'A SAMPLE', undefined, '8765'), card('70.00', 'B SAMPLE', undefined, '8765'), card('30.00', 'C SAMPLE')], d = await reads(e, mails);
  assert.equal(spent(e) - was, 15_000); assert.match(d.line!, /3 new entries from your mail\./); assert.deepEqual((await row(e))!.made!.accounts.map((x) => x.name), ['HDFC card ending 8765']); assert.deepEqual(await bell(e), []); assert.equal((await row(e))!.waits, undefined);
  e.stop(); const f = engine(undefined, { records: undefined, sql }); await f.idle(); assert.equal(spent(f) - was, 15_000); assert.equal((await reads(f, mails)).change, undefined);
  await f.run({ do: 'undo', change: d.change! }); assert.equal(spent(f), was); assert.ok(![...f.store.things()].some((t) => t.name.includes('8765')));
});
test('two equal payments that are read one after the other are two, and a forgotten one does not come back with its mail', async () => {
  const e = engine(); await on(e); const was = spent(e), a = card('50.00', 'A SAMPLE'), later = card('50.00', 'A SAMPLE'), b = { ...later, text: later.text!.replace('20:10', '21:40') }; await reads(e, [a]); await reads(e, [b]); assert.equal(spent(e) - was, 10_000);
  const h = [...e.store.haps()].find((x) => x.from?.some((y) => y.words?.includes('A SAMPLE')))!; await e.run({ do: 'forget', id: h.id }); assert.equal(e.store.get(h.id), undefined); assert.equal(spent(e) - was, 5_000);
  // As another device would, which has looked at none of these mails yet.
  const anew = async (mails: Mails) => { const g = playGmail({ me: ME, mails }); await e.run({ do: 'mail', read: { ...(await readBox(gmailReader({ have: [] }), (p) => g.ask(p), async () => {}))!, from: NOW } }); };
  await anew([a, b]); assert.equal(spent(e) - was, 5_000);
  // Told by the person first, and only joined by its mail: the entry has a name of its own, so it is the mail that must be known.
  e.store.commit('meera', [{ id: 'told', act: 'do', state: 'done', by: 'meera', via: 'said', from: [{ id: 'words', as: 'said', n: 7_000 }], text: 'C Sample', when: { day: '2026-12-16' }, effects: [{ thing: 'card', kind: 'moves', n: -7_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 7_000, unit: 'INR' }] }]);
  const c = card('70.00', 'C SAMPLE'); await reads(e, [c]); assert.equal(spent(e) - was, 12_000); await e.run({ do: 'forget', id: 'told' }); await anew([c]); assert.equal(spent(e) - was, 5_000);
});
test('"Not mine" stands on the page of the account: its entries go, its later mails stay out, also on another device, and both can be taken back', async () => {
  const e = engine(); await on(e); const was = spent(e); await reads(e, [card('50.00', 'BISTRO SAMPLE', undefined, '8765'), card('30.00', 'C SAMPLE')]); const t = [...e.store.things('line')].find((x) => x.ends?.includes('8765'))!, page = async () => (await e.once('line', { id: t.id })).mailed?.rows ?? [];
  const pay = [...e.store.haps()].find((h) => h.text === 'Bistro Sample')!; assert.deepEqual((await e.once('line', { id: pay.id })).links, [{ id: t.id, name: 'Left HDFC card ending 8765', go: { to: 'line', id: t.id } }], 'the payment leads there');
  const no = (await page()).find((r) => r.option === 'not mine')!, d = await e.run({ do: 'paper', paper: 'mail', key: no.key, option: no.option }); assert.match(d.line!, /^HDFC card ending 8765 is out, with 1 payment\./); assert.equal(spent(e) - was, 3_000);
  await reads(e, [card('70.00', 'BOOK SAMPLE', undefined, '8765')]); assert.equal(spent(e) - was, 3_000); assert.deepEqual(await bell(e), []); const [out] = (await row(e))!.outs!; assert.match(out.text, /HDFC card ending 8765/);
  // It stands in the records and not on this device alone.
  const f = engine(new Store('other', () => NOW)); f.store.commit('meera', [...e.store.things()].map((x) => ({ ...x }))); await on(f); await reads(f, [card('80.00', 'DINER SAMPLE', undefined, '8765')]); assert.ok(![...f.store.haps()].some((h) => h.text === 'Diner Sample'));
  assert.ok((await e.run({ do: 'paper', paper: 'mail', key: out.key, option: 'mine' })).ok); await reads(e, [card('90.00', 'EGG SAMPLE', undefined, '8765')]); assert.equal(spent(e) - was, 12_000); assert.equal((await row(e))!.outs, undefined);
  assert.equal((await e.once('line', { id: 'card' })).mailed?.rows.some((r) => r.option === 'not mine') ?? false, false, 'an account that they told of themselves is not one of these');
});
test('stopping asks what becomes of the entries: kept as they are, or out with what only a mail told, and that can be undone', async () => {
  for (const option of ['keep', 'forget']) {
    const e = engine(); await on(e); const was = spent(e); await reads(e, [card('50.00', 'A SAMPLE'), card('70.00', 'B SAMPLE', undefined, '8765')]); const full = spent(e), d = await e.run({ do: 'connect', source: 'mail', on: false }); assert.equal(d.asks!.text, 'What shall become of the entries I read there?'); assert.equal((await bell(e)).length, 1); assert.deepEqual((await e.run({ do: 'mail' })).since, { have: [] }, 'also before that is answered');
    const x = await pick(e, d, option); assert.equal(spent(e), option === 'keep' ? full : was); assert.deepEqual(await bell(e), []); assert.deepEqual((await e.run({ do: 'mail' })).since, { have: [] }, 'nothing about the mailbox is kept on'); if (option === 'forget') { await e.run({ do: 'undo', change: x.change! }); assert.equal(spent(e), full); }
    assert.equal((await reads(e, [card('90.00', 'C SAMPLE')])).ok, false, 'a reading that was still under way writes nothing');
  }
});
test('taking the entries out: what a statement also told stays', async () => {
  const r = meera(); r.commit('meera', [{ ...(r.thing('account') as Thing), ends: ['1234'] }]); const e = engine(r); await on(e); await reads(e, [mail('hdfc', 'Rs.77.00 has been debited from account **1234 to VPA s@okbank CORNER SAMPLE on 16-12-26. Your UPI transaction reference number is 600000000105.')]);
  await e.run({ do: 'file', name: 'd.pdf', type: 'application/pdf', bytes: accountPdf({ opening: 10_000_000, ends: '1234', from: '2026-12-16', to: '2026-12-16', txs: [{ day: '2026-12-16', n: -7_700, words: 'UPI-CORNER SAMPLE-s@okbank-600000000105' }] }) }); const full = spent(e);
  await pick(e, await e.run({ do: 'connect', source: 'mail', on: false }), 'forget'); assert.equal(spent(e), full); assert.ok(![...e.store.haps()].some((h) => h.from?.some((s) => s.id.startsWith('mail:'))));
});
test('when Google ends it, that is said once, in the bell and on the page, and not again', async () => {
  const e = engine(); await on(e); await reads(e, []); await reads(e, [], { end: 'ended' }); const [q] = await bell(e); assert.equal(q.title, 'Mail stopped on this phone today.'); assert.match(q.asks!.text, /^Google no longer lets me read it here\. .*a new password can be the reason, or/); assert.equal((await row(e))!.note, 'Stopped today. Connect it again'); await pick(e, q, 'ok'); assert.deepEqual(await bell(e), []); await reads(e, [], { end: 'ended' }); assert.deepEqual(await bell(e), []); await on(e); assert.doesNotMatch((await row(e))!.note, /Stopped/);
});
test('a mail with many facts, or one that is made up, holds nobody up and ends nothing', async () => {
  const e = engine(); await on(e); const facts = (await box(e, Array.from({ length: 1500 }, (_, i) => card(`${i + 1}.00`, `SHOP ${i % 40} SAMPLE`, undefined, '8765')))); await e.run({ do: 'mail', read: facts }); const t = own(); for (let i = 0; i < 10; i++) { e.tick(); await bell(e); } const took = own() - t; assert.ok(took < 1000, `${took}`);
});
test('"Forget everything" leaves nothing of the mailbox', async () => {
  const e = engine(with1(...TWO()), { wipe: async () => true }); await on(e); await reads(e, [card('50.00', 'A SAMPLE'), bare('70.00', 'B SAMPLE')]);
  assert.equal((await bell(e)).length, 1); await e.run({ do: 'forgetEverything', sure: true }); assert.ok((await e.run({ do: 'forgetEverything', sure: true, again: true })).ok); assert.deepEqual((await e.run({ do: 'mail' })).since, { have: [] }); assert.deepEqual(await bell(e), []);
});
test('the sentence of a mail never goes to a model, whatever is asked', async () => {
  const sent: string[] = [], acts = [{ do: 'ask_money', what: 'bistro' }, { do: 'ask_words', what: 'bistro' }, { do: 'ask_open', what: 'bistro' }]; let n = 0;
  const e = engine(meera(), { relay: async (job, input) => { sent.push(JSON.stringify([job, input])); return (job as string) === 'understand' ? { ok: true, out: { acts: [{ gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...acts[n++ % 3] }], unsure: 'none' } } : { ok: false, why: 'late' }; } });
  await e.run({ do: 'connect', source: 'model', on: true }); await on(e); await reads(e, [card('612.40', 'SAMPLE BISTRO')]); const before = sent.length;
  for (const q of ['What did I spend at Sample Bistro?', 'What do you know about the bistro?', 'Why do you think I was at the bistro?', 'Was the bistro worth it?', 'Tell me about my card']) { await e.say(q); await e.idle(); }
  assert.ok(sent.length > before, 'the model was asked'); assert.ok(sent.every((x) => !/debited|towards|20:10|612|mail:/i.test(x)), sent.find((x) => /debited|towards|20:10|612|mail:/i.test(x)));
});
test('a payment that was undone does not come back, also when another device reads the same mail', async () => {
  const e = engine(), mails = [card('90.00', 'TEA SAMPLE')]; await on(e); const was = spent(e), d = await reads(e, mails), read = await (async () => { const g = playGmail({ me: ME, mails }); return { ...(await readBox(gmailReader(), (p) => g.ask(p), async () => {}))!, from: NOW }; })(); assert.equal(spent(e) - was, 9_000);
  await e.run({ do: 'undo', change: d.change! }); assert.equal(spent(e), was); const again = await e.run({ do: 'mail', read }); assert.equal(spent(e), was); assert.equal(again.change, undefined);
});

// ---- a bank that sends no mail (#129)
const account = (name: string, more: Partial<Thing> = {}): Thing => ({ id: `acc:${name}`, role: 'line', name, by: 'meera', via: 'said', made: '2026-12-01T10:00', line: { kind: 'account', unit: 'INR', shape: 'level' }, ...more } as Thing);
const with1 = (...ts: Thing[]) => { const s = meera(); s.commit('meera', ts); return s; };
test('after the first whole reading it says which banks wrote, and names one of hers that did not, with what helps, one way after the other', async () => {
  const e = engine(with1(account('SBI savings'))); await on(e); assert.equal((await row(e))!.missing, undefined, 'before a reading nothing is said');
  await reads(e, [card('50.00', 'A SAMPLE')], { end: 'later' }); assert.equal((await row(e))!.missing, undefined, 'nor after half a one');
  const d = await reads(e, [card('70.00', 'B SAMPLE')]); assert.match(d.line!, /^HDFC wrote to you\. .*I found no mail from SBI\./); assert.doesNotMatch(d.line!, /spent|nothing/i);
  const { line, ways } = (await row(e))!.missing!; assert.equal(line, 'I found no mail from SBI.'); assert.deepEqual(ways.map((w) => w.key), ['address', 'paper', 'say']); assert.match(ways[0].text, /Give SBI your Gmail address/); assert.doesNotMatch(ways[0].text, /menu|Settings|netbanking/i, 'no menu that nobody has seen');
  assert.doesNotMatch((await reads(e, [])).line!, /wrote to you|no mail from/, 'said once, and then it stands on the row');
  await reads(e, [mail('sbi.co.in', 'Dear customer, a word from your bank.')]); assert.equal((await row(e))!.missing, undefined, 'SBI writes now');
});
test('no bank writes at all: that is said, never that nothing was spent; and mail to another address of hers is named as that', async () => {
  const e = engine(new Store('me00', () => NOW)); await on(e); const d = await reads(e, []); assert.match(d.line!, /I found no mail from a bank, a card or a payment app in the last 90 days/); assert.match((await row(e))!.missing!.ways[0].text, /Give your bank your Gmail address/); assert.match((await row(e))!.note, /^Last read today/);
  const f = engine(new Store('me00', () => NOW)); await on(f); await reads(f, [], { others: 2 }); assert.match((await row(f))!.missing!.line, /written to another address, so I left it closed/);
});
test('mails that no rule reads are counted by the bank that sent them, and not dropped', async () => {
  const e = engine(); await on(e); const odd = (n: number) => mail('hdfc', `Your account was looked at by the moon ${n} times for Rs.${n}.00 and debited credited reversed.`), d = await reads(e, [odd(3), odd(4)]); assert.equal(d.change, undefined); assert.match(d.line!, /Two mails from HDFC I could not read for certain, so I left them out\./);
});
test('a bank is hers only by her own account or a fact that speaks of a bank: somebody else\'s, a sealed one and a word that only looks like one are not named', async () => {
  const silent = async (...ts: Thing[]) => { const e = engine(with1(...ts)); await on(e); await reads(e, [card('50.00', 'A SAMPLE')]); return (await row(e))!.missing?.line; }, fact = (text: string, more: Partial<Thing> = {}) => ({ id: 'fact', role: 'known', name: 'A fact', text, about: 'meera', by: 'meera', via: 'said', made: '2026-12-01T10:00', ...more } as Thing);
  assert.equal(await silent(fact('My salary comes to my Axis account')), 'I found no mail from Axis.'); assert.equal(await silent(account('SBI Card')), 'I found no mail from SBI Card.', 'the card, and not the bank');
  assert.equal(await silent(fact('Arjun has an account at Axis', { about: 'arjun' })), undefined); assert.equal(await silent(fact('the axis of the wheel is bent')), undefined); assert.equal(await silent(account('SBI old', { state: 'dropped' })), undefined);
});

// ---- the past year for Money (#186)
const DAY = 86_400, SEC = NOW / 1000, old = (n: string, shop: string, days: number, ends = '4321') => { const d = new Date(NOW - days * DAY * 1000); return { ...card(n, shop, `${d.getUTCDate()} ${d.toLocaleString('en', { month: 'short', timeZone: 'UTC' })}, ${d.getUTCFullYear()}`, ends), at: NOW - days * DAY * 1000 }; };
/** What the page does when somebody wants the past year: stretch after stretch, until there is none. */
const year = async (e: Host, mails: Mails, o: { most?: number; breaks?: number } = {}) => {
  const asked: { after?: number; before?: number }[] = []; let d: Done = { ok: false }, n = 0; do {
    const { since } = await e.run({ do: 'mail', older: true }); if (!since) break; asked.push({ after: since.after, before: since.before }); const g = playGmail({ me: ME, mails }), got = (await readBox(gmailReader({ ...since, ...(o.most ? { most: o.most } : {}) }), (p) => g.ask(p), async () => {}))!;
    d = await e.run({ do: 'mail', read: { ...got, ...(n++ === o.breaks ? { facts: [], seen: [], more: undefined, end: 'later' as const } : {}), from: NOW, back: since.after! } });
  } while (d.more); return { d, asked };
};
const money = async (e: Host) => { const { past } = await e.once('track', { page: 'money' }), mailed = (await e.once('brought', {})).rows.find((r) => r.of === 'mail'); return { past, mailed }; };
const all = (e: Host) => spending(e.store, '2025-12-01', '2026-12-31').total ?? 0;
test('the past year comes only when it is asked for, stretch by stretch, the newest first, and every mail once', async () => {
  const e = engine(), box = [old('10.00', 'NOW SAMPLE', 3), ...[70, 85, 100, 175, 250, 340, 364].map((d, i) => old(`${i + 1}00.00`, `OLD SAMPLE ${'ABCDEFG'[i]}`, d)), old('9000.00', 'TOO OLD SAMPLE', 380)]; assert.equal((await e.run({ do: 'mail', older: true })).since, undefined, 'not before a yes'); await on(e); const was = all(e);
  const near = box.filter((m) => m.at > NOW - 90 * DAY * 1000); await reads(e, near); const first = all(e) - was; assert.equal(first, 1_000 + 10_000 + 20_000); assert.ok((await row(e))!.older); assert.equal((await money(e)).past, undefined, 'its card on Money offers it, and nothing asks a second time');
  const { d, asked } = await year(e, box); assert.equal(all(e) - was, 1_000 + 100 * 100 * (1 + 2 + 3 + 4 + 5 + 6 + 7)); assert.equal(d.line, '5 new entries from your mail.', 'said once, for all of it'); assert.ok(asked.length >= 4); asked.forEach((a, i) => { assert.ok(a.before! - a.after! <= 90 * DAY); if (i) assert.equal(a.before, asked[i - 1].after, 'no day between them'); }); assert.ok(Math.abs(asked.at(-1)!.after! - (SEC - 365 * DAY)) <= 1);
  assert.equal((await e.run({ do: 'mail', older: true })).since, undefined); assert.equal((await row(e))!.older, undefined); const { mailed } = await money(e); assert.match(mailed!.line, /^From your bank’s mail, .* to 14 Dec/);
  assert.equal(onDisk(e.ctx().sql!), whole(e.store)); assert.equal((await e.run({ do: 'mail' })).since!.after, SEC - DAY, 'what is new is still asked for from the last reading on');
});
test('a stretch with more mails than one reading takes is read to its end, and one that breaks goes on where it was', async () => {
  const many = Array.from({ length: 25 }, (_, i) => old(`${i + 1}.00`, `SHOP SAMPLE ${String.fromCharCode(65 + i)}`, 120)), box = [old('10.00', 'NOW SAMPLE', 3), ...many, old('500.00', 'OLD SAMPLE', 300)], e = engine(); await on(e); await reads(e, [box[0]]); const was = all(e);
  const one = await year(e, box, { most: 10, breaks: 1 }); assert.match(one.d.line!, /I have not read the whole year yet/); assert.ok((await row(e))!.older); const part = all(e) - was; assert.ok(part > 0 && part < 32_500 + 50_000);
  const two = await year(e, box, { most: 10 }); assert.equal(all(e) - was, 32_500 + 50_000); assert.equal(two.asked[0].before, one.asked.at(-1)!.before); assert.doesNotMatch(two.d.line!, /not read the whole year/); assert.equal((await row(e))!.older, undefined);
});
test('a question about an account holds up the past before anything of it is thrown away, and after the answer all of it counts', async () => {
  const at = (days: number) => { const d = new Date(NOW - days * DAY * 1000); return { day: `${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCFullYear()).slice(2)}`, at: NOW - days * DAY * 1000 }; };
  const box = [old('10.00', 'NOW SAMPLE', 3), ...Array.from({ length: 700 }, (_, i) => { const t = at(81 + Math.floor(i / 9)); return { ...bare(`${i + 1}.00`, `SHOP ${i % 40} SAMPLE`, t.day), at: t.at }; }), old('500.00', 'OLD SAMPLE', 300)], e = engine(with1(...TWO())); await on(e); await reads(e, [box[0]]); const was = all(e);
  const one = await year(e, box); assert.match(one.d.line!, /not read the whole year/); assert.match((await row(e))!.asked!, /^One question is open about which account some payments belong to\./); assert.equal(all(e), was); assert.ok((await row(e))!.older); await pick(e, (await bell(e))[0], 'acc:HDFC savings'); assert.equal(all(e) - was, 100 * (700 * 701) / 2);
  await year(e, box); assert.equal(all(e) - was, 100 * (700 * 701) / 2 + 50_000);
});
test('a bill or a notice from last spring is no news: only what was paid comes from the past, and nothing is ahead because of it', async () => {
  const due = mail('sbicard', 'Your card ending 4321. Total Amount Due: Rs. 12,300.00 Payment Due Date: 05 Jun 2026'), e = engine(); await on(e); await reads(e, [old('10.00', 'NOW SAMPLE', 3)]); const planned = () => [...e.store.haps()].filter((h) => h.state === 'planned').length, n = planned(), tasks = e.store.things('task').length;
  const { d } = await year(e, [{ ...due, at: NOW - 200 * DAY * 1000 }, old('20.00', 'OLD SAMPLE', 200)]); assert.equal(d.line, '1 new entry from your mail.', 'and it is not called unread'); assert.deepEqual([planned(), e.store.things('task').length], [n, tasks]);
});
test('What Vidura reads says what the mail brought, with a way out that leaves what they changed or a statement told, and one Undo', async () => {
  const e = engine(); assert.equal((await money(e)).mailed, undefined); await on(e); const was = all(e); await reads(e, [card('50.00', 'A SAMPLE'), card('70.00', 'B SAMPLE')]); const h = [...e.store.haps()].find((x) => x.from?.some((s) => s.words?.includes('B SAMPLE')))!; assert.ok((await e.run({ do: 'edit', id: h.id, set: { text: 'Books for Kiran' } })).ok);
  const m = (await money(e)).mailed!; assert.deepEqual([m.source, m.line, m.label], ['mail', 'From your bank’s mail, 16 Dec', 'Take out what my bank’s mail brought']); const full = all(e), d = await e.run({ do: 'takeOut', of: 'mail' }); assert.ok(d.change); assert.equal(all(e) - was, 7_000, 'theirs stays'); assert.equal(e.store.get(h.id)!.from?.length ?? 0, 0); assert.equal((await money(e)).mailed, undefined); assert.ok((await row(e))!.on, 'new mail is still read');
  assert.equal((await e.run({ do: 'takeOut', of: 'mail' })).ok, false); await e.run({ do: 'undo', change: d.change! }); assert.equal(all(e), full); assert.ok((await row(e))!.older, 'it can still be asked for where the mail is');
});
test('mail is fresh until somebody says yes or no to it, and never again after that; an empty Money page offers a statement beside it', async () => {
  const bare = (more: Partial<Options>) => engine(undefined, { records: undefined, sql: undefined, ...more }); assert.equal((await money(bare({ mail: undefined }))).past!.ask!.yes, 'Choose a statement'); const e = bare({}); assert.equal((await row(e))!.fresh, true); await on(e); assert.equal((await row(e))!.fresh, undefined); await e.run({ do: 'connect', source: 'mail', on: false }); assert.equal((await row(e))!.fresh, undefined, 'whoever stopped it is not asked');
  const f = bare({}); await f.run({ do: 'offered', key: 'mail', how: 'no' }); assert.equal((await row(f))!.fresh, undefined); assert.equal((await row(f))!.on, false);
});

// ---- a long reading comes in pieces, and stops for a reason that is said
/** What the page does: each piece is filed before anything more is asked. `stops`: after so many pieces the page is closed. */
const long = async (e: Host, mails: Mails, o: { piece?: number; from?: number; stops?: number; trouble?: NonNullable<Parameters<typeof playGmail>[1]>['trouble'] } = {}) => {
  const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails }, o.trouble ? { trouble: o.trouble } : {}), from = o.from ?? NOW, pieces: Done[] = [], put = (got: Omit<MailBody, 'from'>) => e.run({ do: 'mail', read: { ...got, from } });
  const got = await readBox(gmailReader({ ...since, piece: o.piece ?? 10 }), (p) => g.ask(p), async () => {}, undefined, { piece: async (x) => { pieces.push(await put(x)); return pieces.length !== o.stops; } }); return { d: got ? await put(got) : undefined, pieces, g };
};
const lot = (n: number, day?: string) => Array.from({ length: n }, (_, i) => card(`${i + 1}.00`, `SHOP SAMPLE ${String.fromCharCode(65 + (i % 26))}`, day));
const notes = (sql: ReturnType<typeof nodeSql>): string[] => (kept<{ what: string }[]>(sql, 'mistakes') ?? []).map((m) => m.what);
test('a long reading in pieces: kept piece by piece, said as one, and one Undo takes all of it back, also in a window that was opened afresh', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }); await on(e); const was = spent(e), all = 100 * (45 * 46) / 2, { d, pieces } = await long(e, lot(45)); assert.ok(pieces.length >= 3); assert.equal(spent(e) - was, all); assert.equal(d!.line, 'HDFC wrote to you. 45 new entries from your mail. I have read to the end.'); assert.equal((await row(e))!.note, '45 entries, last read today');
  e.stop(); const f = engine(undefined, { records: undefined, sql }); await f.idle(); assert.equal(spent(f) - was, all); const u = await f.run({ do: 'undo', change: d!.change! }); assert.ok(u.ok); assert.equal(u.line, undefined, 'nothing of it was left alone'); assert.equal(spent(f), was, 'all pieces, and not the last one');
  assert.ok((await f.run({ do: 'undo', change: u.change! })).ok); assert.equal(spent(f) - was, all, 'and the Undo of that brings all of them again'); assert.equal((await long(f, lot(0))).d!.line, 'Nothing new from your bank.');
});
test('one Undo of a reading leaves the reading before it, and what they changed since', async () => {
  const e = engine(); await on(e); const was = spent(e); await long(e, lot(12)); const first = spent(e) - was, more = Array.from({ length: 25 }, (_, i) => card(`${i + 100}.00`, `OTHER SAMPLE ${String.fromCharCode(65 + i)}`)), { d } = await long(e, more, { from: NOW + 1 }); const h = [...e.store.haps()].find((x) => x.from?.some((s) => s.words?.includes('OTHER SAMPLE A')))!; await e.run({ do: 'edit', id: h.id, set: { text: 'Books for Kiran' } });
  const u = await e.run({ do: 'undo', change: d!.change! }); assert.match(u.line!, /Books for Kiran/); assert.ok([first, first + 10_000].includes(spent(e) - was)); assert.ok([...e.store.haps()].filter((x) => x.from?.some((s) => s.words?.includes('OTHER SAMPLE'))).length <= 1);
});
test('the page is closed in the middle: what was read is there, the row says that it is not the end, and the next reading brings the rest and nothing twice', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }), mails = lot(45); await on(e); const was = spent(e); await long(e, mails, { stops: 2 }); const part = spent(e) - was; assert.ok(part > 0); assert.match((await row(e))!.note, /^\d+ entries, last read today, and not to the end yet$/); e.stop();
  const f = engine(undefined, { records: undefined, sql }); await f.idle(); assert.equal(spent(f) - was, part); const { since } = await f.run({ do: 'mail' }); assert.equal(since!.after, undefined, 'the whole time is looked at again'); assert.ok(since!.have.length >= 20);
  const { d, g } = await long(f, mails, { from: NOW + 1 }); assert.equal(g.opened.size + since!.have.length, 45, 'no mail is opened twice'); assert.equal(spent(f) - was, 100 * (45 * 46) / 2); assert.match(d!.line!, /I have read to the end\.$/); assert.equal((await row(f))!.note, '45 entries, last read today'); assert.equal((await f.run({ do: 'mail' })).since!.after, (NOW + 1 - 1) / 1000 - 86_400);
});
test('the row says how far a reading is, why it stopped, also after a restart, and which account it waits for; the end of the next one clears that', async () => {
  const sql = nodeSql(), e = engine(with1(...TWO()), { sql }); await on(e); const first = await row(e); assert.deepEqual([first!.far, first!.stopped, first!.waits], [undefined, undefined, undefined]);
  await reads(e, [card('50.00', 'A SAMPLE')], { end: 'later', more: true, read: 50, of: 400 }); assert.deepEqual((await row(e))!.far, { read: 50, of: 400 });
  const drawn: unknown[] = [], stop = e.watch('reads', {}, (v) => { drawn.push(v.rows.find((r) => r.source === 'mail')!.far); }); await reads(e, [card('60.00', 'D SAMPLE')], { end: 'later', more: true, read: 100, of: 400 }); await e.idle(); stop(); assert.deepEqual(drawn.at(-1), { read: 100, of: 400 }, 'what is drawn with the payments says it, and not only what is asked for later');
  for (const [why, says] of [['limit', /^Google’s limit stopped me/], ['line', /^The line to Google broke/], ['time', /^I have not come to the end yet/], ['leave', /^Google’s leave ran out/]] as const) { await reads(e, [], { end: 'later', why }); const r = (await row(e))!; assert.match(r.stopped!, says); assert.match(r.stopped!, /What I read is kept/); assert.equal(r.far, undefined, 'it is not under way any more'); }
  e.stop(); const f = engine(undefined, { records: undefined, sql }); await f.idle(); await f.run({ do: 'mail' }); assert.match((await row(f))!.stopped!, /^Google’s leave ran out/);
  await reads(f, [bare('70.00', 'B SAMPLE')]); const r = (await row(f))!; assert.equal(r.stopped, undefined); assert.equal(r.waits, 'Which of your accounts at HDFC does this payment belong to?'); await pick(f, (await bell(f))[0], 'not mine'); assert.equal((await row(f))!.waits, undefined);
  await reads(f, [], { end: 'ended' }); assert.match((await row(f))!.stopped!, /^Google no longer lets me read it/); await f.run({ do: 'connect', source: 'mail', on: false }); assert.equal((await row(f))!.stopped, undefined);
});
test('in pieces or at once the same is filed: a bank and an app that tell of one payment in two pieces are one entry with two witnesses, and not a payment told by an app alone', async () => {
  // The newest are read first, so every app is heard here before any bank.
  const ref = (i: number) => `60000000${String(i).padStart(4, '0')}`, twenty = Array.from({ length: 20 }, (_, i) => i), banks = twenty.map((i) => mail('hdfc', `Rs.${i + 10}.00 has been debited from account **1234 to VPA s@okbank TEA SAMPLE on 16-12-26. Your UPI transaction reference number is ${ref(i)}.`)), apps = twenty.map((i) => mail('phonepe.com', `Paid ₹${i + 10}.00 to TEA SAMPLE on 16 Dec 2026. UPI transaction ID: ${ref(i)}`)), mails = [...banks, ...apps], result = async (piece: number) => { const r = meera(); r.commit('meera', [{ ...(r.thing('account') as Thing), ends: ['1234'] }]); const e = engine(r); await on(e); const was = spent(e), { d } = await long(e, mails, { piece }); return { n: spent(e) - was, line: d!.line!.replace(' I have read to the end.', ''), told: [...e.store.haps()].flatMap((h) => (h.from ?? []).filter((s) => s.id.startsWith('mail:'))).length, haps: [...e.store.haps()].length }; };
  const once = await result(1000), some = await result(7); assert.deepEqual(some, once); assert.equal(once.told, 40); assert.doesNotMatch(some.line, /app alone/);
});
test('the line at the end says what stopped it, and each reason has its own', async () => {
  const no = (status: number, reason: string) => ({ status, body: { error: { errors: [{ reason }] } } }), said = async (bad: { status: number; body?: unknown }, web = true) => { const sql = nodeSql(), e = engine(meera(), { sql }); await on(e); const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails: lot(30) }, { trouble: (_, n) => (n > 40 ? bad : undefined) }), got = (await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!; const d = await e.run({ do: 'mail', read: { ...got, ...(web && got.end === 'ended' ? { end: 'later' as const } : {}), from: NOW } }); return { line: d.line!, note: (await row(e))!.note, log: notes(sql) }; };
  for (const [bad, line, log] of [[no(403, 'rateLimitExceeded'), /Google’s limit stopped me before the end\. .* What I read is kept/, /^Mail limit \d+\/30 403\.rateLimitExceeded:\d+$/], [{ status: 0 }, /The line to Google broke before the end\. What I read is kept/, /^Mail line \d+\/30 0:\d+$/], [no(401, 'authError'), /Google’s leave ran out before the end\. What I read is kept/, /^Mail leave \d+\/30 401\.authError:\d$/], [no(403, 'domainPolicy'), /Google does not let me read this mailbox now\./, /^Mail no \d+\/30 403\.domainPolicy:\d$/]] as const) {
    const x = await said(bad); assert.match(x.line, line); assert.doesNotMatch(x.line, /read to the end/); assert.match(x.note, /not to the end yet$/); assert.equal(x.log.length, 1); assert.match(x.log[0], log);
  }
  // The same from the phone. A leave lasts an hour, and one that ran out in the middle of a reading proves no end: the phone asks for a new one, and says so when there is none.
  for (const [bad, line] of [[no(401, 'authError'), /Google’s leave ran out before the end\. What I read is kept/], [no(403, 'domainPolicy'), /Google does not let me read this mailbox now\./]] as const) { const x = await said(bad, false); assert.match(x.line, line); assert.doesNotMatch(x.line + x.note, /no longer|password|Stopped/); }
});
test('a mail that Google does not hand over is asked for once more, then it is said that it was not read, and the reading comes to its end', async () => {
  const e = engine(), mails = lot(12), bad = mails[5].id.slice(5), trouble = (p: string) => (p.includes(`${bad}?format=full`) ? { status: 500 } : undefined); await on(e); const { d } = await long(e, mails, { trouble }); assert.match(d!.line!, /11 new entries from your mail\. Google did not hand over a few of the mails\. I ask for them once more\./); assert.deepEqual((await e.run({ do: 'mail' })).since!.hard, [bad]);
  const two = await long(e, mails, { trouble, from: NOW + 1 }); assert.match(two.d!.line!, /One mail .*I could not read for certain.* I have read to the end\./); const { since } = await e.run({ do: 'mail' }); assert.equal(since!.hard, undefined); assert.ok(since!.have.includes(bad)); assert.ok(since!.after);
});
test('the log on this device holds no word of a mail, three readings at most, and pushes out no mistake of ours; what comes from outside gets nothing in', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }); await on(e); for (let i = 0; i < 6; i++) await e.run({ do: 'mistake', at: '2026-12-17T09', made: 'fff0000', what: `Error a.js:${i}:1` });
  for (let i = 0; i < 8; i++) await reads(e, [card(`${i + 1}.00`, 'TEA SAMPLE')], { end: 'later', why: 'line', read: i, said: { '0': i + 1, 'meera@mail.example': 1, '403.TEA': 2 } }); const all = notes(sql); assert.equal(all.filter((x) => x.startsWith('Mail ')).length, 3); assert.equal(all.filter((x) => x.startsWith('Error ')).length, 6); assert.equal(all.at(-1), 'Mail line 7/1 0:8'); assert.ok(!/TEA|meera|Rs/i.test(all.join())); await reads(e, [], {}); assert.equal(notes(sql).length, all.length, 'a reading that went well leaves none');
});
test('the year in pieces: one Undo for all of it, a stretch counts as read only at its end, and a mail that does not come holds nothing up', async () => {
  const many = Array.from({ length: 25 }, (_, i) => old(`${i + 1}.00`, `SHOP SAMPLE ${String.fromCharCode(65 + i)}`, 120)), box = [old('10.00', 'NOW SAMPLE', 3), ...many, old('500.00', 'OLD SAMPLE', 300)], e = engine(); await on(e); await reads(e, [box[0]]); const was = all(e), bad = many[3].id.slice(5); let d: Done = { ok: false }, n = 0;
  do { const { since } = await e.run({ do: 'mail', older: true }); if (!since) break; assert.ok(n++ < 12); const g = playGmail({ me: ME, mails: box }, { trouble: (p) => (p.includes(`${bad}?format=full`) ? { status: 500 } : undefined) }), put = (x: Omit<MailBody, 'from'>) => e.run({ do: 'mail', read: { ...x, from: NOW, back: since.after! } }); const got = await readBox(gmailReader({ ...since, piece: 8 }), (p) => g.ask(p), async () => {}, undefined, { piece: async (x) => { d = await put(x); assert.equal((await e.run({ do: 'mail', older: true })).since!.before, since.before); return true; } }); d = await put(got!); } while (d.more);
  assert.equal(all(e) - was, 32_500 - 400 + 50_000); assert.match(d.line!, /^25 new entries from your mail\. One mail/); assert.equal((await row(e))!.older, undefined); await e.run({ do: 'undo', change: d.change! }); assert.equal(all(e), was);
});

// ---- a phone on which nobody has said yes (1 January 2027: "Google no longer lets me read it" on a phone where it never could)
const NONE = { from: NOW, facts: [], seen: [], opened: 0, others: 0, end: 'none' as const }, BLAME = /no longer|password|Stopped|stopped|again/;
test('mail is on and nobody has said yes on this phone: no end, no password, nothing in the bell, and what can be done; the first reading clears it', async () => {
  const e = engine(); await on(e); assert.ok((await e.run({ do: 'mail', read: NONE })).ok); let r = (await row(e))!; assert.equal(r.note, 'Not connected on this phone yet'); assert.equal(r.offer, 'I can read your bank’s mail on this phone. Google asks you once for that, and then I read it here by myself.'); assert.equal(r.stopped, undefined); assert.equal(r.missing, undefined); assert.doesNotMatch(JSON.stringify(r), BLAME); assert.deepEqual(await bell(e), []); assert.equal(r.on, true, 'mail stays on for the other devices');
  await reads(e, [card('50.00', 'A SAMPLE')]); r = (await row(e))!; assert.equal(r.offer, undefined); assert.match(r.note, /last read today/);
  // Stopped on another device and switched on again there: this phone gave its leave back, and that is no end either.
  await reads(e, [], { end: 'ended' }); assert.ok((await row(e))!.stopped); await e.run({ do: 'mail', read: NONE }); r = (await row(e))!; assert.equal(r.stopped, undefined); assert.ok(r.offer); assert.deepEqual(await bell(e), []); await on(e); assert.equal((await row(e))!.offer, undefined, 'a yes ends it before anything is read');
});
test('an end that was written down where nothing was ever read comes right by itself, and after a tap on Connect it reads as on any phone', async () => {
  const sql = nodeSql(), first = engine(meera(), { sql }); await on(first); first.stop(); sql.transaction([{ sql: 'INSERT OR REPLACE INTO kept VALUES (?, ?)', args: ['mail', JSON.stringify({ have: [], waiting: [], needs: [], answers: {}, unread: 0, apart: 0, others: 0, added: 0, ended: { at: NOW - 3_600_000 } })] }]);
  const e = engine(undefined, { records: undefined, sql }); await e.idle(); assert.deepEqual(await bell(e), []); await e.run({ do: 'mail' }); const r = (await row(e))!; assert.ok(r.offer); assert.equal(r.stopped, undefined); assert.doesNotMatch(r.note + r.offer, BLAME); const why = await e.once('wrong', { what: 'mail' }); assert.doesNotMatch([why.line, ...why.more ?? []].join(' '), /no longer|password/);
  await on(e); assert.match((await reads(e, [card('50.00', 'A SAMPLE')])).line!, /1 new entry from your mail/); assert.match((await row(e))!.note, /1 entry, last read today/);
  // The app of before may have left the same in the inbox of the phone.
  const f = engine(new Store('me00', () => NOW)); await on(f); await f.run({ do: 'mail', read: { ...NONE, end: 'ended' } }); assert.ok((await row(f))!.offer); assert.deepEqual(await bell(f), []);
});
// A phone, 1 January 2027: each "Read on" ended after two seconds with a sentence that was not true, and the page of money held nothing and did not say why.
const refuses = (...names: string[]) => (p: string) => (p.startsWith('messages?') && names.some((n) => new RegExp(`[(+ ]${n.replaceAll('.', '\\.')}[) ]`).test(new URLSearchParams(p.split('?')[1]).get('q')!)) ? { status: 400, body: { error: { errors: [{ reason: 'badRequest' }] } } } : undefined);
test('a search that Google refuses: the rest is read to its end and kept, the page names whose mail was not looked for, never says that all was read, and asks again until it was', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }); await on(e); const was = spent(e), mails = lot(4), trouble = refuses('hdfcbank.net', 'icicibank.com');
  for (let i = 0; i < 2; i++) { const { d } = await long(e, mails, { trouble, from: NOW + i }); assert.equal(spent(e), was); assert.match(d!.line!, /Google refused my search for mail from HDFC and ICICI, so I may not have all of it\. Everything else was read\./); assert.doesNotMatch(d!.line!, /few of the mails|read to the end|no mail from|Nothing new/); const r = (await row(e))!; assert.match(r.stopped!, /^Google refused my search for mail from HDFC and ICICI/); assert.doesNotMatch(r.note, /not to the end/); assert.equal(r.missing?.line.includes('HDFC') ?? false, false, 'nobody is told that a bank did not write where nobody looked'); }
  const { since } = await e.run({ do: 'mail' }); assert.ok(since!.after, 'the others need not be looked at again'); assert.deepEqual(Object.keys(since!.left!), ['hdfcbank.net', 'icicibank.com']); assert.match(notes(sql).at(-1)!, /^Mail search 0\/0 400\.badRequest:\d+$/);
  e.stop(); const f = engine(undefined, { records: undefined, sql }); await f.idle(); const { d } = await long(f, mails, { from: NOW + 9 }); assert.match(d!.line!, /4 new entries from your mail\..* I have read to the end\.$/); assert.ok(spent(f) > was); assert.equal((await row(f))!.stopped, undefined); assert.equal((await f.run({ do: 'mail' })).since!.left, undefined);
});
test('Google refuses every search: that is said as it is, and the next reading begins where this one did', async () => {
  const e = engine(); await on(e); const { d } = await long(e, lot(3), { trouble: (p) => (p.startsWith('messages?') ? { status: 400 } : undefined) }); assert.match(d!.line!, /^Google refused every search for your bank’s mail/); assert.match((await row(e))!.stopped!, /^Google refused every search/); assert.equal((await e.run({ do: 'mail' })).since!.after, undefined);
});
test('a look a moment after the last reading asks nothing, so it does not make a reading whole that was not', async () => {
  const e = engine(); await on(e); const body = { from: NOW, facts: [], seen: [], opened: 0, others: 0 }; await e.run({ do: 'mail', read: { ...body, end: 'later', why: 'some', read: 9 } }); const was = await row(e); await e.run({ do: 'mail', read: { ...body, from: NOW + 1, end: 'all', skipped: true } }); assert.deepEqual(await row(e), was); assert.match(was!.stopped!, /a few of the mails/); assert.equal((await e.run({ do: 'mail' })).since!.after, undefined);
});
test('mails were looked at and nothing was entered: the page says why. What was taken out stays out, also after mail was connected anew, and that is named with what brings it', async () => {
  const e = engine(), mails = lot(3); await on(e); const was = spent(e); await long(e, mails); assert.equal((await row(e))!.nothing, undefined, 'it brought something'); assert.ok(spent(e) > was);
  await pick(e, await e.run({ do: 'connect', source: 'mail', on: false }), 'forget'); await on(e); assert.equal((await row(e))!.nothing, undefined, 'nothing was looked at yet'); await long(e, mails, { from: NOW + 1 }); assert.equal(spent(e), was, 'the promise stays'); assert.equal((await row(e))!.nothing, 'I looked at 3 mails and made no new entry. 3 were from a bank, a card or a payment app: 3 understood, 0 not. 3 tell of entries that were taken out before. These do not come back from mail, but a statement can bring them.');
  const k = engine(); await on(k); await long(k, mails); await pick(k, await k.run({ do: 'connect', source: 'mail', on: false }), 'keep'); await on(k); await long(k, mails, { from: NOW + 1 }); assert.equal((await row(k))!.nothing, 'I looked at 3 mails and made no new entry. 3 were from a bank, a card or a payment app: 3 understood, 0 not. 3 tell of entries that are here already.');
  const u = engine(); await on(u); await reads(u, [mail('hdfc', 'Rs.420.00 and Rs.560.00 were debited from account 1234 on 17-12-26.')]); assert.equal((await row(u))!.nothing, 'I looked at 1 mail and made no new entry. 1 was from a bank, a card or a payment app: 0 understood, 1 not.');
  const n = engine(); await on(n); await reads(n, [mail('hdfc', 'KIRAN SAMPLE has requested Rs.500.00 from you.')]); assert.equal((await row(n))!.nothing, 'I looked at 1 mail and made no new entry. 1 was from a bank, a card or a payment app: 1 understood, 0 not. 1 told of no payment that was made.');
});
test('the past year with a search that Google refuses goes on, and the next reading asks for what was left out from the first day of it', async () => {
  const e = engine(); await on(e); await long(e, lot(2)); const { since } = await e.run({ do: 'mail', older: true }), g = playGmail({ me: ME, mails: [] }, { trouble: refuses('hdfcbank.net') }), got = (await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!; assert.equal(got.end, 'all');
  await e.run({ do: 'mail', read: { ...got, from: NOW, back: since!.after! } }); assert.deepEqual((await e.run({ do: 'mail' })).since!.left, { 'hdfcbank.net': since!.after }); assert.ok((await e.run({ do: 'mail', older: true })).since!.before! <= since!.after!, 'the stretch before is next');
});
test('read, stop, connect again, read on: whatever was answered about the entries, or nothing, every payment stands there, and none is lost', async () => {
  for (const answer of ['none', 'keep', 'forget'] as const) for (const ends of ['4321', '8765']) {
    const e = engine(), mails = [card('50.00', 'A SAMPLE', undefined, ends), card('70.00', 'B SAMPLE', undefined, ends)]; await on(e); const was = spent(e); await reads(e, mails); const d = await e.run({ do: 'connect', source: 'mail', on: false }); if (answer !== 'none' && d.asks) await pick(e, d, answer);
    await on(e); assert.deepEqual((await e.run({ do: 'mail', look: true })).since, { have: [] }, 'the phone hears by this that the records know of no mail'); await reads(e, mails, { from: NOW + 1 }); const now = (await row(e))!;
assert.equal(spent(e) - was, answer === 'forget' ? 0 : 12_000, answer); assert.match(now.nothing!, answer === 'forget' ? /2 tell of entries that were taken out before/ : /2 tell of entries that are here already/);
  }
});
test('no entry, and the numbers say what became of every mail; where an older version did not count, that is said', async () => {
  const other = { ...card('9.00', 'X SAMPLE'), id: 'mail:z1' }; other.headers = other.headers.map(([k, v]) => [k, k === 'To' ? 'asha@mail.example' : v] as [string, string]); const code = { ...card('8.00', 'Y SAMPLE'), id: 'mail:z2' }; code.headers = code.headers.map(([k, v]) => [k, k === 'Subject' ? 'Your login' : v] as [string, string]);
  const mails = [mail('hdfc', 'Rs.420.00 and Rs.560.00 were debited from account 1234 on 17-12-26.'), mail('hdfc', 'KIRAN SAMPLE has requested Rs.500.00 from you.'), mail('phonepe.com', 'Paid ₹50.00 to TEA SAMPLE on 16 Dec 2026. UPI transaction ID: 600000000123'), other, code], sql = nodeSql(), e = engine(meera(), { sql }); await on(e); await reads(e, mails);
  assert.equal((await row(e))!.nothing, 'I looked at 5 mails and made no new entry. 3 were from a bank, a card or a payment app: 2 understood, 1 not. 1 is from a payment app alone, and I wait for the bank’s word. 1 told of no payment that was made. 1 was written to another address, so I left it closed. 1 was a code, or not proven to come from a bank, so I left it closed.');
  e.stop(); const { opened: _, ...old } = kept<Record<string, unknown>>(sql, 'mail')!; sql.transaction([keep('mail', old)]); const f = engine(undefined, { records: undefined, sql }); await f.idle(); await f.run({ do: 'mail' });
  assert.equal((await row(f))!.nothing, 'I looked at 5 mails and made no new entry. 1 from your bank I could not read for certain. 1 is from a payment app alone, and I wait for the bank’s word. 1 was written to another address, so I left it closed. What became of the other 2 I did not count then.');
});
test('the reader has learned: what an older one looked at is read once more by itself, nothing stands twice, what was taken out stays out, and the page says how many more there are', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }), mails = [card('50.00', 'TEA SAMPLE'), card('70.00', 'B SAMPLE'), card('90.00', 'C SAMPLE')]; await on(e); const was = spent(e); await reads(e, mails.slice(0, 2));
  const gone = [...e.store.haps()].find((h) => h.text === 'B Sample')!; await e.run({ do: 'forget', id: gone.id }); assert.equal(spent(e) - was, 5_000); e.stop();
  // As the version before left it: it had looked at all three and not understood the third.
  const { eyes: _, ...old } = kept<Record<string, unknown>>(sql, 'mail')!; sql.transaction([keep('mail', { ...old, have: mails.map((m) => m.id.slice(5)), unread: 1 })]);
  const f = engine(undefined, { records: undefined, sql }); await f.idle(); const { since } = await f.run({ do: 'mail' }); assert.deepEqual([since!.have, since!.after], [[], undefined], 'nothing is left out, and it begins 90 days back'); assert.equal((await row(f))!.news, 'I can read more of your bank’s mail now. The next reading looks at all of it once more.');
  const d = await reads(f, mails); assert.match(d.line!, /^I can read more of your bank’s mail now, so I looked at all of it once more: 1 new entry\./); assert.equal(spent(f) - was, 14_000); assert.equal([...f.store.haps()].filter((h) => h.text === 'Tea Sample').length, 1); assert.equal([...f.store.haps()].filter((h) => h.text === 'B Sample').length, 0);
  assert.match((await row(f))!.news!, /: 1 new entry\.$/); assert.equal(kept<{ unread: number }>(sql, 'mail')!.unread, 0, 'counted anew'); f.stop();
  const g = engine(undefined, { records: undefined, sql }); await g.idle(); assert.equal((await g.run({ do: 'mail' })).since!.have!.length, 3, 'only once');
});
test('"What went wrong?" says for each bank at which step a mail was not understood, in numbers and with no word of it', async () => {
  const e = engine(); await on(e); await reads(e, [mail('hdfc', 'Rs.420.00 and Rs.560.00 were debited from account 1234 on 17-12-26.'), mail('hdfc', 'Rs.421.00 debited from your account 1234 to KIRAN SAMPLE on 17-12-26 is disputed.'), mail('axis', 'Rs.1.50 lakh has been debited from your account 1234 on 17-12-26.')]);
  const more = (await e.once('wrong', { what: 'mail' })).more!.join(' '); assert.match(more, /Mails I could not read: HDFC 2 \((?:more than one sum 1, taken back, on its way or told twice 1|taken back, on its way or told twice 1, more than one sum 1)\); Axis 1 \(no clear sum 1\)\./); assert.doesNotMatch(more, /KIRAN|420|421|1234/i);
});
test('a likely payment stands among the entries with its question: yes settles it, no takes it out with an Undo, and neither comes back with the next reading', async () => {
  const e = engine(), mails = [card('50.00', 'TEA SAMPLE'), mail('hdfc', 'Rs.420.00 whooshed from your card 4321 at SHOP SAMPLE on 16-12-26.'), mail('hdfc', 'Rs.560.00 whooshed from your card 4321 at BOOK SAMPLE on 16-12-26.')]; await on(e); const was = spent(e), d = await reads(e, mails); assert.match(d.line!, /3 new entries from your mail\. 2 of them are only likely: please check them among the entries\./); assert.equal(spent(e) - was, 103_000);
  const entry = async (name: string) => (await e.once('entries', { month: '2026-12' })).groups.flatMap((g) => g.rows).find((r) => r.name === name), shop = (await entry('Shop Sample'))!; assert.deepEqual([shop.note, shop.asks, !!shop.why], ['Please check', { text: 'Is this right?', options: [{ key: 'right', label: 'Yes' }, { key: 'wrong', label: 'No, take it out' }], check: true }, true]); assert.equal((await entry('Tea Sample'))!.asks?.check, undefined, 'a certain one is not asked about');
  assert.ok((await e.run({ do: 'check', id: shop.id, right: true })).ok); assert.notEqual((await entry('Shop Sample'))!.note, 'Please check'); assert.equal((await e.run({ do: 'check', id: shop.id, right: false })).ok, false, 'there is nothing to ask any more'); assert.equal(spent(e) - was, 103_000);
  const [q] = await bell(e); assert.match(q.title, /^Book Sample, ₹560, yesterday$/); assert.equal(q.asks!.text, 'I read this payment in a mail of your bank, and I am not sure that I understood it. Did this payment happen as it stands here?'); assert.match(q.asks!.shown![0], /^The mail says: “Rs\.560\.00 whooshed/); const gone = await pick(e, q, 'wrong'); assert.ok(gone.ok && gone.change); assert.equal(spent(e) - was, 47_000); assert.deepEqual(await bell(e), []);
  const g = playGmail({ me: ME, mails }); await e.run({ do: 'mail', read: { ...(await readBox(gmailReader({ have: [] }), (p) => g.ask(p), async () => {}))!, from: NOW + 1 } }); assert.equal(spent(e) - was, 47_000); assert.deepEqual(await bell(e), []);
  await e.run({ do: 'undo', change: gone.change! }); assert.equal(spent(e) - was, 103_000); assert.equal((await bell(e)).length, 1);
});
test('a question about a likely payment is taken off the bell, and the next one comes: none waits behind one that somebody put away', async () => {
  const e = engine(); await on(e); await reads(e, [mail('hdfc', 'Rs.420.00 whooshed from your card 4321 at SHOP SAMPLE on 16-12-26.'), mail('hdfc', 'Rs.560.00 whooshed from your card 4321 at BOOK SAMPLE on 16-12-26.')]); const was = spent(e), [one, ...more] = await bell(e); assert.equal(more.length, 0, 'one at a time');
  assert.ok((await e.run({ do: 'dismiss', keys: one.off! })).ok); const [two] = await bell(e); assert.ok(two && two.title !== one.title, 'the other one'); assert.ok((await e.run({ do: 'dismiss', keys: two.off! })).ok); assert.deepEqual(await bell(e), []); assert.equal(spent(e), was, 'nothing was settled by that');
  const away = (await e.once('bell', {})).away!; assert.deepEqual(away.map((q) => q.title).sort(), [one.title, two.title].sort()); assert.ok((await pick(e, away.find((q) => q.title === one.title)!, 'right')).ok); assert.equal((await e.once('bell', {})).away!.length, 1);
});
test('a phone that had called senders refused, from a later day on: with the new reader all their ninety days are asked for again, and nothing stands twice', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }), day = 86_400, at = (ago: number) => NOW - ago * day * 1000, mails = [{ ...card('50.00', 'TEA SAMPLE'), at: at(1) }, { ...mail('axis', 'Rs.70.00 has been debited from your HDFC Bank Credit Card ending 4321 at OLD SAMPLE on 20-11-26.'), at: at(27) }], sec = Math.floor(NOW / 1000); await on(e); await reads(e, [mails[0]]); const was = spent(e); e.stop();
  const { eyes: _, ...old } = kept<Record<string, unknown>>(sql, 'mail')!; sql.transaction([keep('mail', { ...old, after: sec - day, owed: { 'axisbank.com': sec - day, 'cred.club': sec - day }, unsought: ['Axis', 'CRED'] })]);
  const f = engine(undefined, { records: undefined, sql }); await f.idle(); const { since } = await f.run({ do: 'mail' }); assert.deepEqual([since!.left, since!.after, since!.have], [undefined, undefined, []]); assert.doesNotMatch(JSON.stringify(await row(f)), /refused/);
  const g = playGmail({ me: ME, mails }, { now: NOW }), got = (await readBox(gmailReader({ ...since, now: sec }), (p) => g.ask(p), async () => {}))!; assert.equal(got.seen.length, 2, 'also the one of four weeks ago'); await f.run({ do: 'mail', read: { ...got, from: NOW } }); assert.equal(spent(f), was, 'what stood there stands once'); assert.doesNotMatch(JSON.stringify(await row(f)), /refused/);
});
