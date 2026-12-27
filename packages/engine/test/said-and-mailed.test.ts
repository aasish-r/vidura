// A payment that is said and also comes from the bank is one entry, whichever is first (#128). Invented people, shops and mails.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Happening, spending } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { gmailReader, readBox } from '@vidura/money';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import type { Relay } from '../src/relay.ts';
import { createEngine, type Host } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 17, 11, 12);
async function life(relay?: Relay) {
  const e: Host = createEngine({ records: meera(), sql: nodeSql(), me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {}, ...(relay ? { relay } : {}) }); if (relay) await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'connect', source: 'mail', on: true });
  const had = new Set([...e.store.haps()].map((h) => h.id)), was = spending(e.store, '2026-12-01', '2026-12-31').total ?? 0;
  return { e, spent: () => ((spending(e.store, '2026-12-01', '2026-12-31').total ?? 0) - was) / 100, made: () => [...e.store.haps()].filter((h) => !had.has(h.id) && h.act === 'do') as Happening[],
    async mails(...texts: string[]) { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails: texts.map((t) => mail('hdfc', t)) }); return e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from: NOW } }); } };
}
const card = (n: string, shop = 'SAMPLE BISTRO', at = '13:10') => `Rs.${n} is debited from your HDFC Bank Credit Card ending 4321 towards ${shop} on 17 Dec, 2026 at ${at}:00.`;

test('"Paid 600 for dinner" and the bank\'s mail about it are one entry, with the bank\'s figure and the person\'s kind, whichever comes first', async () => {
  for (const [bank, n] of [['612.40', 612.4], ['600.00', 600]] as const) for (const first of ['said', 'mail']) {
    const { e, spent, made, mails } = await life(); let line = ''; if (first === 'mail') await mails(card(bank)); line = (await e.say('Paid 600 for dinner')).line ?? ''; if (first === 'said') await mails(card(bank));
    assert.equal(spent(), n, `${bank}, ${first} first`); const [h, ...more] = made(); assert.equal(more.length, 0); assert.deepEqual(h.effects.map((x) => x.thing).sort(), ['card', 'food']); assert.deepEqual(h.from!.map((x) => x.as).sort(), ['bank mail', 'said']);
    if (first === 'mail') { assert.match(line, /The bank has it already, with .*It stands once/); assert.equal(line.includes('₹612.40'), n !== 600); }
  }
});
test('its Undo takes back only what was said, and the bank\'s entry stays', async () => {
  const { e, spent, made, mails } = await life(); await mails(card('600.00')); const t = await e.say('Paid 600 for dinner'); assert.equal((await e.run({ do: 'undo', change: t.change! })).ok, true); assert.equal(spent(), 600); assert.deepEqual(made().map((h) => [h.from!.map((x) => x.as), h.effects.map((x) => x.thing).includes('unsorted')]), [[['bank mail'], true]]);
});
test('two of one price: said twice they are two, each with a mail of its own, and a third that is said is new', async () => {
  const { e, spent, made, mails } = await life(); await mails(card('120.00', 'TEA SAMPLE', '09:10'), card('120.00', 'TEA SAMPLE', '16:40'));
  for (const n of [240, 240, 360]) { await e.say('Paid 120 for tea'); assert.equal(spent(), n); } assert.equal(made().length, 3);
});
test('another sum and cash are payments of their own', async () => {
  for (const [said, all] of [['Paid 900 for dinner', 1500], ['Paid 600 cash for dinner', 1200], ['Paid 600 for dinner in cash', 1200], ['Dinner 600 nakad', 1200]] as const) for (const first of ['said', 'mail']) {
    const { e, spent, mails } = await life(), say = async () => { const t = await e.say(said); if (t.question) assert.equal((await e.run({ do: 'choose', turn: t.id, key: 'yes' })).ok, true, JSON.stringify(t.question)); }; if (first === 'mail') await mails(card('600.00')); await say(); if (first === 'said') await mails(card('600.00')); assert.equal(spent(), all, `${said}, ${first} first`);
  }
});
test('a payment that is filed only after a question is held against the bank\'s too', async () => {
  const { e, spent, mails } = await life(), t = await e.say('Paid 600 for lunch at Sample Bistro'); assert.ok(t.question); await mails(card('600.00')); await e.run({ do: 'choose', turn: t.id, key: 'yes' }); assert.equal(spent(), 600);
});
test('money that came is one entry too, whether it is said or mailed first', async () => {
  const got = 'Rs.5,000.00 has been credited to your account ending 1234 from VPA asha.sample@okbank ASHA SAMPLE on 17-12-26.';
  const relay: Relay = async (job) => (job === 'understand' ? { ok: true, out: { acts: [{ do: 'receive', what: '', gloss: '', who: '', amount: '5000', day: '', time: '', until: '', repeat: '' }], unsure: 'none' } } : { ok: false, why: 'late' });
  for (const first of ['said', 'mail']) { const { e, made, mails } = await life(relay); if (first === 'mail') await mails(got); await e.say('I received 5000 today'); await e.idle(); if (first === 'said') await mails(got); assert.deepEqual(made().map((h) => h.from!.map((x) => x.as).sort()), [['bank mail', 'said']], first); }
});
