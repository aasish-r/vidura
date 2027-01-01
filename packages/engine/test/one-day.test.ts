// What a person deletes can be brought back for one day, and is then gone for good (docs/decisions/258). Nothing else is lost by that: no Undo of another kind, no medicine, nothing that a device wrote while it had no connection.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canon, type Happening, type Rec, spending, Store, TIMED } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { gmailReader, readBox } from '@vidura/money';
import { accountPdf, mail, ME, playGmail } from '@vidura/money/fixtures';
import type { Host } from '../src/host.ts';
import { keep } from '../src/saved.ts';
import { createOwn as createEngine } from './ai.ts';
import { type Says, signed } from './hears.ts';
import { nodeSql, onDisk } from './node-sql.ts';
import { type Town, town } from './town.ts';

const D = '2026-12-17', DAY = 86_400_000, T = { by: 'me', via: 'said', made: '2026-12-10T09:00' };
const LINES = [{ id: 'cash', role: 'line', name: 'Bank', line: { kind: 'account', unit: 'INR', shape: 'level' }, ...T }, { id: 'food', role: 'line', name: 'Food', line: { kind: 'spend', unit: 'INR', shape: 'sum' }, ...T }];
const paid = (id: string, n: number, more: object = {}) => ({ id, act: 'do', state: 'done', text: 'Swiggy', effects: [{ thing: 'cash', kind: 'moves', n: -n, unit: 'INR' }, { thing: 'food', kind: 'moves', n, unit: 'INR' }], when: { day: D, start: `${D}T09:00` }, ...T, ...more });
async function life(...recs: object[]) {
  let now = Date.parse(`${D}T10:00:00+05:30`), acts: Says[] = []; const sql = nodeSql();
  const make = (): Host => createEngine({ clock: () => ++now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, relay: async (job, input) => (job === 'act' ? { ok: true, out: { acts: signed(acts, input), sure: true } } : { ok: false, why: 'late' }) as never });
  let e = make(); await e.run({ do: 'connect', source: 'model', on: true }); if (recs.length) e.change(() => { e.store.commit('me', recs as Rec[]); });
  return { get e() { return e; }, sql, async say(s: string, ...as: Says[]) { acts = as; const t = await e.say(s); await e.idle(); return t; },
    /** So much later the app is opened again, and its tidying has been there. */
    async later(days: number) { now += days * DAY; await e.idle(); e.stop(); e = make(); await e.idle(); for (let i = 0; i < 8; i++) { e.tick(); await e.idle(); await new Promise((r) => { setTimeout(r, 10); }); } } };
}
const stands = (e: Host) => canon([...e.store.recs.values()].filter((r) => !r.gone && !('act' in r && r.act === 'said') && !r.id.startsWith('reads:')).sort((a, b) => (a.id < b.id ? -1 : 1)));
const undo = async (e: Host, change: string | undefined) => { assert.ok(change); return e.run({ do: 'undo', change }); };

test('a payment is deleted on its page at once, with Undo and nothing asked, and the sums follow', async () => {
  const l = await life(...LINES, paid('p', 42_000), paid('q', 9_000)), was = stands(l.e), sum = () => spending(l.e.store, D, D).total, v = await l.e.once('line', { id: 'p' }); assert.deepEqual(v.del, [{ id: 'p', label: 'Delete' }]); assert.equal(v.forget, undefined, 'one way, and it does not ask'); assert.equal(sum(), 51_000);
  const d = await l.e.run({ do: 'delete', id: 'p' }); assert.equal(d.line, 'Deleted: Swiggy, ₹420.'); assert.equal(sum(), 9_000); assert.equal((await l.e.once('line', { id: 'p' })).title, ''); assert.ok((await undo(l.e, d.change)).ok); assert.equal(stands(l.e), was); assert.equal(sum(), 51_000);
  const again = await l.e.run({ do: 'delete', id: 'p' }); await l.later(0.9); assert.ok((await undo(l.e, again.change)).ok, 'the same evening it still comes back'); assert.equal(stands(l.e), was);
  const last = await l.e.run({ do: 'delete', id: 'p' }); await l.later(1.1); const no = await undo(l.e, last.change); assert.deepEqual([no.ok, no.line], [false, 'I can no longer undo that. What was there before is kept for thirty days, and what was deleted for one.']); await l.later(1); assert.ok(l.e.store.forgotten.has('p')); assert.equal(sum(), 9_000); l.e.stop();
});
test('a payment that a bill was paid with goes alone: the bill stays done, and one Undo brings the money back', async () => {
  const l = await life(...LINES, { id: 'b', role: 'task', name: 'Electricity bill', state: 'done', closed: `${D}T09:00`, ...T }, paid('p', 42_000, { thing: 'b', text: undefined })), was = stands(l.e), d = await l.e.run({ do: 'delete', id: 'p' });
  assert.equal(d.line, 'Deleted: Electricity bill, ₹420.'); assert.equal(l.e.store.find('b')?.state, 'done'); await undo(l.e, d.change); assert.equal(stands(l.e), was); l.e.stop();
});
test('said, a payment goes the same way, and the line says for how long', async () => {
  const l = await life(...LINES, paid('p', 42_000)), t = await l.say('Delete the Swiggy payment', { do: 'forget', what: 'Swiggy' }); assert.deepEqual([t.state, t.line, t.question], ['done', 'Deleted: Swiggy, ₹420. After a day it is gone for good.', undefined]); assert.ok((await undo(l.e, t.change)).ok); assert.ok(l.e.store.get('p')); l.e.stop();
});
test('what is only planned is no payment to delete', async () => {
  const l = await life(...LINES, paid('plan', 100, { state: 'planned' })); assert.equal((await l.e.once('line', { id: 'plan' })).del, undefined); assert.equal((await l.e.run({ do: 'delete', id: 'plan' })).ok, false); assert.ok(l.e.store.get('plan')); l.e.stop();
});

// ---- One that came from the bank does not come back with the next reading

const NOW = Date.UTC(2026, 11, 17, 11, 12), box = async (mails: Parameters<typeof playGmail>[0]['mails'], from: number) => { const g = playGmail({ me: ME, mails }); return { ...(await readBox(gmailReader({ have: [] }), (p) => g.ask(p), async () => {}))!, from }; };
const card = (n: string, shop: string) => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending 4321 towards ${shop} on 16 Dec, 2026 at 20:10:00.`), total = (e: Host) => spending(e.store, '2026-12-01', '2026-12-31').total ?? 0;
async function bank() {
  let now = NOW; const e = createEngine({ records: meera(), sql: nodeSql(), me: 'meera', clock: () => now, random: (k: number) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, mail: {} } as never);
  return { e, now: () => now, async later(days: number) { now += days * DAY; for (let i = 0; i < 8; i++) { e.tick(); await e.idle(); await new Promise((r) => { setTimeout(r, 10); }); } } };
}
test('a payment from bank mail that was deleted stays gone when the same mails are read again, the same day and after it, and one Undo brings it back once', async () => {
  const b = await bank(), { e } = b; await e.run({ do: 'connect', source: 'mail', on: true }); const mails = [card('612.40', 'SAMPLE BISTRO'), card('90.00', 'TEA SAMPLE')], was = total(e); await e.run({ do: 'mail', read: await box(mails, NOW) }); assert.equal(total(e) - was, 70_240);
  const { id } = [...e.store.haps()].find((h) => h.from?.some((x) => x.words?.includes('BISTRO')))!, d = await e.run({ do: 'delete', id }); assert.ok(d.ok); assert.equal(total(e) - was, 9_000); await e.run({ do: 'mail', read: await box(mails, NOW) }); assert.equal(total(e) - was, 9_000, 'read again within the day');
  await undo(e, d.change); await e.run({ do: 'mail', read: await box(mails, NOW) }); assert.equal(total(e) - was, 70_240, 'there once'); await e.run({ do: 'delete', id }); await b.later(2); assert.ok(e.store.forgotten.has(id)); await e.run({ do: 'mail', read: await box(mails, b.now()) }); assert.equal(total(e) - was, 9_000, 'and after the day'); e.stop();
});
test('a payment from a statement that was deleted stays gone when a second paper names it again, the same day and after it', async () => {
  for (const wait of [0, 2]) {
    const b = await bank(), { e } = b, tx = { day: '2026-12-16', n: -61_240, words: 'UPI-SAMPLE BISTRO-s@okbank-600000000105' }, other = { day: '2026-12-15', n: -7_313, words: 'UPI-TEA SAMPLE-t@okbank-600000000106' }; e.change(() => { e.store.commit('meera', [{ ...e.store.thing('account'), ends: ['1234'] }]); });
    const hand = (name: string, from: string, txs: object[], opening = 10_000_000) => e.run({ do: 'file', name, type: 'application/pdf', bytes: accountPdf({ opening, ends: '1234', from, to: '2026-12-16', txs } as never) }); await hand('a.pdf', '2026-12-16', [tx]);
    const { id } = [...e.store.haps()].find((h) => h.act === 'do' && h.from?.some((x) => x.as === 'statement') && /bistro/i.test(h.text ?? ''))!, had = total(e); assert.ok((await e.run({ do: 'delete', id })).ok); assert.equal(had - total(e), 61_240); if (wait) { await b.later(wait); assert.ok(e.store.forgotten.has(id)); }
    const second = await hand('b.pdf', '2026-12-15', [other, tx], 10_007_313); assert.ok(second.change, second.line); assert.equal(total(e), had - 61_240 + 7_313, `only the other line is new, ${wait} days later`); assert.equal(e.store.get(id), undefined); e.stop();
  }
});

// ---- Nothing else is shortened

test('five days later a move, a tick and another name can still be undone, and so can a medicine that was deleted', async () => {
  const l = await life({ id: 'x', role: 'task', name: 'Fix the tap', state: 'open', ...T }, { id: 'y', role: 'task', name: 'Order milk', state: 'open', ...T }, { id: 'z', role: 'note', name: 'Tiles', text: 'Tiles', ...T }); await l.say('Thyronorm at 7 am every day', { do: 'med_set', name: 'Thyronorm', times: ['07:00'], every: 'day', medicine: 'yes' });
  const pill = l.e.store.things('rhythm')[0].id, was = stands(l.e), all = [await l.e.run({ do: 'move', id: 'x', day: '2026-12-29' }), await l.e.run({ do: 'tick', id: 'y', done: true }), await l.e.run({ do: 'write', id: 'z', text: 'Tiles, grey' }), await l.e.run({ do: 'delete', id: pill })]; assert.ok(all.every((d) => d.ok && d.change)); assert.match(all[3].line!, /^Deleted: Thyronorm/);
  await l.later(5); for (const d of all.reverse()) { const u = await undo(l.e, d.change); assert.ok(u.ok, u.line); } assert.equal(stands(l.e), was); l.e.stop();
});
test('a medicine that was deleted by what was said says thirty days', async () => {
  const l = await life(); await l.say('Thyronorm at 7 am every day', { do: 'med_set', name: 'Thyronorm', times: ['07:00'], every: 'day', medicine: 'yes' }); const t = await l.say('Delete Thyronorm', { do: 'forget', of: 'Thyronorm' }); await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[1].key }); assert.match((await l.e.once('turn', { id: t.id })).line!, /After thirty days it is gone for good\./); l.e.stop();
});
test('a sentence that deleted something and made something else: after the day it offers no Undo, and none that would bring back only a half', async () => {
  const l = await life({ id: 'n', role: 'note', name: 'Tiles', text: 'Kajaria, grey', ...T }), t = await l.say('Buy milk, and delete the note about the tiles', { do: 'task', what: 'Buy milk' }, { do: 'forget', what: 'Tiles' }); assert.ok(t.change); assert.ok((await l.e.once('turn', { id: t.id })).change); await l.later(1.1);
  assert.equal((await l.e.once('turn', { id: t.id })).change, undefined); await l.later(1); assert.equal((await undo(l.e, t.change)).ok, false); assert.deepEqual(l.e.store.things('task').map((x) => x.name), ['Buy milk']); assert.doesNotMatch(onDisk(l.sql), /Kajaria/); l.e.stop();
});

// ---- Two devices, one of them away for a week

const settle = async (t: Town) => { for (let i = 0; i < 4; i++) { for (const e of t.e) { e.tick(); await e.idle(); } await new Promise((r) => { setTimeout(r, 15); }); } };
/** `i` has a connection, the other one has none. */
const alone = async (t: Town, i: number, at: string) => { t.all[1 - i].cut = true; t.all[i].cut = false; await t.go(t.all[1 - i]); t.at(at); for (let n = 0; n < 3; n++) { await t.go(t.all[i]); await settle(t); } };
const two = async (...recs: object[]) => { const t = await town(2); await t.link(); t.e[0].change(() => { t.e[0].store.commit('me', recs as Rec[]); }); await t.meet(); for (const r of recs) assert.ok(t.e[1].store.get((r as Rec).id)); return t; };
const NOTE = { id: 'n', role: 'note', name: 'Tiles', text: 'Tiles, grey', ...T }, TASK = { id: 'x', role: 'task', name: 'Fix the tap', state: 'open', ...T }, HOUR = { id: 'h', act: 'do', thing: 'x', state: 'planned', effects: [], when: { day: '2026-12-28', start: '2026-12-28T10:00', minutes: 30 }, ...T };

test('a device that was away for a week, and had not heard of it, brings nothing back that was deleted, and loses nothing else that it wrote', async () => {
  const t = await two(...LINES, NOTE, TASK, HOUR, { id: 'y', role: 'task', name: 'Order milk', state: 'open', ...T }), [a, b] = t.e; t.all[1].cut = true; for (const id of ['n', 'x']) assert.ok((await a.run({ do: 'delete', id })).ok); await alone(t, 0, '2026-12-19T10:00'); assert.ok(a.store.forgotten.has('n') && a.store.forgotten.has('x'), 'the day is over where there is a connection');
  // Away: words in what was deleted, a payment for it, and much that has nothing to do with it.
  await b.run({ do: 'write', id: 'n', text: 'Tiles, matt' }); await b.run({ do: 'edit', id: 'x', set: { name: 'Fix the kitchen tap' } }); await b.run({ do: 'tick', id: 'y', done: true }); b.change(() => { b.store.commit('me', [paid('p', 42_000, { thing: 'x', text: 'Plumber' }), paid('q', 9_000), { ...TASK, id: 'new', name: 'Call Asha' }, { ...NOTE, id: 'm', name: 'Gate code', text: 'left of the door' }] as never); });
  t.at('2026-12-24T10:00'); await t.meet(); await settle(t); await t.meet();
  for (const e of t.e) { assert.deepEqual([e.store.find('n'), e.store.find('x'), e.store.get('h')], [undefined, undefined, undefined]); assert.equal(e.store.things('note').length, 1); assert.deepEqual(e.store.things('task').map((x) => [x.name, x.state]).sort(), [['Call Asha', 'open'], ['Order milk', 'done']]); assert.equal(spending(e.store, D, D).total, 51_000); } t.stop();
});
test('deleted on the device that is away: nothing is gone for good before the others have heard of it, and what one of them wrote in it meanwhile can still be brought back', async () => {
  const t = await two(NOTE, TASK, HOUR), [a, b] = t.e; t.all[1].cut = true; const d = await b.run({ do: 'delete', id: 'n' }); await alone(t, 0, '2026-12-20T10:00'); assert.ok((await a.run({ do: 'write', id: 'n', text: 'Tiles, matt, 40 boxes' })).ok); assert.ok(!b.store.forgotten.has('n'), 'away for three days it forgets nothing');
  t.at('2026-12-24T10:00'); await t.meet(); await t.meet(); for (const e of t.e) assert.equal(e.store.find('n'), undefined); assert.ok(!a.store.forgotten.has('n') && !b.store.forgotten.has('n'), 'the words of the other device have their day as well'); assert.ok((await b.run({ do: 'undo', change: d.change! })).ok); await t.meet(); for (const e of t.e) assert.match(JSON.stringify(e.store.find('n')), /40 boxes/); t.stop();
});
test('brought back within the day on a device that is away, and forgotten on the other one after it: it stands on both, with its hours and its picture, and can be changed and deleted as before', async () => {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]), t = await two(NOTE, TASK, HOUR, { ...TASK, id: 'after', name: 'Paint the wall', needs: { after: 'x' } }), [a, b] = t.e; await b.run({ do: 'file', name: 'tile.png', type: 'image/png', bytes: png, here: { to: 'note', id: 'n' } }); await t.meet(); const all = [await a.run({ do: 'delete', id: 'n' }), await a.run({ do: 'delete', id: 'x' })]; await t.meet(); assert.equal(b.store.find('n'), undefined);
  t.all[1].cut = true; for (const d of all) assert.ok((await b.run({ do: 'undo', change: d.change! })).ok); await b.run({ do: 'edit', id: 'x', set: { minutes: 45 } }); await alone(t, 0, '2026-12-19T10:00'); assert.ok(a.store.forgotten.has('n') && a.store.forgotten.has('x'));
  t.at('2026-12-24T10:00'); await t.meet(); await settle(t); await t.meet(); await settle(t); await t.meet();
  for (const e of t.e) { assert.deepEqual(e.store.things('note').map((n) => n.text), ['Tiles, grey']); const x = e.store.find('x')!; assert.deepEqual([x.name, x.minutes], ['Fix the tap', 45]); assert.deepEqual(e.store.touching('x').map((h) => (h as Happening).when.start), ['2026-12-28T10:00']); assert.equal(e.store.things('task').length, 2); assert.equal(e.store.things('file').length, 1); }
  assert.deepEqual([...(await b.run({ do: 'open', id: b.store.things('file')[0].id })).file!.bytes], [...png]); const { id } = a.store.find('x')!; assert.ok((await a.run({ do: 'delete', id })).ok); await t.meet(); for (const e of t.e) assert.equal(e.store.find('x'), undefined); t.stop();
});
test('the same where the other device’s forgetting comes as a change by itself, change by change; what a person forgets on purpose is not brought back', () => {
  for (const say of [TIMED, undefined]) { const at = { t: Date.UTC(2026, 11, 17, 5) }, a = new Store('aaaaaa', () => at.t), b = new Store('bbbbbb', () => at.t); b.receive(a.commit('me', [NOTE] as never)); at.t += 1000; const off = a.commit('me', [{ ...NOTE, gone: true, deleted: true }] as never); b.receive(off); at.t += 1000; b.undo(off.at, 'me'); at.t += 2 * DAY; b.receive(a.forget(['n'], 'vidura', say)); assert.equal(b.find('n'), undefined); assert.deepEqual(b.anew().recs.map((r) => r.id), say ? ['n~2'] : []); }
});
test('the same through a whole copy of the other device’s records, where no single change is seen any more', () => {
  const at = { t: Date.UTC(2026, 11, 17, 5) }, a = new Store('aaaaaa', () => at.t), b = new Store('bbbbbb', () => at.t); a.commit('me', [NOTE, TASK] as never); b.join(a.snapshot()); at.t += 1000; const off = a.commit('me', [{ ...NOTE, gone: true, deleted: true }, { ...TASK, gone: true, deleted: true }] as never); b.receive(off); at.t += 1000; b.undo(off.at, 'me'); at.t += 2 * DAY;
  a.forget(a.leavings({ now: at.t }), 'vidura', TIMED); assert.deepEqual([...a.forgotten].sort(), ['n', 'x']); b.join(a.snapshot()); assert.equal(b.find('n'), undefined); const { recs, to } = b.anew(); assert.deepEqual([...to].sort(), [['n', 'n~2'], ['x', 'x~2']]); b.commit('me', recs); assert.deepEqual(b.things('note').map((n) => n.text), ['Tiles, grey']); assert.deepEqual(b.anew().recs, [], 'once');
  // Forgotten by a person, who had heard that it was there again, it is gone.
  a.join(b.snapshot()); a.forget('n~2', 'me'); b.join(a.snapshot()); assert.deepEqual(b.anew().recs, []); assert.equal(b.things('note').length, 0);
});
test('what is to come back waits on the disk: when the app stops in between, it stands there at the next opening, once', async () => {
  const l = await life(); l.e.ctx().sql!.transaction([keep('back', [{ ...NOTE, id: 'n~2' }])]); for (let i = 0; i < 2; i++) { await l.later(0.01); assert.deepEqual(l.e.store.things('note').map((n) => [n.id, n.text]), [['n~2', 'Tiles, grey']]); } assert.ok((await l.e.run({ do: 'delete', id: 'n~2' })).ok); await l.later(0.01); assert.equal(l.e.store.things('note').length, 0, 'and not once more'); l.e.stop();
});
