import { CLOSED_PHONE } from '@vidura/sync/closed-phone';
import { runDurableObjectAlarm } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { rand } from '@vidura/crypto';
import { encode } from '@vidura/sync/cbor';
import { type Call, LIMITS, OPEN, isCall } from '@vidura/sync/protocol';
import { readTicket } from '@vidura/server';
import { goodEndpoint } from '@vidura/sync/server';
import * as entry from '../src/index.ts';
import { E, type Life, box, call, door, inside, letIn, newLife, proofOf, raw, rowsWritten, session, stubOf } from './client.ts';

const NOON = Date.UTC(2036, 11, 17, 12);
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: NOON }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

// Cloudflare starts no Worker whose first file exports anything else. The relay met it once, and only the world tests saw it.
test('the first file exports handlers, classes and functions only', () => { for (const [k, v] of Object.entries(entry)) expect([k, k === 'default' ? 'function' : typeof v]).toEqual([k, 'function']); });

/** One good body for every call. */
const bodies = (l: Life): Partial<Record<Call, Record<string, unknown>>> => {
  const change = { body: rand(20), sig: rand(64) }, name = rand(16), b = box(l, l.phone, 50, 1).box;
  return {
    begin: { code: 'ABCDEFGHJK', ring: [change], sealed: [] }, challenge: { vault: l.vault }, session: { vault: l.vault, key: rand(32), challenge: rand(32), sig: rand(64) },
    find: { name }, linkPut: { name, slot: 'old1', body: rand(5) }, linkGet: { name, slot: 'old1' }, pushKey: {},
    push: { items: [{ n: 1, box: b }] }, pull: { after: 0, max: 0 }, part: { snap: 1, i: 0 }, foldStart: { upto: 1, parts: 1 }, foldPart: { snap: 1, i: 0, box: b }, foldEnd: { snap: 1 },
    ring: { which: 'vault', after: -1 }, ringAdd: { vault: [change], sealed: [] }, linkOpen: { name }, paperPut: { id: 'x', name, note: rand(72) },
    filePut: { file: name, i: 0, parts: 1, box: b }, fileGet: { file: name, i: 0 }, fileDrop: { files: [name] },
    tickets: { kind: 'read' }, endpoint: { url: null }, remind: { set: [], drop: [] }, silence: { dev: 0 }, ...(CLOSED_PHONE ? { leave: { dev: 0 }, left: { after: 0, got: new Uint8Array(0) } } : {}), opens: { code: '' }, shelf: {}, erase: { sure: true },
  };
};
const all = (l: Life) => Object.entries(bodies(l)) as [Call, Record<string, unknown>][];
const no = async (r: Response) => { const { decode } = await import('@vidura/sync/cbor'); return r.status === 200 ? (decode(new Uint8Array(await r.arrayBuffer())) as { no?: string }).no : r.status; };

describe('every call', () => {
  test('refuses a body with one part too many, and a passkey\'s secret above all', async () => {
    const l = await newLife(), prf = { results: { first: rand(32) } };
    for (const [name, b] of all(l)) for (const extra of [{ prf }, { clientExtensionResults: { prf } }, { first: rand(32) }])
      expect([name, await no(await raw(name, encode({ ...b, ...extra }), { token: l.phone.token }))]).toEqual([name, 'bad']);
    // A secret hidden one level down.
    expect(await no(await raw('push', encode({ items: [{ n: 1, box: box(l, l.phone, 50, 1).box, prf }] }), { token: l.phone.token }))).toBe('bad');
    expect((await call('pull', { after: 0, max: 0 }, l.phone.token)).head).toBe(0);
  });
  test('refuses a body with a part missing, no body, and bytes that are not ours', async () => {
    const l = await newLife();
    for (const [name, b] of all(l)) {
      const [first] = Object.keys(b);
      if (first) expect([name, await no(await raw(name, encode(Object.fromEntries(Object.entries(b).slice(1))), { token: l.phone.token }))]).toEqual([name, 'bad']);
      for (const bytes of [new Uint8Array(), rand(40), '{"json":true}']) expect([name, await no(await raw(name, bytes, { token: l.phone.token }))]).toEqual([name, 'bad']);
    }
  });
  test('that needs a session answers 401 without a good one', async () => {
    const l = await newLife(), [id, secret] = l.phone.token.split('.');
    for (const [name, b] of all(l).filter(([n]) => !OPEN.has(n))) for (const token of [undefined, 'x', id, `${id}.${'A'.repeat(secret.length)}`])
      expect([name, (await raw(name, encode(b), { token })).status]).toEqual([name, 401]);
  });
  test('is a POST to a name we know, and not too big', async () => {
    const l = await newLife();
    for (const name of ['', 'nothing', 'constructor', '__proto__', 'pull/x', 'Pull']) expect((await raw(name, '', { token: l.phone.token })).status).toBe(404);
    expect((await raw('pull', '', { method: 'GET', token: l.phone.token })).status).toBe(404);
    expect((await raw('push', new Uint8Array(LIMITS.body + 1), { token: l.phone.token })).status).toBe(413);
    expect((await raw('find', new Uint8Array(LIMITS.body + 1))).status).toBe(413);
    const find = encode({ name: rand(16) }), named = (n: number) => raw('find', find, { headers: { 'content-length': String(n) } });
    expect(await no(await named(find.length))).toBe('unknown');
    expect((await named(LIMITS.body + 1)).status).toBe(413);
  });
  test('answers with headers that keep nothing', async () => {
    const r = await raw('find', encode({ name: rand(16) }));
    expect([r.headers.get('cache-control'), r.headers.get('content-type'), r.headers.get('x-why')]).toEqual(['no-store', 'application/cbor', null]);
  });
});

describe('the log', () => {
  test('one line for a request, with five fields, and nothing that came from outside', async () => {
    const lines: string[] = [];
    for (const how of ['log', 'info', 'warn', 'error', 'debug'] as const) vi.spyOn(console, how).mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(' ')); });
    const l = await newLife();
    lines.length = 0;
    const address = '2001:db8:5ec2e7::9', put = all(l);
    const proofs: string[] = [];
    for (const [name, b] of put) { const bytes = encode(b), proof = proofOf(name, bytes, l.phone.token)!; proofs.push(proof); await raw(name, bytes, { token: l.phone.token, proof, address }); }
    await raw('secret-path/5ec2e7?q=5ec2e7', 'x', { address });
    await raw('invites', encode({ count: 1, days: 1 }), { headers: { 'x-owner': 'a wrong key 5ec2e7' } });
    // An error of our own making, whose message holds content.
    const m = await newLife();
    await inside(m.phone.token, (v) => { (v as unknown as { head: () => never }).head = () => { throw new TypeError('lunch 5ec2e7 with a friend'); }; });
    expect((await raw('pull', encode({ after: 0, max: 0 }), { token: m.phone.token })).status).toBe(500);

    expect(lines.length).toBeGreaterThanOrEqual(put.length);
    for (const s of lines) {
      const o = JSON.parse(s) as Record<string, unknown>;
      expect(Object.keys(o)).toEqual(['event', 'route', 'code', 'ms', 'version']);
      expect(o.route === 'none' || o.route === 'invites' || isCall(String(o.route))).toBe(true);
      expect(String(o.event)).toMatch(/^(ok|error|turned-away|no-[a-z-]+)$/);
      expect(String(o.code)).toMatch(/^(\d{3}|[A-Za-z]+( [\w.-]+\.(ts|js|mjs):\d+)?)$/);
      for (const secret of [...proofs, '5ec2e7', 'lunch', l.phone.token, l.phone.token.split('.')[0], l.phone.me]) expect(s).not.toContain(secret);
    }
  });
});

describe('tickets', () => {
  test('come in batches up to the day\'s number, and start again tomorrow', async () => {
    const was = E.LIMIT_WORDS; E.LIMIT_WORDS = '25';
    const l = await newLife(), t = l.phone.token, day = NOON / 86_400_000 | 0, got: string[] = [];
    for (const n of [5, 5, 5, 5, 5]) { const r = await call('tickets', { kind: 'words' }, t); expect(r.day).toBe(day); expect(r.tickets).toHaveLength(n); got.push(...r.tickets!); }
    expect(await call('tickets', { kind: 'words' }, t)).toEqual({ no: 'full' });
    expect((await call('tickets', { kind: 'read' }, t)).tickets).toHaveLength(10);
    expect((await call('tickets', { kind: 'paper' }, t)).tickets).toHaveLength(10);
    expect(new Set(got).size).toBe(25);
    const read = await readTicket(E.TICKET_KEY, got[0]);
    expect([read?.day, read?.kind]).toEqual([day, 'words']);
    vi.setSystemTime(NOON + 86_400_000);
    expect((await call('tickets', { kind: 'words' }, t)).tickets).toHaveLength(5); E.LIMIT_WORDS = was;
  });
  test('cannot be made or changed without the key', async () => {
    const l = await newLife(), [t] = (await call('tickets', { kind: 'words' }, l.phone.token)).tickets!;
    expect(await readTicket('some other key, thirty-two letters long', t)).toBeNull();
    for (const bad of ['', `${t}A`, t.slice(1), `${t[0] === 'A' ? 'B' : 'A'}${t.slice(1)}`]) expect(await readTicket(E.TICKET_KEY, bad)).toBeNull();
  });
});

describe('reminders', () => {
  const at = NOON / 1000 + 600, url = 'https://fcm.googleapis.com/fcm/send/abc', body = new Uint8Array([1, 2, 3]);
  async function ready() { const l = await newLife(); await call('endpoint', { url }, l.phone.token); await call('remind', { set: [{ id: 7, at, body }], drop: [] }, l.phone.token); return l; }
  const waiting = (l: Life) => inside(l.phone.token, (_, s) => s.storage.sql.exec('SELECT count(*) AS c FROM remind').one().c);
  const ring = (l: Life) => runDurableObjectAlarm(stubOf(l.phone.token) as never);
  const pushService = (status: number | Error) => { const f = vi.fn(async (_u: string, _o: RequestInit) => { if (status instanceof Error) throw status; return new Response(null, { status }); }); vi.stubGlobal('fetch', f); return f; };
  afterEach(() => { vi.unstubAllGlobals(); });

  test('go to the browser\'s own push service at their time, still locked, with our signature', async () => {
    const l = await ready(), f = pushService(201);
    expect(await inside(l.phone.token, (_, s) => s.storage.getAlarm())).toBe(at * 1000);
    vi.setSystemTime(at * 1000);
    await ring(l);
    expect(f).toHaveBeenCalledTimes(1);
    const [to, how] = f.mock.calls[0], h = new Headers(how.headers);
    expect([to, new Uint8Array(how.body as ArrayBuffer), h.get('content-encoding')]).toEqual([url, body, 'aes128gcm']);
    const [, token, k] = /^vapid t=(\S+), k=(\S+)$/.exec(h.get('authorization')!)!, [head, claims, sig] = token.split('.');
    const bytes = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    expect(JSON.parse(atob(claims)).aud).toBe('https://fcm.googleapis.com');
    const key = await crypto.subtle.importKey('raw', bytes(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(sig), new TextEncoder().encode(`${head}.${claims}`))).toBe(true);
    expect((await call('pushKey', {})).key).toEqual(bytes(k));
    expect(await waiting(l)).toBe(0);
    expect(await inside(l.phone.token, (_, s) => s.storage.getAlarm())).toBeNull();
  });
  test('are tried again when the service is busy, for an hour, and then dropped', async () => {
    const l = await ready(), f = pushService(503);
    for (const [after, calls, left] of [[0, 1, 1], [300, 2, 1], [3599, 3, 1], [3601, 3, 0]]) {
      vi.setSystemTime((at + after) * 1000); await ring(l);
      expect([f.mock.calls.length, await waiting(l)]).toEqual([calls, left]);
    }
  });
  test('stop when the browser is gone, and a broken network is only a delay', async () => {
    const l = await ready(); pushService(new Error('no network'));
    vi.setSystemTime(at * 1000); await ring(l);
    expect(await waiting(l)).toBe(1);
    vi.stubGlobal('setTimeout', (go: () => void) => { queueMicrotask(go); return 0; });
    // Not before ten minutes: a place may be so new that its maker does not know it.
    let f = pushService(410); await ring(l); expect([f.mock.calls.length, await waiting(l)]).toEqual([5, 1]);
    vi.setSystemTime((at + 599) * 1000); f = pushService(410); await ring(l); expect([f.mock.calls.length, await waiting(l)]).toEqual([1, 1]);
    vi.setSystemTime((at + 600) * 1000); await ring(l); expect(await waiting(l)).toBe(0);
    expect(await call('remind', { set: [{ id: 8, at, body }], drop: [] }, l.phone.token)).toEqual({ no: 'unknown' });
  });
  // Seen with Google's own service on 28 December 2026: a place that was made a second ago is "unsubscribed or expired", and a moment later it takes everything.
  test('come to a place that is so new that its maker does not know it yet, and the place stays', async () => {
    const l = await ready(), codes = [410, 404, 201], f = vi.fn(async () => new Response(null, { status: codes.shift()! })); vi.stubGlobal('fetch', f); vi.stubGlobal('setTimeout', (go: () => void) => { queueMicrotask(go); return 0; });
    vi.setSystemTime(at * 1000); await ring(l);
    expect([f.mock.calls.length, await waiting(l)]).toEqual([3, 0]);
    expect(await call('remind', { set: [{ id: 8, at: at + 300, body }], drop: [] }, l.phone.token)).toEqual({ waits: [8] });
  });
  // Google's own door for apps (docs/decisions/258). A key that was made for this run, and a Google that the test plays.
  const PHONE = 'https://fcm.googleapis.com/app/abcdefghij-klmnop_qr12', wakeKey = async () => { const k = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair, pem = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('pkcs8', k.privateKey) as ArrayBuffer))); return { open: k.publicKey, json: JSON.stringify({ project_id: 'made-up', client_email: `${crypto.randomUUID()}@made-up.example`, private_key: `-----BEGIN PRIVATE KEY-----\n${pem}\n-----END PRIVATE KEY-----\n` }) }; };
  const google = (status: () => number, leave = () => 200) => { const asked: { assertion: string }[] = [], sent: { to: string; pass: string | null; message: { fid: string; data: object; android: { priority: string } } }[] = []; vi.stubGlobal('fetch', vi.fn(async (to: string, how: RequestInit) => { if (to === 'https://oauth2.googleapis.com/token') { asked.push({ assertion: (how.body as URLSearchParams).get('assertion')! }); return leave() === 200 ? Response.json({ access_token: 'a pass', expires_in: 3600 }) : new Response(null, { status: leave() }); } sent.push({ to, pass: new Headers(how.headers).get('authorization'), ...JSON.parse(how.body as string) as { message: never } }); return new Response(null, { status: status() }); })); return { asked, sent }; };
  test('a phone is woken with nothing of anybody in the message, at once or when it wakes by itself; one that Google calls gone is asked for ten minutes, and then no longer', async () => {
    const made = await wakeKey(); E.WAKE_KEY = made.json; onTestFinished(() => { delete E.WAKE_KEY; });
    const l = await newLife(), { dev, token: t } = l.phone; expect(await call('endpoint', { url: PHONE }, t)).toEqual({}); const laptop = (await letIn(l, 'paper'), await letIn(l, 'device')).token, mark = rand(8), leave = (soon: boolean) => call('leave', { dev, mark, body, soon }, laptop); let code = 200; const g = google(() => code), { sent } = g;
    await leave(true); await vi.waitFor(() => { expect(sent).toHaveLength(1); }); expect(sent[0]).toEqual({ to: 'https://fcm.googleapis.com/v1/projects/made-up/messages:send', pass: 'Bearer a pass', message: { fid: 'abcdefghij-klmnop_qr12', data: { look: '1' }, android: { priority: 'HIGH', ttl: '2419200s', collapse_key: 'look' } } });
    await leave(false); await vi.waitFor(() => { expect(sent).toHaveLength(2); }); expect(sent[1].message.android.priority).toBe('NORMAL'); await call('leave', { dev }, laptop); expect([sent.length, g.asked.length]).toEqual([2, 1]);
    // Google is asked for its leave with our own key, for messages and nothing else.
    const [head, claims, sig] = g.asked[0].assertion.split('.'), bytes = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)); expect(JSON.parse(atob(claims))).toMatchObject({ scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token' }); expect(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', made.open, bytes(sig), new TextEncoder().encode(`${head}.${claims}`))).toBe(true);
    code = 404; vi.stubGlobal('setTimeout', (go: () => void) => { queueMicrotask(go); return 0; }); const place = () => inside(t, (_, s) => s.storage.sql.exec('SELECT push FROM device WHERE dev = ?', dev).one().push), from = Date.now(), wakes = () => inside(t, (_, s) => s.storage.getAlarm());
    await leave(true); await vi.waitFor(async () => { expect(await wakes()).toBe(from + 60_000); }); expect([sent.length, await place()]).toEqual([7, PHONE]);
    // Google knows it a minute later: then it is told, once, and nothing is left to be done.
    code = 200; vi.setSystemTime(from + 60_000); await ring(l); expect([sent.length, sent.at(-1)!.message.android.priority, await wakes()]).toEqual([8, 'HIGH', null]);
    // Gone for ten minutes: it is believed.
    code = 404; const at0 = Date.now(); await leave(true); await vi.waitFor(async () => { expect(await wakes()).toBe(at0 + 60_000); }); vi.setSystemTime(at0 + 599_000); await ring(l); expect(await place()).toBe(PHONE); vi.setSystemTime(at0 + 660_000); await ring(l); expect([await place(), await wakes()]).toEqual([null, null]); const n = sent.length;
    await leave(true); expect(sent).toHaveLength(n); expect((await call('left', { after: 0, got: new Uint8Array(0) }, t)).n).toBe(5);      // it looks by itself, and finds it
  });
  test('without the key for it Google is asked nothing, and the list lies there all the same; with a key that Google does not take it is not told either', async () => {
    const l = await newLife(), { dev, token: t } = l.phone; await call('endpoint', { url: PHONE }, t); const laptop = (await letIn(l, 'paper'), await letIn(l, 'device')).token, leave = () => call('leave', { dev, mark: rand(8), body, soon: true }, laptop), wakes = () => inside(t, (_, s) => s.storage.getAlarm()); vi.stubGlobal('setTimeout', (go: () => void) => { queueMicrotask(go); return 0; });
    const g = google(() => 200, () => 401); await leave(); expect((await call('left', { after: 0, got: new Uint8Array(0) }, t)).n).toBe(1); expect([g.asked, g.sent, await wakes()]).toEqual([[], [], null]);
    E.WAKE_KEY = (await wakeKey()).json; onTestFinished(() => { delete E.WAKE_KEY; }); await leave(); await vi.waitFor(async () => { expect(await wakes()).not.toBeNull(); }); expect([g.asked.length, g.sent]).toEqual([5, []]);
    // An hour for a browser is never handed to an app's address.
    await call('remind', { set: [{ id: 7, at, body }], drop: [] }, t); vi.setSystemTime(at * 1000); delete E.WAKE_KEY; await ring(l); expect([g.sent, await waiting(l)]).toEqual([[], 0]);
  });
  test('ring at the hour they were left for, and what cannot be sent holds up no other: neither one of the same minute nor the next one', async () => {
    const l = await ready(), t = l.phone.token, f = vi.fn(async (_u: string, o: RequestInit) => new Response(null, { status: new Uint8Array(o.body as ArrayBuffer)[0] === 9 ? 503 : 201 })); vi.stubGlobal('fetch', f);
    await call('remind', { set: [{ id: 1, at, body: new Uint8Array([9]) }, { id: 2, at: at + 300, body }], drop: [] }, t); vi.setSystemTime((at + 260) * 1000); await ring(l);
    expect([f.mock.calls.length, await waiting(l), await inside(t, (_, s) => s.storage.getAlarm())]).toEqual([2, 2, (at + 300) * 1000]);
    vi.setSystemTime((at + 300) * 1000); await ring(l); expect([f.mock.calls.length, await waiting(l), await inside(t, (_, s) => s.storage.getAlarm())]).toEqual([4, 1, (at + 360) * 1000]);
  });
  test('that are dropped while a place is asked again do not ring', async () => {
    const l = await ready(), f = pushService(410); vi.stubGlobal('setTimeout', (go: () => void) => { void inside(l.phone.token, (_, s) => { s.storage.sql.exec('DELETE FROM remind'); }).then(go); return 0; });
    vi.setSystemTime(at * 1000); await ring(l); expect(f).toHaveBeenCalledTimes(1);
  });
  test('can be replaced, dropped and turned off; a device touches only its own', async () => {
    const l = await ready(), t = l.phone.token; await letIn(l, 'paper');
    const laptop = await letIn(l, 'device');
    expect(await call('remind', { set: [{ id: 7, at: at + 300, body }], drop: [] }, t)).toEqual({ waits: [7] });
    expect(await waiting(l)).toBe(1);
    await call('endpoint', { url }, laptop.token);
    await call('remind', { set: [{ id: 7, at, body }], drop: [] }, laptop.token);
    await call('remind', { set: [], drop: [7] }, laptop.token);
    expect(await waiting(l)).toBe(1);
    expect(await call('endpoint', { url: null }, t)).toEqual({});
    expect(await waiting(l)).toBe(0);
    expect(await inside(t, (_, s) => s.storage.getAlarm())).toBeNull();
  });
  test('of a browser are dropped when a phone says so, and the browser may set new ones', async () => {
    const l = await ready(), t = l.phone.token; await letIn(l, 'paper');
    const phone = await letIn(l, 'device');
    expect(await call('silence', { dev: phone.dev }, phone.token)).toEqual({});
    expect(await waiting(l)).toBe(1);
    expect(await call('silence', { dev: l.phone.dev }, phone.token)).toEqual({});
    expect([await waiting(l), await inside(t, (_, s) => s.storage.getAlarm())]).toEqual([0, null]);
    expect(await call('remind', { set: [{ id: 9, at, body }], drop: [] }, t)).toMatchObject({ waits: expect.arrayContaining([9]) });
  });
  test('sent again cost nothing, because a browser sends all of them each time it opens', async () => {
    const l = await ready(), t = l.phone.token, set = [{ id: 7, at, body }, { id: 8, at: at + 300, body }], ask = (s = set) => call('remind', { set: s, drop: [] }, t), rows = (f: () => Promise<unknown>) => rowsWritten(stubOf(t) as never, f);
    await ask(); expect(await rows(() => ask())).toBe(0); expect(await rows(() => call('endpoint', { url }, t))).toBe(0); expect(await rows(() => call('remind', { set: [], drop: [99] }, t))).toBe(0);
    expect(await rows(() => ask([{ id: 7, at, body: new Uint8Array([4]) }]))).toBeGreaterThan(0); expect(await waiting(l)).toBe(2);
  });
  test('keep to five-minute marks and to 200', async () => {
    const l = await ready(), t = l.phone.token, many = (n: number, from: number) => Array.from({ length: n }, (_, i) => ({ id: from + i, at, body }));
    expect(await call('remind', { set: [{ id: 1, at: at + 1, body }], drop: [] }, t)).toEqual({ no: 'bad' });
    expect(await call('remind', { set: many(200, 100), drop: [] }, t)).toEqual({ no: 'full' });
    expect(await waiting(l)).toBe(1);
    expect(await call('remind', { set: many(200, 100), drop: [7] }, t)).toMatchObject({ waits: expect.arrayContaining([100, 299]) });
    expect(await waiting(l)).toBe(200);
  });
  test('go only to push services we know', async () => {
    for (const good of [url, 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/x', 'https://wns2-par02p.notify.windows.com/w/?token=x']) expect([good, goodEndpoint(good)]).toEqual([good, true]);
    const l = await newLife();
    for (const bad of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'https://a@fcm.googleapis.com/x', 'https://fcm.googleapis.com.example/x', 'https://evilpush.apple.com/x', 'https://127.0.0.1/x', 'https://notify.windows.com/x', 'x'])
      expect([bad, await call('endpoint', { url: bad }, l.phone.token)]).toEqual([bad, { no: 'bad' }]);
  });
});

// Rows written are the first thing to run out on the free plan. These are exact on purpose: a second index or a careless
// REPLACE would show here first. The same numbers are in docs/server.md.
test('rows written by each step', async () => {
  const l = await newLife(), t = l.phone.token, mine = () => stubOf(l.phone.token) as unknown as DurableObjectStub, got: Record<string, number> = {};
  const count = async (name: string, f: () => Promise<unknown>, o = mine()) => { got[name] = await rowsWritten(o, f); };
  const a = box(l, l.phone), many = (n: number) => Array.from({ length: n }, () => box(l, l.phone));
  await count('sign in', () => session(l.vault, l.phone.h));
  await count('push one box, the first ever', () => call('push', { items: [a] }, t));
  await count('push it again', () => call('push', { items: [a] }, t));
  await count('push one box', () => call('push', { items: many(1) }, t));
  await count('push 100 boxes', () => call('push', { items: many(100) }, t));
  await count('pull', () => call('pull', { after: 0, max: 0 }, t));
  await count('fold 102 boxes into 6 parts', async () => {
    const { snap } = await call('foldStart', { upto: 102, parts: 6 }, t);
    for (let i = 0; i < 6; i++) await call('foldPart', { snap: snap!, i, box: box(l, l.phone, 50, 1).box }, t);
    expect(await call('foldEnd', { snap: snap! }, t)).toEqual({});
  });
  await count('add a holder and sign it in', () => letIn(l, 'passkey'));
  await count('50 tickets', () => call('tickets', { kind: 'read' }, t));
  await count('set the push address', () => call('endpoint', { url: 'https://fcm.googleapis.com/x' }, t));
  await count('one reminder', () => call('remind', { set: [{ id: 1, at: NOON / 1000 + 300, body: rand(9) }], drop: [] }, t));
  await count('a later reminder', () => call('remind', { set: [{ id: 2, at: NOON / 1000 + 600, body: rand(9) }], drop: [] }, t));
  await count('one part of a file', () => call('filePut', { file: rand(16), i: 0, parts: 1, box: box(l, l.phone, 50, 1).box }, t));
  await count('open a mailbox (door)', () => call('linkOpen', { name: rand(16) }, t), door());
  const name = rand(16); await call('linkOpen', { name }, t);
  await count('leave a note (door)', () => call('linkPut', { name, slot: 'new1', body: rand(9) }), door());
  await count('fetch a note (door)', () => call('linkGet', { name, slot: 'new1' }), door());
  await count('a stranger asks for what is not there (door)', async () => { await call('find', { name: rand(16) }); await call('linkGet', { name: rand(16), slot: 'old1' }); await call('linkPut', { name: rand(16), slot: 'old1', body: rand(9) }); }, door());
  expect(got).toEqual({
    'sign in': 1, 'push one box, the first ever': 2, 'push it again': 0, 'push one box': 2, 'push 100 boxes': 101, pull: 0, 'fold 102 boxes into 6 parts': 117,
    'add a holder and sign it in': 5, '50 tickets': 2, 'set the push address': 2, 'one reminder': 3, 'a later reminder': 2, 'one part of a file': 4,
    'open a mailbox (door)': 2, 'leave a note (door)': 1, 'fetch a note (door)': 0, 'a stranger asks for what is not there (door)': 0,
  });
});
