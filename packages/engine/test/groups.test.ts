// The pages about groups and the steps in which somebody comes and goes, from an empty app on (docs/decisions/212, views/groups.ts). With links of ten minutes, as an app that is set back makes them: those of a day stand in shelf-day-pages.test.ts.
import '../../sync/test/day-off.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GroupBack, Out } from '../src/api.ts';
import type { Views } from '../src/views/index.ts';
import { Account } from '../../sync/src/account.ts';
import { sqlStore } from '../../sync/src/store.ts';
import { kept } from '../src/saved.ts';
import { linkOf, type Shelves } from '../src/shelf.ts';
import { apart } from '../src/shelf-sql.ts';
import { stepsOf } from '../src/groups.ts';
import { b64, unb64 } from '@vidura/crypto';
import type { Host } from '../src/host.ts';
import { BASE, does, family, groups, type Person, puts, Town } from './shelf-town.ts';

type On<K extends 'groups' | 'group' | 'groupInvite' | 'groupOut' | 'shared' & keyof Views> = Exclude<Out<K>, { off: true } | { gone: string }>;
const ok = (b: GroupBack): GroupBack => { assert.ok(b.ok, JSON.stringify(b)); return b; };
const page = async (d: Person, id: string) => await d.e.once('group', { id }) as On<'group'>, all = async (d: Person) => await d.e.once('groups', {}) as On<'groups'>;
/** Both sides, as two people do it with their phones in their hands. */
async function lets(a: Host, b: Host, id: string, from: string): Promise<void> {
  const { link } = ok(await a.groups({ step: 'invite', id, base: BASE })); assert.ok(ok(await b.groups({ step: 'read', link: link! })).offer); const [x, y] = await Promise.all([a.groups({ step: 'came' }), b.groups({ step: 'join', link: link!, from })]); assert.equal(ok(x).digits!.digits, ok(y).digits!.digits); assert.match(x.digits!.digits, /^\d{6}$/);
  const [there, here] = await Promise.all([a.groups({ step: 'same' }), b.groups({ step: 'same' })]); assert.equal(ok(there).id, id); assert.equal(ok(here).id, id);
}

test('from an empty app: a group is made, somebody is let in, a thing is added, taken, ticked, put right, taken back and forgotten, all through what a page may ask for', async () => {
  const t = new Town(), meera = await t.person(), arjun = await t.person(); let g = await all(meera); assert.deepEqual([g.rows, g.make], [[], 'Make a group']); assert.equal((await meera.e.once('shared', {}) as On<'shared'>).line, 'Nothing is open in your groups.');
  assert.equal((await meera.e.groups({ step: 'make', name: ' ', from: 'Meera' })).ok, false); const id = ok(await meera.e.groups({ step: 'make', name: 'Flat 402', from: 'Meera' })).id!; g = await all(meera); assert.deepEqual(g.rows.map((r) => [r.name, r.who, r.people.map((p) => p.letter)]), [['Flat 402', 'only you so far', ['M']]]);
  await puts(meera, id, 'Milk'); const before = await meera.e.once('groupInvite', { id }) as On<'groupInvite'>; assert.equal(before.title, 'Invite to Flat 402'); assert.deepEqual(before.points.rows.map((r) => [r.yes, r.note]), [[true, 'one thing so far'], [false, 'Not your day, notes, money or health']]);
  const { link } = ok(await meera.e.groups({ step: 'invite', id, base: BASE })), { offer } = ok(await arjun.e.groups({ step: 'read', link: link! })); assert.equal(offer!.title, 'Meera wants to share Flat 402 with you'); assert.equal(offer!.points.rows[0].note, 'one thing so far'); assert.deepEqual((await all(arjun)).rows, [], 'reading a link changes nothing');
  await lets(meera.e, arjun.e, id, 'Arjun'); await t.round(meera, arjun); assert.deepEqual((await all(arjun)).rows.map((r) => [r.name, r.who]), [['Flat 402', 'Meera']]);
  let r = (await page(arjun, id)).rows[0]; assert.deepEqual([r.name, r.note, r.right, r.tick, r.take?.how], ['Milk', 'Meera, just now', 'no one yet', 'open', 'take']); const tap = (d: Person, how: 'done' | 'take' | 'give' | 'forget' | 'edit', set?: { name?: string }) => d.e.run({ do: 'shared', group: id, id: r.id, how, ...(set ? { set } : {}) });
  assert.ok((await tap(arjun, 'take')).change); [r] = (await page(arjun, id)).rows; assert.deepEqual([r.right, r.take?.how], ['you have it', 'give']); await t.round(meera, arjun); [r] = (await page(meera, id)).rows; assert.deepEqual([r.right, r.take], ['Arjun has it', undefined], 'nobody takes it from somebody by a tap');
  const change = (await tap(arjun, 'done')).change!; assert.deepEqual([(await page(arjun, id)).rows.length, (await page(arjun, id)).done.map((x) => x.name)], [0, ['Milk']]); assert.ok((await arjun.e.run({ do: 'undo', change })).ok); assert.equal((await page(arjun, id)).rows.length, 1);
  assert.equal((await tap(arjun, 'edit', { name: '  ' })).ok, false); assert.ok((await tap(arjun, 'edit', { name: 'Oat milk' })).ok); await t.round(meera, arjun); assert.equal((await page(meera, id)).rows[0].name, 'Oat milk'); assert.ok((await tap(meera, 'forget')).ok); await t.round(meera, arjun); assert.deepEqual((await page(arjun, id)).rows, []); assert.equal((await tap(arjun, 'done')).ok, false);
  await meera.e.run({ do: 'groupName', group: id, as: 'home' }); assert.equal((await all(meera)).rows[0].called, 'home'); await t.round(meera, arjun); assert.equal((await all(arjun)).rows[0].called, undefined);
});
test('two put the same line right while they were apart: both ways stand on the page, and choosing either of them settles it for all', async () => {
  for (const pick of [0, 1]) {
    const { t, meera, arjun, sid } = await family(); await puts(meera, sid, 'Milk'); await t.round(meera, arjun); const id = (await page(meera, sid)).rows[0].id, edits = (d: Person, name: string) => d.e.run({ do: 'shared', group: sid, id, how: 'edit', set: { name } }); await edits(meera, 'Oat milk'); t.time += 60_000; await edits(arjun, 'Soy milk'); await t.round(meera, arjun);
    const r = (await page(meera, sid)).rows[0], both = [r.name, ...r.also ?? []]; assert.deepEqual([...both].sort(), ['Oat milk', 'Soy milk']); assert.ok((await edits(meera, both[pick])).ok); await t.round(meera, arjun); for (const d of [meera, arjun]) { const x = (await page(d, sid)).rows[0]; assert.deepEqual([x.name, x.also], [both[pick], undefined]); }
  }
});
test('Tasks, Shared: each group by itself, what is open and whose it is', async () => {
  const { t, meera, arjun, papa, all: every, ids } = await groups(), flat = ids['Flat 402']; await puts(meera, flat, 'Gas bill'); t.time += 60_000; await puts(meera, flat, 'Water bill'); await puts(meera, ids.Parents, 'Eye test'); await does(meera, ids.Parents, 'Eye test', 'take'); await does(meera, flat, 'Water bill', 'take'); await t.round(...every);
  const s = await meera.e.once('shared', {}) as On<'shared'>; assert.equal(s.line, 'Three shared. Two are yours, and nobody has taken “Gas bill” yet.'); assert.deepEqual(s.groups.map((g) => [g.face.name, g.rows.map((r) => [r.name, r.right])]), [['Flat 402', [['Gas bill', 'no one yet'], ['Water bill', 'you have it']]], ['Parents', [['Eye test', 'you have it']]]]);
  const his = await arjun.e.once('shared', {}) as On<'shared'>; assert.deepEqual(his.groups.map((g) => g.face.name), ['Flat 402']); assert.ok(!JSON.stringify([his, await arjun.e.once('groups', {})]).match(/Parents|Papa|Beti|Eye/)); assert.ok(!JSON.stringify([await papa.e.once('shared', {}), await papa.e.once('groups', {})]).match(/Flat|Arjun|bill/));
});
test('who comes and who goes: only behind the lock, never by a link whose page was left, and a no lets nobody in', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), asha = await t.person(); meera.lock.is = 'no'; assert.deepEqual(await meera.e.groups({ step: 'invite', id: sid, base: BASE }), { ok: false, need: 'finger' }); const him = (await page(meera, sid)).face.people.find((p) => p.name === 'Kiran')!; assert.deepEqual(await meera.e.groups({ step: 'takeOut', id: sid, who: him.id }), { ok: false, need: 'finger' }); assert.deepEqual(await meera.e.groups({ step: 'make', name: 'x', from: 'y' }), { ok: false, need: 'finger' }); meera.lock.is = 'yes';
  // The page with the link is left.
  let { link } = ok(await meera.e.groups({ step: 'invite', id: sid, base: BASE })); const waits = meera.e.groups({ step: 'came' }); await meera.e.groups({ step: 'stop' }); assert.equal((await waits).ok, false); assert.equal((await meera.e.groups({ step: 'same' })).ok, false);
  // The digits differ: one says no, and nobody is in on either side.
  ({ link } = ok(await meera.e.groups({ step: 'invite', id: sid, base: BASE }))); await Promise.all([meera.e.groups({ step: 'came' }), asha.e.groups({ step: 'join', link: link!, from: 'Asha' })]); const hers = asha.e.groups({ step: 'same' }); await meera.e.groups({ step: 'stop' }); const no = await hers; assert.deepEqual([no.ok, no.line], [false, 'The other phone said no. Nothing was opened.']); assert.equal((await meera.e.groups({ step: 'same' })).ok, false); assert.deepEqual((await all(asha)).rows, []); assert.equal((await page(meera, sid)).face.people.length, 3);
  // She steps back herself, before she says that they are the same, and may come in later.
  ({ link } = ok(await meera.e.groups({ step: 'invite', id: sid, base: BASE }))); await Promise.all([meera.e.groups({ step: 'came' }), asha.e.groups({ step: 'join', link: link!, from: 'Asha' })]); await asha.e.groups({ step: 'stop' }); await meera.e.groups({ step: 'stop' }); assert.deepEqual((await all(asha)).rows, []); await lets(meera.e, asha.e, sid, 'Asha'); await t.round(meera, asha);
  await puts(kiran, sid, 'Light bulb'); await t.round(meera, kiran); const q = await meera.e.once('groupOut', { id: sid, who: him.id }) as On<'groupOut'>; assert.equal(q.title, 'Take Kiran out of The family?'); assert.equal(q.points.rows[0].note, 'Light bulb'); assert.equal(ok(await meera.e.groups({ step: 'takeOut', id: sid, who: him.id })).line, 'Kiran gets nothing new from The family now.');
  await puts(meera, sid, 'Candles'); await t.round(meera, arjun, kiran); const over = await page(kiran, sid); assert.match(over.face.over!, /^Nothing new comes here/); assert.deepEqual([over.invite, over.leave, over.rows.some((r) => r.name === 'Candles'), over.rows.every((r) => !r.take)], [undefined, undefined, false, true]); assert.equal((await kiran.e.run({ do: 'shared', group: sid, id: over.rows[0].id, how: 'done' })).ok, false);
  assert.ok((await kiran.e.run({ do: 'letGo', group: sid })).ok); assert.deepEqual((await all(kiran)).rows, []); const me = (await page(arjun, sid)).face.people.find((p) => p.me)!; assert.equal((await arjun.e.once('groupOut', { id: sid, who: me.id }) as On<'groupOut'>).me, true); ok(await arjun.e.groups({ step: 'leave', id: sid })); assert.match((await all(arjun)).rows[0].over!, /^You left/);
});
test('a stop at the very moment the other phone answers counts: the same number can no longer be said, on neither side', async () => {
  for (const side of ['came', 'join'] as const) {
    let let_in = 0, no = 0; const { promise: other, resolve } = Promise.withResolvers<undefined>(), yes = async () => { let_in++; return 'x'; }, link = linkOf(BASE, new Uint8Array(32), { from: 'Meera', shelf: 'Flat 402' });
    const all = { all: () => [], invite: async () => ({ link, meeting: other.then(() => ({ digits: '123456', yes, no: async () => { no++; } })) }), join: () => other.then(() => ({ digits: '123456', yes, no: () => { no++; } })) } as unknown as Shelves, { step } = stepsOf({ shelves: async () => all, ctx: () => ({ groups: {} }) as never, mistake: assert.fail });
    if (side === 'came') await step({ step: 'invite', id: 'x', base: BASE }); const waits = step(side === 'came' ? { step: 'came' } : { step: 'join', link, from: 'Arjun' }); await new Promise((r) => { setImmediate(r); }); await step({ step: 'stop' }); resolve(undefined); const b = await waits; assert.deepEqual([b.ok, b.digits], [false, undefined], side); assert.equal((await step({ step: 'same' })).ok, false); assert.deepEqual([let_in, no], [0, 1], `${side}: and the other phone hears it`);
  }
});
test('whoever forgets everything goes from their groups first, and what they added stays with the others', async () => {
  const t = new Town(); let wiped = 0; t.wipe = async () => { wiped++; return true; }; const meera = await t.person(), arjun = await t.person(), id = ok(await meera.e.groups({ step: 'make', name: 'Flat 402', from: 'Meera' })).id!; await lets(meera.e, arjun.e, id, 'Arjun'); await puts(arjun, id, 'Milk'); await t.round(meera, arjun);
  assert.ok((await arjun.e.run({ do: 'forgetEverything', sure: true })).again); const d = await arjun.e.run({ do: 'forgetEverything', sure: true, again: true }); assert.ok(d.ok, JSON.stringify(d)); assert.equal(wiped, 1); await t.round(meera); const g = await page(meera, id); assert.deepEqual([g.face.who, g.rows.map((r) => [r.name, r.note.split(',')[0]])], ['only you so far', [['Milk', 'Arjun']]]);
});
test('with the switch off nothing leads to a page, and no step does anything', async () => {
  const t = new Town(), d = t.open(undefined, undefined, false); for (const v of ['groups', 'shared'] as const) assert.deepEqual(await d.e.once(v, {}), { off: true }); for (const v of ['group', 'groupInvite'] as const) assert.deepEqual(await d.e.once(v, { id: 'x' }), { off: true }); assert.deepEqual(await d.e.once('groupOut', { id: 'x', who: 'y' }), { off: true });
  assert.equal((await d.e.groups({ step: 'make', name: 'Flat', from: 'Meera' })).ok, false); assert.equal((await d.e.run({ do: 'letGo', group: 'x' })).ok, false); assert.equal(t.wire.length, 0);
});
test('a field that a later version writes on a line stays there when this one ticks and changes it', async () => {
  const { t, meera, arjun, sid } = await family(); (await arjun.e.shelves())!.raw(sid, [{ id: 'gas', role: 'task', name: 'Gas bill', state: 'open', holder: null, asked: 'who:neha', made: '2026-12-28T09:00', by: 'x', via: 'said' } as never]); await t.round(meera, arjun); assert.equal((await page(meera, sid)).rows[0].right, 'no one yet');
  for (const how of ['take', 'done'] as const) assert.ok((await meera.e.run({ do: 'shared', group: sid, id: 'gas', how })).ok); assert.ok((await meera.e.run({ do: 'shared', group: sid, id: 'gas', how: 'edit', set: { name: 'The gas bill' } })).ok); await t.round(meera, arjun);
  const seen = arjun.sql.all<Record<string, unknown>>("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'shelf%' AND name NOT LIKE '%words_%'").map((x) => JSON.stringify(arjun.sql.all(`SELECT * FROM ${x.name}`), (_k, v: unknown) => (v instanceof Uint8Array ? Buffer.from(v).toString('latin1') : v))).join(); assert.match(seen, /who:neha/); assert.equal((await page(arjun, sid)).done[0].name, 'The gas bill');
});
test('what another app made up breaks no page: a day that is none does not get in, and a name that nobody can see is shown as one', async () => {
  const { t, meera, arjun, sid, hers } = await family(), them = (await arjun.e.shelves())!, tiles = { id: 'bad', role: 'task', name: 'Tiles', state: 'open', made: '2026-12-28T09:00', by: 'x', via: 'said' }, write = (more: object) => { try { them.raw(sid, [{ ...tiles, ...more } as never]); } catch { /* it is not taken */ } };
  for (const [i, bad] of [{ made: 'never' }, { made: '2026-99-99T77:00' }, { due: { day: 'soon' } }, { due: { day: '2026-02-31' } }, { text: 9 }].entries()) write({ id: `bad${i}`, ...bad }); write({ id: 'odd', holder: 'nobody we know' }); write({ id: 'none', name: '\u202e' });
  await t.round(meera, arjun); assert.deepEqual(hers.all()[0].items.map((i) => i.name).sort(), ['Tiles', '…']); const out = JSON.stringify([await page(meera, sid), await meera.e.once('shared', {}), await meera.e.once('groups', {})]).replaceAll(sid, ''); assert.doesNotMatch(out, /undefined|NaN|Invalid|\[object|\u202e|"name":""/);
});
test('somebody who was taken out is told on the page that stands open, also when that page was drawn just before', async () => {
  const { t, arjun, sid, hers } = await family(), who = hers.all()[0].people.find((p) => p.name === 'Arjun')!.id, seen: (string | undefined)[] = [];
  const stop = arjun.e.watch('group', { id: sid }, (g) => { seen.push((g as Partial<On<'group'>>).face?.over); }); await hers.takeOut(sid, who); await t.round(arjun); for (let i = 0; i < 100 && !seen.at(-1); i++) await new Promise((r) => { setTimeout(r, 20); }); stop();
  assert.equal(seen[0], undefined); assert.match(seen.at(-1) ?? '', /^Nothing new comes here any more/);
});
test('somebody who is taken out while their page stands open is told there, though nobody touches the phone', async () => {
  const { t, arjun, sid, hers } = await family(), who = hers.all()[0].people.find((p) => p.name === 'Arjun')!.id; let over: string | undefined; const stop = arjun.e.watch('group', { id: sid }, (g) => { over = (g as Partial<On<'group'>>).face?.over; });
  await t.round(arjun); assert.equal(over, undefined); await hers.takeOut(sid, who); for (let i = 0; i < 200 && !over; i++) await new Promise((r) => { setTimeout(r, 20); }); stop(); assert.match(over ?? '', /^Nothing new comes here any more/);
});

/** One box from a member's device that is none of our app's: on that device's own keys, and with nothing that a member has not. `newer`: of a form that no app of today knows. */
async function odd(t: Town, d: Person, n: number, newer = false): Promise<void> {
  const s = apart(d.sql as never, n), store = sqlStore((q, a) => s.all(q, a), (m) => s.transaction(m as never)), seeds = { load: async (w: string) => { const x = kept<string>(s, `seed.${w}`); return x === undefined ? null : unb64(x); }, save: async () => {}, prove: async () => 'yes' as const };
  const a = await Account.open({ store, seeds: seeds as never, transport: t.server.transport(), host: 'app.example', now: () => t.time }); await a.refresh(); const at = (t.server.spaces.get(b64(a.vault!))!.seats.get(a.dev)?.lastN ?? 0) + 1, box = a.lock.seal({ at: 'box', dev: a.dev, n: at }, new Uint8Array(200).fill(newer ? 200 : 7)); if (!newer) box[80] ^= 255;
  const r = await a.call('push', { items: [{ n: at, box }] }); assert.ok(!('no' in r), JSON.stringify(r));
}
test('one piece of a group does not open: its page says so and nothing is left out unasked; after "Go on without it" everybody has everything again, and the other groups never noticed', async () => {
  for (const newer of [false, true]) {
    const { t, meera, arjun, papa, all: three, ids, has } = await groups(), flat = ids['Flat 402']; await lets(meera.e, papa.e, flat, 'Papa'); await puts(meera, flat, 'Before'); await t.round(...three); assert.equal((await page(meera, flat)).stuck, undefined);
    await odd(t, arjun, 1, newer); await puts(meera, flat, 'By Meera'); await puts(papa, flat, 'By Papa'); await puts(papa, ids.Parents, 'Lamps'); t.time += 3_600_000; await t.round(meera, papa); t.time += 3_600_000; await t.round(meera, papa);
    for (const d of [meera, papa]) { const v = await page(d, flat); assert.match(v.stuck?.line ?? '', newer ? /newer Vidura/ : /does not open here/); assert.equal(v.stuck?.goOn, 'Go on without it'); assert.equal(v.waits, undefined, 'no connection would help'); }
    assert.ok((await has(meera, 'Parents')).includes('Lamps')); assert.equal((await page(meera, ids.Parents)).stuck, undefined); assert.equal((await meera.e.groups({ step: 'again', id: flat })).ok, false, 'looking again changes nothing');
    for (const d of [meera, papa]) assert.match(ok(await d.e.groups({ step: 'goOn', id: flat })).line!, /It goes on/); await t.round(meera, papa); await t.round(meera, papa);
    for (const d of [meera, papa]) { assert.equal((await page(d, flat)).stuck, undefined); assert.deepEqual((await has(d, 'Flat 402')).sort(), ['Before', 'By Meera', 'By Papa']); }
    await puts(meera, flat, 'Later'); await t.round(meera, papa); assert.ok((await has(papa, 'Flat 402')).includes('Later'));
  }
});
