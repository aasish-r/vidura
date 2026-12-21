// Prints vectors.json: node tools/make-vectors.ts > vectors.json. Fixed inputs. The ring part holds one recorded
// history, because key wraps are randomised. Regenerate only when a format changes on purpose.
import { b64, derive, hash, hex, lp, u32, utf8 } from '../src/bytes.ts'
import { type Place, boxKey, paddedLength, sealWith } from '../src/envelope.ts'
import { databaseKey, paperHolder, passkeyHolder } from '../src/holders.ts'
import { type Holder, holder } from '../src/identity.ts'
import { commitment, digits, mailboxName } from '../src/link.ts'
import { recoveryText } from '../src/recovery.ts'
import * as R from '../src/ring.ts'
import type { Signed } from '../src/rules.ts'
import { makeVaultId } from '../src/server.ts'
import { signInMsg } from '../src/session.ts'
import { claim, inviteEntry, inviteHolder, sealShared } from '../src/shared.ts'
import { paperName } from '../src/signin.ts'

const seq = (n: number, from = 0) => Uint8Array.from({ length: n }, (_, i) => (from + i) & 255)
const pub = (h: Holder) => ({ signPub: hex(h.signPub), kemPubSha256: hex(hash(h.kemPub)) })
const space = seq(32, 1), key = boxKey(seq(32, 50), space, 2), nonce = seq(24, 9), plain = 'Paid 600 for dinner'
const places: Record<string, Place> = {
  box: { at: 'box', dev: 3, n: 41 }, part: { at: 'part', upto: 1000, i: 2, parts: 6 }, file: { at: 'file', file: seq(16, 100), i: 0, parts: 1 },
  value: { at: 'value', record: 'r1', field: 'pan' }, record: { at: 'record', record: seq(16, 100), rev: 3 },
}

const meera = await holder(seq(32, 10)), arjun = await holder(seq(32, 60)), secret = seq(32, 200)
const g = await R.create(meera, 'person'); let s = g.state; const ops = [g.op]
const step = (o: Signed) => { s = R.apply(s, o); ops.push(o) }
const inv = inviteEntry(s.ring, await inviteHolder(secret), 'member')
step(await R.add(s, meera, g.me, g.key, inv))
const record = seq(16, 7), one = sealShared(new R.Lock(s, g.key), meera, g.me, record, 1, 'Ask about the water supply.')
const c = await claim(s, secret, inv.id, arjun); step(c.op)
const two = sealShared(new R.Lock(s, c.key), arjun, c.me, record, 2, 'Broker confirmed five o’clock.')
const out = await R.remove(s, meera, g.me, c.key, [c.me]); step(out.op)

const link = seq(32), said = { old1: utf8('a'), new1: commitment(link, utf8('d')), old2: utf8('c'), new2: utf8('d') }
console.log(JSON.stringify({
  note: 'Hex unless a field says base64url. Made by tools/make-vectors.ts. Invented data.',
  lp: { label: 'vidura/1/test', parts: ['6162', '', '63'], out: hex(lp('vidura/1/test', utf8('ab'), new Uint8Array(0), utf8('c'))) },
  derive: { secret: hex(seq(32)), label: 'vidura/1/test', ctx: [hex(u32(7))], out: hex(derive(seq(32), 'vidura/1/test', u32(7))) },
  padding: [0, 1, 256, 257, 1000, 4097, 65537, 1000000, 1048576].map((n) => [n, paddedLength(n)]),
  locks: {
    epochKey: hex(seq(32, 50)), epoch: 2, space: hex(space), boxKey: hex(key), nonce: hex(nonce), plain,
    boxes: Object.entries(places).map(([name, p]) => ({ name, place: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v instanceof Uint8Array ? { hex: hex(v) } : v])), box: hex(sealWith(key, 2, space, p, utf8(plain), nonce)) })),
  },
  recovery: [new Uint8Array(16), seq(16), new Uint8Array(16).fill(255)].map((b) => ({ secret: hex(b), text: recoveryText(b), name: hex(paperName(b)) })),
  holders: {
    seed: { secret: hex(seq(32)), ...pub(await holder(seq(32))), databaseKey: hex(databaseKey(seq(32))) },
    paper: { secret: hex(seq(16)), vault: pub(await paperHolder(seq(16), 'vault')), sealed: pub(await paperHolder(seq(16), 'sealed')) },
    passkey: { prfVault: hex(seq(32, 1)), prfSealed: hex(seq(32, 2)), vault: pub(await passkeyHolder({ vault: seq(32, 1), sealed: seq(32, 2) }, 'vault')), sealed: pub(await passkeyHolder({ vault: seq(32, 1), sealed: seq(32, 2) }, 'sealed')) },
  },
  link: { secret: hex(link), mailbox: hex(mailboxName(link)), said: Object.fromEntries(Object.entries(said).map(([k, v]) => [k, hex(v)])), digits: digits(link, said) },
  server: { secret: hex(seq(32, 5)), ring: s.ring, vaultId: hex(makeVaultId(seq(32, 5), s.ring)), signIn: { host: 'app.example', key: hex(seq(32, 9)), challenge: hex(seq(32, 7)), msg: hex(signInMsg('app.example', seq(32, 8), seq(32, 9), seq(32, 7))), vault: hex(seq(32, 8)) } },
  ring: {
    seeds: { meera: hex(seq(32, 10)), arjun: hex(seq(32, 60)), linkSecret: hex(secret) }, ids: { meera: g.me, invite: inv.id, arjun: c.me },
    ops: ops.map((o) => ({ body: b64(o.body), sig: b64(o.sig) })), ring: s.ring, head: b64(s.head), epochKeys: { 1: hex(g.key), 2: hex(c.key), 3: hex(out.key) }, joined: Object.fromEntries(s.joined),
    records: [{ record: hex(record), rev: 1, by: g.me, body: 'Ask about the water supply.', box: b64(one) }, { record: hex(record), rev: 2, by: c.me, body: 'Broker confirmed five o’clock.', box: b64(two) }],
  },
}, null, 1))
