import { evictDurableObject, runInDurableObject } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type JobName, jobs } from '@vidura/assistant/jobs';
import { by } from '@vidura/assistant/relay';
import { today } from '@vidura/server';
import type { Till } from '../src/till.ts';
import * as entry from '../src/index.ts';
import { COLD } from '../src/till.ts';
import { ask, E, main, post, ticket, till } from './ask.ts';

const NOON = Date.UTC(2036, 11, 17, 12);
let day = 0;
// Each test has a day of its own, so each starts with an empty till.
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: NOON + 86_400_000 * day++ }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const usage = { input_tokens: 400, output_tokens: 20, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
const message = (o: object = {}) => ({ id: 'msg_5ec2e7', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', stop_sequence: null, content: [{ type: 'text', text: '{"words":["plumber"]}' }], usage, ...o });
/** Stands in for the model's side. */
function model(answer: (n: number) => Response | Promise<Response> = () => Response.json(message())) {
  const f = vi.fn(async (_url: unknown, _init: RequestInit) => answer(f.mock.calls.length));
  vi.stubGlobal('fetch', f);
  return f;
}
const failing = (status: number, type: string, headers: Record<string, string> = {}, details?: object) => () => Response.json({ type: 'error', error: { type, message: 'words 5ec2e7', ...(details ? { details } : {}) } }, { status, headers });
const spent = () => runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => {
  const r = s.storage.sql.exec<{ c: number; t: number | null }>('SELECT count(*) AS c, sum(units) AS t FROM spent').one();
  return [r.c, r.t ?? 0];
}) as Promise<number[]>;
const spend = (units: number) => runInDurableObject(till() as never, ((o: Till) => o.take(Math.floor(Math.random() * 2 ** 40), units, Infinity)) as never);

const relay = entry.default;
// A plain value among them, and the relay does not start at all once it is put online. These tests load it in another way and would not notice.
test('the first file exports handlers and classes only', () => { for (const [k, v] of Object.entries(entry)) expect([k, k === 'default' ? 'function' : typeof v]).toEqual([k, 'function']); });

describe('a question', () => {
  test('goes to the model with our prompt, the masked words and nothing about the person', async () => {
    const f = model();
    expect(await ask()).toEqual({ out: { words: ['plumber'] }, by: by('widen_search') });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0], sent = JSON.parse(init.body as string), h = new Headers(init.headers);
    expect(String(url)).toBe('https://api.anthropic.com/v1/messages');
    expect(h.get('authorization')).toBe('Bearer a model key that only the tests use');
    expect(sent.messages).toEqual([{ role: 'user', content: 'question: did I ever fix that tap' }]);
    expect([sent.model, sent.max_tokens]).toEqual([jobs.widen_search.model, jobs.widen_search.maxTokens]);
    expect(Object.keys(sent).sort()).toEqual(['max_tokens', 'messages', 'model', 'output_config', 'system', 'thinking']);   // no metadata, no user
    for (const k of h.keys()) expect(k).not.toMatch(/ip|forward|cookie|origin|referer/);
    // The day pays the real price, not the worst one: 400 tokens in and 20 out at Haiku's price is 0.5 of a unit.
    expect(await spent()).toEqual([1, 1]);
  });
  test('works with a ticket of the right kind for every job there is', async () => {
    model();
    for (const name of Object.keys(jobs) as JobName[]) expect([name, 'out' in await ask({ job: name, version: jobs[name].version, input: {}, ticket: await ticket(jobs[name].kind) })]).toEqual([name, true]);
  });
});

describe('the mark of what answered', () => {
  test('stands beside every answer, also one that is refused or cut short, and names the model that was asked, its effort and the instructions', async () => {
    const f = model();
    for (const name of Object.keys(jobs) as JobName[]) {
      const said = await ask({ job: name, version: jobs[name].version, input: {}, ticket: await ticket(jobs[name].kind) }) as { by?: string }, asked = JSON.parse(f.mock.calls.at(-1)![1].body as string);
      expect(said.by).toBe(by(name)); expect(said.by!.split(' ').slice(0, 2)).toEqual([asked.model, jobs[name].effort]);
    }
    for (const [stop_reason, no] of [['refusal', 'refused'], ['max_tokens', 'garbled']]) { model(() => Response.json(message({ stop_reason }))); expect(await ask()).toEqual({ no, by: by('widen_search') }); }
  });
});

describe('a ticket', () => {
  test('is good once', async () => {
    const f = model(), t = await ticket();
    expect('out' in await ask({ ticket: t })).toBe(true);
    expect(await ask({ ticket: t })).toEqual({ no: 'spent' });
    expect(f).toHaveBeenCalledTimes(1);
  });
  test('is good once even for two calls at the same moment, and after the till was put to sleep', async () => {
    const f = model(), t = await ticket(), both = await Promise.all([ask({ ticket: t }), ask({ ticket: t })]);
    expect(both.map((r) => r.no ?? 'out').sort()).toEqual(['out', 'spent']);
    await evictDurableObject(till() as never);
    expect(await ask({ ticket: t })).toEqual({ no: 'spent' });
    expect(f).toHaveBeenCalledTimes(1);
  });
  test('is good for its own day, its own kind and our own signature', async () => {
    const f = model(), now = today(Date.now()), good = await ticket(), before = await spent();
    for (const d of [now - 1, now + 1]) expect(await ask({ ticket: await ticket('read', d) })).toEqual({ no: 'stale' });
    expect(await ask({ ticket: await ticket('words') })).toEqual({ no: 'ticket' });
    for (const t of ['', 'x', `${good.slice(0, -1)}${good.at(-1) === 'A' ? 'B' : 'A'}`, `${good}A`, await ticket('read', now, 'some other key, thirty-two letters long')]) expect(await ask({ ticket: t })).toEqual({ no: 'ticket' });
    expect(f).not.toHaveBeenCalled();
    expect(await spent()).toEqual(before);                 // a stranger with made-up tickets costs no stored row
  });
});

describe('refused before anyone is asked', () => {
  test('a job, a version or a field we do not know, or too long', async () => {
    const f = model();
    for (const job of ['nothing', 'constructor', '__proto__']) expect(await ask({ job })).toEqual({ no: 'early' });
    expect(await ask({ version: 2 })).toEqual({ no: 'early' });
    for (const version of [0, '1', null]) expect(await ask({ version })).toEqual({ no: 'version' });
    for (const input of [null, 'x', [], { question: 1 }, { question: 'x'.repeat(401) }, { question: 'a\nsaid: b' }, { question: 'x', model: 'claude-opus-5-5' }, { prf: 'AAAA' }]) expect(await ask({ input })).toEqual({ no: 'input' });
    expect(f).not.toHaveBeenCalled();
  });
  test('a body that is not exactly job, version, input and ticket', async () => {
    const f = model(), whole = { job: 'widen_search', version: 1, input: {}, ticket: await ticket() };
    for (const b of ['', 'x', '[]', 'null', { ...whole, prf: 'AAAA' }, { ...whole, vault: 'AAAA' }, { ...whole, ticket: 7 }, { job: 'widen_search' }, JSON.stringify(whole).padEnd(64_001)])
      expect(await (await post(b)).json()).toEqual({ no: 'input' });
    expect(f).not.toHaveBeenCalled();
  });
  test('anything that could say who is asking', async () => {
    const f = model(), whole = { job: 'widen_search', version: 1, input: {}, ticket: await ticket() };
    for (const h of ['authorization', 'cookie', 'cf-connecting-ip', 'x-forwarded-for']) expect((await post(whole, { [h]: 'x' })).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
    expect((await main.fetch(new Request('https://vidura-app.pages.dev/v1/ask'))).status).toBe(404);
    expect((await main.fetch(new Request('https://vidura-app.pages.dev/v1/other', { method: 'POST' }))).status).toBe(404);
  });
});

describe('when the model\'s side says no', () => {
  const cases: [string, () => Response, string, number][] = [
    ['it declines', () => Response.json(message({ stop_reason: 'refusal', content: [] })), 'refused', 1],
    ['it is cut short', () => Response.json(message({ stop_reason: 'max_tokens' })), 'garbled', 1],
    ['its shape is not the agreed one', () => Response.json(message({ stop_reason: 'schema_enforcement_failed' })), 'garbled', 1],
    ['it is not JSON', () => Response.json(message({ content: [{ type: 'text', text: '{"words":' }] })), 'garbled', 1],
    ['it is overloaded', failing(529, 'overloaded_error'), 'busy', 0],
    ['it breaks', failing(500, 'api_error'), 'busy', 0],
    ['it has too many from us', failing(429, 'rate_limit_error', { 'retry-after': '9' }), 'busy', 0],
    ['the month\'s money is gone', failing(429, 'rate_limit_error', {}, { error_code: 'enforced_spend_limit_reached' }), 'resting', 0],
    ['our own monthly limit is reached', failing(400, 'invalid_request_error'), 'resting', 0],
    ['our key is wrong', failing(401, 'authentication_error'), 'resting', 0],
    ['the bill is not paid', failing(402, 'billing_error'), 'resting', 0],
  ];
  test.each(cases)('%s', async (_, answer, no, units) => {
    const f = model(answer);
    expect(await ask()).toEqual({ no, ...(no === 'refused' || no === 'garbled' ? { by: by('widen_search') } : {}) });
    expect(f).toHaveBeenCalledTimes(1);                              // never a second try of our own: it costs money and time
    expect((await spent())[1]).toBe(units);                          // paid for only when something was written
  });
  test('the network breaks', async () => { model(() => { throw new TypeError('network 5ec2e7'); }); expect(await ask()).toEqual({ no: 'busy' }); expect((await spent())[1]).toBe(0); });
  test('it takes too long, and the worst price stands', async () => {
    vi.stubGlobal('fetch', (_: unknown, init: RequestInit) => new Promise((_ok, fail) => { init.signal!.addEventListener('abort', () => fail(new DOMException('aborted', 'AbortError'))); }));
    expect(await ask()).toEqual({ no: 'late' });
    expect((await spent())[1]).toBe(jobs.widen_search.units);
  }, 10_000);
});

describe('the instructions are kept warm', () => {
  const MIN = 60_000, kept = { input_tokens: 9, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 3800 };
  const tick = () => relay.scheduled({} as never, E as never);
  const later = (min: number) => vi.setSystemTime(Date.now() + min * MIN);
  const reading = async () => ask({ job: 'understand', version: jobs.understand.version, input: { said: 'words 5ec2e7' }, ticket: await ticket() }).then(settled);
  /** The real price, and the hour, are written down after the answer has gone out. */
  const settled = () => vi.waitFor(async () => { expect(await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => s.storage.sql.exec('SELECT count(*) AS c FROM spent WHERE units = ?', jobs.understand.units).one().c)).toBe(0); });
  const sent = (f: ReturnType<typeof model>) => f.mock.calls.map(([, i]) => JSON.parse(i.body as string));
  // Every test begins on a day of its own, two days after anything was asked.
  beforeEach(() => { day++; vi.setSystemTime(NOON + 86_400_000 * day++); });

  test('by a call that is a real one in everything the cache looks at, and holds nobody\'s words', async () => {
    const f = model(() => Response.json(message({ usage: kept }))); await reading(); later(50); await tick();
    const [real, keep] = sent(f); expect(f).toHaveBeenCalledTimes(2);
    for (const k of ['model', 'system', 'output_config', 'thinking']) expect(keep[k]).toEqual(real[k]);
    expect(keep.system[0].cache_control).toEqual({ type: 'ephemeral', ttl: '1h' }); expect(keep.max_tokens).toBe(1); expect(keep.messages).toEqual([{ role: 'user', content: '.' }]);
  });
  test('only the ones that were asked, only when nobody asks by themselves, and again before the hour is over', async () => {
    const f = model(() => Response.json(message({ usage: kept }))); await tick(); expect(f).not.toHaveBeenCalled();
    await reading(); later(30); await tick(); expect(f).toHaveBeenCalledTimes(1); await reading(); later(40); await tick(); expect(f).toHaveBeenCalledTimes(2);
    // Whatever minute the clock falls on, two calls are never an hour apart.
    let last = Date.now() - 40 * MIN; for (let i = 0; i < 30; i++) { later(10); const n = f.mock.calls.length; await tick(); if (f.mock.calls.length > n) { expect(Date.now() - last).toBeLessThan(60 * MIN); last = Date.now(); } }
    expect(f.mock.calls.length).toBe(8);
  });
  test('not for ever: when nobody has asked for thirty hours it stops, and a question starts it again', async () => {
    const f = model(() => Response.json(message({ usage: kept }))); await reading(); for (let i = 0; i < 300; i++) { later(10); await tick(); }
    const n = f.mock.calls.length; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(40); later(24 * 60); await tick(); expect(f).toHaveBeenCalledTimes(n);
    await reading(); later(50); await tick(); expect(f).toHaveBeenCalledTimes(n + 2); day += 4;
  });
  test('out of the same purse, and not when it is empty', async () => {
    const f = model(() => Response.json(message({ usage: kept }))); await reading(); later(50); const was = (await spent())[1]; await tick(); expect((await spent())[1]).toBe(was + 5);
    later(50); await spend(20_000 - (await spent())[1]); await tick(); expect(f).toHaveBeenCalledTimes(2);
  });
  test('gone cold once is nothing; three times running ends in an error that Usage counts, for as long as it lasts and not after it', async () => {
    const cold = { ...kept, cache_creation_input_tokens: 3800, cache_read_input_tokens: 0 }; let now = kept; const f = model(() => Response.json(message({ usage: now }))); await reading();
    const run = async (usage: typeof kept) => { now = usage; later(50); return tick().then(() => 'fine', (e: Error) => e.message); };
    expect([await run(cold), await run(cold), await run(kept), await run(cold), await run(cold), await run(cold), await run(cold), await run(kept), await run(cold)]).toEqual(['fine', 'fine', 'fine', 'fine', 'fine', COLD, COLD, 'fine', 'fine']); expect(f).toHaveBeenCalledTimes(10); expect(COLD).not.toContain('5ec2e7');
  });
  test('the model\'s side answers nobody: each try takes its worst price once in 45 minutes, and leaves the day to the people', async () => {
    model(() => Response.json(message({ usage: kept }))); await reading(); const was = (await spent())[1], f = vi.fn((_: string, i: RequestInit) => new Promise<Response>((_ok, no) => { const stop = () => no(new DOMException('over', 'AbortError')); if (i.signal?.aborted) stop(); else i.signal?.addEventListener('abort', stop); })); vi.stubGlobal('fetch', f);
    const slow = jobs.understand.timeoutMs; Object.assign(jobs.understand, { timeoutMs: 30 }); try { for (let i = 0; i < 27; i++) { later(10); await tick(); } } finally { Object.assign(jobs.understand, { timeoutMs: slow }); }
    expect(f.mock.calls.length).toBeGreaterThan(3); expect(f.mock.calls.length).toBeLessThanOrEqual(6); expect((await spent())[1] - was).toBeLessThan(20_000 / 4);
  });
  test('a failure costs nothing, says so in the log without a word of ours, and is tried again', async () => {
    model(() => Response.json(message({ usage: kept }))); await reading(); later(50); const was = (await spent())[1], lines: string[] = []; vi.spyOn(console, 'log').mockImplementation((s: string) => { lines.push(s); }); vi.spyOn(console, 'error').mockImplementation((s: string) => { lines.push(s); });
    model(failing(529, 'overloaded_error')); await tick(); expect((await spent())[1]).toBe(was); expect(lines.length).toBe(1); expect(Object.keys(JSON.parse(lines[0]))).toEqual(['event', 'route', 'code', 'ms', 'version']); expect(lines[0]).not.toContain('5ec2e7');
    const f = model(() => Response.json(message({ usage: kept }))); later(10); await tick(); expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('the day\'s money', () => {
  test('stops every call when it is gone, keeps the ticket, and starts again at midnight', async () => {
    const f = model(), t = await ticket();
    await spend(20_000 - jobs.widen_search.units + 1);
    expect(await ask({ ticket: t })).toEqual({ no: 'resting' });
    expect(await ask()).toEqual({ no: 'resting' });
    expect(f).not.toHaveBeenCalled();
    expect((await spent())[0]).toBe(1);
    vi.setSystemTime(Date.now() + 86_400_000);
    expect(await ask({ ticket: t })).toEqual({ no: 'stale' });
    expect('out' in await ask()).toBe(true);
    expect((await spent())[0]).toBe(1);                              // yesterday's tickets are forgotten
    day++;
  });
  test('cannot be overspent by many calls at once', async () => {
    const worst = jobs.widen_search.units; model();
    await spend(20_000 - 3 * worst);
    const all = await Promise.all(Array.from({ length: 10 }, () => ask()));
    // Each call gives back what it did not use, so a few more may follow, but never more than the day has.
    expect(all.filter((r) => r.no === 'resting').length).toBeGreaterThan(0);
    expect((await spent())[1]).toBeLessThanOrEqual(20_000);
  });
  test('is said in the log when half is gone', async () => {
    const lines: string[] = []; vi.spyOn(console, 'log').mockImplementation((s: string) => { lines.push(s); });
    await spend(9_000); expect(lines).toEqual([]);
    await spend(100); await runInDurableObject(till() as never, ((o: Till) => o.take(1, 1_000, 20_000)) as never);
    expect(lines.map((l) => JSON.parse(l).event)).toEqual(['half']);
  });
  test('costs three rows for a call, one of them its sum', async () => {
    model(); await ask();
    let rows = 0;
    await runInDurableObject(till() as never, ((o: { sql: SqlStorage }, s: DurableObjectState) => {
      const real = s.storage.sql;
      o.sql = new Proxy(real, { get: (t, k) => (k === 'exec' ? (...a: Parameters<SqlStorage['exec']>) => { const c = t.exec(...a); rows += c.rowsWritten; return c; } : Reflect.get(t, k, t)) });
    }) as never);
    await ask(); await ask();
    await spent();
    expect(rows).toBe(6);
  });
});

test('the log: five fields, and nothing that was said by anyone', async () => {
  const lines: string[] = [];
  for (const how of ['log', 'info', 'warn', 'error', 'debug'] as const) vi.spyOn(console, how).mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(' ')); });
  const t = await ticket(), input = { question: 'where did 5ec2e7 go' };
  model(() => Response.json(message({ content: [{ type: 'text', text: '{"words":["5ec2e7"]}' }] }))); await ask({ input, ticket: t }); await ask({ input, ticket: t });
  model(failing(400, 'invalid_request_error')); await ask({ input });
  model(() => { throw new TypeError('5ec2e7'); }); await ask({ input });
  await ask({ job: 'job 5ec2e7' }); await ask({ input: { '5ec2e7': 'x' } }); await post('5ec2e7');
  expect(lines.length).toBe(8);
  for (const s of lines) {
    const o = JSON.parse(s) as Record<string, unknown>;
    expect(Object.keys(o)).toEqual(['event', 'route', 'code', 'ms', 'version']);
    expect(String(o.route)).toMatch(/^ask(\/widen_search)?$/);
    for (const secret of ['5ec2e7', 'where did', t]) expect(s).not.toContain(secret);
  }
});
