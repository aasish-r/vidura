// Who leaves a group leaves it whole (docs/decisions/212). With real keys and the server in memory.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { add, type Bytes, confirm, holder, type Holder, Lock, type Member, memberEntry, memberOf, paperHolder, parseRecovery, type Kind, prove, type Ring, signIn, type Signed, unb64 } from '@vidura/crypto';
import { apply, currentKey, follows, remove, signed } from '../../crypto/src/ring.ts';
import { Offline } from '@vidura/sync';
import { groupViews } from '../src/groups.ts';
import type { Ctx } from '../src/views/types.ts';
import type { shelvesOf } from '../src/shelf.ts';
import { kept } from '../src/saved.ts';
import { apart } from '../src/shelf-sql.ts';
import { DAY, type Dev, family, type Town } from './shelf-homes.ts';
import { shelvesOf as online } from './shelf-online.ts';

const was = online as unknown as typeof shelvesOf;
const space = (t: Town) => [...t.server.spaces.values()].find((s) => s.opens?.includes('shelf'))!, ringOf = (t: Town): Ring => space(t).rings.vault.ring!;
/** The keys of a device. */
const keysOf = async (d: Dev): Promise<Holder> => holder(unb64(kept<string>(apart(d.sql, 1), 'seed.vault')!).slice(0, 32) as Bytes);
interface Put { h: Holder; m: Member }
const ops = async (t: Town, by: Holder, kind: Kind, id?: string): Promise<Put & { op: Signed }> => { const r = ringOf(t), me = memberOf(r, by)!.id, h = await holder(), m = memberEntry(r.ring, h, kind, id); return { h, m, op: await add(r, by, me, await currentKey(r, me, by), m, { at: t.time }) }; };
/** Put into the ring. */
const takes = (t: Town, op: Signed) => { const v = space(t).rings.vault; v.ring = apply(v.ring, op); v.changes.push(op); };
const puts = async (t: Town, by: Holder, kind: Kind, id?: string): Promise<Put> => { const { op, ...x } = await ops(t, by, kind, id); takes(t, op); return x; };
/** Does this key open what was written last? */
async function opens(t: Town, h: Holder): Promise<boolean> {
  const r = ringOf(t), m = memberOf(r, h); if (!m) return false; const lock = await Lock.open(r, m.id, h), box = space(t).log.at(-1)!; try { lock.open({ at: 'box', dev: box.dev, n: box.n }, box.box); return true; } catch { return false; }
}
const takeOut = (d: Dev, sid: string, name: string) => d.shelves.takeOut(sid, d.shelf().people.find((p) => p.name === name)!.id);
/** Written now, read by these, and opened by none of those keys. In the ring stand the devices of these and one key on paper. */
let nth = 0;
async function only(t: Town, sid: string, yes: Dev[], no: { devs?: Dev[]; keys?: Holder[] }) {
  const later = `Later ${++nth}`;
  await t.round(...yes, ...no.devs ?? []); t.time += 60_000; yes[0].shelves.add(sid, [{ role: 'known', name: later }]); await t.round(...yes, ...no.devs ?? []);
  for (const d of yes) assert.ok(d.names().includes(later), `${d.id} reads on`); for (const d of no.devs ?? []) assert.ok(!d.names().includes(later), `${d.id} reads nothing new`);
  for (const [i, h] of (no.keys ?? []).entries()) assert.equal(await opens(t, h), false, `key ${i} opens nothing new`);
  assert.deepEqual([...ringOf(t).members.values()].map((m) => m.kind).sort(), [...yes.map(() => 'device'), 'paper']);
}

test('whole: one goes, and those who stay read on', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), keys: Put[] = [];
  for (const kind of ['passkey', 'passkey', 'paper', 'device'] as const) keys.push(await puts(t, k, kind));
  const late = await puts(t, k, 'paper'); takes(t, confirm(ringOf(t), k, memberOf(ringOf(t), k)!.id, [late.m.id], { at: t.time })); keys.push(late);
  keys.push(await puts(t, keys[0].h, 'device'), await puts(t, keys[3].h, 'device')); keys.push(await puts(t, keys.at(-1)!.h, 'device')); keys.push(await puts(t, keys.at(-1)!.h, 'passkey'));
  await takeOut(arjun, sid, 'Kiran'); await only(t, sid, [meera, arjun], { devs: [kiran], keys: [k, ...keys.map((x) => x.h)] });
});
test('whole: the same two days later', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), old = await puts(t, k, 'paper'); t.time += 2 * DAY;
  await takeOut(arjun, sid, 'Kiran'); await only(t, sid, [arjun, meera], { devs: [kiran], keys: [k, old.h] });
});
test('whole: at the very same moment', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), keys: Put[] = []; const handle = t.server.handle.bind(t.server); let left = 3;
  t.server.handle = async (call, ...more) => { if (call === 'ringAdd' && left > 0) keys.push(await puts(t, k, (['passkey', 'device', 'paper'] as const)[--left])); return handle(call, ...more); };
  await takeOut(arjun, sid, 'Kiran'); assert.equal(keys.length, 3); for (const x of keys) assert.ok(!ringOf(t).members.has(x.m.id), 'gone in the same step'); await only(t, sid, [meera, arjun], { devs: [kiran], keys: [k, ...keys.map((x) => x.h)] });
});
test('whole: while everybody is in, and with an app of the version before beside ours', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), one = await puts(t, k, 'passkey'), next = await puts(t, one.h, 'device');
  await only(t, sid, [meera, arjun, kiran], { keys: [one.h, next.h] });
  const again = await puts(t, k, 'passkey'); arjun.app = was; arjun.shelves.stop(); t.off.add(meera.id); await arjun.again(); await t.round(arjun); await takeOut(arjun, sid, 'Kiran'); await arjun.shelves.round(); assert.ok(ringOf(t).members.has(again.m.id));
  t.off.delete(meera.id); await only(t, sid, [meera, arjun], { devs: [kiran], keys: [k, again.h] });
});
test('whole: by two at once, while somebody is away, whose words are not lost', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), one = await puts(t, k, 'passkey'), asha = t.device('Asha'); await t.meet(meera, asha, 'Asha'); await t.round(asha, kiran); const two = await puts(t, k, 'passkey');
  t.off.add(asha.id); asha.shelves.add(sid, [{ role: 'task', name: 'Written on the train' }]);
  await Promise.allSettled([takeOut(meera, sid, 'Kiran'), takeOut(arjun, sid, 'Kiran')]); await t.round(meera, arjun, kiran); t.off.delete(asha.id);
  await only(t, sid, [meera, arjun, asha], { devs: [kiran], keys: [k, one.h, two.h] }); for (const d of [meera, arjun]) assert.ok(d.names().includes('Written on the train')); assert.ok(!kiran.names().includes('Written on the train'));
});
test('whole: a device goes by another way, and the key on paper is made anew once', async () => {
  for (const how of ['remove', 'leave', 'late', 'two', 'swap'] as const) {
    const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), { door } = kiran.records.find(`shelf:${sid}`) as unknown as { door: string }, paper = await paperHolder(parseRecovery(door)!, 'vault'), keys = [k, paper], id = (h: Holder) => memberOf(ringOf(t), h)!.id, mine = id(k); kiran.shelves.stop();
    if (how === 'leave') takes(t, signed({ ...follows(ringOf(t), mine, t.time), kind: 'leave' }, k)); else takes(t, (await remove(ringOf(t), paper, id(paper), await currentKey(ringOf(t), id(paper), paper), [mine], { at: t.time })).op);
    if (how === 'two' || how === 'swap') { const next = await puts(t, paper, 'paper'); takes(t, confirm(ringOf(t), paper, id(paper), [next.m.id], { at: t.time })); keys.push(next.h); if (how === 'swap') takes(t, (await remove(ringOf(t), next.h, next.m.id, await currentKey(ringOf(t), next.m.id, next.h), [id(paper)], { at: t.time })).op); }
    if (how === 'late') { await takeOut(arjun, sid, 'Kiran'); for (const h of keys) assert.equal(memberOf(ringOf(t), h), undefined, 'gone with the tap'); }
    await only(t, sid, [meera, arjun], { keys }); const { n } = ringOf(t); t.time += DAY; for (const d of [meera, arjun]) await d.again(); await t.round(meera, arjun); assert.equal(ringOf(t).n, n, `${how}: and then it is quiet`);
  }
});
test('whole: whoever took somebody out is stopped before the new key on paper, and another one makes it', async () => {
  const { t, meera, arjun, kiran, sid } = await family(); t.late = ''; const handle = t.server.handle.bind(t.server); let out = false; t.server.handle = async (c, ...more) => { if (out && c === 'paperPut') throw new Offline('stopped'); const r = await handle(c, ...more); if (c === 'ringAdd') out = true; return r; };
  await takeOut(meera, sid, 'Kiran').catch(() => {}); meera.shelves.stop(); t.server.handle = handle; const papers = () => [...ringOf(t).members.values()].filter((m) => m.kind === 'paper').length; assert.equal(papers(), 0);
  await t.round(arjun); assert.equal(papers(), 0, 'not at once'); t.time += 3_600_000; await t.round(arjun); assert.equal(papers(), 1); const tablet = t.device('Arjun', arjun.records, arjun.devices); await tablet.shelves.start(); await meera.again(); await only(t, sid, [meera, arjun, tablet], { devs: [kiran] });
});
test('whole: somebody comes in again', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), one = await puts(t, k, 'passkey'), { door } = kiran.records.find(`shelf:${sid}`) as unknown as { door: string };
  await takeOut(arjun, sid, 'Kiran'); await t.round(meera, arjun, kiran); const back = t.device('Kiran'); await t.meet(meera, back, 'Kiran'); await t.round(meera, arjun, back);
  await only(t, sid, [meera, arjun, back], { devs: [kiran], keys: [k, one.h, await paperHolder(parseRecovery(door)!, 'vault')] });
});
test('whole: somebody leaves, and a device is lost', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), tablet = t.device('Arjun', arjun.records, arjun.devices); await tablet.shelves.start(); await t.round(tablet, meera, arjun, kiran); const a = await keysOf(tablet);
  const keys = [await puts(t, k, 'passkey'), await puts(t, a, 'passkey'), await puts(t, a, 'device')]; await kiran.shelves.leave(sid); arjun.devices.all = arjun.devices.all.filter((x) => x !== tablet.id); tablet.shelves.stop();
  await only(t, sid, [arjun, meera], { devs: [kiran], keys: [k, a, ...keys.map((x) => x.h)] });
});
test('whoever somebody else has just let in stays, and so does a person’s next device', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), one = await puts(t, k, 'passkey'), asha = t.device('Asha'), tablet = t.device('Arjun', arjun.records, arjun.devices); await tablet.shelves.start(); await t.round(tablet, meera, arjun, kiran);
  t.late = asha.id; await t.meet(meera, asha, 'Asha'); await arjun.shelves.round(); assert.equal(arjun.shelf().people.filter((p) => p.unsure).length, 1, 'she has not said who she is');
  await takeOut(arjun, sid, 'Kiran'); t.late = ''; await only(t, sid, [meera, arjun, asha, tablet], { devs: [kiran], keys: [k, one.h] });
});
test('the server knows devices in a group, and its key on paper', async () => {
  const { t, kiran } = await family(), k = await keysOf(kiran), s = space(t), vault = [...t.server.spaces].find(([, x]) => x === s)![0], wire = t.server.transport();
  const session = async (h: Holder) => { const v = unb64(vault) as Bytes, c = await wire.call('challenge', { vault: v }); if ('no' in c) return c; return wire.call('session', { vault: v, key: h.signPub, challenge: c.challenge, sig: signIn(h, t.server.host, v, c.challenge) }); };
  const as = await session(k); assert.ok('token' in as); const pass = { token: as.token, prove: (c: string, b: Bytes) => prove(k, as.token, c, b) };
  for (const kind of ['passkey', 'person'] as const) { const { op } = await ops(t, k, kind); assert.deepEqual(await wire.call('ringAdd', { vault: [op], sealed: [] }, pass), { no: 'bad' }, kind); }
  // The key on paper lets in a device, and does nothing else.
  const { door } = [...kiran.records.things('service')].find((r) => r.id.startsWith('shelf:')) as unknown as { door: string }, paper = await paperHolder(parseRecovery(door)!, 'vault'), its = await session(paper); assert.ok('token' in its); const p = { token: its.token, prove: (c: string, b: Bytes) => prove(paper, its.token, c, b) }, r = ringOf(t), me = memberOf(r, paper)!.id;
  assert.deepEqual(await wire.call('pull', { after: 0, max: 0 }, p), { no: 'bad' }); assert.ok('changes' in await wire.call('ring', { which: 'vault', after: -1 }, p)); assert.deepEqual(await wire.call('ringAdd', { vault: [(await remove(r, paper, me, await currentKey(r, me, paper), [memberOf(r, k)!.id], { at: t.time })).op], sealed: [] }, p), { no: 'bad' }); assert.deepEqual(await wire.call('ringAdd', { vault: [(await ops(t, paper, 'paper')).op], sealed: [] }, p), { no: 'bad' }); assert.deepEqual(await wire.call('ringAdd', { vault: [signed({ ...follows(r, memberOf(r, k)!.id, t.time), kind: 'leave' }, k)], sealed: [] }, pass), { no: 'bad' });
  const one = await puts(t, k, 'passkey'); assert.deepEqual(await session(one.h), { no: 'unknown' });
});
test('the page before somebody is taken out names whoever came in through them and stays', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), asha = t.device('Asha'), divya = t.device('Divya'); await t.meet(kiran, asha, 'Asha'); await t.round(...all, asha); await t.meet(asha, divya, 'Divya'); await t.round(...all, asha, divya);
  const of = (d: Dev, name: string) => d.shelf().people.find((p) => p.name === name)!, page = (d: Dev, name: string) => JSON.stringify(groupViews.groupOut({ groups: { all: () => d.shelves.all() } } as unknown as Ctx, { id: sid, who: of(d, name).id }));
  assert.match(page(arjun, 'Kiran'), /In the group: Asha and Divya.*Let in by Kiran\. Whoever you do not know, take out too/); assert.match(page(arjun, 'Asha'), /In the group: Divya"/); assert.doesNotMatch(page(arjun, 'Divya'), /In the group/); assert.doesNotMatch(page(arjun, 'Meera'), /In the group: Arjun/, 'nobody is told about themselves');
  await takeOut(arjun, sid, 'Kiran'); await only(t, sid, [meera, arjun, asha, divya], { devs: [kiran] });
});
