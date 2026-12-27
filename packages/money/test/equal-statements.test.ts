// Two teas at one price stay two, however the statements about them overlap. Invented papers. The rows about mails stand in equal-payments.test.ts, which comes with bank mail.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as fc from 'fast-check';
import { addDays, type Day, type Store } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { type PaperKnown as Known, type Line, packs, type Paper, propose } from '../src/index.ts';

interface Pay { day: Day; n: number }
let count = 0; const FROM = '2026-12-10', SHOP = 'TEA SAMPLE';
const know = (s: Store): Known => ({ s, me: 'meera', pack: packs.IN, today: '2026-12-20' });
const lineOf = (p: Pay): Line => ({ day: p.day, n: -p.n, words: `Rs.${p.n / 100} at ${SHOP} on ${p.day}`, payee: SHOP, kind: 'spend' });
const paper = (to: Day, pays: Pay[], from: Day = FROM): Paper => ({ id: `file:s${++count}`, ok: true, skipped: 0, statements: [{ kind: 'card', unit: 'INR', proof: 'none', from, to, left: 0, ends: '4321', issuer: 'hdfc', lines: pays.filter((p) => p.day <= to && p.day >= from).map(lineOf) }] }) as Paper;
const hand = (s: Store, p: Paper) => { const f = propose(p, know(s)); assert.deepEqual(f.needs, []); if (f.records.length) s.commit('meera', f.records); return f.counts; };
const sums = (s: Store) => [...s.haps()].filter((h) => h.act === 'do' && h.state === 'done' && h.from?.length && new RegExp(SHOP, 'i').test(h.text ?? '')).map((h) => `${h.when.day} ${h.effects.find((e) => e.n! > 0)!.n}`).sort();
const tea = (day: Day = '2026-12-16', n = 12_000): Pay => ({ day, n }), row = (p: Pay) => `${p.day} ${p.n}`;

test('a statement with one tea and then one with two: the second tea is written, and the third statement adds nothing', () => {
  const s = meera(); hand(s, paper('2026-12-16', [tea()])); const c = hand(s, paper('2026-12-17', [tea(), tea()])); assert.deepEqual([c.agreed, c.added], [1, 1]); assert.deepEqual(sums(s), [tea(), tea()].map(row));
  assert.deepEqual([hand(s, paper('2026-12-18', [tea(), tea()])).added, sums(s).length], [0, 2]);
});
test('two teas on one statement are two, and the next statement that prints them again adds none', () => {
  const s = meera(); assert.equal(hand(s, paper('2026-12-16', [tea(), tea()])).added, 2); assert.equal(hand(s, paper('2026-12-17', [tea(), tea(), tea('2026-12-17')])).added, 1); assert.deepEqual(sums(s), [tea(), tea(), tea('2026-12-17')].map(row));
});
test('by dice: up to three statements that overlap end in the payments that were made, none lost and none twice', async () => {
  const day = fc.constantFrom<Day>('2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17');
  await fc.assert(fc.property(fc.array(fc.record({ day, n: fc.constantFrom(12_000, 12_000, 25_000) }), { minLength: 1, maxLength: 7 }), fc.array(fc.record({ to: day, back: fc.integer({ min: 0, max: 4 }), seen: fc.nat(7) }), { minLength: 1, maxLength: 2 }), (pays, papers) => {
    // On its last day a statement may have been printed before all of that day was booked: that is how one tea becomes two on the next one.
    const s = meera(); for (const p of papers) { const early = pays.filter((x) => x.day < p.to), last = pays.filter((x) => x.day === p.to).slice(0, p.seen); hand(s, paper(p.to, [...early, ...last], addDays(p.to, -p.back))); }
    hand(s, paper('2026-12-18', pays)); assert.deepEqual(sums(s), pays.map(row).sort());
  }), { numRuns: Number(process.env.RUNS ?? 80) });
});
