// One person's share of the day (docs/decisions/244), from the relay's side: it asks with a locked way back and a price, and what it hears is yes or no.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { jobs } from '@vidura/assistant/jobs';
import { today } from '@vidura/server';
import { E, ask, ticket, till } from './ask.ts';
import { runInDurableObject } from 'cloudflare:test';

interface Door { say(s: 'yes' | 'no' | 'away'): Promise<void>; heard(): Promise<unknown[]> }
const vault = E.PEOPLE as unknown as Door, ANSWER = { id: 'm', type: 'message', role: 'assistant', stop_reason: 'end_turn', usage: { input_tokens: 300, output_tokens: 20 }, content: [{ type: 'text', text: '{"words":["tap"]}' }] };
let calls = 0;
/** What the question of ask.ts can cost at most. This one costs 16 of it: 300 tokens in and 20 out. */
const WORST = jobs.careful.units;
beforeEach(async () => { calls = 0; vi.spyOn(globalThis, 'fetch').mockImplementation(async () => { calls++; return Response.json(ANSWER); }); vi.spyOn(console, 'log').mockImplementation(() => {}); await vault.say('yes'); });
afterEach(async () => { vi.restoreAllMocks(); await vault.say('yes'); });
const spent = () => runInDurableObject(till() as never, ((_: unknown, s: DurableObjectState) => s.storage.sql.exec('SELECT id FROM spent').toArray().length) as never) as Promise<number>;

test('the worst price is held back before the call, and what it did not cost goes back', async () => {
  expect(await ask()).toHaveProperty('out'); await vi.waitFor(async () => { expect(await vault.heard()).toEqual([['may', 60, WORST], ['back', 60, today(Date.now()), WORST - 16]]); });
});
test('whose share is used up is told to rest: no model is asked, and nothing is taken from everybody', async () => { const was = await spent(); await vault.say('no'); expect(await ask()).toEqual({ no: 'resting' }); expect(calls).toBe(0); expect(await spent()).toBe(was); });
test('when the vault does not answer nobody is asked', async () => { await vault.say('away'); expect(await ask()).toEqual({ no: 'busy' }); expect(calls).toBe(0); });
test('one ticket used twice costs its person nothing the second time, and a made-up one asks nothing at all', async () => {
  const t = await ticket(); await ask({ ticket: t }); await vault.say('yes'); expect(await ask({ ticket: t })).toEqual({ no: 'spent' }); await vi.waitFor(async () => { expect(await vault.heard()).toEqual([['may', 60, WORST], ['back', 60, today(Date.now()), WORST]]); }); expect(calls).toBe(1);
  await vault.say('yes'); expect(await ask({ ticket: `${t.slice(0, -4)}AAAA` })).toEqual({ no: 'ticket' }); expect(await vault.heard()).toEqual([]);
});
test('without a common limit nobody is stopped by what others took, and a slip in that setting stops everybody', async () => {
  const was = E.DAY_DOLLARS; try {
    const taken = await runInDurableObject(till() as never, ((_: unknown, x: DurableObjectState) => x.storage.sql.exec<{ t: number | null }>('SELECT sum(units) AS t FROM spent').one().t ?? 0) as never) as number; E.DAY_DOLLARS = ((taken + WORST) / 10_000).toFixed(4); expect(await ask()).toHaveProperty('out'); expect(await ask()).toEqual({ no: 'resting' }); await vi.waitFor(async () => { expect(await vault.heard()).toContainEqual(['back', 60, today(Date.now()), WORST]); });
    E.DAY_DOLLARS = 'none'; for (let i = 0; i < 5; i++) expect(await ask()).toHaveProperty('out'); E.DAY_DOLLARS = 'nune'; expect(await ask()).toEqual({ no: 'resting' });
  } finally { E.DAY_DOLLARS = was; }
});
