import { rand, utf8 } from './bytes.ts'
import { openRecord, sealRecord } from './envelope.ts'
import { holder } from './identity.ts'
import * as R from './ring.ts'
const time = async (name: string, f: () => unknown) => { const t = performance.now(); await f(); console.log(name.padEnd(48), (performance.now() - t).toFixed(1), 'ms') }
const k = rand(32), ring = rand(32), N = 20000
const rows = Array.from({ length: N }, (_, i) => ({ slot: { ring, record: rand(16), rev: i } })), envs: Uint8Array[] = []
const body = utf8('x'.repeat(300))
await time(`seal ${N} records of 300 bytes`, () => { for (const r of rows) envs.push(sealRecord(k, 1, r.slot, body)) })
await time(`open ${N} records of 300 bytes`, () => { rows.forEach((r, i) => openRecord(k, r.slot, envs[i])) })
console.log('stored size of one', envs[0].length)
const a = await holder(), g = await R.create(a); let s = g.state
const m = await Promise.all(Array.from({ length: 9 }, async () => R.memberEntry(s.ring, await holder(), 'member')))
const ops = [g.op]
for (const x of m) { const o = await R.add(s, a, g.me, g.key, x); s = R.apply(s, o); ops.push(o) }
await time('rotate a ring of ten', async () => { const r = await R.rotate(s, a, g.me, g.key); ops.push(r.op) })
await time('check the whole chain (11 changes)', () => R.replay(ops))
console.log('bytes: genesis', ops[0].body.length, 'add', ops[1].body.length, 'rotate for ten', ops.at(-1)!.body.length)
