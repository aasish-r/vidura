// A way in by an account with somebody else (docs/decisions/140): what the ring itself refuses, whoever asks. The server's side is in suite.ts, a person's in packages/engine/test/keys.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Holder, type Kind, type Ring, RingError, type Signed, accountFile, accountHolder, accountNote, add, apply, askPaper, confirm, create, holder, isFirst, isLock, memberEntry, nameSealed, newHalf, rand, readAccountNote, remove } from '@vidura/crypto';
import { accountName } from '@vidura/crypto/server';

async function ring() {
  const phone = await holder(), g = await create(phone), theirs = newHalf(), ours = newHalf(), h = await accountHolder(theirs, ours), way = memberEntry(g.state.ring, h, 'account');
  const state = apply(g.state, await add(g.state, phone, g.me, g.key, way)); return { phone, me: g.me, key: g.key, state, h, way, theirs, ours };
}
const refused = (r: Ring, op: Signed, why: RegExp, which?: 'sealed') => { assert.throws(() => apply(r, op, which), (e) => e instanceof RingError && why.test(e.message)); };
const entry = async (r: Ring, kind: Kind) => memberEntry(r.ring, await holder(), kind);

test('an account lets a device in, and no more', async () => {
  const { phone, me, key, state, h, way } = await ring(), by = (f: (r: Ring, h: Holder, me: string) => Signed) => f(state, h, way.id), NO = /lets a device in, and no more/;
  refused(state, (await remove(state, h, way.id, key, [me])).op, NO); for (const kind of ['passkey', 'paper', 'account'] as const) refused(state, await add(state, h, way.id, key, await entry(state, kind)), NO);
  refused(state, by(askPaper), NO); refused(state, by((r, a, b) => nameSealed(r, a, b, Buffer.from(rand(32)).toString('base64url'))), NO); const paper = await entry(state, 'paper'), withPaper = apply(state, await add(state, phone, me, key, paper)); refused(withPaper, confirm(withPaper, h, way.id, [paper.id]), NO);
  const d = await entry(state, 'device'), inside = apply(state, await add(state, h, way.id, key, d)); assert.equal(inside.guests.get(d.id), 'account'); assert.equal(isLock(state, way), false); assert.equal(isFirst(state, me), true, 'beside an account the one device is still the first'); assert.equal(isFirst(state, way.id), false); assert.equal(isFirst(inside, d.id), false);
  const spare = await add(state, phone, me, key, await entry(state, 'passkey'), { lock: { id: way.id, h } }); refused(state, spare, /that is no lock/);
});
test('an account does not open what is sealed, and no ring begins with one', async () => {
  const { h } = await ring(), phone = await holder(), s = await create(phone); refused(s.state, await add(s.state, phone, s.me, s.key, memberEntry(s.state.ring, h, 'account')), /does not open what is sealed/, 'sealed');
  await assert.rejects(async () => create(h, 'account'), /does not begin with an account/);
});
test('two halves make one key: either alone, or one that is not its own, opens nothing, and a key on paper never finds the half that lies with us', async () => {
  const { theirs, ours } = await ring(), vault = rand(32), note = accountNote(theirs, ours, vault); assert.deepEqual(readAccountNote(theirs, ours, note), vault);
  for (const [a, b] of [[theirs, theirs], [ours, ours], [ours, theirs], [theirs, rand(32)], [rand(32), ours]]) assert.throws(() => readAccountNote(a, b, note)); for (const half of [new Uint8Array(), rand(31)]) assert.throws(() => readAccountNote(half as never, ours, note), /32 bytes/);
  assert.match(accountFile(ours), /^[\w-]{22}$/); assert.notEqual(accountFile(ours), accountFile(theirs)); assert.equal(accountName(rand(32), '1').length, 17, 'a name that `find` does not take');
});
