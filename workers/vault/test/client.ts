// A device, as small as it can be: it makes a vault, signs in and sends messages. The real client is packages/sync.
import { env, exports } from 'cloudflare:workers';
import { runInDurableObject } from 'cloudflare:test';
import { type Holder, type Kind, type Ring, add, apply, create, holder, memberEntry, rand, remove, Lock, signIn, unb64 } from '@vidura/crypto';
import { sessionOf } from '@vidura/crypto/server';
import { decode, encode } from '@vidura/sync/cbor';
import type { Call, In, No, Out } from '@vidura/sync/protocol';
import type { Env } from '../src/env.ts';
import type { Vault } from '../src/vault.ts';

export const E = env as unknown as Env;
export const HOST = 'vidura-app.pages.dev';
export const main = (exports as unknown as { default: { fetch(r: Request): Promise<Response> } }).default;
let n = 0;
/** Every test comes from its own address, or the limit on one would be felt by the next. */
export const newAddress = (): string => `2001:db8::${(++n).toString(16)}`;

export async function raw(call: string, body: Uint8Array | string, o: { token?: string; address?: string; method?: string; headers?: Record<string, string> } = {}): Promise<Response> {
  const method = o.method ?? 'POST';
  return main.fetch(new Request(`https://${HOST}/v1/${call}`, { method, ...(method === 'GET' ? {} : { body: body as BodyInit }),
    headers: { 'cf-connecting-ip': o.address ?? newAddress(), ...(o.token ? { authorization: `Bearer ${o.token}` } : {}), ...o.headers } }));
}
/** What came back: the answer, or `{ status }` when there was no body to read. */
export type Got<K extends Call> = Partial<Out<K>> & Partial<No> & { status?: number };
export async function call<K extends Call>(name: K, body: In<K>, token?: string): Promise<Got<K>> {
  const r = await raw(name, encode(body), { token });
  return r.status === 200 ? decode(new Uint8Array(await r.arrayBuffer())) as Got<K> : { status: r.status } as Got<K>;
}
export async function invite(count = 1, days = 1): Promise<string[]> {
  const r = await raw('invites', encode({ count, days }), { headers: { 'x-owner': E.OWNER_KEY } });
  return (decode(new Uint8Array(await r.arrayBuffer())) as { codes: string[] }).codes;
}

export interface Device { h: Holder; me: string; token: string; dev: number; n: number }
export interface Life { vault: Uint8Array; ring: Ring; key: Uint8Array; phone: Device }

export async function session(vault: Uint8Array, h: Holder, me: string): Promise<Got<'session'>> {
  const { challenge } = await call('challenge', { vault });
  return call('session', { vault, member: me, challenge: challenge!, sig: signIn(h, HOST, vault, me, challenge!) });
}
export async function newLife(): Promise<Life> {
  const h = await holder(), g = await create(h), [code] = await invite();
  const { vault } = await call('begin', { code, ring: [g.op], sealed: [] });
  return { vault: vault!, ring: g.state, key: g.key, phone: { h, me: g.me, token: (await session(vault!, h, g.me)).token!, dev: 0, n: 0 } };
}
/** Let another holder in, by the phone's hand, and sign it in. */
export async function letIn(l: Life, kind: Kind): Promise<Device & { got: Got<'ringAdd'> }> {
  const h = await holder(), m = memberEntry(l.ring.ring, h, kind), change = await add(l.ring, l.phone.h, l.phone.me, l.key, m);
  const got = await call('ringAdd', { which: 'vault', change }, l.phone.token);
  if (got.no) return { h, me: m.id, token: '', dev: -1, n: 0, got };
  l.ring = apply(l.ring, change);
  return { h, me: m.id, token: (await session(l.vault, h, m.id)).token!, dev: l.ring.joined.get(m.id)!, n: 0, got };
}
export async function takeOut(l: Life, ids: string[], token = l.phone.token): Promise<Got<'ringAdd'>> {
  const r = await remove(l.ring, l.phone.h, l.phone.me, l.key, ids), got = await call('ringAdd', { which: 'vault', change: r.op }, token);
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
