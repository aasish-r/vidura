import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { b64, derive, hash, hex, lp, text, unb64, unhex, utf8 } from '../src/bytes.ts'
import { type Place, boxKey, openWith, paddedLength, sealWith } from '../src/envelope.ts'
import { databaseKey, paperHolder, passkeyHolder } from '../src/holders.ts'
import { type Holder, holder } from '../src/identity.ts'
import { digits, mailboxName } from '../src/link.ts'
import { parseRecovery, recoveryText } from '../src/recovery.ts'
import * as R from '../src/ring.ts'
import { makeVaultId } from '../src/server.ts'
import { signInMsg } from '../src/session.ts'
import { openShared } from '../src/shared.ts'
import { paperName } from '../src/signin.ts'
const v = JSON.parse(readFileSync(new URL('../vectors.json', import.meta.url), 'utf8'))
const same = (h: Holder, x: { signPub: string; kemPubSha256: string }) => { assert.equal(hex(h.signPub), x.signPub); assert.equal(hex(hash(h.kemPub)), x.kemPubSha256) }

test('fixed vectors', async () => {
  assert.equal(hex(lp(v.lp.label, ...v.lp.parts.map(unhex))), v.lp.out)
  assert.equal(hex(derive(unhex(v.derive.secret), v.derive.label, ...v.derive.ctx.map(unhex))), v.derive.out)
  for (const [n, out] of v.padding) assert.equal(paddedLength(n), out)
  const l = v.locks, space = unhex(l.space), key = boxKey(unhex(l.epochKey), space, l.epoch)
  assert.equal(hex(key), l.boxKey); assert.equal(l.boxes.length, 5)
  for (const b of l.boxes) {
    const place = Object.fromEntries(Object.entries(b.place).map(([k, x]) => [k, (x as { hex?: string }).hex ? unhex((x as { hex: string }).hex) : x])) as Place
    assert.equal(hex(sealWith(key, l.epoch, space, place, utf8(l.plain), unhex(l.nonce))), b.box, b.name)
    assert.equal(text(openWith(key, space, place, unhex(b.box))), l.plain)
  }
  for (const k of v.recovery) { assert.equal(recoveryText(unhex(k.secret)), k.text); assert.equal(hex(parseRecovery(k.text)!), k.secret); assert.equal(hex(paperName(unhex(k.secret))), k.name) }
  const h = v.holders, prf = { vault: unhex(h.passkey.prfVault), sealed: unhex(h.passkey.prfSealed) }
  same(await holder(unhex(h.seed.secret)), h.seed); assert.equal(hex(databaseKey(unhex(h.seed.secret))), h.seed.databaseKey)
  for (const w of ['vault', 'sealed'] as const) { same(await paperHolder(unhex(h.paper.secret), w), h.paper[w]); same(await passkeyHolder(prf, w), h.passkey[w]) }
  const s = v.link.said, secret = unhex(v.link.secret)
  assert.equal(hex(mailboxName(secret)), v.link.mailbox)
  assert.equal(digits(secret, { old1: unhex(s.old1), new1: unhex(s.new1), old2: unhex(s.old2), new2: unhex(s.new2) }), v.link.digits)
  const i = v.server.signIn
  assert.equal(hex(makeVaultId(unhex(v.server.secret), v.server.ring)), v.server.vaultId)
  assert.equal(hex(signInMsg(i.host, unhex(i.vault), unhex(i.key), unhex(i.challenge))), i.msg)
})
test('recorded ring', async () => {
  const x = v.ring, ops = x.ops.map((o: { body: string; sig: string }) => ({ body: unb64(o.body), sig: unb64(o.sig) }))
  const meera = await holder(unhex(x.seeds.meera)), arjun = await holder(unhex(x.seeds.arjun)), s = R.replay(ops)
  assert.equal(s.ring, x.ring); assert.equal(b64(s.head), x.head); assert.equal(s.epoch, 3); assert.deepEqual([...s.members.keys()], [x.ids.meera])
  assert.deepEqual(Object.fromEntries(s.joined), x.joined)
  const lock = await R.Lock.open(s, x.ids.meera, meera)
  for (const e of [1, 2, 3]) assert.equal(hex(R.keyOf(s, lock.key, e)), x.epochKeys[e])
  const mid = R.replay(ops.slice(0, 3)); assert.equal(hex(await R.currentKey(mid, x.ids.arjun, arjun)), x.epochKeys[2])
  for (const r of x.records) assert.deepEqual(openShared(lock, unhex(r.record), r.rev, unb64(r.box)), { by: r.by, body: r.body })
})
