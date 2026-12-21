import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { b64, derive, hash, hex, lp, text, unb64, unhex, utf8 } from '../src/bytes.ts'
import { openRecord, paddedLength, sealRecord } from '../src/envelope.ts'
import { holder } from '../src/identity.ts'
import { digits, lookup } from '../src/link.ts'
import { parseRecovery, recoveryText } from '../src/recovery.ts'
import * as R from '../src/ring.ts'
import { openShared } from '../src/shared.ts'
const v = JSON.parse(readFileSync(new URL('../vectors.json', import.meta.url), 'utf8'))

test('fixed vectors', async () => {
  assert.equal(hex(lp(v.lp.label, ...v.lp.parts.map(unhex))), v.lp.out)
  assert.equal(hex(derive(unhex(v.derive.secret), v.derive.label, ...v.derive.ctx.map(unhex))), v.derive.out)
  for (const [n, out] of v.padding) assert.equal(paddedLength(n), out)
  const r = v.record, slot = { ring: unhex(r.ring), record: unhex(r.record), rev: r.rev }
  assert.equal(hex(sealRecord(unhex(r.epochKey), r.epoch, slot, utf8(r.plain), unhex(r.nonce))), r.envelope)
  assert.equal(text(openRecord(unhex(r.epochKey), slot, unhex(r.envelope))), r.plain)
  for (const k of v.recovery) { assert.equal(recoveryText(unhex(k.secret)), k.text); assert.equal(hex(parseRecovery(k.text)!), k.secret) }
  for (const h of v.holder) { const x = await holder(unhex(h.seed)); assert.equal(hex(x.signPub), h.signPub); assert.equal(hex(hash(x.kemPub)), h.kemPubSha256) }
  assert.equal(hex(lookup(unhex(v.link.secret))), v.link.lookup)
  assert.equal(digits(unhex(v.link.secret), ...v.link.transcript.map(unhex)), v.link.digits)
})
test('recorded ring', async () => {
  const x = v.ring, ops = x.ops.map((o: { body: string; sig: string }) => ({ body: unb64(o.body), sig: unb64(o.sig) }))
  const meera = await holder(unhex(x.seeds.meera)), arjun = await holder(unhex(x.seeds.arjun)), s = R.replay(ops)
  assert.equal(s.ring, x.ring); assert.equal(b64(s.head), x.head); assert.equal(s.epoch, 3); assert.deepEqual([...s.members.keys()], [x.ids.meera])
  const key = await R.currentKey(s, x.ids.meera, meera)
  for (const e of [1, 2, 3]) assert.equal(hex(R.keyOf(s, key, e)), x.epochKeys[e])
  const mid = R.replay(ops.slice(0, 3)); assert.equal(hex(await R.currentKey(mid, x.ids.arjun, arjun)), x.epochKeys[2])
  for (const r of x.records) assert.deepEqual(openShared(s, key, unhex(r.record), r.rev, unb64(r.envelope)), { by: r.by, body: r.body })
})
