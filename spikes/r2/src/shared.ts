// A record in a shared ring: signed by its author, then sealed with the ring's key. The server sees neither author nor text.
// The signature also names the chain head the author saw, so a server that shows two people different chains is caught.
import { type Bytes, b64, concat, derive, lp, rand, text, u32, unb64, utf8 } from './bytes.ts'
import { type Holder, sign, verify } from './identity.ts'
import { epochOf, openRecord, sealRecord } from './envelope.ts'
import { type State, keyOf } from './ring.ts'
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'

const msg = (ring: string, record: Bytes, rev: number, epoch: number, by: string, n: number, head: string, body: Bytes) =>
  lp('vidura/1/shared-record', unb64(ring), record, u32(rev), u32(epoch), utf8(by), u32(n), unb64(head), body)

export function sealShared(s: State, key: Bytes, h: Holder, me: string, record: Bytes, rev: number, body: string): Bytes {
  if (s.mustRotate) throw new Error('someone left: rotate before writing')
  const head = b64(s.head)
  const sig = b64(sign(h, msg(s.ring, record, rev, s.epoch, me, s.n, head, utf8(body))))
  return sealRecord(key, s.epoch, { ring: unb64(s.ring), record, rev }, utf8(JSON.stringify({ by: me, n: s.n, head, sig, body })))
}
export function openShared(s: State, key: Bytes, record: Bytes, rev: number, env: Bytes): { by: string; body: string } {
  const epoch = epochOf(env)
  const p = JSON.parse(text(openRecord(keyOf(s, key, epoch), { ring: unb64(s.ring), record, rev }, env)))
  if (s.heads[p.n] !== p.head) throw new Error('the author saw a different member list')
  const m = s.past.get(p.by)
  // `past` keeps the public keys of people who left, so what they wrote still shows who wrote it.
  if (!m || !m.some((x) => verify(unb64(x.sign), msg(s.ring, record, rev, epoch, p.by, p.n, p.head, utf8(p.body)), unb64(p.sig)))) throw new Error('not signed by a member')
  return { by: p.by, body: p.body }
}

/** Attachments: a fresh key per file, 64 KiB chunks, nonce = 11-byte counter then 1 on the last chunk (the age STREAM layout). */
const CHUNK = 65536
export function sealFile(plain: Bytes): { fileKey: Bytes; blob: Bytes } {
  const fileKey = rand(32), k = derive(fileKey, 'vidura/1/file'), out: Bytes[] = []
  const chunks = Math.max(1, Math.ceil(plain.length / CHUNK))
  for (let i = 0; i < chunks; i++) out.push(xchacha20poly1305(k, chunkNonce(i, i === chunks - 1)).encrypt(plain.slice(i * CHUNK, (i + 1) * CHUNK)))
  return { fileKey, blob: concat(...out) }
}
const chunkNonce = (i: number, last: boolean) => concat(new Uint8Array(19), u32(i), new Uint8Array([last ? 1 : 0]))
export function openFile(fileKey: Bytes, blob: Bytes): Bytes {
  const k = derive(fileKey, 'vidura/1/file'), size = CHUNK + 16, out: Bytes[] = []
  const chunks = Math.max(1, Math.ceil(blob.length / size))
  for (let i = 0; i < chunks; i++) out.push(xchacha20poly1305(k, chunkNonce(i, i === chunks - 1)).decrypt(blob.slice(i * size, (i + 1) * size)))
  return concat(...out)
}
