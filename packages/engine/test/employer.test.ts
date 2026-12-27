// A salary that the bank prints under the employer's name (#99, proposal 048), judged by what it is for: the sofa, and what the account shows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { balance } from '@vidura/core';
import { accountPdf } from '@vidura/money/fixtures';
import { createOwn as createEngine } from './ai.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), RS = 100;

test('paid a day early under the employer\'s name, a salary makes no sofa fit, and nothing is left to tick', async () => {
  const seen: unknown[] = [];
  for (const words of ['SALARY DECEMBER', 'NEFT CR-SMPL0000001-ACME TECHNOLOGIES PVT LTD-N1200000001']) {
    let acts: Act[] = []; const t = { now: Date.parse('2026-12-22T10:00:00+05:30') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, place: () => ({ kind: 'phone' }), relay: async (job: string) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) });
    await e.run({ do: 'connect', source: 'model', on: true }); const say = async (x: string, by: Act) => { acts = [by]; const r = await e.say(x); return e.once('turn', { id: r.id }); };
    await say('my account has 10,000', A('log', { what: 'my account', amount: '10,000' })); await say('Salary 90,000 on the 1st of every month', A('receive', { what: 'salary', amount: '90,000', day: '2027-01-01', repeat: 'monthly' }));
    t.now = Date.parse('2026-12-31T18:00:00+05:30'); let d = await e.run({ do: 'file', name: 'december.pdf', type: 'application/pdf', bytes: accountPdf({ opening: 10_000 * RS, ends: '1234', from: '2026-12-23', to: '2026-12-31', txs: [{ day: '2026-12-31', n: 90_000 * RS, words }] }) });
    while (d.asks) d = await e.run({ do: 'paper', paper: d.asks.paper, key: d.asks.key, option: d.asks.options[0].key }); assert.ok(d.change, d.line);
    const sofa = await say('Shall I buy a sofa for 1,50,000 on 3 January?', A('choice', { what: 'buy a sofa', amount: '1,50,000', day: '2027-01-03' })), account = [...e.store.things()].find((x) => x.line?.kind === 'account')!;
    assert.match(sofa.line!, /runs ₹50,000 short/, words); assert.deepEqual(e.store.between('2026-12-23', '2027-01-20').filter((h) => h.act === 'do' && h.state === 'planned' && h.effects.some((x) => x.kind === 'moves')), [], words); seen.push([d.line, sofa.line, balance(e.store, account, '2027-01-02')]);
  }
  assert.deepEqual(seen[1], seen[0], 'the employer and the word "salary" are told apart by nothing');
});
