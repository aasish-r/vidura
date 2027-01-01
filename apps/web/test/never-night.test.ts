import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { neverNight } from '../e2e/clock.ts';

/** A window of a browser: what it would be handed for a script of ours, run with its clock at `now`. */
async function opened(now: string) {
  const ms = Date.parse(now); let answer: ((r: unknown) => Promise<void>) | undefined, body = '';
  const plays = await neverNight({ route: async (_: RegExp, f: typeof answer) => { answer = f; } } as never, ms);
  await answer?.({ fetch: async () => ({ text: async () => 'out = new Date().toISOString();' }), fulfill: async (x: { body: string }) => { body = x.body; } });
  const own = class extends Date { static override now() { return ms; } }, page = vm.createContext({ Date: own, BroadcastChannel: class {}, out: '' }); vm.runInContext(body, page); return { plays, sees: page.out as string };
}
test('between midnight and four in India the pages of a test have eleven o’clock of the same date, and otherwise the clock as it is', async () => {
  for (const [now, sees] of [['2026-12-31T18:30:00Z', '2027-01-01T05:30:00.000Z'], ['2026-12-31T22:29:59Z', '2027-01-01T05:30:00.000Z']]) assert.deepEqual(await opened(now), { plays: true, sees }, now);
  for (const now of ['2026-12-31T18:29:00Z', '2026-12-31T22:30:00Z', '2027-01-01T06:00:00Z']) assert.deepEqual(await opened(now), { plays: false, sees: '' }, now);
});
