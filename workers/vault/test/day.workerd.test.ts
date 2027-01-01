// The questions of suite.ts once more, asked of the real Worker with links that wait for a day switched on (the project in vitest.config.ts turns it on), and what the alarm leaves behind.
import { env, runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test';
import { rand } from '@vidura/crypto';
import { DAY_LINK } from '@vidura/sync/day-link';
import { expect, test, vi } from 'vitest';
import type { Env } from '../src/env.ts';
import './suite.workerd.test.ts';

test('a link that waited for a day leaves no row behind, and until then one that is ended leaves none either', async () => {
  expect(DAY_LINK).toBe(true); const door = (env as unknown as Env).DOOR.get((env as unknown as Env).DOOR.idFromName('a door of its own')), rows = () => runInDurableObject(door, (d) => d.sql.exec('SELECT name FROM box').toArray().length), [a, b] = [rand(16), rand(16)];
  await door.open(a, true); await door.open(b, true); for (const n of [a, b]) expect(await door.put(n, 'old1', rand(100))).toBe('ok'); expect(await rows()).toBe(4); await door.close(a); expect(await rows()).toBe(2); await runDurableObjectAlarm(door); expect(await rows()).toBe(2);
  vi.setSystemTime(Date.now() + 86_400_001); await runDurableObjectAlarm(door); expect(await rows()).toBe(0);
});
