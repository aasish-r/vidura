// Bank mail in the engine: what a reading writes, what it asks, how it is taken back, and how it ends. The mails are invented and read by @vidura/money's own reader.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spending, type Store, type Thing } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { gmailReader, readBox } from '@vidura/money';
import { accountPdf, mail, ME, playGmail } from '@vidura/money/fixtures';
import type { Done } from '../src/api.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import type { MailBody } from '../src/phone.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 17, 11, 12);
const engine = (records: Store = meera(), more: Partial<Options> = {}): Host => createEngine({ records, sql: nodeSql(), me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, mail: {}, ...more });
type Mails = Parameters<typeof playGmail>[0]['mails'];
const box = async (e: Host, mails: Mails, more: Partial<MailBody> = {}): Promise<MailBody> => { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails }); return { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from: NOW, ...more }; };
const reads = async (e: Host, mails: Mails, more?: Partial<MailBody>): Promise<Done> => e.run({ do: 'mail', read: await box(e, mails, more) }), on = (e: Host) => e.run({ do: 'connect', source: 'mail', on: true });
const card = (n: string, shop: string, day = '16 Dec, 2026', ends = '4321') => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending ${ends} towards ${shop} on ${day} at 20:10:00.`);
const row = async (e: Host) => (await e.once('reads', {})).rows.find((r) => r.source === 'mail'), bell = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.asks?.paper === 'mail'), spent = (e: Host) => spending(e.store, '2026-12-01', '2026-12-31').total ?? 0;
const pick = (e: Host, d: { asks?: Done['asks'] }, option: string) => e.run({ do: 'paper', paper: d.asks!.paper, key: d.asks!.key, option });

test('where mail cannot be read nobody is offered it, and nothing of it is taken', async () => {
  const e = engine(meera(), { mail: undefined }); assert.equal(await row(e), undefined); assert.equal((await e.run({ do: 'mail', read: { from: NOW, facts: [], seen: [], opened: 0, others: 0, end: 'all' } })).ok, false); assert.ok(await row(engine()));
});
test('before a yes nothing is written, and after it one reading is one change that one undo takes back', async () => {
  const e = engine(), before = whole(e.store), two = [card('612.40', 'SAMPLE BISTRO'), card('90.00', 'TEA SAMPLE')], early = await box(e, two); assert.equal((await e.run({ do: 'mail', read: early })).ok, false); assert.equal(whole(e.store), before);
  await on(e); const was = spent(e), d = await reads(e, two); assert.ok(d.ok && d.change); assert.equal(d.line, '2 entries from your mail.'); assert.equal(spent(e) - was, 70_240); assert.equal(onDisk(e.ctx().sql!), whole(e.store)); assert.equal((await row(e))!.note, '2 entries, last read today');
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
test('an account nobody has confirmed is asked about in the bell, once, and until then nothing of it counts; the question outlives a restart', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }); await on(e); const was = spent(e), mails = [card('50.00', 'A SAMPLE', undefined, '8765'), card('70.00', 'B SAMPLE', undefined, '8765'), card('30.00', 'C SAMPLE')], d = await reads(e, mails);
  assert.equal(spent(e) - was, 3_000); assert.match(d.line!, /1 entry from your mail\. One account I do not know yet/); const [q, ...more] = await bell(e); assert.equal(more.length, 0); assert.equal(q.title, 'HDFC wrote to you.'); assert.equal(q.asks!.text, 'Is the card ending 8765 yours?');
  e.stop(); const f = createEngine({ sql, me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {} }); let y = await pick(f, (await bell(f))[0], 'mine'); while (y.asks) y = await pick(f, y, 'new');
  assert.ok(y.change); assert.equal(spent(f) - was, 15_000); assert.deepEqual(await bell(f), []); assert.equal((await reads(f, mails)).change, undefined);
  await f.run({ do: 'undo', change: y.change! }); assert.equal(spent(f) - was, 3_000);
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
test('"not mine" keeps nothing of that account, now and later', async () => { const e = engine(); await on(e); const before = whole(e.store); await reads(e, [card('50.00', 'A SAMPLE', undefined, '8765')]); assert.equal(whole(e.store), before); assert.equal((await pick(e, (await bell(e))[0], 'not mine')).line, 'Then nothing of it counts.'); await reads(e, [card('70.00', 'B SAMPLE', undefined, '8765')]); assert.equal(whole(e.store), before); assert.deepEqual(await bell(e), []); });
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
  const e = engine(); await on(e); await reads(e, [], { end: 'ended' }); const [q] = await bell(e); assert.equal(q.title, 'Mail stopped today.'); assert.equal((await row(e))!.note, 'Stopped today. Connect it again'); await pick(e, q, 'ok'); assert.deepEqual(await bell(e), []); await reads(e, [], { end: 'ended' }); assert.deepEqual(await bell(e), []); await on(e); assert.doesNotMatch((await row(e))!.note, /Stopped/);
});
test('a mail with many facts, or one that is made up, holds nobody up and ends nothing', async () => {
  const e = engine(); await on(e); const facts = (await box(e, Array.from({ length: 1500 }, (_, i) => card(`${i + 1}.00`, `SHOP ${i % 40} SAMPLE`, undefined, '8765')))); await e.run({ do: 'mail', read: facts }); const t = performance.now(); for (let i = 0; i < 10; i++) { e.tick(); await bell(e); } assert.ok(performance.now() - t < 1000, `${performance.now() - t}`);
});
test('"Give me everything" has the sentence and "Forget everything" leaves nothing of the mailbox', async () => {
  const e = engine(meera(), { wipe: async () => true }); await on(e); await reads(e, [card('50.00', 'A SAMPLE'), card('70.00', 'B SAMPLE', undefined, '8765')]); const d = await e.run({ do: 'export', as: 'data' }); assert.ok(new TextDecoder().decode(d.file!.bytes).includes('towards A SAMPLE'));
  assert.equal((await bell(e)).length, 1); await e.run({ do: 'forgetEverything', sure: true }); assert.deepEqual((await e.run({ do: 'mail' })).since, { have: [] }); assert.equal(e.ctx().mail!().waiting.length, 0);
});
test('the sentence of a mail never goes to a model, whatever is asked', async () => {
  const sent: string[] = [], acts = [{ do: 'ask_money', what: 'bistro' }, { do: 'ask_words', what: 'bistro' }, { do: 'ask_open', what: 'bistro' }]; let n = 0;
  const e = engine(meera(), { relay: async (job, input) => { sent.push(JSON.stringify([job, input])); return job === 'understand' ? { ok: true, out: { acts: [{ gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...acts[n++ % 3] }], unsure: 'none' } } : { ok: false, why: 'late' }; } });
  await e.run({ do: 'connect', source: 'model', on: true }); await on(e); await reads(e, [card('612.40', 'SAMPLE BISTRO')]); const before = sent.length;
  for (const q of ['What did I spend at Sample Bistro?', 'What do you know about the bistro?', 'Why do you think I was at the bistro?', 'Was the bistro worth it?', 'Tell me about my card']) { await e.say(q); await e.idle(); }
  assert.ok(sent.length > before, 'the model was asked'); assert.ok(sent.every((x) => !/debited|towards|20:10|612|mail:/i.test(x)), sent.find((x) => /debited|towards|20:10|612|mail:/i.test(x)));
});
test('a payment that was undone does not come back, also when another device reads the same mail', async () => {
  const e = engine(), mails = [card('90.00', 'TEA SAMPLE')]; await on(e); const was = spent(e), d = await reads(e, mails), read = await (async () => { const g = playGmail({ me: ME, mails }); return { ...(await readBox(gmailReader(), (p) => g.ask(p), async () => {}))!, from: NOW }; })(); assert.equal(spent(e) - was, 9_000);
  await e.run({ do: 'undo', change: d.change! }); assert.equal(spent(e), was); const again = await e.run({ do: 'mail', read }); assert.equal(spent(e), was); assert.equal(again.change, undefined);
});
