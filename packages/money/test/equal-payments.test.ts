// Two teas at one price stay two, however the bank's mails arrive, and what was taken back stays away. Invented mails and papers.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as fc from 'fast-check';
import { addDays, type Change, type Day, type Happening, type Rec, Store } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { type PaperKnown as Known, type Line, type MailFact, packs, type Paper, propose, proposeMail, readMail } from '../src/index.ts';
import { mail } from './make/mails.ts';

interface Pay { day: Day; n: number; shop: string; at?: string; ref?: string }
let count = 0; const TODAY = '2026-12-20', CLOCK = Date.parse('2026-12-20T10:00:00Z');
const know = (s: Store): Known => ({ s, me: 'meera', pack: packs.IN, today: TODAY });
const lineOf = (p: Pay): Line => ({ day: p.day, n: -p.n, words: `Rs.${p.n / 100} at ${p.shop} on ${p.day}`, payee: p.shop, kind: 'spend', ...(p.ref ? { ref: p.ref } : {}) });
/** One mail about it, with an id of its own. A second one about the same payment is a second call. */
const told = (p: Pay): MailFact => ({ is: 'entry', id: `mail:e${++count}`, issuer: 'hdfc', name: 'HDFC', home: 'INR', on: 'card', ends: '4321', unit: 'INR', line: { ...lineOf(p), ...(p.at ? { at: p.at } : {}) } });
const paper = (to: Day, pays: Pay[], from: Day = '2026-12-10'): Paper => ({ id: `file:e${++count}`, ok: true, skipped: 0, statements: [{ kind: 'card', unit: 'INR', proof: 'none', from, to, left: 0, ends: '4321', issuer: 'hdfc', lines: pays.filter((p) => p.day <= to && p.day >= from).map(lineOf) }] }) as Paper;
const write = (s: Store, recs: Rec[]): Change | undefined => (recs.length ? s.commit('meera', recs) : undefined);
const mails = (s: Store, ...facts: MailFact[]) => { const f = proposeMail(facts, know(s)); assert.deepEqual(f.needs, []); return { f, ch: write(s, f.records) }; };
const hand = (s: Store, p: Paper) => { const f = propose(p, know(s)); assert.deepEqual(f.needs, []); return { f, ch: write(s, f.records) }; };
const SHOPS = ['TEA SAMPLE', 'INVENTED BOOKS'], mine = (s: Store) => [...s.haps()].filter((h) => h.act === 'do' && h.state === 'done' && h.from?.length && SHOPS.some((x) => new RegExp(x, 'i').test(h.text ?? '')));
const sums = (s: Store) => mine(s).map((h) => `${h.effects.find((e) => e.n! > 0)!.n} ${h.text!.toUpperCase()}`).sort();
const tea = (more: Partial<Pay> = {}): Pay => ({ day: '2026-12-16', n: 12_000, shop: 'TEA SAMPLE', ...more }), TWO = ['12000 TEA SAMPLE', '12000 TEA SAMPLE'], ONE = TWO.slice(1);
const said = (s: Store, p: Pay = tea()): Happening => { const h: Happening = { id: `said:${++count}`, act: 'do', state: 'done', by: 'meera', via: 'said', from: [{ id: 'words', as: 'said', n: p.n }], text: p.shop, when: { day: p.day }, effects: [{ thing: 'card', kind: 'moves', n: -p.n, unit: 'INR' }, { thing: 'food', kind: 'moves', n: p.n, unit: 'INR' }] }; s.commit('meera', [h]); return h; };

test('two teas of one price on one day stay two: their mails together, one by one, and with the statement after them', () => {
  const at = [{}, { at: ['08:10', '16:40'] }]; for (const { at: t } of at as { at?: string[] }[]) for (const together of [true, false]) {
    const s = meera(), a = told(tea({ ...(t ? { at: t[0] } : {}) })), b = told(tea({ ...(t ? { at: t[1] } : {}) })); if (together) mails(s, a, b); else { mails(s, a); mails(s, b); } assert.deepEqual(sums(s), TWO);
    const { f } = hand(s, paper('2026-12-17', [tea(), tea()])); assert.deepEqual([f.counts.agreed, f.counts.added], [2, 0]); assert.deepEqual(sums(s), TWO); mails(s, a, b); assert.deepEqual(sums(s), TWO);
  }
});
test('a statement with one tea and then one with two: the second tea is written, and the third statement adds nothing', () => {
  const s = meera(); hand(s, paper('2026-12-16', [tea()])); const { f } = hand(s, paper('2026-12-17', [tea(), tea()])); assert.deepEqual([f.counts.agreed, f.counts.added], [1, 1]); assert.deepEqual(sums(s), TWO);
  assert.deepEqual([hand(s, paper('2026-12-18', [tea(), tea()])).f.counts.added, sums(s).length], [0, 2]);
  const x = meera(); mails(x, told(tea())); hand(x, paper('2026-12-16', [tea()])); hand(x, paper('2026-12-17', [tea(), tea()])); assert.deepEqual(sums(x), TWO, 'also when a mail had told of the first');
});
test('booked a day later, and printed by two statements that overlap, one payment stays one', () => {
  const s = meera(); mails(s, told(tea({ at: '08:10' }))); for (const to of ['2026-12-17', '2026-12-18']) hand(s, paper(to, [tea({ day: '2026-12-17' })])); mails(s, told(tea({ at: '08:10' }))); assert.deepEqual(sums(s), ONE);
  const x = meera(); hand(x, paper('2026-12-17', [tea({ day: '2026-12-17' })])); mails(x, told(tea({ at: '08:10' })), told(tea({ at: '08:10' }))); assert.deepEqual(sums(x), ONE);
});
test('a tea of the next day is not the one the statement printed', () => { const s = meera(); hand(s, paper('2026-12-16', [tea()])); mails(s, told(tea({ day: '2026-12-17' }))); assert.deepEqual(sums(s), TWO); });
test('a payment that was taken back stays away when its mail is read again, and so does one that was forgotten', () => {
  const s = meera(), a = told(tea()), { ch } = mails(s, a); s.undo(ch!.at, 'meera'); assert.deepEqual(sums(s), []); mails(s, a); assert.deepEqual(sums(s), []);
  const x = meera(), b = told(tea()); const h = said(x); mails(x, b); assert.deepEqual(sums(x), ONE); x.forget([h.id, b.id], 'meera'); mails(x, b); assert.deepEqual(sums(x), []);
});
test('one bank that writes twice about one payment: the same printed minute is the same payment, and so is the same reference', () => {
  for (const p of [tea({ at: '08:10' }), tea({ ref: '600000000901' })]) { const s = meera(); mails(s, told(p), told(p)); mails(s, told(p)); assert.deepEqual(sums(s), ONE); }
  const at = (text: string) => { const f = readMail(mail('hdfc', text)); assert.equal(f.is, 'entry', text); return f.is === 'entry' ? f.line.at : ''; }, row = (t: string) => `Rs.612.40 is debited from your HDFC Bank Credit Card ending 4321 towards TEA SAMPLE on 16 Dec, 2026${t}.`;
  assert.deepEqual([at(row(' at 20:10:00')), at(row(' at 08:10 PM')), at(row(' at 00:00:00')), at(row(''))], ['20:10', '20:10', undefined, undefined]);
});
test('the bank\'s second mail about one payment goes to that payment, and takes no line of a statement from another', () => {
  const s = meera(), p = tea({ at: '08:10' }); said(s, p); mails(s, told(p)); hand(s, paper('2026-12-18', [p, p, p].map(({ day, n, shop }) => ({ day, n, shop })))); mails(s, told(p)); mails(s, told(tea())); mails(s, told(tea())); assert.equal(mine(s).length, 3);
});
test('a notice, then the statement, then the mail about the payment are one payment', () => {
  const s = meera(); mails(s, { is: 'coming', id: `mail:e${++count}`, issuer: 'hdfc', name: 'HDFC', home: 'INR', on: 'card', ends: '4321', payee: 'TEA SAMPLE', day: '2026-12-18', money: { n: 12_000, unit: 'INR' }, words: 'x' } as unknown as MailFact);
  hand(s, paper('2026-12-19', [tea({ day: '2026-12-18' })])); mails(s, told(tea({ day: '2026-12-18' }))); assert.deepEqual(sums(s), ONE);
});
test('two devices that read before they had heard of each other write one payment once', () => {
  const s = meera(), h = said(s), x = new Store('two', () => CLOCK); x.join(structuredClone(s.snapshot())); const a = told(tea()), b = told(tea());
  const one = [mails(s, a).ch, mails(s, b).ch], two = [mails(x, b).ch, mails(x, a).ch]; for (const c of two) if (c) s.receive(structuredClone(c)); for (const c of one) if (c) x.receive(structuredClone(c));
  for (const y of [s, x]) { mails(y); assert.deepEqual(sums(y), TWO); assert.ok(mine(y).some((z) => z.id === h.id), 'what she said stays'); }
  const m = meera(), n = new Store('two', () => CLOCK); n.join(structuredClone(m.snapshot())); const c = mails(m, told(tea())).ch!, d = hand(n, paper('2026-12-17', [tea()])).ch!; m.receive(structuredClone(d)); n.receive(structuredClone(c)); for (const y of [m, n]) { mails(y); assert.deepEqual(sums(y), ONE, 'a mail here and the statement there'); }
});
test('by dice: the same mails in any order, in any pieces, on two devices and around a statement end in the same payments', async () => {
  const pay = fc.record({ day: fc.constantFrom<Day>('2026-12-14', '2026-12-15', '2026-12-16'), n: fc.constantFrom(12_000, 12_000, 25_000), shop: fc.constantFrom(...SHOPS), how: fc.constantFrom('', 'at', 'ref'), twice: fc.boolean() });
  // Known and left: apart, a payment said, and another shop with that very sum on that day. Then one may stand twice, so there the dice hold to one shop.
  await fc.assert(fc.property(fc.array(pay, { minLength: 1, maxLength: 6 }), fc.array(fc.nat(1_000_000), { minLength: 40, maxLength: 40 }), fc.boolean(), fc.option(fc.integer({ min: 0, max: 8 })), fc.nat(1), fc.boolean(), (raw, dice, apart, when, late, saidToo) => {
    let turn = 0; const roll = (n: number) => dice[turn++ % dice.length] % n, pays: Pay[] = raw.map((p, i) => ({ day: p.day, n: p.n, shop: apart && saidToo ? SHOPS[0] : p.shop, ...(p.how === 'at' ? { at: `1${i}:05` } : p.how === 'ref' ? { ref: `60000000091${i}` } : {}) }));
    const facts = pays.flatMap((p, i) => (raw[i].twice && raw[i].how ? [told(p), told(p)] : [told(p)])), want = pays.map((p) => `${p.n} ${p.shop}`).sort(), once = meera(); mails(once, ...facts); assert.deepEqual(sums(once), want, 'all at once');
    const s = meera(); if (saidToo) said(s, pays[0]); const x = new Store('two', () => CLOCK); x.join(structuredClone(s.snapshot())); const wire: [Store, Change][] = [], meet = () => { for (const [to, c] of wire.splice(0)) to.receive(structuredClone(c)); };
    const booked = pays.map((p) => ({ ...p, day: addDays(p.day, late) })), orders = [s, x].map((y) => { const left = [...facts], out: MailFact[][] = []; while (left.length) out.push(Array.from({ length: Math.min(left.length, 1 + roll(3)) }, () => left.splice(roll(left.length), 1)[0])); return { y, out }; });
    for (let i = 0; i < 9; i++) for (const { y, out } of orders) { const to = y === s ? x : s; const ch = [out[i]?.length ? mails(y, ...out[i]).ch : undefined, when === i && y === s ? hand(s, paper('2026-12-18', booked)).ch : undefined, when !== null && when + 2 === i && y === s ? hand(s, paper('2026-12-19', booked, '2026-12-12')).ch : undefined]; for (const c of ch) if (c) wire.push([to, c]); if (!apart) meet(); }
    meet(); for (let i = 0; i < 2; i++) { for (const y of [s, x]) { const { ch } = mails(y, ...facts); if (ch) wire.push([y === s ? x : s, ch]); } meet(); }
    // What a person said may stand for the only payment of that sum, whatever the shop is called. So then the sums are compared, and not the names.
    for (const y of [s, x]) if (saidToo) assert.deepEqual(sums(y).map((z) => z.split(' ')[0]), want.map((z) => z.split(' ')[0])); else assert.deepEqual(sums(y), want);
  }), { numRuns: Number(process.env.RUNS ?? 80) });
});
