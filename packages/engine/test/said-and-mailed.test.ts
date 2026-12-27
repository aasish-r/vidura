// A payment that is said and also comes from the bank is one entry, whichever is first (#128). Invented people, shops and mails.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { life as begin } from './acted.ts';
import { type Happening, spending } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { gmailReader, readBox } from '@vidura/money';
import { accountPdf, mail, ME, playGmail } from '@vidura/money/fixtures';
import type { Host } from '../src/host.ts';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Says } from './hears.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 17, 11, 12);
async function life() {
  const ai = mind(), e: Host = createEngine({ records: meera(), sql: nodeSql(), me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {}, papers: { thread: () => 'here' }, relay: ai.relay }); await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'connect', source: 'mail', on: true });
  const had = new Set([...e.store.haps()].map((h) => h.id)), was = spending(e.store, '2026-12-01', '2026-12-31').total ?? 0;
  return { e, ai, spent: () => ((spending(e.store, '2026-12-01', '2026-12-31').total ?? 0) - was) / 100, made: () => [...e.store.haps()].filter((h) => !had.has(h.id) && h.act === 'do') as Happening[],
    async mails(...texts: string[]) { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails: texts.map((t) => mail('hdfc', t)) }); return e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from: NOW } }); } };
}
const DINNER: Says = { do: 'spend', what: 'Dinner', sum: '600' }, card = (n: string, shop = 'SAMPLE BISTRO', at = '13:10') => `Rs.${n} is debited from your HDFC Bank Credit Card ending 4321 towards ${shop} on 17 Dec, 2026 at ${at}:00.`;

test('"Paid 600 for dinner" and the bank\'s mail about it are one entry, with the bank\'s figure and the person\'s kind, whichever comes first', async () => {
  for (const [bank, n] of [['612.40', 612.4], ['600.00', 600]] as const) for (const first of ['said', 'mail']) {
    const { e, ai, spent, made, mails } = await life(); let line = ''; if (first === 'mail') await mails(card(bank)); line = (await ai.say(e, 'Paid 600 for dinner', [DINNER])).line ?? ''; if (first === 'said') await mails(card(bank));
    assert.equal(spent(), n, `${bank}, ${first} first`); const [h, ...more] = made(); assert.equal(more.length, 0); assert.deepEqual(h.effects.map((x) => x.thing).sort(), ['card', 'food']); assert.deepEqual(h.from!.map((x) => x.as).sort(), ['bank mail', 'said']);
    if (first === 'mail') { assert.match(line, /The bank has it already, with .*It stands once/); assert.equal(line.includes('₹612.40'), n !== 600); }
  }
});
test('its Undo takes back only what was said, and the bank\'s entry stays', async () => {
  const { e, ai, spent, made, mails } = await life(); await mails(card('600.00')); const t = await ai.say(e, 'Paid 600 for dinner', [DINNER]); assert.equal((await e.run({ do: 'undo', change: t.change! })).ok, true); assert.equal(spent(), 600); assert.deepEqual(made().map((h) => [h.from!.map((x) => x.as), h.effects.map((x) => x.thing).includes('unsorted')]), [[['bank mail'], true]]);
});
test('two of one price: said twice they are two, each with a mail of its own, and a third that is said is new', async () => {
  const { e, ai, spent, made, mails } = await life(); await mails(card('120.00', 'TEA SAMPLE', '09:10'), card('120.00', 'TEA SAMPLE', '16:40'));
  for (const n of [240, 240, 360]) { await ai.say(e, 'Paid 120 for tea', [{ do: 'spend', what: 'Tea', sum: '120' }]); assert.equal(spent(), n); } assert.equal(made().length, 3);
});
test('another sum and cash are payments of their own', async () => {
  for (const [said, act, all] of [['Paid 900 for dinner', { ...DINNER, sum: '900' }, 1500], ['Paid 600 cash for dinner', { ...DINNER, what: 'Dinner, cash' }, 1200]] as const) for (const first of ['said', 'mail']) {
    const { e, ai, spent, mails } = await life(); if (first === 'mail') await mails(card('600.00')); await ai.say(e, said, [act]); if (first === 'said') await mails(card('600.00')); assert.equal(spent(), all, `${said}, ${first} first`);
  }
});
test('a payment that is filed only after a question is held against the bank\'s too', async () => {
  // She was asked what it was, the bank's mail came meanwhile, and then she answered.
  const { e, ai, spent, mails } = await life(), t = await ai.say(e, 'Sample Bistro 600, or was it Asha who paid', [], { sure: false, ask: 'Who paid?', options: ['I did', 'Asha'] }); assert.equal(t.state, 'asking'); await mails(card('600.00')); assert.equal(spent(), 600); ai.next([DINNER]); assert.ok((await e.run({ do: 'choose', turn: t.id, key: 's1' })).ok); assert.equal(spent(), 600);
});
test('money that came is one entry too, whether it is said or mailed first', async () => {
  const got = 'Rs.5,000.00 has been credited to your account ending 1234 from VPA asha.sample@okbank ASHA SAMPLE on 17-12-26.';
  for (const first of ['said', 'mail']) { const { e, ai, made, mails } = await life(); if (first === 'mail') await mails(got); await ai.say(e, 'I received 5000 today', [{ do: 'receive', sum: '5000' }]); if (first === 'said') await mails(got); assert.deepEqual(made().map((h) => h.from!.map((x) => x.as).sort()), [['bank mail', 'said']], first); }
});
test('a statement covers its days, and a mail covers none: what comes after the statement is still named (#129)', async () => {
  const { e, mails, made } = await life(), open = async () => (await e.once('entries', {})).uncovered ?? '';
  let d = await e.run({ do: 'file', name: 'statement.pdf', type: 'application/pdf', bytes: accountPdf({ opening: 90_000_000, ends: '1234', from: '2026-12-01', to: '2026-12-10', txs: [{ day: '2026-12-03', n: -45_000, words: 'UPI/SAMPLE GROCER/60001' }] }) });
  for (let i = 0; i < 4 && d.asks; i++) d = await e.run({ do: 'paper', paper: d.asks.paper, key: d.asks.key, option: d.asks.options[0].key }); assert.ok(d.change, d.line);
  const was = await open(); assert.match(was, /covers Fri 11 to today/); const had = made().length;
  await mails(...[11, 12, 13, 14, 15, 16, 17].map((n) => `Rs.${n}0.00 is debited from account 1234 to VPA shop${n}@okbank SHOP SAMPLE on ${n}-12-26. Avl bal Rs.8,00,000.00. Your UPI transaction reference number is 6000000002${n}.`));
  assert.ok(made().length > had, 'no mail was filed, so nothing is proven'); assert.equal(await open(), was);
});
test('what was paid in cash leaves the cash and not the account', async () => {
  const l = await begin('2026-12-17T10:00'); await l.say('200 in cash for the auto', [{ do: 'spend', what: 'cash auto', sum: '200' }]);
  assert.deepEqual([...l.e.store.haps()].flatMap((h) => h.effects).map((x) => l.e.store.find(x.thing)?.name).sort(), ['Cash taken out', 'Travel']);
});
