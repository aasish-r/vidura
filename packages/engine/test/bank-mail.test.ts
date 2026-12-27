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
import { nodeSql, onDisk, whole } from './node-sql.ts';
import { own } from '../../../tools/safe/own-time.ts';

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
  await on(e); const was = spent(e), d = await reads(e, two); assert.ok(d.ok && d.change); assert.equal(d.line, 'HDFC wrote to you. 2 entries from your mail.'); assert.equal(spent(e) - was, 70_240); assert.equal(onDisk(e.ctx().sql!), whole(e.store)); assert.equal((await row(e))!.note, '2 entries, last read today');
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
  e.stop(); const f = createEngine({ sql, me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {} }); await f.idle(); let y = await pick(f, (await bell(f))[0], 'mine'); while (y.asks) y = await pick(f, y, 'new');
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
  const e = engine(); await on(e); const facts = (await box(e, Array.from({ length: 1500 }, (_, i) => card(`${i + 1}.00`, `SHOP ${i % 40} SAMPLE`, undefined, '8765')))); await e.run({ do: 'mail', read: facts }); const t = own(); for (let i = 0; i < 10; i++) { e.tick(); await bell(e); } const took = own() - t; assert.ok(took < 1000, `${took}`);
});
test('"Forget everything" leaves nothing of the mailbox', async () => {
  const e = engine(meera(), { wipe: async () => true }); await on(e); await reads(e, [card('50.00', 'A SAMPLE'), card('70.00', 'B SAMPLE', undefined, '8765')]);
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
const money = async (e: Host) => { const { past, mailed } = await e.once('track', { page: 'money' }); return { past, mailed }; };
const all = (e: Host) => spending(e.store, '2025-12-01', '2026-12-31').total ?? 0;
test('the past year comes only when it is asked for, stretch by stretch, the newest first, and every mail once', async () => {
  const e = engine(), box = [old('10.00', 'NOW SAMPLE', 3), ...[70, 85, 100, 175, 250, 340, 364].map((d, i) => old(`${i + 1}00.00`, `OLD SAMPLE ${'ABCDEFG'[i]}`, d)), old('9000.00', 'TOO OLD SAMPLE', 380)]; assert.equal((await e.run({ do: 'mail', older: true })).since, undefined, 'not before a yes'); await on(e); const was = all(e);
  const near = box.filter((m) => m.at > NOW - 90 * DAY * 1000); await reads(e, near); const first = all(e) - was; assert.equal(first, 1_000 + 10_000 + 20_000); assert.ok((await row(e))!.older); assert.equal((await money(e)).mailed!.ask!.title, 'Bring in the past months?');
  const { d, asked } = await year(e, box); assert.equal(all(e) - was, 1_000 + 100 * 100 * (1 + 2 + 3 + 4 + 5 + 6 + 7)); assert.equal(d.line, '5 entries from your mail.', 'said once, for all of it'); assert.ok(asked.length >= 4); asked.forEach((a, i) => { assert.ok(a.before! - a.after! <= 90 * DAY); if (i) assert.equal(a.before, asked[i - 1].after, 'no day between them'); }); assert.ok(Math.abs(asked.at(-1)!.after! - (SEC - 365 * DAY)) <= 1);
  assert.equal((await e.run({ do: 'mail', older: true })).since, undefined); assert.equal((await row(e))!.older, undefined); const { mailed } = await money(e); assert.equal(mailed!.ask, undefined); assert.match(mailed!.line!, /^From your bank’s mail, .* to 14 Dec/);
  assert.equal(onDisk(e.ctx().sql!), whole(e.store)); assert.equal((await e.run({ do: 'mail' })).since!.after, SEC - DAY, 'what is new is still asked for from the last reading on');
});
test('a stretch with more mails than one reading takes is read to its end, and one that breaks goes on where it was', async () => {
  const many = Array.from({ length: 25 }, (_, i) => old(`${i + 1}.00`, `SHOP SAMPLE ${String.fromCharCode(65 + i)}`, 120)), box = [old('10.00', 'NOW SAMPLE', 3), ...many, old('500.00', 'OLD SAMPLE', 300)], e = engine(); await on(e); await reads(e, [box[0]]); const was = all(e);
  const one = await year(e, box, { most: 10, breaks: 1 }); assert.match(one.d.line!, /I have not read the whole year yet/); assert.ok((await row(e))!.older); const part = all(e) - was; assert.ok(part > 0 && part < 32_500 + 50_000);
  const two = await year(e, box, { most: 10 }); assert.equal(all(e) - was, 32_500 + 50_000); assert.equal(two.asked[0].before, one.asked.at(-1)!.before); assert.doesNotMatch(two.d.line!, /not read the whole year/); assert.equal((await row(e))!.older, undefined);
});
test('an account nobody knows holds up the past before anything of it is thrown away, and after the answer all of it counts', async () => {
  const box = [old('10.00', 'NOW SAMPLE', 3), ...Array.from({ length: 700 }, (_, i) => old('1.00', `SHOP ${i % 40} SAMPLE`, 81 + Math.floor(i / 9), '8765')).map((m, i) => ({ ...m, text: m.text!.replace('20:10:00', `${10 + Math.floor(i / 60)}:${String(i % 60).padStart(2, '0')}:00`) })), old('500.00', 'OLD SAMPLE', 300)], e = engine(); await on(e); await reads(e, [box[0]]); const was = all(e);
  const one = await year(e, box); assert.match(one.d.line!, /not read the whole year.*One account I do not know yet/); assert.equal(all(e), was); assert.ok((await row(e))!.older); let y = await pick(e, (await bell(e))[0], 'mine'); while (y.asks) y = await pick(e, y, 'new'); assert.equal(all(e) - was, 70_000);
  await year(e, box); assert.equal(all(e) - was, 120_000);
});
test('a bill or a notice from last spring is no news: only what was paid comes from the past, and nothing is ahead because of it', async () => {
  const due = mail('sbicard', 'Your card ending 4321. Total Amount Due: Rs. 12,300.00 Payment Due Date: 05 Jun 2026'), e = engine(); await on(e); await reads(e, [old('10.00', 'NOW SAMPLE', 3)]); const planned = () => [...e.store.haps()].filter((h) => h.state === 'planned').length, n = planned(), tasks = e.store.things('task').length;
  const { d } = await year(e, [{ ...due, at: NOW - 200 * DAY * 1000 }, old('20.00', 'OLD SAMPLE', 200)]); assert.equal(d.line, '1 entry from your mail.', 'and it is not called unread'); assert.deepEqual([planned(), e.store.things('task').length], [n, tasks]);
});
test('Money says what the mail brought, with a way out that leaves what they changed or a statement told, and one Undo', async () => {
  const e = engine(); assert.equal((await money(e)).mailed, undefined); await on(e); const was = all(e); await reads(e, [card('50.00', 'A SAMPLE'), card('70.00', 'B SAMPLE')]); const h = [...e.store.haps()].find((x) => x.from?.some((s) => s.words?.includes('B SAMPLE')))!; assert.ok((await e.run({ do: 'edit', id: h.id, set: { text: 'Books for Kiran' } })).ok);
  const m = (await money(e)).mailed!; assert.deepEqual([m.of, m.line, m.out], ['mail', 'From your bank’s mail, 16 Dec', 'Take out']); const full = all(e), d = await e.run({ do: 'takeOut', of: 'mail' }); assert.ok(d.change); assert.equal(all(e) - was, 7_000, 'theirs stays'); assert.equal(e.store.get(h.id)!.from?.length ?? 0, 0); assert.equal((await money(e)).mailed, undefined); assert.ok((await row(e))!.on, 'new mail is still read');
  assert.equal((await e.run({ do: 'takeOut', of: 'mail' })).ok, false); await e.run({ do: 'undo', change: d.change! }); assert.equal(all(e), full); await e.run({ do: 'offered', key: 'mail', how: 'no' }); assert.equal((await money(e)).mailed!.ask, undefined); assert.ok((await row(e))!.older, 'it can still be asked for where the mail is');
});
test('an empty Money page names the mail as the second way only where mail can be read and is not', async () => {
  const bare = (more: Partial<Options>) => engine(undefined, { records: undefined, sql: undefined, ...more }); assert.equal((await money(bare({ mail: undefined }))).past!.ask!.mail, undefined); const e = bare({}); assert.equal((await money(e)).past!.ask!.mail, 'Read my bank’s mail'); await on(e); assert.equal((await money(e)).past!.ask!.mail, undefined);
});
