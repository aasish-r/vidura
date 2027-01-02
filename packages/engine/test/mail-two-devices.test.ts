// One mailbox, read by two devices of the same person: the app on the phone by itself, and a browser when they tap (decision 247). The mails are invented.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { newLinkSecret } from '@vidura/crypto';
import { gmailReader, readBox } from '@vidura/money';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { createEngine, type Host } from '../src/host.ts';
import { meeting } from './meeting.ts';

const open: (() => void)[] = []; after(() => { for (const stop of open) stop(); });
type Mails = Parameters<typeof playGmail>[0]['mails'];
const card = (n: string, shop: string) => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending 4321 towards ${shop} on 16 Dec, 2026 at 20:10:00.`);
/** The same person in two places. They are linked first, and then out of reach of each other until they meet. */
async function two() {
  const t = { time: Date.UTC(2026, 11, 17, 11, 12) }, server = new MemoryServer(() => t.time), m = meeting(), all = await Promise.all([0, 1].map(async () => {
    const e = createEngine({ clock: () => ++t.time, random: (x: number) => crypto.getRandomValues(new Uint8Array(x)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, mail: {} } as unknown as Parameters<typeof createEngine>[0]); open.push(() => e.stop());
    const kept = new Map<string, Uint8Array>(), seeds: Seeds = { load: async (w: string) => (kept.get(w) ?? null) as never, save: async (w: string, s: Uint8Array) => { kept.set(w, s); } }, net = { cut: false };
    const v = await e.vault({ seeds, host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, later) => { m.heard(call, later); if (net.cut) throw new Offline('cut'); }) }); return { e, net, v };
  }));
  const cut = () => { for (const d of all) d.net.cut = true; }, meet = async () => { for (const d of all) d.net.cut = false; for (let i = 0; i < 4; i++) for (const d of all) { await d.v.go(); await d.e.idle(); await new Promise((yes) => { setTimeout(yes, 1); }); } assert.equal(all[0].e.store.face(), all[1].e.store.face(), 'the same records on both'); cut(); };
  await all[0].v.account.begin(server.invite()); await all[0].v.go(); await all[0].v.account.newPaper(); await all[0].v.account.wroteDown(); const s = newLinkSecret(), [old, fresh] = await Promise.all([all[0].v.account.linkOther(s), all[1].v.account.linkHere(s)]); await Promise.all([old.letIn(), fresh.come()]); await meet();
  return { phone: all[0].e, browser: all[1].e, meet, now: () => t.time };
}
const reads = async (e: Host, mails: Mails, from: number) => { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails }); return e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from } }); };
const paid = (e: Host) => [...e.store.haps()].filter((h) => h.from?.some((s) => s.id.startsWith('mail:'))).map((h) => h.text ?? '').sort(), row = async (e: Host) => (await e.once('reads', {})).rows.find((r) => r.source === 'mail')!;

test('two devices that read the same mailbox write each payment once, also when both read it out of reach of each other', async () => {
  const { phone, browser, meet, now } = await two(), first = card('50.00', 'TEA SAMPLE'); await phone.run({ do: 'connect', source: 'mail', on: true }); const d = await reads(phone, [first], now());
  assert.ok(d.ok); assert.equal(paid(phone).length, 1); await meet(); assert.equal(paid(browser).length, 1);
  const all = [first, card('75.00', 'BOOK SAMPLE'), card('90.00', 'RICE SAMPLE')]; await reads(phone, all, now()); await reads(browser, all, now()); assert.equal(paid(phone).length, 3); assert.equal(paid(browser).length, 3); await meet();
  for (const e of [phone, browser]) assert.equal(paid(e).length, 3, `each once: ${paid(e).join(', ')}`);
  await reads(phone, all, now()); await reads(browser, all, now()); await meet(); assert.equal(paid(phone).length, 3, 'and read once more');
});
test('stopping on one device stops the others, and it is said', async () => {
  const { phone, browser, meet } = await two(); await browser.run({ do: 'connect', source: 'mail', on: true }); await meet(); assert.equal((await row(phone)).on, true); const d = await phone.run({ do: 'connect', source: 'mail', on: false }); assert.match(d.line ?? '', /here or on your other devices/); await meet(); assert.equal((await row(browser)).on, false);
});
test('the address of the mailbox stays on the device that read it, and goes there too when mail is stopped on the other', async () => {
  const { phone, browser, meet, now } = await two(), of = async (e: Host) => (await e.once('line', { id: [...e.store.haps()].find((h) => h.from?.some((s) => s.id.startsWith('mail:')))!.id })).mails![0].box, one = { ...card('50.00', 'TEA SAMPLE'), id: 'mail:19a0c0de0000bbb1' };
  await phone.run({ do: 'connect', source: 'mail', on: true }); await reads(phone, [one], now()); await meet(); assert.equal(await of(phone), ME); assert.equal(await of(browser), undefined); await reads(browser, [one], now()); assert.equal(await of(browser), ME);
  await phone.run({ do: 'connect', source: 'mail', on: false }); await meet(); assert.equal(await of(browser), undefined); browser.tick(); await phone.run({ do: 'connect', source: 'mail', on: true }); await meet(); assert.equal(await of(browser), undefined, 'it is gone, and not only hidden');
});
test('a new phone without a leave says so about itself alone: the browser reads on, and the phone shows what it brings', async () => {
  const { phone, browser, meet, now } = await two(), none = (end: 'none' | 'ended') => phone.run({ do: 'mail', read: { from: now(), facts: [], seen: [], opened: 0, others: 0, end } }), bell = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.asks?.paper === 'mail');
  await browser.run({ do: 'connect', source: 'mail', on: true }); await reads(browser, [card('50.00', 'TEA SAMPLE')], now()); await meet(); const was = await row(browser);
  for (const end of ['none', 'ended'] as const) {
    await none(end); await meet(); assert.deepEqual(await row(browser), was, 'nothing changed for the browser'); assert.deepEqual(await bell(browser), []); assert.deepEqual(await bell(phone), []); const r = await row(phone); assert.equal(r.on, true); assert.match(r.offer!, /on this phone too\./); assert.doesNotMatch(JSON.stringify(r), /no longer|password|topped/); assert.equal(paid(phone).length, 1);
  }
  await reads(browser, [card('50.00', 'TEA SAMPLE'), card('75.00', 'BOOK SAMPLE')], now()); await meet(); assert.equal(paid(phone).length, 2); assert.ok((await row(phone)).offer, 'what the browser brings is no reading here');
  await phone.run({ do: 'connect', source: 'mail', on: true }); await reads(phone, [card('90.00', 'RICE SAMPLE')], now()); await meet(); assert.equal(paid(browser).length, 3); assert.equal((await row(phone)).offer, undefined);
});
test('a real end on the phone is said on the phone, and the browser reads on', async () => {
  const { phone, browser, meet, now } = await two(); await phone.run({ do: 'connect', source: 'mail', on: true }); await meet(); await reads(phone, [], now()); await reads(browser, [], now()); const was = await row(browser);
  await phone.run({ do: 'mail', read: { from: now(), facts: [], seen: [], opened: 0, others: 0, end: 'ended' } }); await meet(); assert.match((await row(phone)).stopped!, /^Google no longer lets me read it here\./); assert.deepEqual(await row(browser), was); assert.equal((await browser.once('bell', {})).questions.filter((q) => q.asks?.paper === 'mail').length, 0); assert.ok((await reads(browser, [card('50.00', 'TEA SAMPLE')], now())).ok);
});
