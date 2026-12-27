// Four things about money that were built and reached nobody (#128). Each begins on an empty app, with a paper that is handed over and with sentences.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening } from '@vidura/core';
import type { Act } from '@vidura/assistant';
import { type Account, accountPdf, type Tx } from '@vidura/money/fixtures';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
async function empty(model = false) {
  let now = Date.UTC(2026, 11, 17, 11, 12), acts: Act[] = []; const sent: string[] = [];
  const e = createEngine({ clock: () => (now += 5), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, ...(model ? { relay: async (job, input) => { sent.push(JSON.stringify(input)); return job === 'understand' && acts.length ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }; } } : {}) });
  if (model) await e.run({ do: 'connect', source: 'model', on: true });
  const paper = (txs: Tx[], more: Partial<Account> = {}) => e.run({ do: 'file', name: 'statement.pdf', type: 'application/pdf', bytes: accountPdf({ opening: 90_000_000, ends: '1234', from: '2026-12-01', to: '2026-12-17', txs, ...more }) }).then(async (d) => { let x = d; for (let i = 0; i < 4 && x.asks; i++) x = await e.run({ do: 'paper', paper: x.asks.paper, key: x.asks.key, option: x.asks.options[0].key }); assert.ok(x.change, x.line); return x; });
  const say = async (text: string, ...a: Act[]) => { acts = a; const t = await e.say(text); await e.idle(); return e.once('turn', { id: t.id }); };
  return { e, paper, say, sent, later: (days: number) => { now += days * 864e5; e.tick(); } };
}
const spent = (e: Host): Happening[] => [...e.store.haps()].filter((h) => h.act === 'do' && h.state === 'done' && h.effects.some((x) => x.kind === 'moves' && e.store.find(x.thing)?.line?.kind === 'spend'));
const kind = (e: Host, text: RegExp) => spent(e).filter((h) => text.test(h.text ?? '')).map((h) => h.effects.filter((x) => x.kind === 'moves' && x.n! > 0).map((x) => e.store.find(x.thing)!.name).join());
const rows = async (e: Host) => (await e.once('entries', {})).groups.flatMap((g) => g.rows);

test('a payment that is said, and that the bank has told already, stands once: the bank says how much, the person what for', async () => {
  for (const model of [false, true]) {
    const l = await empty(model); await l.paper([{ day: '2026-12-17', n: -61_240, words: 'POS SAMPLE BISTRO' }, { day: '2026-12-15', n: -90_000, words: 'POS HARDWARE HOUSE' }]); assert.equal(spent(l.e).length, 2);
    const t = await l.say('Paid 600 for dinner', ...(model ? [A('spend', { what: 'dinner', amount: '600' })] : []));
    assert.equal(spent(l.e).length, 2, 'no second entry'); assert.equal(t.line, '₹600, dinner, today. The bank has it already, with ₹612.40. It stands once.'); assert.deepEqual(kind(l.e, /bistro/i), ['Food']); assert.equal(spent(l.e).find((h) => /bistro/i.test(h.text!))!.effects[0].n, -61_240);
    assert.doesNotMatch(t.line!, /bistro/i, 'the words of a paper go to no model with the next sentence');
    await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual([spent(l.e).length, kind(l.e, /bistro/i)], [2, ['Not sorted yet']]);
    // Another sum, another day, and cash are payments of their own.
    for (const [said, a] of [['Paid 900 for dinner', A('spend', { what: 'dinner', amount: '900' })], ['Paid 150 for a cab', A('spend', { what: 'cab', amount: '150' })]] as const) { const was = spent(l.e).length, x = await l.say(said, ...(model ? [a] : [])); assert.equal(spent(l.e).length, was + 1, said); assert.doesNotMatch(x.line!, /stands once/, said); }
  }
});
test('two of one sum on one day: the one of that kind is meant, and nothing is counted a third time; two of other sums that only come near are left alone', async () => {
  const l = await empty(); await l.paper([{ day: '2026-12-17', n: -50_000, words: 'POS HARDWARE HOUSE' }, { day: '2026-12-17', n: -50_000, words: 'UPI-SWIGGY-swiggy@okbank' }]); await l.say('Paid 500 for lunch'); assert.equal(spent(l.e).length, 2); assert.deepEqual([kind(l.e, /swiggy/i), kind(l.e, /hardware/i)], [['Food'], ['Not sorted yet']]);
  await l.say('Paid 500 for the lamp'); assert.equal(spent(l.e).length, 2, 'the next one is the other'); await l.say('Paid 500 for the taxi'); assert.equal(spent(l.e).length, 3, 'and a third is a third');
  const m = await empty(); await m.paper([{ day: '2026-12-17', n: -49_000, words: 'POS SAMPLE BISTRO' }, { day: '2026-12-17', n: -51_000, words: 'POS HARDWARE HOUSE' }]); await m.say('Paid 500 for lunch'); assert.equal(spent(m.e).length, 3);
});
test('money for a plan that the bank has told already hangs on the plan, and is one entry', async () => {
  const l = await empty(); await l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'site', role: 'project', name: 'Website', by: l.e.ctx().w.me, via: 'said' }])); await l.paper([{ day: '2026-12-16', n: -61_240, words: 'POS PIXEL HOUSE' }]);
  await l.say('Spent 612.40 on the website yesterday'); assert.equal(spent(l.e).length, 1); assert.deepEqual((await l.e.once('goal', { id: 'site' })).given.map((r) => r.right), ['₹612.40, 1 entry']);
});
test('what an entry was for is said or tapped, the shop keeps its name, and the next one lands there too', async () => {
  const l = await empty(true); await l.say('Paid 40 for the bus', A('spend', { what: 'bus', amount: '40' })); await l.paper([{ day: '2026-12-15', n: -90_000, words: 'POS ZORBLAX CORNER' }]); assert.deepEqual(kind(l.e, /zorblax/i), ['Not sorted yet']);
  // Tapped, where the entry asks.
  const r = (await rows(l.e)).find((x) => /zorblax/i.test(x.name))!; assert.equal(r.asks!.text, 'What was it for?'); const d = await l.e.run({ do: 'edit', id: r.id, set: { into: r.asks!.options.find((o) => o.label === 'Travel')!.key } }); assert.ok(d.ok); assert.deepEqual(kind(l.e, /zorblax/i), ['Travel']); assert.equal((await rows(l.e)).find((x) => x.id === r.id)!.name, r.name);
  l.later(9); await l.paper([{ day: '2026-12-22', n: -70_000, words: 'POS ZORBLAX CORNER' }], { from: '2026-12-18', to: '2026-12-24', opening: 80_000_000 }); assert.deepEqual(kind(l.e, /zorblax/i), ['Travel', 'Travel'], 'on paper');
  // Said: the name of a kind moves the entry, any other word is its new name.
  const m = await empty(true); await m.say('Paid 900 at Zorblax', A('spend', { what: 'Zorblax', amount: '900' })); await m.say('Paid 40 for the bus', A('spend', { what: 'bus', amount: '40' })); await m.say('Paid 300 at Zorblax', A('spend', { what: 'Zorblax', amount: '300' })); const t = await m.say('that was travel', A('correct', { what: 'travel' })); assert.match(t.line!, /I have changed it/); assert.deepEqual(kind(m.e, /zorblax/i).sort(), ['Not sorted yet', 'Travel']);
  await m.say('Paid 200 at Zorblax', A('spend', { what: 'Zorblax', amount: '200' })); assert.deepEqual(kind(m.e, /zorblax/i).sort(), ['Not sorted yet', 'Travel', 'Travel']); await m.say('no, it was dinner', A('correct', { what: 'dinner' })); assert.deepEqual(kind(m.e, /dinner/i), ['Food']);
});
test('"For you, or a gift?" is asked of one large entry at a clothes shop, once a day at the most, and a gift teaches nothing', async () => {
  const l = await empty(); await l.paper([{ day: '2026-12-14', n: -349_900, words: 'POS ZARA BENGALURU' }, { day: '2026-12-15', n: -420_000, words: 'POS MYNTRA' }, { day: '2026-12-16', n: -9_900, words: 'UPI-SWIGGY-swiggy@okbank' }]);
  const asking = async () => (await rows(l.e)).filter((r) => r.asks).map((r) => [r.name, r.asks!.text, r.asks!.options.map((o) => o.label)]); assert.deepEqual(await asking(), [['Myntra', 'For you, or a gift?', ['Shopping', 'Gift']]]);
  const id = (await rows(l.e)).find((r) => r.asks)!.id, d = await l.e.run({ do: 'edit', id, set: { into: 'gift' } }); assert.ok(d.ok); assert.deepEqual(kind(l.e, /myntra/i), ['Gift']); assert.deepEqual(await asking(), [], 'nothing more today');
  await l.e.run({ do: 'undo', change: d.change! }); assert.equal((await asking()).length, 1); await l.e.run({ do: 'edit', id, set: { into: 'shopping' } }); assert.deepEqual([kind(l.e, /myntra/i), await asking()], [['Shopping'], []], 'for oneself: it stays where it was, and the answer counts');
  l.later(1); assert.deepEqual((await asking()).map((x) => x[0]), ['Zara Bengaluru'], 'the other one tomorrow'); l.later(9); assert.deepEqual(await asking(), [], 'after a week the guess stands');
});
test('a payment that came three months in a row is asked about once: a yes puts it among what is coming, a no is the end of it', async () => {
  const airtel = (...days: string[]): Tx[] => days.map((day) => ({ day, n: -79_900, words: 'UPI-AIRTEL-airtel@okbank' })), told = { from: '2026-10-01', to: '2026-12-17' };
  const l = await empty(); await l.paper([...airtel('2026-10-05', '2026-11-05', '2026-12-05'), { day: '2026-12-06', n: -9_900, words: 'UPI-SWIGGY-swiggy@okbank' }], told); const bell = async () => (await l.e.once('bell', {})).questions.filter((q) => q.asks);
  const [q] = await bell(); assert.deepEqual([q.title, q.asks!.text, q.asks!.options.map((o) => o.label)], ['Airtel', '₹799 left in each of the last months. Does it go on every month?', ['Every month', 'No']]); assert.deepEqual((await l.e.once('track', { page: 'money' })).coming, [], 'a pattern alone is drawn nowhere');
  const yes = await l.e.run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'yes' }); assert.equal(yes.line, 'Airtel stands among what is coming, next on Tuesday 5 January.'); assert.deepEqual((await l.e.once('track', { page: 'money' })).coming.map((r) => [r.name, r.right]), [['Airtel', '₹799']]); assert.deepEqual(await bell(), []);
  await l.e.run({ do: 'undo', change: yes.change! }); assert.equal((await bell()).length, 1); assert.deepEqual((await l.e.once('track', { page: 'money' })).coming, []);
  await l.e.run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'no' }); assert.deepEqual([await bell(), (await l.e.once('track', { page: 'money' })).coming], [[], []]); l.later(25); await l.paper(airtel('2027-01-05'), { from: '2026-12-18', to: '2027-01-10', opening: 80_000_000 }); assert.deepEqual(await bell(), [], 'and never again');
});
test('the questions are there after the app was opened again, without a new paper', async () => {
  const sql = nodeSql(), NOW = Date.UTC(2026, 11, 17, 11, 12), open = () => createEngine({ sql, clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' } }), txs: Tx[] = [...['2026-10-05', '2026-11-05', '2026-12-05'].map((day) => ({ day, n: -79_900, words: 'UPI-AIRTEL-airtel@okbank' })), { day: '2026-12-15', n: -420_000, words: 'POS MYNTRA' }];
  const a = open(); const d = await a.run({ do: 'file', name: 's.pdf', type: 'application/pdf', bytes: accountPdf({ opening: 90_000_000, ends: '1234', from: '2026-10-01', to: '2026-12-17', txs }) }); if (d.asks) await a.run({ do: 'paper', paper: d.asks.paper, key: d.asks.key, option: d.asks.options[0].key }); a.stop();
  const b = open(); await new Promise((r) => setTimeout(r, 0)); for (let i = 0; i < 100 && !(await b.once('bell', {})).questions.length; i++) await new Promise((r) => setTimeout(r, 20)); assert.deepEqual((await b.once('bell', {})).questions.map((q) => q.title), ['Airtel']); assert.ok((await rows(b)).some((r) => r.asks?.text === 'For you, or a gift?')); b.stop();
});
