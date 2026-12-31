// A device, as small as it can be: it makes a vault, signs in and sends messages. The real client is packages/sync.
import { env, exports } from 'cloudflare:workers';
import { vi } from 'vitest';
import { runInDurableObject } from 'cloudflare:test';
import { type Holder, type Kind, type Ring, add, apply, confirm, create, holder, memberEntry, prove, remove, Lock, signIn, unb64 } from '@vidura/crypto';
import { sessionOf } from '@vidura/crypto/server';
import { decode, encode } from '@vidura/sync/cbor';
import { type Call, type In, type No, type Out, READS } from '@vidura/sync/protocol';
import type { Env } from '../src/env.ts';
import type { Vault } from '../src/vault.ts';

export const E = env as unknown as Env;
export const HOST = 'vidura-app.pages.dev';
export const main = (exports as unknown as { default: { fetch(r: Request): Promise<Response> } }).default;
let n = 0;
/** Every test comes from its own network, or the limit on one would be felt by the next. */
export const newAddress = (): string => `2001:db8:${((++n >> 16) & 0xffff).toString(16)}:${(n & 0xffff).toString(16)}::1`;
/** Who holds each session, so that a request can be signed as a device signs it. A thief has the token and is not in here. */
const holders = new Map<string, Holder>();
export const proofOf = (call: string, body: Uint8Array, token: string, h = holders.get(token)): string | undefined => (h ? prove(h, token, call, body as Uint8Array<ArrayBuffer>) : undefined);

/** The runtime counts requests by the real minute, whatever a test says the time is. A new one that begins half-way through a count would start it again, so wait for it. */
export async function roomInMinute(): Promise<void> { const left = 60_000 - vi.getRealSystemTime() % 60_000; if (left < 15_000) await new Promise((r) => { setTimeout(r, left + 50); }); }
export async function raw(call: string, body: Uint8Array | string, o: { token?: string; proof?: string; address?: string; method?: string; headers?: Record<string, string> } = {}): Promise<Response> {
  const method = o.method ?? 'POST';
  return main.fetch(new Request(`https://${HOST}/v1/${call}`, { method, ...(method === 'GET' ? {} : { body: body as BodyInit }),
    headers: { 'cf-connecting-ip': o.address ?? newAddress(), ...(o.token ? { authorization: `Bearer ${o.token}` } : {}), ...(o.proof ? { 'x-proof': o.proof } : {}), ...o.headers } }));
}
/** What came back: the answer, or `{ status }` when there was no body to read. */
export type Got<K extends Call> = Partial<Out<K>> & Partial<No> & { status?: number };
/** With `token`, as the device whose session it is. `bare`: with the token and nothing else, as whoever stole it. */
export async function call<K extends Call>(name: K, body: In<K>, token?: string, bare = false): Promise<Got<K>> {
  const bytes = encode(body), r = await raw(name, bytes, { token, ...(token && !bare && !READS.has(name) ? { proof: proofOf(name, bytes, token) } : {}) });
  return r.status === 200 ? decode(new Uint8Array(await r.arrayBuffer())) as Got<K> : { status: r.status } as Got<K>;
}
export async function invite(count = 1, days = 1, opens?: string[]): Promise<string[]> {
  const r = await raw('invites', encode({ count, days, ...(opens ? { opens } : {}) }), { headers: { 'x-owner': E.OWNER_KEY } });
  return (decode(new Uint8Array(await r.arrayBuffer())) as { codes: string[] }).codes;
}

export interface Device { h: Holder; me: string; token: string; dev: number; n: number }
export interface Life { vault: Uint8Array; ring: Ring; key: Uint8Array; phone: Device }

export async function session(vault: Uint8Array, h: Holder): Promise<Got<'session'>> {
  const { challenge } = await call('challenge', { vault });
  const got = await call('session', { vault, key: h.signPub, challenge: challenge!, sig: signIn(h, HOST, vault, challenge!) });
  if (got.token) holders.set(got.token, h);
  return got;
}
export async function newLife(): Promise<Life> {
  const h = await holder(), g = await create(h), [code] = await invite();
  const { vault } = await call('begin', { code, ring: [g.op], sealed: [] });
  return { vault: vault!, ring: g.state, key: g.key, phone: { h, me: g.me, token: (await session(vault!, h)).token!, dev: 0, n: 0 } };
}
/** Let another holder in, by the phone's hand, and sign it in. A paper key is written down in the same step, unless `sure` is false. */
export async function letIn(l: Life, kind: Kind, sure = true, before?: (id: string) => Promise<unknown>): Promise<Device & { got: Got<'ringAdd'> }> {
  const h = await holder(), m = memberEntry(l.ring.ring, h, kind); await before?.(m.id); const change = await add(l.ring, l.phone.h, l.phone.me, l.key, m);
  const more = kind === 'paper' && sure ? [confirm(apply(l.ring, change), l.phone.h, l.phone.me, [m.id])] : [];
  const got = await call('ringAdd', { vault: [change, ...more], sealed: [] }, l.phone.token);
  if (got.no) return { h, me: m.id, token: '', dev: -1, n: 0, got };
  for (const c of [change, ...more]) l.ring = apply(l.ring, c);
  return { h, me: m.id, token: (await session(l.vault, h)).token!, dev: l.ring.joined.get(m.id)!, n: 0, got };
}
export async function takeOut(l: Life, ids: string[], token = l.phone.token): Promise<Got<'ringAdd'>> {
  const r = await remove(l.ring, l.phone.h, l.phone.me, l.key, ids), got = await call('ringAdd', { vault: [r.op], sealed: [] }, token);
  if (!got.no && !got.status) { l.ring = apply(l.ring, r.op); l.key = r.key; }
  return got;
}
/** The next box of a device, locked for real. */
export function box(l: Life, d: Device, size = 200, bn = ++d.n): { n: number; box: Uint8Array } {
  return { n: bn, box: new Lock(l.ring, l.key).seal({ at: 'box', dev: d.dev, n: bn }, new Uint8Array(size)) };
}
export const stubOf = (token: string) => { const s = sessionOf(unb64(E.ID_KEY), token)!; return E.VAULT.getByName(btoa(String.fromCharCode(...s.vault.slice(0, 16))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')); };
export const inside = <T>(token: string, f: (v: Vault, s: DurableObjectState) => T | Promise<T>): Promise<T> => runInDurableObject(stubOf(token) as never, f as never) as Promise<T>;

/** Rows Cloudflare will charge for: what the database reports, and one for every alarm set or removed. */
export async function rowsWritten(object: DurableObjectStub, f: () => Promise<unknown>): Promise<number> {
  const cursors: SqlStorageCursor<Record<string, SqlStorageValue>>[] = [];
  let alarms = 0;
  const swap = (o: { sql: SqlStorage }, s: DurableObjectState): void => {
    const real = s.storage.sql, st = s.storage, set = st.setAlarm.bind(st), del = st.deleteAlarm.bind(st);
    o.sql = new Proxy(real, { get: (t, k) => (k === 'exec' ? (...a: Parameters<SqlStorage['exec']>) => { const c = t.exec(...a); cursors.push(c); return c; } : Reflect.get(t, k, t)) });
    st.setAlarm = (...a) => { alarms++; return set(...a); };
    st.deleteAlarm = (...a) => { alarms++; return del(...a); };
  };
  await runInDurableObject(object as never, swap as never);
  await f();
  const rows = await runInDurableObject(object as never, (() => cursors.reduce((n, c) => n + c.rowsWritten, 0)) as never) as number;
  await runInDurableObject(object as never, ((o: { sql: SqlStorage }, s: DurableObjectState) => {
    o.sql = s.storage.sql; Reflect.deleteProperty(s.storage, 'setAlarm'); Reflect.deleteProperty(s.storage, 'deleteAlarm');
  }) as never);
  return rows + alarms;
}
export const door = () => E.DOOR.getByName('door') as unknown as DurableObjectStub;

/** The switch of the door and its two numbers, as wrangler.jsonc would set them. */
export const setDoor = (how: string, all = 1000, one = 1000, net: number | 'none' = 'none'): void => { Object.assign(E, { JOIN: how, NEW_A_DAY: String(all), NEW_FROM_ONE: String(one), NEW_FROM_NET: String(net) }); };
/** Every test begins on a day on which nobody has come yet and nobody has asked. */
export const nobodyNew = (): Promise<unknown> => runInDurableObject(door() as never, (_: unknown, s: DurableObjectState) => { s.storage.sql.exec('DELETE FROM newcomers'); s.storage.kv.delete('taken'); });
