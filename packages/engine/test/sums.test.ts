// A sum that is put right is held against the records before anything is written (#89, proposal 039): what cannot be put right stays as it was, and that is said.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), fix = (amount: string, m: Partial<Act> = {}) => A('correct', { amount, ...m });
async function life() {
  let acts: Act[] | undefined; const t = { now: Date.parse('2026-12-23T10:00:00+05:30') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) }); await e.run({ do: 'connect', source: 'model', on: true });
  const say = async (words: string, ...by: Act[]) => { acts = by; const x = await e.say(words); await e.idle(); return e.once('turn', { id: x.id }); };
  /** Everything about money, as it stands: each line that something moved on or was read on, with its sum, each target, and each rule. */
  const books = () => { const on = new Map<string, number>(), name = (id: string) => { const l = e.store.find(id), who = l?.about ? e.store.find(l.about)?.name : ''; return `${l?.line?.kind} ${l?.name} ${who}`; }; for (const h of e.store.between('2026-01-01', '2026-12-31')) for (const f of h.effects) if (f.kind !== 'uses') { const k = `${f.kind} ${name(f.thing)} ${f.unit}`; on.set(k, (on.get(k) ?? 0) + (f.n ?? 0)); } return [...[...on].map(([k, n]) => `${k} ${n}`), ...e.store.things('line').filter((l) => l.target).map((l) => `target ${l.name} ${l.target!.value}`), ...e.store.things('rhythm').map((r) => `rule ${r.name} ${(r.does ?? []).map((f) => `${f.n}${f.unit}`)}`)].sort(); };
  return { e, say, books };
}
type Said = [words: string, acts: Act[]];
/** Money for a plan of theirs is what stands as a sum since the ledger left (#142). The others hold their figure in words. */
const DINNER = 'Birthday dinner', SPENT: Said = ['Paid 900 for the birthday dinner', [A('spend', { what: 'birthday dinner', amount: '900' })]], GOAL: Said = ['Save 60,000 for Goa by June', [A('goal', { what: 'Goa', amount: '60000', until: '2027-06-01' })]], LENT: Said = ['Lent Kiran 500', [A('lend', { who: 'Kiran', amount: '500' })]], CALL: Said = ['Call the bank on Friday', [A('task', { what: 'call the bank', day: 'fri' })]], BILL: Said = ['The rent of 9000 is due on Friday', [A('task', { what: 'rent', amount: '9000', day: 'fri' })]];
async function planned() { const l = await life(); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'dinner', role: 'project', name: DINNER, by: l.e.ctx().w.me, via: 'said' }])); return { ...l, words: () => [...l.e.store.things('note'), ...l.e.store.things('task')].map((t) => t.name).sort(), given: () => l.e.store.touching('dinner').filter((h) => h.state === 'done').flatMap((h) => h.effects.filter((x) => x.kind === 'serves').map((x) => `${x.n} ${x.unit}`)) }; }
test('what can be put right is put right: money for a plan, also in another currency, a bill and a note (#89)', async () => {
  for (const [put, by, want] of [['No, 950', fix('950'), '95000 INR'], ['No, €9', fix('€9'), '900 EUR']] as const) { const l = await planned(); await l.say(...([SPENT[0], ...SPENT[1]] as [string, ...Act[]])); const t = await l.say(put, by); assert.match(t.line ?? '', /I have changed it/, put); assert.deepEqual(l.given(), [want], put); l.e.stop(); }
  for (const [[words, acts], put, by, want] of [[LENT, 'No, 600', fix('600'), 'Lent Kiran 600'], [BILL, 'No, 9500', fix('9500'), 'Rent, 9500']] as [Said, string, Act, string][]) { const l = await planned(); await l.say(words, ...acts); const t = await l.say(put, by); assert.match(t.line ?? '', /I have changed it/, words); assert.deepEqual(l.words(), [want]); l.e.stop(); }
});
test('a figure that is put right in words that hold a number (#89)', async () => {
  const l = await life(); await l.say('Remember that the rent is 9000', A('remember', { what: 'the rent is 9000' })); const u = await l.say('No, the rent is 9500', fix('9500', { what: 'the rent is 9500' })); assert.ok([...l.e.store.things('known')].some((x) => /9500/.test(x.name)), `${u.line} ${[...l.e.store.things('known')].map((x) => x.name)}`); l.e.stop();
});
test('by dice: after a corrected sum everything is as it was, or it holds the new sum, and the answer says which (#89)', async () => {
  const seen = { kept: 0, changed: 0 }; await fc.assert(fc.asyncProperty(fc.constantFrom(SPENT, LENT, BILL, GOAL, CALL), fc.integer({ min: 1, max: 99_999 }), fc.constantFrom('', '$', '€'), async ([words, acts], n, sign) => {
    const l = await planned(), all = () => [...l.books(), ...l.words(), ...l.e.store.things('goal').map((g) => g.name)]; await l.say(words, ...acts); const was = all(), t = await l.say(`No, ${sign}${n}`, fix(`${sign}${n}`)), is = all(); l.e.stop();
    if (/I have changed it/.test(t.line ?? '')) { seen.changed++; assert.ok(is.some((x) => new RegExp(`(?<!\\d)(?:${n * 100}|${n})(?!\\d)`).test(x)), `${words}. ${sign}${n}: ${t.line} ${is}`); assert.equal(is.length, was.length, words); } else { seen.kept++; assert.deepEqual(is, was, `${words}. ${sign}${n}: ${t.line}`); }
  }), { numRuns: 120 }); assert.ok(seen.kept > 10 && seen.changed > 10, JSON.stringify(seen));
});
