// Who leaves a group leaves it whole (docs/decisions/212): whoever was taken out reads nothing that is written afterwards, whatever their app did before. With real keys, the server in memory, and a changed app.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { add, type Bytes, confirm, holder, type Holder, Lock, type Member, memberEntry, memberOf, paperHolder, parseRecovery, type Kind, prove, type Ring, signIn, type Signed, unb64 } from '@vidura/crypto';
import { apply, currentKey } from '../../crypto/src/ring.ts';
import { groupViews } from '../src/groups.ts';
import type { Ctx } from '../src/views/types.ts';
import type { shelvesOf } from '../src/shelf.ts';
import { kept } from '../src/saved.ts';
import { apart } from '../src/shelf-sql.ts';
import { DAY, type Dev, family, type Town } from './shelf-homes.ts';
import { shelvesOf as online } from './shelf-online.ts';

const was = online as unknown as typeof shelvesOf;
const space = (t: Town) => [...t.server.spaces.values()].find((s) => s.opens?.includes('shelf'))!, ringOf = (t: Town): Ring => space(t).rings.vault.ring!;
/** What a changed app has of its own device: its keys. */
const keysOf = async (d: Dev): Promise<Holder> => holder(unb64(kept<string>(apart(d.sql, 1), 'seed.vault')!).slice(0, 32) as Bytes);
interface Put { h: Holder; m: Member }
const ops = async (t: Town, by: Holder, kind: Kind, id?: string): Promise<Put & { op: Signed }> => { const r = ringOf(t), me = memberOf(r, by)!.id, h = await holder(), m = memberEntry(r.ring, h, kind, id); return { h, m, op: await add(r, by, me, await currentKey(r, me, by), m, { at: t.time }) }; };
/** The ring takes it, as a server of before did. */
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

test('whoever is taken out leaves the group whole: every kind of key, several of them, and whoever these let in', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), keys: Put[] = [];
  for (const kind of ['passkey', 'passkey', 'paper', 'device'] as const) keys.push(await puts(t, k, kind));
  const late = await puts(t, k, 'paper'); takes(t, confirm(ringOf(t), k, memberOf(ringOf(t), k)!.id, [late.m.id], { at: t.time })); keys.push(late);
  keys.push(await puts(t, keys[0].h, 'device'), await puts(t, keys[3].h, 'device')); keys.push(await puts(t, keys.at(-1)!.h, 'device')); keys.push(await puts(t, keys.at(-1)!.h, 'passkey'));
  await takeOut(arjun, sid, 'Kiran'); await only(t, sid, [meera, arjun], { devs: [kiran], keys: [k, ...keys.map((x) => x.h)] });
});
test('a key on paper that nobody confirmed and that no list shows any more goes too', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), old = await puts(t, k, 'paper'); t.time += 2 * DAY;
  await takeOut(arjun, sid, 'Kiran'); await only(t, sid, [arjun, meera], { devs: [kiran], keys: [k, old.h] });
});
test('a key that comes in at the very moment in which its maker is taken out goes with them', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), keys: Put[] = []; const handle = t.server.handle.bind(t.server); let left = 3;
  t.server.handle = async (call, ...more) => { if (call === 'ringAdd' && left > 0) keys.push(await puts(t, k, (['passkey', 'device', 'paper'] as const)[--left])); return handle(call, ...more); };
  await takeOut(arjun, sid, 'Kiran'); assert.equal(keys.length, 3); await only(t, sid, [meera, arjun], { devs: [kiran], keys: [k, ...keys.map((x) => x.h)] });
});
test('what is no device is taken away as soon as somebody sees it, also when its maker is still there, and was it put there long ago', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), one = await puts(t, k, 'passkey'), next = await puts(t, one.h, 'device');
  await only(t, sid, [meera, arjun, kiran], { keys: [one.h, next.h] });
  // Taken out with an app of the version before, which left it there. The next one sees it.
  const again = await puts(t, k, 'passkey'); arjun.app = was; arjun.shelves.stop(); t.off.add(meera.id); await arjun.again(); await t.round(arjun); await takeOut(arjun, sid, 'Kiran'); await arjun.shelves.round(); assert.ok(ringOf(t).members.has(again.m.id), 'left there by the version before');
  t.off.delete(meera.id); await only(t, sid, [meera, arjun], { devs: [kiran], keys: [k, again.h] });
});
test('two take them out at the same moment, and somebody is away: nothing is lost, and nothing opens', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), one = await puts(t, k, 'passkey'), asha = t.device('Asha'); await t.meet(meera, asha, 'Asha'); await t.round(asha, kiran); const two = await puts(t, k, 'passkey');
  t.off.add(asha.id); asha.shelves.add(sid, [{ role: 'task', name: 'Written on the train' }]);
  await Promise.allSettled([takeOut(meera, sid, 'Kiran'), takeOut(arjun, sid, 'Kiran')]); await t.round(meera, arjun, kiran); t.off.delete(asha.id);
  await only(t, sid, [meera, arjun, asha], { devs: [kiran], keys: [k, one.h, two.h] }); for (const d of [meera, arjun]) assert.ok(d.names().includes('Written on the train')); assert.ok(!kiran.names().includes('Written on the train'));
});
test('somebody who comes in again reads on with the new device alone, and what they had before stays out', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), one = await puts(t, k, 'passkey'), { door } = kiran.records.find(`shelf:${sid}`) as unknown as { door: string };
  await takeOut(arjun, sid, 'Kiran'); await t.round(meera, arjun, kiran); const back = t.device('Kiran'); await t.meet(meera, back, 'Kiran'); await t.round(meera, arjun, back);
  await only(t, sid, [meera, arjun, back], { devs: [kiran], keys: [k, one.h, await paperHolder(parseRecovery(door)!, 'vault')] });
});
test('somebody who leaves by themselves, and a lost device of one’s own, leave nothing behind either', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), tablet = t.device('Arjun', arjun.records, arjun.devices); await tablet.shelves.start(); await t.round(tablet, meera, arjun, kiran); const a = await keysOf(tablet);
  const keys = [await puts(t, k, 'passkey'), await puts(t, a, 'passkey'), await puts(t, a, 'device')]; await kiran.shelves.leave(sid); arjun.devices.all = arjun.devices.all.filter((x) => x !== tablet.id); tablet.shelves.stop();
  await only(t, sid, [arjun, meera], { devs: [kiran], keys: [k, a, ...keys.map((x) => x.h)] });
});
test('whoever somebody else has just let in stays, and so does a person’s next device', async () => {
  const { t, meera, arjun, kiran, sid } = await family(), k = await keysOf(kiran), one = await puts(t, k, 'passkey'), asha = t.device('Asha'), tablet = t.device('Arjun', arjun.records, arjun.devices); await tablet.shelves.start(); await t.round(tablet, meera, arjun, kiran);
  t.late = asha.id; await t.meet(meera, asha, 'Asha'); await arjun.shelves.round(); assert.equal(arjun.shelf().people.filter((p) => p.unsure).length, 1, 'she has not said who she is');
  await takeOut(arjun, sid, 'Kiran'); t.late = ''; await only(t, sid, [meera, arjun, asha, tablet], { devs: [kiran], keys: [k, one.h] });
});
test('the server takes nothing into a group but devices and its key on paper, and lets nothing else sign in', async () => {
  const { t, kiran } = await family(), k = await keysOf(kiran), s = space(t), vault = [...t.server.spaces].find(([, x]) => x === s)![0], wire = t.server.transport();
  const session = async (h: Holder) => { const v = unb64(vault) as Bytes, c = await wire.call('challenge', { vault: v }); if ('no' in c) return c; return wire.call('session', { vault: v, key: h.signPub, challenge: c.challenge, sig: signIn(h, t.server.host, v, c.challenge) }); };
  const as = await session(k); assert.ok('token' in as); const pass = { token: as.token, prove: (c: string, b: Bytes) => prove(k, as.token, c, b) };
  for (const kind of ['passkey', 'person'] as const) { const { op } = await ops(t, k, kind); assert.deepEqual(await wire.call('ringAdd', { vault: [op], sealed: [] }, pass), { no: 'bad' }, kind); }
  const one = await puts(t, k, 'passkey'); assert.deepEqual(await session(one.h), { no: 'unknown' });
});
test('the page before somebody is taken out names whoever came in through them and stays', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), asha = t.device('Asha'), divya = t.device('Divya'); await t.meet(kiran, asha, 'Asha'); await t.round(...all, asha); await t.meet(asha, divya, 'Divya'); await t.round(...all, asha, divya);
  const of = (d: Dev, name: string) => d.shelf().people.find((p) => p.name === name)!, page = (d: Dev, name: string) => JSON.stringify(groupViews.groupOut({ groups: { all: () => d.shelves.all() } } as unknown as Ctx, { id: sid, who: of(d, name).id }));
  assert.match(page(arjun, 'Kiran'), /In the group: Asha and Divya.*Let in by Kiran\. Whoever you do not know, take out too/); assert.match(page(arjun, 'Asha'), /In the group: Divya"/); assert.doesNotMatch(page(arjun, 'Divya'), /In the group/); assert.doesNotMatch(page(arjun, 'Meera'), /In the group: Arjun/, 'nobody is told about themselves');
  await takeOut(arjun, sid, 'Kiran'); await only(t, sid, [meera, arjun, asha, divya], { devs: [kiran] });
});
