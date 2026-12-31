// The steps of docs/when-it-goes-wrong.md that change one of the server's own keys, tried in Cloudflare's runtime.
import { expect, test } from 'vitest';
import { create, holder } from '@vidura/crypto';
import { decode, encode } from '@vidura/sync/cbor';
import { makeTicket, readTicket, today } from '@vidura/server';
import worker from '../src/index.ts';
import type { Env } from '../src/env.ts';
import { E, HOST, call, invite, newAddress, newLife, session } from './client.ts';

const OTHER = 'ICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9Pj8';
/** The same server, over the same vaults, with some of its keys changed. */
const under = (keys: Partial<Env>) => async (name: string, body: object, headers: Record<string, string> = {}): Promise<{ status: number; body?: Record<string, unknown> }> => {
  const r = await worker.fetch(new Request(`https://${HOST}/v1/${name}`, { method: 'POST', body: encode(body as never) as BodyInit, headers: { 'cf-connecting-ip': newAddress(), ...headers } }) as never, { ...E, ...keys });
  return { status: r.status, ...(r.status === 200 ? { body: decode(new Uint8Array(await r.arrayBuffer())) as Record<string, unknown> } : {}) };
};

test('OWNER_KEY: the old key makes no more invites, and an invite that is out still opens', async () => {
  const [code] = await invite(), changed = under({ OWNER_KEY: 'another owner key that only this test uses' }), ask = { count: 1, days: 1 };
  expect((await changed('invites', ask, { 'x-owner': E.OWNER_KEY })).status).toBe(404);
  expect((await changed('invites', ask, { 'x-owner': 'another owner key that only this test uses' })).status).toBe(200);
  expect((await changed('begin', { code, ring: [(await create(await holder())).op], sealed: [] })).body!.vault).toBeDefined();
});

test('OWNER_KEY: an empty or short one makes the server stop, and not open', async () => {
  for (const short of ['', 'short']) await expect((await under({ OWNER_KEY: short })('invites', { count: 1, days: 1 }, { 'x-owner': short })).status).toBe(500);
});

test('ID_KEY: put back from its copy, it finds every vault again as it was', async () => {
  const l = await newLife(), bearer = { authorization: `Bearer ${l.phone.token}` }, lost = under({ ID_KEY: OTHER });
  expect((await lost('pull', { after: 0, max: 0 }, bearer)).status).toBe(401);
  expect((await lost('challenge', { vault: l.vault })).body).toEqual({ no: 'unknown' });
  expect((await call('pull', { after: 0, max: 0 }, l.phone.token)).head).toBe(0);
  expect((await session(l.vault, l.phone.h)).token).toBeDefined();
});

test('TICKET_KEY: a ticket from before is refused, and one from after is good', async () => {
  const day = today(Date.now()), before = await makeTicket(E.TICKET_KEY, day, 'read', new Uint8Array(60)), next = 'a second ticket key that only this test uses';
  expect(await readTicket(next, before)).toBeNull();
  expect((await readTicket(next, await makeTicket(next, day, 'read', new Uint8Array(60))))!.kind).toBe('read');
});
