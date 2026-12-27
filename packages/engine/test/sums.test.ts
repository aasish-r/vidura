// A sum that is put right is held against the records before anything is written (#89, proposal 039): what cannot be put right stays as it was, and that is said.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), fix = (amount: string, m: Partial<Act> = {}) => A('correct', { amount, ...m });
async function life() {
  let acts: Act[] | undefined; const t = { now: Date.parse('2026-12-23T10:00:00+05:30') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) }); await e.run({ do: 'connect', source: 'model', on: true });
  const say = async (words: string, ...by: Act[]) => { acts = by; const x = await e.say(words); await e.idle(); return e.once('turn', { id: x.id }); };
  /** Everything about money, as it stands: each line that something moved on or was read on, with its sum, each target, and each rule. */
  const books = () => { const on = new Map<string, number>(), name = (id: string) => { const l = e.store.find(id), who = l?.about ? e.store.find(l.about)?.name : ''; return `${l?.line?.kind} ${l?.name} ${who}`; }; for (const h of e.store.between('2026-01-01', '2026-12-31')) for (const f of h.effects) if (f.kind !== 'uses') { const k = `${f.kind} ${name(f.thing)} ${f.unit}`; on.set(k, (on.get(k) ?? 0) + (f.n ?? 0)); } return [...[...on].map(([k, n]) => `${k} ${n}`), ...e.store.things('line').filter((l) => l.target).map((l) => `target ${l.name} ${l.target!.value}`), ...e.store.things('rhythm').map((r) => `rule ${r.name} ${(r.does ?? []).map((f) => `${f.n}${f.unit}`)}`)].sort(); };
  return { e, say, books };
}
type Said = [words: string, acts: Act[]];
const KIRAN = 'Kiran', SHARED: Said = ['Paid 900 for dinner, Kiran owes me 300', [A('spend', { what: 'dinner', amount: '900' }), A('lend', { who: KIRAN, amount: '300' })]], PART: Said = ["10,000 came in, 4,000 of it is Kiran's", [A('receive', { amount: '10000' }), A('borrow', { who: KIRAN, amount: '4000' })]],
  BALANCE: Said = ['My account has 50,000 rupees', [A('log', { what: 'account balance', amount: '50000 rupees' })]], LENT: Said = ['Lent Kiran 500', [A('lend', { who: KIRAN, amount: '500' })]], GOAL: Said = ['Save 60,000 for Goa by June', [A('goal', { what: 'Goa', amount: '60000', until: '2027-06-01' })]], MONTHLY: Said = ['Netflix 500 every month', [A('spend', { what: 'Netflix', amount: '500', repeat: 'monthly' })]], SPENT: Said = ['Paid 900 for dinner', [A('spend', { what: 'dinner', amount: '900' })]], CAME: Said = ['Got 5000 salary', [A('receive', { what: 'salary', amount: '5000' })]], OWED: Said = ['I borrowed 700 from Kiran', [A('borrow', { who: KIRAN, amount: '700' })]];
test('a sum that cannot be put right stays as it was, and is never said to be changed (#89)', async () => {
  for (const [[words, acts], put, by] of [[SHARED, 'No, 950', fix('950')], [PART, 'No, 12,000', fix('12000')], [BALANCE, 'No, 52,000', fix('52000')], [LENT, 'No, $500', fix('$500')], [GOAL, 'No, 80,000', fix('80000')], [MONTHLY, 'No, $10', fix('$10')], [CAME, 'No, $5000', fix('$5000')]] as [Said, string, Act][]) {
    const l = await life(); await l.say(words, ...acts); const was = l.books(); assert.ok(was.length > 0, words); const t = await l.say(put, by), is = l.books();
    assert.deepEqual(is, was, `${words}. ${put}: ${t.line}`); assert.doesNotMatch(t.line ?? '', /I have changed it/, `${words}. ${put}`); assert.equal(t.change, undefined, words); l.e.stop();
  }
});
test('what can be put right is put right as before (#89)', async () => {
  for (const [[words, acts], put, by, want] of [[SPENT, 'No, 950', fix('950'), /95000/], [SPENT, 'No, 950 for a cab', fix('950', { what: 'cab' }), /Travel.* 95000/i], [LENT, 'No, 600', fix('600'), /loan .*Kiran.* 60000/], [LENT, 'No, 600 to Arjun', fix('600', { who: 'Arjun' }), /loan .*Arjun.* 60000/], [OWED, 'No, 800', fix('800'), /loan .*Kiran.* -80000/], [CAME, 'No, 5500', fix('5500'), /income .* -550000/]] as [Said, string, Act, RegExp][]) {
    const l = await life(); await l.say(words, ...acts); const t = await l.say(put, by); assert.match(t.line ?? '', /I have changed it/, `${words}. ${put}`); assert.ok(l.books().some((x) => want.test(x)), `${words}. ${put}: ${l.books()}`); l.e.stop();
  }
});
test('what comes to a payment is no loss: a share, another currency, a price for an event, and words that hold a number (#89, what an independent reader found)', async () => {
  for (const [[words, acts], put, by, want] of [[SPENT, 'No, 950, and Kiran owes me 300', [fix('950'), A('lend', { who: KIRAN, amount: '300' })], [/spend .* 65000/, /loan .*Kiran.* 30000/]], [SPENT, 'No, 950, and Kiran owes me 950', [fix('950'), A('lend', { who: KIRAN, amount: '950' })], [/account .* -95000/, /loan .*Kiran.* 95000/]], [SPENT, 'No, $9', [fix('$9')], [/spend .*USD 900/]], [['Had dinner with Kiran yesterday', [A('event', { what: 'dinner with Kiran', day: 'yesterday' })]], 'It cost 950', [fix('950')], [/spend .* 95000/]]] as [Said, string, Act[], RegExp[]][]) {
    const l = await life(); await l.say(words, ...acts); const t = await l.say(put, ...by), is = l.books(); for (const w of want) assert.ok(is.some((x) => w.test(x)), `${words}. ${put}: ${t.line} ${is}`); l.e.stop();
  }
  const l = await life(); await l.say('Remember that the rent is 9000', A('remember', { what: 'the rent is 9000' })); const u = await l.say('No, the rent is 9500', fix('9500', { what: 'the rent is 9500' })); assert.ok([...l.e.store.things('known')].some((x) => /9500/.test(x.name)), `${u.line} ${[...l.e.store.things('known')].map((x) => x.name)}`); l.e.stop();
});
test('by dice: after a corrected sum the books are as they were, or they hold it and it is still the same kind of thing (#89)', async () => {
  const kinds = (b: string[]) => [...new Set(b.filter((x) => !b.some((y) => y.startsWith('moves spend')) || !/^moves (?:account|undefined) /.test(x)).map((x) => `${x.split(' ').slice(0, 2).join(' ')} ${/ -\d+$/.test(x)}`))].sort(), seen = { kept: 0, changed: 0 };
  await fc.assert(fc.asyncProperty(fc.constantFrom(SHARED, PART, BALANCE, LENT, GOAL, MONTHLY, SPENT, CAME, OWED), fc.integer({ min: 1, max: 99_999 }), fc.constantFrom('', '$', '€'), async ([words, acts], n, sign) => {
    const l = await life(); await l.say(words, ...acts); const was = l.books(), t = await l.say(`No, ${sign}${n}`, fix(`${sign}${n}`)), is = l.books(); l.e.stop();
    if (/I have changed it/.test(t.line ?? '')) { seen.changed++; assert.ok(is.some((x) => new RegExp(`(?<!\\d)${n * 100}(?!\\d)`).test(x)), `${words}. ${sign}${n}: ${t.line} ${is}`); assert.deepEqual(kinds(is), kinds(was), `${words}. ${sign}${n}`); } else { seen.kept++; assert.deepEqual(is, was, `${words}. ${sign}${n}: ${t.line}`); }
  }), { numRuns: 120 }); assert.ok(seen.kept > 10 && seen.changed > 10, JSON.stringify(seen));
});
test('a figure that is put right in words that hold a number (#89)', async () => {
  const l = await life(); await l.say('Remember that the rent is 9000', A('remember', { what: 'the rent is 9000' })); const u = await l.say('No, the rent is 9500', fix('9500', { what: 'the rent is 9500' })); assert.ok([...l.e.store.things('known')].some((x) => /9500/.test(x.name)), `${u.line} ${[...l.e.store.things('known')].map((x) => x.name)}`); l.e.stop();
});
const DINNER = 'Birthday dinner', FOR_IT: Said = ['Paid 900 for the birthday dinner', [A('spend', { what: 'birthday dinner', amount: '900' })]];
async function planned() { const l = await life(); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'dinner', role: 'project', name: DINNER, by: l.e.ctx().w.me, via: 'said' }])); return { ...l, given: () => l.e.store.touching('dinner').filter((h) => h.state === 'done').flatMap((h) => h.effects.filter((x) => x.kind === 'serves').map((x) => `${x.n} ${x.unit}`)) }; }
test('money for a plan is put right, also in another currency (#89)', async () => {
  for (const [put, by, want] of [['No, 950', fix('950'), '95000 INR'], ['No, €9', fix('€9'), '900 EUR']] as const) { const l = await planned(); await l.say(...([FOR_IT[0], ...FOR_IT[1]] as [string, ...Act[]])); const t = await l.say(put, by); assert.match(t.line ?? '', /I have changed it/, put); assert.deepEqual(l.given(), [want], put); l.e.stop(); }
});
