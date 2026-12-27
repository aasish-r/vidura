// When "What pulled you here?" is asked and when not, without a browser (#191). Asked too little is no harm. Asked outside a focus, or standing in the way, is.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Store } from '../src/keep.ts';
import { FIVE, puller } from '../src/pull.ts';

const MIN = 60_000, T0 = Date.UTC(2026, 11, 14, 10);
const disk = () => { const at = new Map<string, unknown>(); const store: Store = { get: async (...n) => Object.fromEntries(n.filter((k) => at.has(k)).map((k) => [k, structuredClone(at.get(k))])), all: async () => Object.fromEntries(at), put: async (o) => { for (const [k, v] of Object.entries(o)) at.set(k, structuredClone(v)); }, drop: async (n) => { for (const k of n) at.delete(k); } }; return { at, store }; };
const app = (id: string, name: string) => ({ id, name, ask: 'What pulled you here?', open: `Open ${name} for 5 min`, free: `Open ${name}` });
export const FOCUS = { id: 'focus:deck', from: T0, until: T0 + 90 * MIN, last: T0 + 90 * MIN, apps: [app('com.twitter.android', 'X'), app('web:chess.example', 'chess.example')], about: 'Meridian deck', left: '{n} minutes to go', why: [{ key: 'stuck', label: 'I got stuck' }, { key: 'need', label: 'I need it for this', needs: true as const }], own: 'Or in your own words', back: 'Back to the deck', running: '', locked: '', done: '' };
const rig = async (focus: unknown = FOCUS) => { let t = T0; const d = disk(), p = puller(d.store, () => t); if (focus) assert.ok(await p.set(focus)); return { p, d, pass(ms: number) { t += ms; }, asks: async (site: string) => !!await p.wants(site) }; };

test('it asks only during a focus, and nothing one second after its end', async () => {
  const none = await rig(null); assert.equal(await none.asks('x.com'), false); const r = await rig(); assert.equal(await r.asks('x.com'), true); r.pass(90 * MIN - 1000); assert.equal(await r.asks('x.com'), true); r.pass(1000); assert.equal(await r.asks('x.com'), false); r.pass(1000); assert.equal(await r.p.question('x.com', 1), undefined);
  const open = await rig({ ...FOCUS, until: undefined, last: T0 + 180 * MIN }); open.pass(179 * MIN); assert.equal(await open.asks('x.com'), true); open.pass(MIN); assert.equal(await open.asks('x.com'), false, 'forgotten, and nobody told the extension'); const over = await rig(); await over.p.set(null); assert.equal(await over.asks('x.com'), false);
});
test('it asks of what takes their time, by their word or by our first guess, and of nothing else', async () => { const r = await rig(); for (const [site, is] of Object.entries({ 'x.com': true, 'twitter.com': true, 'chess.example': true, 'reddit.com': true, 'docs.google.com': false, 'bank.example': false })) assert.equal(await r.asks(site), is, site); await r.d.store.put({ told: { words: { 'reddit.com': 'useful' }, work: [] } }); assert.equal(await r.asks('reddit.com'), false, 'they say that it is useful'); });
test('five minutes are five minutes, "I need it for this" holds until the end, and "back" leaves the question where it was', async () => {
  const r = await rig(), q = (await r.p.question('x.com', 1))!; await r.p.answered({ id: q.id, why: 'stuck', way: 'open' }); assert.equal(await r.asks('x.com'), false); assert.equal(await r.asks('chess.example'), true, 'the others are asked about'); r.pass(FIVE); assert.equal(await r.asks('x.com'), true);
  const n = (await r.p.question('x.com', 1))!; await r.p.answered({ id: n.id, why: 'need', way: 'open' }); r.pass(60 * MIN); assert.equal(await r.asks('x.com'), false); await r.p.set({ ...FOCUS, until: T0 + 120 * MIN, last: T0 + 120 * MIN }); assert.equal(await r.asks('x.com'), false, 'the same focus with a later end'); await r.p.set(null); await r.p.set({ ...FOCUS, until: T0 + 120 * MIN, last: T0 + 120 * MIN }); assert.equal(await r.asks('x.com'), false, 'the page of Vidura was gone for a moment, and it is still the same focus'); await r.p.set({ ...FOCUS, id: 'focus:other', until: T0 + 120 * MIN, last: T0 + 120 * MIN }); assert.equal(await r.asks('x.com'), true, 'another focus');
  const b = (await r.p.question('chess.example', 2))!; await r.p.answered({ id: b.id, way: 'back' }); assert.equal(await r.asks('chess.example'), true);
});
test('each question is handed over once, with their own words as written, and one without an answer says so', async () => {
  const r = await rig(), a = (await r.p.question('x.com', 1))!; assert.equal((await r.p.question('x.com', 1))!.id, a.id, 'the page was loaded again'); assert.deepEqual(await r.p.settled([1]), [], 'it stands there still'); await r.p.answered({ id: a.id, own: '  Waiting for Neha 🙃 ', way: 'open' }); r.pass(MIN); await r.p.question('chess.example', 2);
  const all = await r.p.settled([]); assert.deepEqual(all, [{ id: a.id, at: T0, focus: 'focus:deck', app: 'com.twitter.android', own: 'Waiting for Neha 🙃', way: 'open' }, { id: `focus:deck:${T0 + MIN}`, at: T0 + MIN, focus: 'focus:deck', app: 'web:chess.example' }]);
  await r.p.took([all[0].id]); assert.equal((await r.p.settled([])).length, 1); r.pass(15 * 24 * 60 * MIN); assert.deepEqual(await r.p.settled([]), [], 'after fourteen days it goes');
});
test('a focus of a strange shape is none', async () => { const r = await rig(null); for (const x of [undefined, 'x', {}, { ...FOCUS, last: 'soon' }, { ...FOCUS, apps: [{ id: 1 }] }, { ...FOCUS, about: 'a'.repeat(301) }, { ...FOCUS, why: undefined }]) assert.equal(await r.p.set(x), false); assert.equal(await r.asks('x.com'), false); });
