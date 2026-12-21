// Prints vectors.json. Fixed inputs; the ring part holds one recorded history, because key wraps are randomised.
import { b64, derive, hash, hex, lp, u32, utf8 } from './bytes.ts'
import { paddedLength, sealRecord } from './envelope.ts'
import { holder } from './identity.ts'
import { digits, lookup } from './link.ts'
import { recoveryText } from './recovery.ts'
import * as R from './ring.ts'
import { sealShared } from './shared.ts'

const seq = (n: number, from = 0) => Uint8Array.from({ length: n }, (_, i) => (from + i) & 255)
const slot = { ring: seq(32, 1), record: seq(16, 100), rev: 3 }
const id = async (seed: Uint8Array) => { const h = await holder(seed); return { seed: hex(seed), signPub: hex(h.signPub), kemPubSha256: hex(hash(h.kemPub)) } }

const meera = await holder(seq(32, 10)), arjun = await holder(seq(32, 60)), secret = seq(32, 200)
const g = await R.create(meera); let s = g.state; const ops = [g.op]
const step = (o: R.Signed) => { s = R.apply(s, o); ops.push(o) }
const inv = R.memberEntry(s.ring, await R.inviteHolder(secret), 'member', undefined, true)
step(await R.add(s, meera, g.me, g.key, inv))
const record = seq(16, 7), one = sealShared(s, g.key, meera, g.me, record, 1, 'Ask about the water supply.')
const c = await R.claim(s, secret, inv.id, arjun); step(c.op)
const two = sealShared(s, c.key, arjun, c.me, record, 2, 'Broker confirmed five o’clock.')
const out = await R.remove(s, meera, g.me, c.key, [c.me]); step(out.op)

console.log(JSON.stringify({
  note: 'Hex unless a field says base64url. Made by src/make-vectors.ts. Invented data.',
  lp: { label: 'vidura/1/test', parts: ['6162', '', '63'], out: hex(lp('vidura/1/test', utf8('ab'), new Uint8Array(0), utf8('c'))) },
  derive: { secret: hex(seq(32)), label: 'vidura/1/test', ctx: [hex(u32(7))], out: hex(derive(seq(32), 'vidura/1/test', u32(7))) },
  padding: [0, 1, 256, 257, 1000, 4097, 65537, 1000000].map((n) => [n, paddedLength(n)]),
  record: { epochKey: hex(seq(32, 50)), epoch: 2, ring: hex(slot.ring), record: hex(slot.record), rev: slot.rev, nonce: hex(seq(24, 9)), plain: 'Paid 600 for dinner', envelope: hex(sealRecord(seq(32, 50), 2, slot, utf8('Paid 600 for dinner'), seq(24, 9))) },
  recovery: [new Uint8Array(16), seq(16), new Uint8Array(16).fill(255)].map((b) => ({ secret: hex(b), text: recoveryText(b) })),
  holder: [await id(new Uint8Array(32)), await id(seq(32))],
  link: { secret: hex(seq(32)), lookup: hex(lookup(seq(32))), transcript: ['61', '62'], digits: digits(seq(32), utf8('a'), utf8('b')) },
  ring: {
    seeds: { meera: hex(seq(32, 10)), arjun: hex(seq(32, 60)), linkSecret: hex(secret) }, ids: { meera: g.me, invite: inv.id, arjun: c.me },
    ops: ops.map((o) => ({ body: b64(o.body), sig: b64(o.sig) })), ring: s.ring, head: b64(s.head), epochKeys: { 1: hex(g.key), 2: hex(c.key), 3: hex(out.key) },
    records: [{ record: hex(record), rev: 1, by: g.me, body: 'Ask about the water supply.', envelope: b64(one) }, { record: hex(record), rev: 2, by: c.me, body: 'Broker confirmed five o’clock.', envelope: b64(two) }],
  },
}, null, 1))
