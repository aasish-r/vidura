import { CLOSED_PHONE } from '@vidura/sync/closed-phone';
import { listDurableObjectIds, runDurableObjectAlarm } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { b64, create, holder, memberEntry, add, paperName, paperNote, rand, readPaperNote, signIn, unb64, apply } from '@vidura/crypto';
import { newSession } from '@vidura/crypto/server';
import { encode } from '@vidura/sync/cbor';
import { LIMITS, TIMES } from '@vidura/sync/protocol';
import { Door } from '../src/door.ts';
import { placeOf } from '../src/index.ts';
import { STEPS } from '../src/tables.ts';
import { E, HOST, box, call, inside, invite, letIn, main, newLife, raw, roomInMinute, session, takeOut } from './client.ts';

// Far ahead of the real clock, which the runtime uses for alarms: here an alarm runs when a test says so.
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2036, 11, 17, 11, 12) }); });
afterEach(() => { vi.useRealTimers(); });
const later = (ms: number) => vi.setSystemTime(Date.now() + ms);
const objects = async () => (await listDurableObjectIds(E.VAULT)).length;

describe('making a vault', () => {
  test('one invite, one vault; a lost answer costs nothing', async () => {
    const [code] = await invite(), g = await create(await holder()), other = await create(await holder());
    const first = await call('begin', { code, ring: [g.op], sealed: [] });
    expect(first.vault).toHaveLength(32);
    later(3_600_000);
    expect(await call('begin', { code: ` ${code.toLowerCase()}`, ring: [g.op], sealed: [] })).toEqual(first);
    expect(await call('begin', { code, ring: [other.op], sealed: [] })).toEqual({ no: 'code' });
    later(TIMES.spentCode);
    expect(await call('begin', { code, ring: [g.op], sealed: [] })).toEqual({ no: 'code' });
  });
  test('no invite, an old invite, or a ring that breaks its rules: nothing is opened', async () => {
    const before = await objects(), g = await create(await holder()), [code] = await invite(1, 1);
    expect(await call('begin', { code: 'ABCDEFGHJK', ring: [g.op], sealed: [] })).toEqual({ no: 'code' });
    expect(await call('begin', { code, ring: [{ ...g.op, sig: rand(64) }], sealed: [] })).toEqual({ no: 'bad' });
    expect(await call('begin', { code, ring: [g.op, g.op], sealed: [] })).toEqual({ no: 'bad' });
    later(86_400_000);
    expect(await call('begin', { code, ring: [g.op], sealed: [] })).toEqual({ no: 'code' });
    expect(await objects()).toBe(before);
  });
  test('two devices from the start need something else that opens the vault', async () => {
    const h = await holder(), g = await create(h), [code] = await invite();
    const change = await add(g.state, h, g.me, g.key, memberEntry(g.state.ring, await holder(), 'device'));
    expect(await call('begin', { code, ring: [g.op, change], sealed: [] })).toEqual({ no: 'lone' });
  });
  test('only the owner makes invites', async () => {
    const ask = (key?: string) => raw('invites', encode({ count: 1, days: 1 }), { headers: key === undefined ? {} : { 'x-owner': key } });
    for (const key of [undefined, '', 'wrong', E.OWNER_KEY.slice(1)]) expect((await ask(key)).status).toBe(404);
    expect((await ask(E.OWNER_KEY)).status).toBe(200);
  });
});

describe('a stranger', () => {
  test('with a made-up id, token or socket opens no object and writes no row', async () => {
    const l = await newLife(), before = await objects(), made = rand(32), h = await holder();
    const near = l.vault.slice(); near[31] ^= 1;
    for (const vault of [made, near]) {
      expect(await call('challenge', { vault })).toEqual({ no: 'unknown' });
      expect(await call('session', { vault, key: rand(32), challenge: rand(32), sig: rand(64) })).toEqual({ no: 'unknown' });
      expect(await call('pull', { after: 0, max: 1 }, newSession(unb64(E.ID_KEY), vault).token)).toEqual({ status: 401 });
      expect((await raw('live', '', { method: 'GET', headers: { upgrade: 'websocket', 'sec-websocket-protocol': `vidura.1, ${b64(vault)}` } })).status).toBe(401);
    }
    expect(await call('session', { vault: l.vault, key: l.phone.h.signPub, challenge: rand(32), sig: signIn(h, HOST, l.vault, rand(32)) })).toEqual({ no: 'proof' });
    expect(await call('find', { name: rand(16) })).toEqual({ no: 'unknown' });
    expect(await call('linkPut', { name: rand(16), slot: 'new1', body: rand(9) })).toEqual({ no: 'unknown' });
    expect(await call('linkGet', { name: rand(16), slot: 'old1' })).toEqual({ no: 'unknown' });
    expect(await objects()).toBe(before);
  });
  test('with a real id but no key writes no row in that vault', async () => {
    const l = await newLife(), rows = () => inside(l.phone.token, (_, s) => ['session', 'log', 'ring', 'allow', 'device'].map((t) => s.storage.sql.exec(`SELECT count(*) AS c FROM ${t}`).one().c));
    const before = await rows();
    expect(await call('pull', { after: 0, max: 1 }, newSession(unb64(E.ID_KEY), l.vault).token)).toEqual({ status: 401 });
    expect(await session(l.vault, await holder())).toEqual({ no: 'unknown' });
    expect(await call('session', { vault: l.vault, key: l.phone.h.signPub, challenge: (await call('challenge', { vault: l.vault })).challenge!, sig: rand(64) })).toEqual({ no: 'proof' });
    expect(await rows()).toEqual(before);
  });
  test('is slowed down by address', { timeout: 40_000 }, async () => {
    // Sixty a minute, by the clock, so all of them have to fall into one.
    await roomInMinute(); const address = '2001:db8:ffff::1', codes: number[] = [];
    for (let i = 0; i < 65; i++) codes.push((await raw('find', encode({ name: rand(16) }), { address })).status);
    expect(codes).toEqual([...Array(60).fill(200), ...Array(5).fill(429)]);
    const slow = await raw('find', encode({ name: rand(16) }), { address });
    expect([slow.status, slow.headers.get('retry-after')]).toEqual([429, '60']);
  });
  test('has one allowance for a whole home network, however many addresses it has', { timeout: 40_000 }, async () => {
    await roomInMinute(); const codes: number[] = []; for (let i = 0; i < 65; i++) codes.push((await raw('find', encode({ name: rand(16) }), { address: `2001:db8:fffe:1::${(i + 1).toString(16)}` })).status);
    expect(codes.filter((c) => c === 429)).toHaveLength(5); expect((await raw('find', encode({ name: rand(16) }), { address: '2001:db8:fffe:2::1' })).status).toBe(200);
    for (const [ip, place] of [['198.51.100.7', '198.51.100.7'], ['2001:db8:0:1:2:3:4:5', '2001:db8:0:1'], ['2001:0db8::9', '2001:db8:0:0'], ['::1', '0:0:0:0'], ['::ffff:198.51.100.7', '198.51.100.7'], ['none', 'none']]) expect(placeOf(ip)).toBe(place);
  });
});

describe('signing in', () => {
  test('a challenge works once, for one vault, for two minutes', async () => {
    const l = await newLife(), m = await newLife(), { h } = l.phone;
    const { challenge } = await call('challenge', { vault: l.vault }), sig = signIn(h, HOST, l.vault, challenge!);
    expect(await call('session', { vault: m.vault, key: h.signPub, challenge: challenge!, sig })).toEqual({ no: 'proof' });
    expect((await call('session', { vault: l.vault, key: h.signPub, challenge: challenge!, sig })).token).toBeDefined();
    expect(await call('session', { vault: l.vault, key: h.signPub, challenge: challenge!, sig })).toEqual({ no: 'proof' });
    for (let i = 0; i < 5; i++) await session(l.vault, h);       // tidying old sessions must not let it in again
    expect(await call('session', { vault: l.vault, key: h.signPub, challenge: challenge!, sig })).toEqual({ no: 'proof' });
    const old = (await call('challenge', { vault: l.vault })).challenge!;
    later(TIMES.challenge + 1000);
    expect(await call('session', { vault: l.vault, key: h.signPub, challenge: old, sig: signIn(h, HOST, l.vault, old) })).toEqual({ no: 'proof' });
  });
  test('a sign-in for another host is refused', async () => {
    const l = await newLife(), { challenge } = await call('challenge', { vault: l.vault });
    expect(await call('session', { vault: l.vault, key: l.phone.h.signPub, challenge: challenge!, sig: signIn(l.phone.h, 'vidura-app.example', l.vault, challenge!) })).toEqual({ no: 'proof' });
  });
  test('a session ends after 90 days, and old ones are tidied away', async () => {
    const l = await newLife();
    later(TIMES.session - 1000);
    expect((await call('pull', { after: 0, max: 1 }, l.phone.token)).head).toBe(0);
    later(2000);
    expect(await call('pull', { after: 0, max: 1 }, l.phone.token)).toEqual({ status: 401 });
    const next = (await session(l.vault, l.phone.h)).token!;
    expect(await inside(next, (_, s) => s.storage.sql.exec('SELECT count(*) AS c FROM session').one().c)).toBe(1);
  });
  test('the token is not in the vault, only its hash', async () => {
    const l = await newLife(), secret = l.phone.token.split('.')[1];
    const kept = await inside(l.phone.token, (_, s) => b64(new Uint8Array(s.storage.sql.exec('SELECT keep FROM session').one().keep as ArrayBuffer)));
    expect(kept).not.toBe(secret);
  });
});

describe('who may open it', () => {
  test('one device stays alone until a passkey or a paper key exists', async () => {
    const l = await newLife();
    expect((await letIn(l, 'device')).got).toEqual({ no: 'lone' });
    expect(await call('linkOpen', { name: rand(16) }, l.phone.token)).toEqual({ no: 'lone' });
    expect((await letIn(l, 'paper')).got).toEqual({});
    const laptop = await letIn(l, 'device');
    expect([laptop.got, laptop.dev]).toEqual([{}, 3]);                              // the paper key is change 1, and that it was written down is change 2
    expect(await call('linkOpen', { name: rand(16) }, l.phone.token)).toEqual({});
  });
  test('a passkey reads and changes the ring, and does not write', async () => {
    const l = await newLife(), pass = await letIn(l, 'passkey');
    expect((await call('pull', { after: 0, max: 1 }, pass.token)).ring).toBe(1);
    expect(await call('push', { items: [box(l, pass)] }, pass.token)).toEqual({ no: 'bad' });
    expect(await call('tickets', { kind: 'read' }, pass.token)).toEqual({ no: 'bad' });
    const h = await holder(), change = await add(l.ring, pass.h, pass.me, l.key, memberEntry(l.ring.ring, h, 'device'));
    expect(await call('ringAdd', { vault: [change], sealed: [] }, pass.token)).toEqual({});
    expect((await call('ring', { which: 'vault', after: 0 }, pass.token)).changes).toHaveLength(2);
    expect((await call('ring', { which: 'vault', after: -1 }, pass.token)).changes).toHaveLength(3);
  });
  test('a removed device is out in the same step: calls, new sign-ins and an open socket', async () => {
    const l = await newLife(); await letIn(l, 'passkey');
    const laptop = await letIn(l, 'device'), line = await listen(l.vault, laptop.token);
    expect((await call('push', { items: [box(l, laptop)] }, laptop.token)).head).toBe(1);
    await call('endpoint', { url: 'https://fcm.googleapis.com/fcm/send/x' }, laptop.token);
    await call('remind', { set: [{ id: 1, at: 1_900_000_200, body: rand(100) }], drop: [] }, laptop.token);
    const lists = () => inside(l.phone.token, (_, s) => (s.storage.sql.exec("SELECT count(*) AS c FROM sqlite_master WHERE name = 'list'").one().c ? s.storage.sql.exec('SELECT count(*) AS c FROM list').one().c : 'no table'));
    if (CLOSED_PHONE) await call('leave', { dev: laptop.dev, mark: rand(8), body: rand(50), soon: false }, l.phone.token); expect(await lists()).toBe(CLOSED_PHONE ? 1 : 'no table');
    expect(await takeOut(l, [laptop.me])).toEqual({}); expect(await lists()).toBe(CLOSED_PHONE ? 0 : 'no table');
    expect(await call('pull', { after: 0, max: 1 }, laptop.token)).toEqual({ status: 401 });
    expect(await session(l.vault, laptop.h)).toEqual({ no: 'unknown' });
    expect((await line.closed).code).toBe(4001);
    expect(await inside(l.phone.token, (_, s) => ['remind', 'session'].map((x) => s.storage.sql.exec(`SELECT count(*) AS c FROM ${x} ${x === 'session' ? 'WHERE member = ?' : 'WHERE ? IS NOT NULL'}`, laptop.me).one().c))).toEqual([0, 0]);
  });
  test('a change by someone else, out of turn, or repeated', async () => {
    const l = await newLife(), pass = await letIn(l, 'passkey');
    const mine = await add(l.ring, l.phone.h, l.phone.me, l.key, memberEntry(l.ring.ring, await holder(), 'paper'));
    expect(await call('ringAdd', { vault: [mine], sealed: [] }, pass.token)).toEqual({ no: 'bad' });      // signed by another holder
    expect(await call('ringAdd', { vault: [{ ...mine, sig: rand(64) }], sealed: [] }, l.phone.token)).toEqual({ no: 'bad' });
    const theirs = await add(l.ring, pass.h, pass.me, l.key, memberEntry(l.ring.ring, await holder(), 'paper'));
    expect(await call('ringAdd', { vault: [mine], sealed: [] }, l.phone.token)).toEqual({});
    expect(await call('ringAdd', { vault: [mine], sealed: [] }, l.phone.token)).toEqual({});               // the answer was lost
    expect(await call('ringAdd', { vault: [theirs], sealed: [] }, pass.token)).toEqual({ no: 'behind' });
  });
  test('two devices change a ring at the same moment: one is stored, the other looks again', async () => {
    for (let i = 0; i < 5; i++) {
      // Both are held where their change is being checked, so that each was checked against the ring as it is without the other.
      const real = crypto.subtle.verify.bind(crypto.subtle), holds = i > 0; let here = 0, go!: () => void; const both = new Promise<void>((r) => { go = r; });
      const m = await newLife(), key = await letIn(m, 'passkey'), op = async (by: { h: typeof key.h; me: string }) => add(m.ring, by.h, by.me, m.key, memberEntry(m.ring.ring, await holder(), 'paper')), [a, b] = [await op(m.phone), await op(key)];
      const spy = vi.spyOn(crypto.subtle, 'verify').mockImplementation(async (...x) => { if (holds && new TextDecoder().decode(x[3] as Uint8Array).includes('vidura/1/op')) { if (++here === 2) go(); await both; } return real(...x); });
      const got = await Promise.all([call('ringAdd', { vault: [a], sealed: [] }, m.phone.token), call('ringAdd', { vault: [b], sealed: [] }, key.token)]); spy.mockRestore(); if (holds) expect(here).toBe(2);
      expect(got.map((g) => g.no).sort()).toEqual(['behind', undefined]); expect((await call('ring', { which: 'vault', after: -1 }, m.phone.token)).changes).toHaveLength(3);
    }
  });
});

describe('the size of the rings', () => {
  test('a vault that is full takes no change to a ring but one that takes somebody out', async () => {
    const l = await newLife(), key = await letIn(l, 'passkey'), tablet = await letIn(l, 'device');
    await inside(l.phone.token, (v) => { (v as unknown as { files: { away(): number } }).files.away = () => LIMITS.vault; });
    expect((await letIn(l, 'device')).got).toEqual({ no: 'full' }); expect(await takeOut(l, [tablet.me])).toEqual({}); expect(await takeOut(l, [key.me])).toEqual({});
  });
  test('what is kept of a ring is who is in it, and of those who left the id alone', async () => {
    const l = await newLife(), kept = () => inside(l.phone.token, (_, s) => new TextDecoder().decode(s.storage.sql.exec<{ state: ArrayBuffer }>('SELECT state FROM holders WHERE which = 0').one().state));
    const alone = (await kept()).length; for (let i = 0; i < 4; i++) { const key = await letIn(l, 'passkey'), { sign } = l.ring.members.get(key.me)!; expect(await kept()).toContain(sign); await takeOut(l, [key.me]); const now = await kept(); expect(now).toContain(key.me); expect(now).not.toContain(sign); }
    expect((await kept()).length - alone).toBeLessThan(4 * 60);
  });
});

describe('boxes', () => {
  test('in order, once, and back again byte for byte', async () => {
    const l = await newLife(), a = box(l, l.phone), b = box(l, l.phone), c = box(l, l.phone);
    const one = await call('push', { items: [a] }, l.phone.token);
    expect(one).toEqual({ head: 1, now: Date.now(), ring: 0 });
    expect((await call('push', { items: [a] }, l.phone.token)).head).toBe(1);                      // a lost reply
    expect(await call('push', { items: [c] }, l.phone.token)).toEqual({ no: 'gap', lastN: 1 });
    expect((await call('push', { items: [a, b, c] }, l.phone.token)).head).toBe(3);
    expect((await call('pull', { after: 1, max: 1e6 }, l.phone.token)).rows).toEqual([{ seq: 2, dev: 0, ...b }, { seq: 3, dev: 0, ...c }]);
    expect((await call('pull', { after: 0, max: 1 }, l.phone.token)).rows).toHaveLength(1);
    expect((await call('pull', { after: 3, max: 1e6 }, l.phone.token)).rows).toEqual([]);
  });
  test('a copied device is told so', async () => {
    const l = await newLife(), a = box(l, l.phone), b = box(l, l.phone);
    await call('push', { items: [a, b] }, l.phone.token);
    expect(await call('push', { items: [box(l, l.phone, 200, 2)] }, l.phone.token)).toEqual({ no: 'copy', lastN: 2 });
    expect(await call('push', { items: [a] }, l.phone.token)).toEqual({ no: 'copy', lastN: 2 });
    expect(await call('push', { items: [box(l, l.phone, 200, 2), box(l, l.phone, 200, 3)] }, l.phone.token)).toEqual({ no: 'copy', lastN: 2 });
  });
  test('work locked with the old key is refused, and the device hears what arrived', async () => {
    const l = await newLife(), pass = await letIn(l, 'passkey'), a = box(l, l.phone), b = box(l, l.phone);
    await call('push', { items: [a] }, l.phone.token);
    expect(await takeOut(l, [pass.me])).toEqual({});
    expect(await call('push', { items: [b] }, l.phone.token)).toEqual({ no: 'old-key', epoch: 2, lastN: 1 });
    const again = box(l, l.phone, 200, 2);
    expect((await call('push', { items: [again] }, l.phone.token)).head).toBe(2);
    expect(await call('filePut', { file: rand(16), i: 0, parts: 1, box: b.box }, l.phone.token)).toEqual({ no: 'old-key', epoch: 2 });
  });
  test('all of a push or none of it', async () => {
    const l = await newLife(), a = box(l, l.phone), b = box(l, l.phone);
    b.box[5] = 9;                                                       // says it was locked with another key
    expect((await call('push', { items: [a, b] }, l.phone.token)).no).toBe('bad');
    expect((await call('pull', { after: 0, max: 1e6 }, l.phone.token)).head).toBe(0);
    b.box[0] = 7;
    expect((await call('push', { items: [a, b] }, l.phone.token)).no).toBe('bad');
    expect(await call('push', { items: [a, { ...a, n: 3 }] }, l.phone.token)).toEqual({ no: 'bad' });
  });
  test('2,000 boxes a day, then tomorrow', async () => {
    const l = await newLife();
    await call('push', { items: [box(l, l.phone)] }, l.phone.token);
    await inside(l.phone.token, (_, s) => { s.storage.sql.exec('UPDATE device SET boxes = ?', LIMITS.boxesADay - 1); });
    const next = box(l, l.phone), over = box(l, l.phone);
    expect(await call('push', { items: [next, over] }, l.phone.token)).toEqual({ no: 'full', lastN: 1 });
    expect((await call('push', { items: [next] }, l.phone.token)).head).toBe(2);
    expect(await call('push', { items: [over] }, l.phone.token)).toEqual({ no: 'full', lastN: 2 });
    expect((await call('pull', { after: 0, max: 1e6 }, l.phone.token)).rows).toHaveLength(2);        // reading still works
    later(86_400_000);
    expect((await call('push', { items: [over] }, l.phone.token)).head).toBe(3);
  });
  test('a vault that one device alone can open stays under 5 MB', async () => {
    const l = await newLife();
    const big = () => box(l, l.phone, 1_000_000);
    for (let i = 0; i < 4; i++) expect((await call('push', { items: [big()] }, l.phone.token)).head).toBe(i + 1);
    const fifth = big();
    expect(await call('push', { items: [fifth] }, l.phone.token)).toEqual({ no: 'full' });
    await letIn(l, 'paper');
    expect((await call('push', { items: [fifth] }, l.phone.token)).head).toBe(5);
  });
});

describe('folding', () => {
  const part = (l: Awaited<ReturnType<typeof newLife>>) => box(l, l.phone, 3000, 1).box;
  test('swaps in one step, and a device that is behind is sent to the snapshot', async () => {
    const l = await newLife(), items = Array.from({ length: 5 }, () => box(l, l.phone)), t = l.phone.token, parts = [part(l), part(l)];
    await call('push', { items }, t);
    const { snap } = await call('foldStart', { upto: 4, parts: 2 }, t);
    expect(await call('foldEnd', { snap: snap! }, t)).toEqual({ no: 'bad' });
    for (const i of [0, 1, 1]) expect(await call('foldPart', { snap: snap!, i, box: parts[i] }, t)).toEqual({});
    expect(await call('foldPart', { snap: snap!, i: 2, box: parts[0] }, t)).toEqual({ no: 'bad' });
    expect(await call('part', { snap: snap!, i: 0 }, t)).toEqual({ no: 'gone' });                   // it is here, and not to be used yet
    expect((await call('pull', { after: 0, max: 1e6 }, t)).rows).toHaveLength(5);
    expect(await call('foldEnd', { snap: snap! }, t)).toEqual({});
    expect(await call('foldEnd', { snap: snap! }, t)).toEqual({});                                  // the answer was lost
    expect(await call('pull', { after: 2, max: 1e6 }, t)).toMatchObject({ head: 5, rows: [], snap: { id: snap, upto: 4, parts: 2 } });
    for (const i of [0, 1]) expect((await call('part', { snap: snap!, i }, t)).box).toEqual(parts[i]);
    expect((await call('pull', { after: 4, max: 1e6 }, t)).rows).toEqual([{ seq: 5, dev: 0, ...items[4] }]);
  });
  test('after a key change, a snapshot that would leave an older box behind it is refused', async () => {
    const l = await newLife(), t = l.phone.token, paper = await letIn(l, 'paper'), tablet = await letIn(l, 'device');
    await call('push', { items: [box(l, l.phone), box(l, l.phone)] }, t); expect([paper.got, tablet.got]).toEqual([{}, {}]);
    expect(await takeOut(l, [tablet.me])).toEqual({});
    expect(await call('foldStart', { upto: 1, parts: 1 }, t)).toMatchObject({ no: 'old-key', epoch: l.ring.epoch });
    expect((await call('foldStart', { upto: 2, parts: 1 }, t)).snap).toBeGreaterThanOrEqual(0);
  });
  test('numbers go on after everything was folded away', async () => {
    const l = await newLife(), t = l.phone.token;
    await call('push', { items: [box(l, l.phone), box(l, l.phone)] }, t);
    const { snap } = await call('foldStart', { upto: 2, parts: 1 }, t);
    await call('foldPart', { snap: snap!, i: 0, box: part(l) }, t); await call('foldEnd', { snap: snap! }, t);
    expect((await call('push', { items: [box(l, l.phone)] }, t)).head).toBe(3);
    expect(await call('foldStart', { upto: 2, parts: 1 }, t)).toEqual({ no: 'behind' });
    expect(await call('foldStart', { upto: 9, parts: 1 }, t)).toEqual({ no: 'bad' });
  });
  test('an abandoned fold changes nothing, and its late parts land nowhere', async () => {
    const l = await newLife(), t = l.phone.token;
    await call('push', { items: [box(l, l.phone), box(l, l.phone)] }, t);
    const old = (await call('foldStart', { upto: 1, parts: 2 }, t)).snap!;
    await call('foldPart', { snap: old, i: 0, box: part(l) }, t);
    const next = (await call('foldStart', { upto: 2, parts: 1 }, t)).snap!;
    expect(await call('foldPart', { snap: old, i: 1, box: part(l) }, t)).toEqual({ no: 'gone' });
    expect(await call('foldEnd', { snap: old }, t)).toEqual({ no: 'gone' });
    await call('foldPart', { snap: next, i: 0, box: part(l) }, t); await call('foldEnd', { snap: next }, t);
    expect(await inside(t, (_, s) => s.storage.sql.exec('SELECT count(*) AS c FROM part').one().c)).toBe(1);
  });
});

describe('files', () => {
  test('go in once and come back whole', async () => {
    const l = await newLife(), t = l.phone.token, file = rand(16), a = box(l, l.phone, 5000, 1).box, b = box(l, l.phone, 700, 1).box;
    expect(await call('filePut', { file, i: 0, parts: 2, box: a }, t)).toEqual({});
    expect(await call('filePut', { file, i: 0, parts: 2, box: a }, t)).toEqual({});
    expect(await call('filePut', { file, i: 1, parts: 3, box: b }, t)).toEqual({ no: 'bad' });
    expect(await call('filePut', { file, i: 2, parts: 2, box: b }, t)).toEqual({ no: 'bad' });
    expect(await call('filePut', { file: rand(16), i: 0, parts: LIMITS.fileParts + 1, box: b }, t)).toEqual({ no: 'bad' });
    expect(await call('fileGet', { file, i: 1 }, t)).toEqual({ no: 'unknown' });
    expect(await call('filePut', { file, i: 1, parts: 2, box: b }, t)).toEqual({});
    expect(await call('fileGet', { file, i: 0 }, t)).toEqual({ parts: 2, box: a });
    expect(await call('fileGet', { file, i: 1 }, t)).toEqual({ parts: 2, box: b });
    expect(await call('fileDrop', { files: [file, rand(16)] }, t)).toEqual({});
    expect(await call('fileGet', { file, i: 0 }, t)).toEqual({ no: 'unknown' });
  });
});

describe('meeting without being signed in', () => {
  test('a mailbox: opened by a device, each note left once, gone after ten minutes', async () => {
    const l = await newLife(); await letIn(l, 'paper');
    const name = rand(16), note = rand(500), thief = rand(500);
    expect(await call('linkGet', { name, slot: 'old1' })).toEqual({ no: 'unknown' });
    await call('linkOpen', { name }, l.phone.token);
    expect(await call('linkGet', { name, slot: 'old1' })).toEqual({ no: 'wait' });
    expect(await call('linkPut', { name, slot: 'new1', body: note })).toEqual({});
    expect(await call('linkPut', { name, slot: 'new1', body: note })).toEqual({});
    expect(await call('linkPut', { name, slot: 'new1', body: thief })).toEqual({ no: 'taken' });
    expect(await call('linkGet', { name, slot: 'new1' })).toEqual({ body: note });
    later(TIMES.mailbox + 1);
    expect(await call('linkGet', { name, slot: 'new1' })).toEqual({ no: 'unknown' });
    expect(await call('linkPut', { name, slot: 'new2', body: note })).toEqual({ no: 'unknown' });
    const door = E.DOOR.getByName('door');
    await runDurableObjectAlarm(door as never);
    expect(await inDoor((s) => s.exec('SELECT count(*) AS c FROM box').one().c)).toBe(0);
  });
  test('a vault from before a note said who left it goes on: its keys on paper open it, are kept, and leave with their note', async () => {
    const l = await newLife(), t = l.phone.token, [name, waits, fresh] = [rand(16), rand(16), rand(16)], note = rand(72), finds = async (n: Uint8Array) => (await call('find', { name: n })).no ?? 'found', { me: id } = await letIn(l, 'paper', true, (paper) => call('paperPut', { id: paper, name, note }, t)), web = await letIn(l, 'device');
    await call('paperPut', { id: 'waits', name: waits, note: rand(72) }, t);
    // As it lay on the disk: without the column, two steps done. Then it wakes under new code.
    const step = await inside(t, (v, s) => { s.storage.sql.exec('ALTER TABLE paper DROP COLUMN who'); s.storage.sql.exec('DROP TABLE month'); s.storage.sql.exec('DROP TABLE IF EXISTS list'); s.storage.kv.put('step', 2); (v as unknown as { upgrade(from: number): void }).upgrade(2); return [s.storage.kv.get('step'), s.storage.sql.exec('SELECT count(*) AS c FROM paper WHERE who IS NULL').one().c]; }); expect(step).toEqual([STEPS.length, 2]);
    expect(await finds(name)).toBe('found'); expect(await call('paperPut', { id, name, note }, t)).toEqual({}); expect(await call('paperPut', { id, name: rand(16), note }, web.token)).toEqual({ no: 'taken' });
    expect(await call('paperPut', { id: 'new', name: fresh, note }, t)).toEqual({}); expect([await finds(name), await finds(waits), await finds(fresh)]).toEqual(['found', 'unknown', 'found']); expect(await takeOut(l, [id])).toEqual({}); expect(await finds(name)).toBe('unknown');
  });
  test('a paper key finds its vault, until another replaces it', async () => {
    const l = await newLife(), t = l.phone.token, secret = rand(16), name = paperName(secret), next = rand(16), note = paperNote(secret, l.vault), other = await newLife(), { me: id } = await letIn(l, 'paper', true, (paper) => call('paperPut', { id: paper, name, note }, t));
    for (let i = 0; i < 2; i++) expect(await call('paperPut', { id, name, note }, t)).toEqual({});
    expect(await call('paperPut', { id, name, note: rand(72) }, other.phone.token)).toEqual({ no: 'taken' });
    expect(readPaperNote(secret, (await call('find', { name })).note!)).toEqual(l.vault);
    expect(await call('paperPut', { id: 'coming', name: next, note: rand(72) }, t)).toEqual({});
    expect((await call('find', { name })).note).toBeDefined();                                       // until the new key is in
    expect(await takeOut(l, [id])).toEqual({});
    expect(await call('find', { name })).toEqual({ no: 'unknown' });
    expect((await call('find', { name: next })).note).toBeDefined();
  });
});

describe('leaving', () => {
  test('everything goes at once, and nothing grows back', async () => {
    const l = await newLife(), t = l.phone.token, name = rand(16), line = await listen(l.vault, t);
    await call('push', { items: [box(l, l.phone)] }, t);
    await call('paperPut', { id: 'coming', name, note: rand(72) }, t);
    await call('filePut', { file: rand(16), i: 0, parts: 1, box: box(l, l.phone, 100, 1).box }, t);
    expect(await call('erase', { sure: true }, t, true)).toEqual({ no: 'proof' });                  // a stolen token
    const now = t;
    expect(await call('erase', { sure: true }, now)).toEqual({});
    expect((await line.closed).code).toBe(4001);
    expect(await call('find', { name })).toEqual({ no: 'unknown' });
    expect(await call('pull', { after: 0, max: 1 }, now)).toEqual({ status: 401 });
    expect(await session(l.vault, l.phone.h)).toEqual({ no: 'gone' });
    const left = await inside(now, (_, s) => s.storage.sql.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_cf\\_%' ESCAPE '\\' AND name NOT LIKE 'sqlite%'").toArray());
    expect(left).toEqual([]);
  });
  test('a paper note that was on its way when everything was forgotten does not stay at the door', async () => {
    const real = Door.prototype.keep, notes = () => inDoor((s) => s.exec('SELECT count(*) AS c FROM note').one().c);
    for (const first of [true, false]) {
      const l = await newLife(), t = l.phone.token, before = await notes(); let go!: () => void, there!: () => void; const gate = new Promise<void>((r) => { go = r; }), arrived = new Promise<void>((r) => { there = r; });
      const spy = vi.spyOn(Door.prototype, 'keep').mockImplementation((async function (this: Door, ...a: Parameters<Door['keep']>) { const kept = first && real.apply(this, a); there(); await gate; return kept || real.apply(this, a); }) as never);
      const put = call('paperPut', { id: 'x', name: rand(16), note: rand(72) }, t); await arrived; expect(await call('erase', { sure: true }, t)).toEqual({}); go(); expect(await put).toEqual({ status: 401 }); spy.mockRestore();
      expect(await notes()).toBe(before);
    }
  });
});

describe('an open screen', () => {
  test('hears of another device, not of itself, and answers a ping', async () => {
    const l = await newLife(); await letIn(l, 'passkey');
    const laptop = await letIn(l, 'device'), a = await listen(l.vault, l.phone.token), b = await listen(l.vault, laptop.token);
    await a.heard(1); await b.heard(1);
    await call('push', { items: [box(l, laptop)] }, laptop.token);
    expect(await a.heard(2)).toEqual([{ head: 0, ring: l.ring.n }, { head: 1 }]);
    a.ws.send('p');
    expect((await a.heard(3))[2]).toBe('p');
    expect(b.got).toEqual([{ head: 0, ring: l.ring.n }]);
  });
  test('a wrong token, or anything after a right one, closes it', async () => {
    const l = await newLife(), wrong = await listen(l.vault, newSession(unb64(E.ID_KEY), l.vault).token), right = await listen(l.vault, l.phone.token);
    expect((await wrong.closed).code).toBe(4001);
    await right.heard(1);
    right.ws.send('something else');
    expect((await right.closed).code).toBe(4001);
  });
  test('strangers who open lines and say nothing do not keep a device from its own', async () => {
    const l = await newLife(); await letIn(l, 'passkey'); const laptop = await letIn(l, 'device');
    const silent = await Promise.all(Array.from({ length: 25 }, () => listen(l.vault))), line = await listen(l.vault, l.phone.token); await line.heard(1);
    await call('push', { items: [box(l, laptop)] }, laptop.token); expect(await line.heard(2)).toEqual([{ head: 0, ring: l.ring.n }, { head: 1 }]); expect(silent.flatMap((x) => x.got)).toEqual([]);
  });
  test('no token in five seconds closes it, and it hears nothing before', { timeout: 10_000 }, async () => {
    const l = await newLife(), mute = await listen(l.vault);
    await call('push', { items: [box(l, l.phone)] }, l.phone.token);
    expect((await mute.closed).code).toBe(4001);
    expect(mute.got).toEqual([]);
  });
});

async function inDoor<T>(f: (sql: SqlStorage) => T): Promise<T> {
  const { runInDurableObject } = await import('cloudflare:test');
  return runInDurableObject(E.DOOR.getByName('door') as never, (_: unknown, s: DurableObjectState) => f(s.storage.sql)) as Promise<T>;
}
async function listen(vault: Uint8Array, token?: string) {
  const { decode } = await import('@vidura/sync/cbor');
  const r = await main.fetch(new Request(`https://${HOST}/v1/live`, { headers: { upgrade: 'websocket', 'sec-websocket-protocol': `vidura.1, ${b64(vault)}` } }));
  expect([r.status, r.headers.get('sec-websocket-protocol')]).toEqual([101, 'vidura.1']);
  const ws = r.webSocket!, got: unknown[] = [];
  ws.binaryType = 'arraybuffer';
  ws.accept();
  ws.addEventListener('message', (e) => { got.push(typeof e.data === 'string' ? e.data : decode(new Uint8Array(e.data as ArrayBuffer))); });
  const closed = new Promise<CloseEvent>((done) => { ws.addEventListener('close', done); });
  if (token) ws.send(token);
  const heard = async (n: number) => { for (let i = 0; i < 100 && got.length < n; i++) await new Promise((r) => setTimeout(r, 10)); return got; };
  return { ws, got, closed, heard };
}
test('in a vault that several people share, devices and keys on paper sign in', async () => {
  const l = await newLife(), key = await letIn(l, 'passkey'), phone = await letIn(l, 'device'); expect((await call('pull', { after: 0, max: 0 }, key.token)).head).toBe(0);
  await inside(l.phone.token, (_, s) => { s.storage.kv.put('opens', ['shelf']); });
  expect(await call('pull', { after: 0, max: 0 }, key.token)).toEqual({ status: 401 }); expect(await session(l.vault, key.h)).toEqual({ no: 'unknown' }); expect((await call('pull', { after: 0, max: 0 }, phone.token)).head).toBe(0);
});
