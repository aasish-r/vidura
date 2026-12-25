import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { b64, hash, rand, unb64, utf8 } from '../src/bytes.ts'
import { holder, sign } from '../src/identity.ts'
import * as R from '../src/ring.ts'
import { opMsg } from '../src/rules.ts'
import * as S from '../src/server.ts'
import { inviteEntry, inviteHolder } from '../src/shared.ts'
import { prove, signIn } from '../src/signin.ts'

test('the server checks only the newest change, and names who came and who went', async () => {
  const phone = await holder(), paper = await holder(), g = await R.create(phone)
  const one = await S.nextRing(null, g.op); assert.deepEqual([one.in.length, one.out], [1, []])
  const p = R.memberEntry(g.state.ring, paper, 'paper'), change = await R.add(g.state, phone, g.me, g.key, p), two = await S.nextRing(one.ring, change)
  assert.deepEqual(two.in.map((m) => m.id), [p.id]); assert.deepEqual(two.ring, R.apply(g.state, change), 'server and device end with the same ring')
  await assert.rejects(async () => S.nextRing(two.ring, (await R.remove(two.ring, paper, p.id, g.key, [g.me])).op), /not confirmed/)
  const sure = (await S.nextRing(two.ring, R.confirm(two.ring, phone, g.me, [p.id]))).ring, out = await R.remove(sure, paper, p.id, g.key, [g.me]), three = await S.nextRing(sure, out.op)
  assert.deepEqual([three.in, three.out, three.ring.epoch], [[], [g.me], 2])
  await assert.rejects(S.nextRing(three.ring, out.op), /does not follow/)
  await assert.rejects(S.nextRing(sure, { body: out.op.body, sig: sign(await holder(), opMsg(out.op.body)) }), /bad signature/)
  await assert.rejects(S.nextRing(two.ring, { body: rand(40), sig: rand(64) }), S.RingError)
})
test('a vault refuses anything about other people', async () => {
  const a = await holder(), g = await R.create(a), b = await holder()
  const asPerson = R.memberEntry(g.state.ring, b, 'person'), asMember = R.memberEntry(g.state.ring, b, 'device', undefined, 'member')
  for (const m of [asPerson, asMember, inviteEntry(g.state.ring, await inviteHolder(rand(32)), 'member')])
    await assert.rejects(async () => S.nextRing(g.state, await R.add(g.state, a, g.me, g.key, m)), /one person/)
  await assert.rejects(async () => S.nextRing(null, (await R.create(a, 'person')).op), /one person/)
})
test('vault ids: ours are known without a list, and the same ring gets the same one', async () => {
  const secret = rand(32), ring = (await R.create(await holder())).state.ring, id = S.makeVaultId(secret, ring)
  assert.equal(id.length, 32); assert.deepEqual(S.makeVaultId(secret, ring), id); assert.ok(S.isVaultId(secret, id))
  for (let i = 0; i < 32; i++) { const x = id.slice(); x[i] ^= 1; assert.ok(!S.isVaultId(secret, x)) }
  assert.ok(!S.isVaultId(rand(32), id)); assert.ok(!S.isVaultId(secret, unb64(ring)))
})
test('signing in: only a holder in the ring, only for this host, vault and challenge', async () => {
  const a = await holder(), x = await holder(), g = await R.create(a), v = rand(32), c = S.newChallenge(), sig = signIn(a, 'app.example', v, c), k = a.signPub
  assert.equal((await S.signInOk(g.state, 'app.example', v, k, c, sig))?.id, g.me)
  assert.equal(await S.signInOk(g.state, 'other.example', v, k, c, sig), null, 'a look-alike site')
  assert.equal(await S.signInOk(g.state, 'app.example', rand(32), k, c, sig), null)
  assert.equal(await S.signInOk(g.state, 'app.example', v, k, S.newChallenge(), sig), null)
  assert.equal(await S.signInOk(g.state, 'app.example', v, k, c, signIn(x, 'app.example', v, c)), null)
  assert.equal(await S.signInOk(g.state, 'app.example', v, x.signPub, c, signIn(x, 'app.example', v, c)), null, 'not in the ring')
})
test('a signature made for one purpose is refused for every other', async () => {
  const a = await holder(), g = await R.create(a), v = rand(32), c = S.newChallenge(), ring = g.state.ring, next = await R.add(g.state, a, g.me, g.key, R.memberEntry(ring, await holder(), 'paper'));
  const made = { 'sign-in': signIn(a, 'app.example', v, c), 'ring change': next.sig, consent: unb64(g.state.members.get(g.me)!.accept) };
  const takes = {
    'sign-in': async (sig: Uint8Array) => (await S.signInOk(g.state, 'app.example', v, a.signPub, c, sig)) !== null,
    'ring change': async (sig: Uint8Array) => S.nextRing(g.state, { ...next, sig }).then(() => true, () => false),
    // Consent to a ring, checked where a holder is let in: the newcomer here is `a` itself, in a ring made by someone else.
    consent: async (sig: Uint8Array) => { const m = { ...g.state.members.get(g.me)!, accept: S.b64(sig) }; return R.currentKey({ ...g.state, members: new Map([[g.me, m]]) }, g.me, a).then(() => true, () => false); },
  };
  for (const [purpose, ok] of Object.entries(takes)) for (const [from, sig] of Object.entries(made)) assert.equal(await ok(sig), from === purpose, `made for a ${from}, tried as a ${purpose}`);
  // A challenge is random bytes of the server's choosing. Even one that spells out a ring change is signed as a sign-in and nothing else.
  const trick = opMsg(next.body); assert.equal(await takes['ring change'](signIn(a, 'app.example', v, trick)), false);
  // A vault id is a signature of the server's, under its own label: no other id it makes passes for one.
  const secret = rand(32), id = S.makeVaultId(secret, ring); assert.ok(!S.isVaultId(secret, new Uint8Array([...unb64(ring).slice(0, 16), ...id.slice(0, 16)])));
})
test('sessions: the server keeps a hash, and a made-up token never reaches a vault', async () => {
  const secret = rand(32), vault = S.makeVaultId(secret, (await R.create(await holder())).state.ring), s = S.newSession(secret, vault)
  assert.deepEqual(S.sessionOf(secret, s.token), { vault, keep: s.keep })
  assert.ok(!s.token.includes(S.b64(s.keep)))
  assert.equal(S.sessionOf(secret, S.newSession(secret, rand(32)).token), null, 'no vault of ours'); assert.equal(S.sessionOf(secret, S.newSession(rand(32), vault).token), null, 'a real vault, and a token we did not make')
  const other = S.makeVaultId(secret, (await R.create(await holder())).state.ring); assert.equal(S.sessionOf(secret, `${S.b64(other)}.${s.token.split('.')[1]}`), null, 'moved to another vault')
  for (const t of ['', '.', 'a.b', `${s.token}.x`, 'é.é']) assert.equal(S.sessionOf(secret, t), null)
})
test('a request is signed by the holder, for one call, one session and those very bytes', async () => {
  const a = await holder(), g = await R.create(a), m = g.state.members.get(g.me)!, secret = rand(32), vault = S.makeVaultId(secret, g.state.ring), s = S.newSession(secret, vault), t = S.newSession(secret, vault), body = rand(50), sum = hash(body)
  const proof = prove(a, s.token, 'push', body), ok = (o: Partial<{ v: Uint8Array; call: string; keep: Uint8Array; sum: Uint8Array; proof: string }> = {}) => S.requestOk(m, o.v ?? vault, o.call ?? 'push', o.keep ?? s.keep, o.sum ?? sum, o.proof ?? proof)
  assert.equal(await ok(), true)
  for (const [what, o] of Object.entries({ 'another call': { call: 'erase' }, 'another session': { keep: t.keep }, 'another vault': { v: rand(32) }, 'other bytes': { sum: hash(rand(50)) }, 'someone else': { proof: prove(await holder(), s.token, 'push', body) }, nothing: { proof: '' }, noise: { proof: 'é.' }, short: { proof: S.b64(rand(63)) } })) assert.equal(await ok(o), false, what)
})
test('the vault\'s ring names its sealed ring, and a paper key counts once it has been written down', async () => {
  const a = await holder(), g = await R.create(a), other = (await R.create(await holder())).state.ring, paper = R.memberEntry(g.state.ring, await holder(), 'paper')
  assert.deepEqual([g.state.sealed, g.state.unsure, S.hasSpare(g.state)], [null, [], false])
  const one = R.apply(g.state, R.nameSealed(g.state, a, g.me, other)); assert.equal(one.sealed, other)
  assert.throws(() => R.apply(one, R.nameSealed(one, a, g.me, other)), /bad sealed ring/); assert.throws(() => R.apply(one, R.nameSealed(one, a, g.me, one.ring)), /bad sealed ring/)
  const two = R.apply(one, await R.add(one, a, g.me, g.key, paper)); assert.deepEqual([two.unsure, S.hasSpare(two), S.counted(two).length], [[paper.id], false, 1])
  assert.throws(() => R.apply(two, R.confirm(two, a, g.me, [g.me])), /nothing to confirm/)
  const three = R.apply(two, R.confirm(two, a, g.me, [paper.id])); assert.deepEqual([three.unsure, S.hasSpare(three), S.unpackRing(S.packRing(three))], [[], true, three])
  const gone = await R.remove(two, a, g.me, g.key, [paper.id]); assert.deepEqual(R.apply(two, gone.op).unsure, [], 'and one that was taken out is not waited for')
  await assert.rejects(async () => S.nextRing(two, R.confirm(two, await holder(), g.me, [paper.id])), /bad signature/)
})
test('a change that a later version made is not called false: it says that an update is needed, and the server only refuses it', async () => {
  const h = await holder(), g = await R.create(h), later = (o: object) => { const body = utf8(JSON.stringify({ v: 1, n: 1, ring: g.state.ring, prev: b64(g.state.head), by: g.me, at: 0, kind: 'sure', ids: [], ...o })); return { body, sig: sign(h, opMsg(body)) }; };
  for (const o of [{ v: 2 }, { v: 2, n: 0, kind: 'genesis' }, { kind: 'something new' }]) { assert.throws(() => R.apply(g.state, later(o)), S.TooNew, JSON.stringify(o)); await assert.rejects(S.nextRing(g.state, later(o)), S.TooNew); }
  for (const o of [{ v: 0 }, { v: 'x' }, { v: 1.5 }, { kind: 'something new', prev: b64(new Uint8Array(32)) }, { kind: 'something new', by: 'a stranger' }]) assert.throws(() => R.apply(g.state, later(o)), S.RingError, JSON.stringify(o));
});

test('invite codes: ten characters, forgiving to type', () => {
  const c = S.newInviteCode(); assert.match(c, /^[0-9A-HJKMNP-TV-Z]{10}$/)
  assert.deepEqual(S.inviteCodeHash(` ${c.toLowerCase().slice(0, 5)}-${c.slice(5)}`), S.inviteCodeHash(c)); assert.notDeepEqual(S.inviteCodeHash(S.newInviteCode()), S.inviteCodeHash(c))
})
test('the server half does not pull in the wrapping code', () => {
  const seen = execFileSync(process.execPath, ['--input-type=module', '-e', `
    import { registerHooks } from 'node:module'; const seen = [];
    registerHooks({ resolve(s, c, n) { const r = n(s, c); seen.push(r.url); return r } });
    await import('${new URL('../src/server.ts', import.meta.url)}'); console.log(seen.join('\\n'))`], { encoding: 'utf8' })
  assert.ok(seen.includes('rules.ts')); assert.ok(!/hpke|post-quantum|curves/.test(seen), seen)
})
