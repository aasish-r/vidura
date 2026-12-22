// What a call leaves behind: one more in the sum of its hour, and nothing else.
import { evictDurableObject, runInDurableObject } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { nanos } from '@vidura/assistant/relay';
import { jobs } from '@vidura/assistant/jobs';
import type { Sum } from '../src/till.ts';
import { E, KEY, ask as asks, send, ticket, till } from './ask.ts';
import * as entry from '../src/index.ts';

const HOUR = 3_600_000, DAY = 24 * HOUR;
let now = Date.UTC(2037, 0, 1, 12);
const at = (t: number) => { now = t; vi.setSystemTime(t); };
// Each test begins two years after the last one, so nothing of an earlier one is left.
beforeEach(() => { now += 800 * DAY; vi.useFakeTimers({ toFake: ['Date'], now }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const usage = { input_tokens: 400, output_tokens: 20, cache_creation_input_tokens: 1000, cache_read_input_tokens: 3000 };
const message = (o: object = {}) => ({ id: 'msg', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', stop_sequence: null, content: [{ type: 'text', text: '{"words":["plumber"]}' }], usage, ...o });
/** Stands in for the model's side. `took`: how long it takes, by the clock of the test. */
const model = (o: { took?: number; status?: number; message?: object } = {}) => { vi.stubGlobal('fetch', async () => { vi.setSystemTime(Date.now() + (o.took ?? 0)); return o.status ? Response.json({ type: 'error', error: { type: 'x', message: 'x' } }, { status: o.status }) : Response.json(message(o.message)); }); };
/** A question, and then a look into the till: the sum is written after the answer has gone. */
const ask: typeof asks = async (o) => { const r = await asks(o); await runInDurableObject(till() as never, () => {}); return r; };
interface Cost { since: number | null; sums: Sum[]; away: { day: number; spent: number; resting: number }[] }
const cost = async (): Promise<Cost> => (await (await send('sums', {}, KEY)).json() as { cost: Cost }).cost;
const all = (x: Sum[], k: 'calls' | 'nanos' | 'input' | 'output') => x.reduce((n, s) => n + s[k], 0);

describe('the sum of an hour', () => {
  test('holds calls, tokens, dollars and time by job, version, model and end, and no word, ticket or address', async () => {
    const t = await ticket(), question = 'where did 5ec2e7 go';
    model({ took: 700 }); await ask({ ticket: t, input: { question } }); at(now); model({ took: 5000 }); await ask({ input: { question } });
    at(now); model({ message: { stop_reason: 'refusal', content: [] } }); await ask(); model({ status: 529 }); await ask(); model({ status: 401 }); await ask();
    const { sums } = await cost(), ok = sums.find((s) => s.how === 'ok')!;
    expect(sums.map((s) => [s.how, s.calls]).sort()).toEqual([['broken', 1], ['busy', 1], ['ok', 2], ['refused', 1]]);
    expect(ok).toEqual({ at: Math.floor(now / HOUR), span: 1, job: 'widen_search', version: 1, model: jobs.widen_search.model, how: 'ok', calls: 2, nanos: 2 * nanos('widen_search', usage), input: 800, written: 2000, cached: 6000, output: 40, slowest: 5000, ms: [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0] });
    expect(sums.find((s) => s.how === 'busy')!.nanos).toBe(0);
    expect(nanos('widen_search', usage)).toBe(205_000);
    const everything = await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => JSON.stringify(['sum', 'away'].map((x) => s.storage.sql.exec(`SELECT * FROM ${x}`).toArray()))) as string;
    for (const secret of ['5ec2e7', 'where did', t, 'plumber']) expect(everything).not.toContain(secret);
  });
  test('a call that took too long is counted at its worst price', async () => {
    vi.stubGlobal('fetch', (_: unknown, init: RequestInit) => new Promise((_ok, fail) => { init.signal!.addEventListener('abort', () => fail(new DOMException('aborted', 'AbortError'))); }));
    expect(await ask()).toEqual({ no: 'late' });
    expect((await cost()).sums.map((s) => [s.how, s.nanos])).toEqual([['late', jobs.widen_search.units * 100_000]]);
  }, 10_000);
  test('stays through a sleep, and past midnight, when the tickets go', async () => {
    model(); await ask(); await evictDurableObject(till() as never); at(now + DAY); await ask();
    expect(all((await cost()).sums, 'calls')).toBe(2);
    expect(await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => s.storage.sql.exec('SELECT count(*) AS c FROM spent').one().c)).toBe(1);
  });
});

describe('time', () => {
  test('after eight days the hours of a day are one, and nothing is lost in between', async () => {
    model(); const first = now;
    for (const h of [0, 3, 3, 9]) { at(first + h * HOUR); await ask(); }
    at(first + 8 * DAY); const before = (await cost()).sums; expect(before.map((s) => [s.span, s.calls])).toEqual([[1, 1], [1, 2], [1, 1]]);
    at(first + 9 * DAY); await ask(); const { sums } = await cost(), days = sums.filter((s) => s.span === 24);
    expect(days).toHaveLength(1); expect(days[0].at).toBe(Math.floor(first / DAY) * 24); expect(days[0].ms).toEqual([4, ...Array(10).fill(0)]);
    for (const k of ['calls', 'nanos', 'input', 'output'] as const) expect(all(days, k)).toBe(all(before, k));
    // Folding once more changes nothing.
    expect((await cost()).sums).toEqual(sums);
  });
  test('after four hundred days a day is gone', async () => {
    model(); await ask(); at(now + 399 * DAY); expect((await cost()).sums).toHaveLength(1); at(now + 2 * DAY); expect((await cost()).sums).toEqual([]);
  });
  test('an hour without a call is not in the list, so nobody can take it for a zero', async () => {
    model(); await ask(); at(now + 5 * HOUR); await ask(); const { sums, since } = await cost();
    expect(sums.map((s) => s.at)).toEqual([Math.floor(now / HOUR) - 5, Math.floor(now / HOUR)]); expect(sums.every((s) => s.calls > 0)).toBe(true); expect(since).not.toBeNull();
  });
});

test('one ticket, or none that is ours, cannot fill the database', async () => {
  const t = await ticket(), rows = () => runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => ['spent', 'sum', 'away'].map((x) => s.storage.sql.exec(`SELECT count(*) AS c FROM ${x}`).one().c)) as Promise<number[]>;
  model(); await ask({ ticket: t }); const before = await rows();
  for (let i = 0; i < 20; i++) { await ask({ ticket: t }); await ask({ ticket: 'made up' }); await ask({ job: 'nothing' }); }
  expect(await rows()).toEqual(before);
  await ask(); expect((await cost()).away.at(-1)).toMatchObject({ spent: 20, resting: 0 });       // they are told with the next call
});

test('the sums open with their own key and nothing else, and without one there is no such address', async () => {
  for (const headers of [{}, { 'x-count': '' }, { 'x-count': 'a wrong key' }, { 'x-owner': KEY['x-count'] }]) expect((await send('sums', {}, headers as Record<string, string>)).status).toBe(404);
  expect((await send('sums', {}, KEY)).status).toBe(200);
});

test('a call that only keeps the instructions warm is in the sums too, apart from everybody\'s questions', async () => {
  model(); await ask({ job: 'understand', version: jobs.understand.version, input: { said: 'x' } }); at(now + 50 * 60_000); await entry.default.scheduled!({} as never, E as never); const { sums } = await cost(); const kept = sums.filter((s) => s.how === 'kept');
  expect(kept.length).toBeGreaterThan(0); expect(kept.every((s) => s.nanos > 0)).toBe(true); expect(sums.filter((s) => s.how !== 'kept').map((s) => [s.job, s.how, s.calls])).toEqual([['understand', 'ok', 1]]);
});
