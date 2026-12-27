// Where the bytes of a file sit may differ, and nothing else. suite.workerd.test.ts and vault.workerd.test.ts run with FILES = "object" as well (see vitest.config.ts);
// here stands what only a bucket can get wrong, because its bytes and the vault's list are not written in one step.
import { runDurableObjectAlarm } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { rand } from '@vidura/crypto';
import { LIMITS, TIMES } from '@vidura/sync/protocol';
import { E, type Life, box, call, door, inside, letIn, newLife, rowsWritten, stubOf, takeOut } from './client.ts';

const NOON = Date.UTC(2036, 11, 17, 12);
beforeEach(async () => { vi.useFakeTimers({ toFake: ['Date'], now: NOON }); for (const key of await held()) await B().delete(key); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
const B = () => E.BUCKET!, held = async () => (await B().list()).objects.map((o) => o.key), part = (l: Life, size = 5000) => box(l, l.phone, size, 1).box;
const put = (l: Life, file: Uint8Array, i: number, parts: number, b = part(l)) => call('filePut', { file, i, parts, box: b }, l.phone.token);
const get = (l: Life, file: Uint8Array, i: number) => call('fileGet', { file, i }, l.phone.token), drop = (l: Life, ...files: Uint8Array[]) => call('fileDrop', { files }, l.phone.token);
const rows = (l: Life, what: string) => inside(l.phone.token, (_, s) => s.storage.sql.exec(`SELECT ${what} AS c`).one().c), ring = (l: Life) => runDurableObjectAlarm(stubOf(l.phone.token) as never);
const later = (ms: number) => { vi.setSystemTime(Date.now() + ms); };
/** The switch, thrown for this one vault. */
const files = (l: Life, where: 'object' | 'r2') => inside(l.phone.token, (v) => { const o = v as unknown as { files: { env: object } }; o.files.env = { ...o.files.env, FILES: where }; });
/** The next call to the bucket is held until `go`, before or after it has done its work. */
function hold(what: 'put' | 'delete', done = false) {
  let go!: () => void, there!: () => void; const gate = new Promise<void>((r) => { go = r; }), arrived = new Promise<void>((r) => { there = r; }), real = B()[what].bind(B()) as (...a: unknown[]) => Promise<unknown>;
  vi.spyOn(B(), what as 'put').mockImplementationOnce((async (...a: unknown[]) => { const r = done ? await real(...a) : undefined; there(); await gate; return done ? r : real(...a); }) as never); return { go, arrived };
}
/** Has the next call got as far as the bucket, past the one that is held? It should not, so this mostly waits its time. Thirty milliseconds were too few on 26 December: on a slow machine nothing had come yet, right or wrong, and the test proved nothing. */
function passed(what: 'put' | 'delete'): () => Promise<unknown> {
  let there!: () => void; const come = new Promise<void>((r) => { there = r; }), real = B()[what].bind(B()) as (...a: unknown[]) => Promise<unknown>;
  vi.spyOn(B(), what as 'put').mockImplementationOnce((async (...a: unknown[]) => { there(); return real(...a); }) as never); return () => Promise.race([come, new Promise((r) => { setTimeout(r, 500); })]);
}

describe('files in a bucket', () => {
  test('lie there locked and nowhere else, under a name that says nothing, and leave it with the file and with the vault', async () => {
    const l = await newLife(), [a, b] = [rand(16), rand(16)], parts = [part(l), part(l), part(l)];
    expect(await put(l, a, 0, 2, parts[0])).toEqual({}); await put(l, a, 1, 2, parts[1]); await put(l, b, 0, 1, parts[2]); expect(await held()).toHaveLength(3); expect(await rows(l, '(SELECT count(box) FROM file)')).toBe(0);
    const o = (await B().list({ include: ['customMetadata', 'httpMetadata'] } as R2ListOptions)).objects; for (const x of o) { expect(x.key).toMatch(/^[0-9a-f]{64}\/[0-9a-f]{32}\/\d+$/); expect([x.customMetadata ?? {}, x.httpMetadata ?? {}]).toEqual([{}, {}]); }
    expect(await get(l, a, 1)).toEqual({ parts: 2, box: parts[1] }); await drop(l, a); expect(await held()).toHaveLength(1); expect(await get(l, a, 1)).toEqual({ no: 'unknown' });
    expect(await call('erase', { sure: true }, l.phone.token)).toEqual({}); expect(await held()).toEqual([]);
  });
  test('one vault never reaches the files of another, though it knows their names', async () => {
    const l = await newLife(), m = await newLife(), file = rand(16), b = part(l); await put(l, file, 0, 1, b); expect(await get(m, file, 0)).toEqual({ no: 'unknown' }); await drop(m, file); await put(m, file, 0, 1); expect(await get(l, file, 0)).toEqual({ parts: 1, box: b });
    await call('erase', { sure: true }, m.phone.token); expect(await get(l, file, 0)).toEqual({ parts: 1, box: b }); expect(await held()).toHaveLength(1);
  });
  test('a part that has gone from the bucket is a part that is missing, and not a mistake of the server', async () => {
    const l = await newLife(), file = rand(16); await put(l, file, 0, 2); await put(l, file, 1, 2); await B().delete((await held())[1]); expect(await get(l, file, 1)).toEqual({ no: 'unknown' }); expect((await get(l, file, 0)).parts).toBe(2); expect(await drop(l, file)).toEqual({}); expect(await held()).toEqual([]);
  });
  test('stopped between the bucket and the list: the same part can be sent again, or goes away by itself', async () => {
    for (const again of [true, false]) {
      const l = await newLife(), file = rand(16), real = B().put.bind(B()), b = part(l);
      vi.spyOn(B(), 'put').mockImplementationOnce((async (...a: Parameters<R2Bucket['put']>) => { await real(...a); throw new Error('stopped'); }) as never); expect(await put(l, file, 0, 1)).toEqual({ status: 500 });
      expect(await held()).toHaveLength(1); expect(await get(l, file, 0)).toEqual({ no: 'unknown' });
      if (again) { expect(await put(l, file, 0, 1, b)).toEqual({}); later(9 * TIMES.halfFile); await ring(l); expect(await get(l, file, 0)).toEqual({ parts: 1, box: b }); expect(await drop(l, file)).toEqual({}); } else { later(TIMES.halfFile + 86_400_000); await ring(l); }
      expect([await held(), await rows(l, '(SELECT count(*) FROM half)')]).toEqual([[], 0]);
    }
  });
  test('a file that was never finished goes away by itself, one that goes on does not, and a whole one stays', async () => {
    for (const where of ['r2', 'object'] as const) {
      const l = await newLife(), [left, slow, whole] = [rand(16), rand(16), rand(16)]; await files(l, where); await put(l, left, 0, 3); await put(l, slow, 0, 5); await put(l, whole, 0, 2); await put(l, whole, 1, 2);
      for (let i = 1; i < 4; i++) { later(86_400_000); await ring(l); expect(await put(l, slow, i, 5), `day ${i}`).toEqual({}); } await ring(l);
      expect([(await get(l, left, 0)).no, (await get(l, slow, 0)).parts, (await get(l, whole, 1)).parts], where).toEqual(['unknown', 5, 2]); await put(l, slow, 4, 5); expect(await rows(l, '(SELECT count(*) FROM half)')).toBe(0);
    }
  });
  test('the bucket does not answer: nothing is said to be stored or gone that is not', async () => {
    const l = await newLife(), file = rand(16); vi.spyOn(B(), 'put').mockRejectedValueOnce(new Error('away')); expect(await put(l, file, 0, 1)).toEqual({ status: 500 }); expect(await get(l, file, 0)).toEqual({ no: 'unknown' }); expect(await put(l, file, 0, 1)).toEqual({});
    vi.spyOn(B(), 'delete').mockRejectedValueOnce(new Error('away')); expect(await drop(l, file)).toEqual({ status: 500 }); expect((await get(l, file, 0)).parts).toBe(1); expect(await drop(l, file)).toEqual({}); expect(await held()).toEqual([]);
    await put(l, file, 0, 1); vi.spyOn(B(), 'delete').mockRejectedValueOnce(new Error('away')); expect(await call('erase', { sure: true }, l.phone.token)).toEqual({ status: 500 }); expect((await get(l, file, 0)).parts).toBe(1); expect(await call('erase', { sure: true }, l.phone.token)).toEqual({}); expect(await held()).toEqual([]);
    const half = rand(16), m = await newLife(); await put(m, half, 0, 2); later(TIMES.halfFile + 86_400_000); vi.spyOn(B(), 'delete').mockRejectedValueOnce(new Error('away')); await ring(m); expect(await held()).toHaveLength(1); later(3_600_000); await ring(m); expect(await held()).toEqual([]);
  });
  test('a part that is on its way when its file or everything is forgotten does not stay behind', async () => {
    for (const done of [false, true]) for (const all of [false, true]) {
      const l = await newLife(), file = rand(16), { go, arrived } = hold('put', done), sent = put(l, file, 0, 1); await arrived; const past = passed('delete'), gone = all ? call('erase', { sure: true }, l.phone.token) : drop(l, file); await past(); go();
      expect(await gone, `${done} ${all}`).toEqual({}); await sent; expect(await held(), `${done} ${all}`).toEqual([]); if (!all) expect(await get(l, file, 0)).toEqual({ no: 'unknown' });
    }
  });
  test('sent again while the old one is being taken away: what was sent last stands', async () => {
    const l = await newLife(), file = rand(16), b = part(l); await put(l, file, 0, 1); const { go, arrived } = hold('delete'), gone = drop(l, file); await arrived; const past = passed('put'), sent = put(l, file, 0, 1, b); await past(); go(); expect([await gone, await sent]).toEqual([{}, {}]); expect(await get(l, file, 0)).toEqual({ parts: 1, box: b });
  });
  test('many at once do not get past the room there is, nor in under a key that was changed meanwhile', async () => {
    const l = await newLife(); const big = Array.from({ length: 8 }, () => part(l, 1_000_000)), got = await Promise.all(big.map((b) => put(l, rand(16), 0, 1, b))); expect(got.filter((g) => g.no === 'full').length).toBeGreaterThanOrEqual(4); expect((await held()).length * 1_000_000).toBeLessThan(LIMITS.lone);
    const m = await newLife(), key = await letIn(m, 'passkey'), { go, arrived } = hold('put'), first = put(m, rand(16), 0, 1); await arrived; const second = put(m, rand(16), 0, 1); await new Promise((r) => { setTimeout(r, 500); }); expect(await takeOut(m, [key.me])).toEqual({}); go(); await first; expect((await second).no).toBe('old-key');
  });
  test('the switch, there and back: every part is found where it was put, counted, and forgotten', async () => {
    const l = await newLife(), [early, across, late] = [rand(16), rand(16), rand(16)], b = Array.from({ length: 4 }, () => part(l)); await files(l, 'object'); await put(l, early, 0, 1, b[0]); await put(l, across, 0, 2, b[1]); expect(await held()).toEqual([]);
    await files(l, 'r2'); await put(l, across, 1, 2, b[2]); await put(l, late, 0, 1, b[3]); expect(await held()).toHaveLength(2); const all = async () => [(await get(l, early, 0)).box, (await get(l, across, 0)).box, (await get(l, across, 1)).box, (await get(l, late, 0)).box]; expect(await all()).toEqual(b);
    await files(l, 'object'); expect(await all()).toEqual(b); await inside(l.phone.token, (_, s) => { s.storage.sql.exec('UPDATE file SET bytes = 5000000 WHERE box IS NULL AND i = 0'); }); expect(await put(l, rand(16), 0, 1), 'what lies in the bucket counts').toEqual({ no: 'full' });
    await drop(l, across); expect(await held()).toHaveLength(1); expect(await call('erase', { sure: true }, l.phone.token)).toEqual({}); expect(await held()).toEqual([]);
  });
  test('from before the switch: a file that lies in the vault opens as it did, and "Forget everything" empties both places', async () => {
    const l = await newLife(), [early, late] = [rand(16), rand(16)], b = [part(l), part(l), part(l)]; await files(l, 'object'); await put(l, early, 0, 2, b[0]); await put(l, early, 1, 2, b[1]); expect(await held()).toEqual([]);
    await files(l, 'r2'); expect(await get(l, early, 0)).toEqual({ parts: 2, box: b[0] }); expect(await get(l, early, 1)).toEqual({ parts: 2, box: b[1] }); await put(l, late, 0, 1, b[2]); expect(await get(l, late, 0)).toEqual({ parts: 1, box: b[2] });
    // Two boxes in the object and one in the bucket, and afterwards none in either. The object is asked itself, because a shut door says nothing about what lies behind it.
    const inObject = () => inside(l.phone.token, (_, s) => (s.storage.sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'file'").toArray().length ? s.storage.sql.exec('SELECT count(box) AS c FROM file').one().c : 0));
    expect([await inObject(), (await held()).length]).toEqual([2, 1]); expect(await call('erase', { sure: true }, l.phone.token)).toEqual({}); expect([await inObject(), (await held()).length]).toEqual([0, 0]);
  });
  test('no bucket is bound and the list names parts in one: nothing is said to be gone, and nothing is', async () => {
    const l = await newLife(), [away, here, never] = [rand(16), rand(16), rand(16)], b = part(l); await put(l, away, 0, 1, b); const bind = (to?: R2Bucket) => inside(l.phone.token, (v) => { const o = v as unknown as { files: { env: object } }; o.files.env = { ...o.files.env, FILES: to ? 'r2' : 'object', BUCKET: to }; });
    await bind(); await put(l, here, 0, 2); expect(await drop(l, here), 'what lies in the vault itself can go').toEqual({}); expect(await drop(l, never)).toEqual({});
    expect(await drop(l, away)).toEqual({ status: 500 }); let said: unknown; expect(await rowsWritten(door(), async () => { said = await call('erase', { sure: true }, l.phone.token); }), 'the door has forgotten nothing either').toBe(0); expect(said).toEqual({ status: 500 }); expect(await held()).toHaveLength(1);
    await bind(B()); expect(await get(l, away, 0)).toEqual({ parts: 1, box: b }); expect(await call('erase', { sure: true }, l.phone.token)).toEqual({}); expect(await held()).toEqual([]);
    const m = await newLife(); await inside(m.phone.token, (v) => { const o = v as unknown as { files: { env: object } }; o.files.env = { ...o.files.env, FILES: 'object', BUCKET: undefined }; }); await put(m, rand(16), 0, 1); expect(await call('erase', { sure: true }, m.phone.token), 'whoever has nothing in a bucket needs none').toEqual({});
  });
  test('a vault put back to an earlier day: what it lists and the bucket lacks is missing, and what it no longer lists goes with "Forget everything"', async () => {
    const l = await newLife(), [old, since] = [rand(16), rand(16)]; await put(l, old, 0, 1); const was = await inside(l.phone.token, (_, s) => s.storage.sql.exec('SELECT * FROM file').toArray()); await put(l, since, 0, 1); await drop(l, old);
    await inside(l.phone.token, (_, s) => { s.storage.sql.exec('DELETE FROM file'); for (const r of was) s.storage.sql.exec('INSERT INTO file VALUES(?, ?, ?, ?, ?)', ...Object.values(r)); });
    expect(await get(l, old, 0)).toEqual({ no: 'unknown' }); expect(await get(l, since, 0)).toEqual({ no: 'unknown' }); expect(await held()).toHaveLength(1); const b = part(l); expect(await put(l, since, 0, 1, b)).toEqual({}); expect(await get(l, since, 0)).toEqual({ parts: 1, box: b });
    await inside(l.phone.token, (_, s) => { s.storage.sql.exec('DELETE FROM file'); }); expect(await call('erase', { sure: true }, l.phone.token)).toEqual({}); expect(await held()).toEqual([]);
  });
  test('rows written, as docs/server.md says', async () => {
    const l = await newLife(), file = rand(16), rows = (f: () => Promise<unknown>) => rowsWritten(stubOf(l.phone.token) as never, f); await put(l, rand(16), 0, 1);
    expect([await rows(() => put(l, rand(16), 0, 1)), await rows(() => put(l, file, 0, 3)), await rows(() => put(l, file, 1, 3)), await rows(() => put(l, file, 2, 3)), await rows(() => drop(l, file))]).toEqual([4, 3, 2, 3, 4]);
  });
  // It has to put more than a thousand files into the bucket, because one answer holds a thousand. Filling it is most of the time: 0.7 to 2.5 seconds on GitHub's machines, and 5.6 on a slow one.
  test('more than one answer of the bucket holds: "Forget everything" takes all of it, and only what is this person\'s', { timeout: 30_000 }, async () => {
    const l = await newLife(), m = await newLife(), theirs = rand(16); await put(m, theirs, 0, 1); await put(l, rand(16), 0, 1); const mine = (await held()).find((k) => k.startsWith(stubOf(l.phone.token).id.toString()))!.split('/')[0]; for (let i = 0; i < 1005; i += 50) await Promise.all(Array.from({ length: Math.min(50, 1005 - i) }, (_, k) => B().put(`${mine}/x/${i + k}`, 'x')));
    expect(await call('erase', { sure: true }, l.phone.token)).toEqual({}); expect(await held()).toHaveLength(1); expect((await get(m, theirs, 0)).parts).toBe(1);
  });
});
