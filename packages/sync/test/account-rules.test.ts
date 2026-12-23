// A way in by an account with somebody else (docs/decisions/140): what the ring itself refuses, whoever asks. The server's side is in suite.ts, a person's in packages/engine/test/keys.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Holder, type Kind, type Ring, RingError, type Signed, accountFile, accountHolder, accountNote, add, apply, askPaper, confirm, create, holder, isFirst, isLock, lapsed, memberEntry, nameSealed, newHalf, rand, readAccountNote, remove, stopPaper } from '@vidura/crypto';
import { accountName } from '@vidura/crypto/server';
import { takeRings } from '../src/server.ts';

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
test('only eight devices come in by one adding of an account, those that are out again included, and one behind which a lock has stood does not count', async () => {
  const { phone, me, key, state, h, way } = await ring(); let r = state; const came: string[] = []; for (let i = 0; i < 8; i++) { const d = await entry(r, 'device'); r = apply(r, await add(r, h, way.id, key, d)); came.push(d.id); } refused(r, await add(r, h, way.id, key, await entry(r, 'device')), /enough came in by this account/);
  // One is taken out: it counts all the same. Somebody who lets a device in with their own lock is not kept from it.
  const out = await remove(r, phone, me, key, [came[0]]); const less = apply(r, out.op); assert.deepEqual(less.left, [came[0]]); refused(less, await add(less, h, way.id, out.key, await entry(less, 'device')), /enough came in by this account/); assert.ok(apply(r, await add(r, phone, me, key, await entry(r, 'device'))));
});
test('an account does not open what is sealed, and no ring begins with one', async () => {
  const { h } = await ring(), phone = await holder(), s = await create(phone); refused(s.state, await add(s.state, phone, s.me, s.key, memberEntry(s.state.ring, h, 'account')), /does not open what is sealed/, 'sealed');
  await assert.rejects(async () => create(h, 'account'), /does not begin with an account/);
  // Records that are new to the server bring no account along: whoever comes in by it is told since when it opens them, and only the server's own hour can say that.
  const mine = await holder(), v = await create(mine, 'device'), more = await add(v.state, mine, v.me, v.key, memberEntry(v.state.ring, h, 'account')); assert.deepEqual(await takeRings({ vault: null, sealed: null }, { vault: [v.op, more], sealed: [] }, Date.now()), { no: 'bad' }); assert.ok(!('no' in await takeRings({ vault: null, sealed: null }, { vault: [v.op], sealed: [] }, Date.now())));
});
test('two halves make one key: either alone, or one that is not its own, opens nothing, and a key on paper never finds the half that lies with us', async () => {
  const { theirs, ours } = await ring(), vault = rand(32), note = accountNote(theirs, ours, vault); assert.deepEqual(readAccountNote(theirs, ours, note), vault);
  for (const [a, b] of [[theirs, theirs], [ours, ours], [ours, theirs], [theirs, rand(32)], [rand(32), ours]]) assert.throws(() => readAccountNote(a, b, note)); for (const half of [new Uint8Array(), rand(31)]) assert.throws(() => readAccountNote(half as never, ours, note), /32 bytes/);
  assert.match(accountFile(ours), /^[\w-]{22}$/); assert.notEqual(accountFile(ours), accountFile(theirs)); assert.equal(accountName(rand(32), '1').length, 17, 'a name that `find` does not take');
});
/** A guest by an account, in a ring where its owner has a phone, a key on paper that counts and one more that is not confirmed yet. */
async function guest() {
  const { phone, me, key, state, h, way } = await ring(), d = await holder(), seat = memberEntry(state.ring, d, 'device'), p1 = await holder(), p2 = await holder(), old = memberEntry(state.ring, p1, 'paper'), next = memberEntry(state.ring, p2, 'paper');
  let r = apply(state, await add(state, h, way.id, key, seat)); r = apply(r, await add(r, phone, me, key, old)); r = apply(r, confirm(r, phone, me, [old.id])); r = apply(r, await add(r, phone, me, key, next)); return { phone, me, key, r, way, d, seat, p1, old, p2, next };
}
test('what a guest by an account may do by itself is a short list, whatever keys on paper there are', async () => {
  const { phone, me, key, r, d, seat, old, next, way } = await guest(), NO = /needs the lock/;
  refused(r, confirm(r, d, seat.id, [next.id]), NO); for (const ids of [[old.id], [next.id], [me], [way.id]]) refused(r, (await remove(r, d, seat.id, key, ids)).op, NO); const late = Date.now() + 26 * 3_600_000; refused(r, (await remove(r, d, seat.id, key, [next.id], { at: late })).op, NO);
  for (const kind of ['passkey', 'paper', 'device', 'account'] as const) refused(r, await add(r, d, seat.id, key, await entry(r, kind)), NO);
  const asked = apply(r, askPaper(r, phone, me)); refused(asked, stopPaper(asked, d, seat.id), NO); apply(asked, stopPaper(asked, phone, me));
  const own = apply(r, askPaper(r, d, seat.id)); apply(own, stopPaper(own, d, seat.id)); const early = Date.now() + (3 * 24 + 1) * 3_600_000, then = Date.now() + (7 * 24 + 1) * 3_600_000, made = await entry(own, 'paper'); refused(own, await add(own, d, seat.id, key, made, { at: early, waited: true }), /not at this time/); const has = apply(own, await add(own, d, seat.id, key, made, { at: then, waited: true })); refused(has, confirm(has, d, seat.id, [next.id], { at: then }), /needs the lock|in time/); assert.ok(isLock(apply(has, confirm(has, d, seat.id, [made.id], { at: then })), made), 'the one it waited for and made it may confirm');
});
test('once a lock of this vault stands behind what a guest by an account does, it is a guest no more', async () => {
  const { key, r, d, seat, p1, old } = await guest(), lock = { id: old.id, h: p1 }, pass = await entry(r, 'passkey'), now = apply(r, await add(r, d, seat.id, key, pass, { lock })); assert.equal(now.guests.has(seat.id), false); assert.ok(now.members.has(pass.id));
});
test('a key on paper that nobody has confirmed yet goes on opening the vault beside an account, as it does beside one device alone', async () => {
  const { phone, me, key, state } = await ring(), paper = await entry(state, 'paper'), r = apply(state, await add(state, phone, me, key, paper)); assert.equal(lapsed(r, paper.id, Math.floor(Date.now() / 900_000) + 1000), false);
});
