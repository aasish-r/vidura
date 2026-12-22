import { runInDurableObject } from 'cloudflare:test';
import { expect, test, vi } from 'vitest';
import relay from '../src/index.ts';
import { ask, E, till } from './ask.ts';

test('without a model key the relay rests: it calls nobody and uses up no ticket', async () => {
  const f = vi.fn(); vi.stubGlobal('fetch', f);
  expect(await ask()).toEqual({ no: 'resting' });
  expect(await ask({ job: 'nothing' })).toEqual({ no: 'job' });
  expect(f).not.toHaveBeenCalled();
  expect(await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => s.storage.sql.exec('SELECT count(*) AS c FROM spent').one().c)).toBe(0);
});

test('without a model key the clock does nothing, also when instructions want keeping', async () => {
  const f = vi.fn(); vi.stubGlobal('fetch', f);
  await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => { s.storage.kv.put('asked:understand', Date.now() - 50 * 60_000); });
  expect(await till().cooling(['understand'])).toEqual(['understand']);
  await relay.scheduled({} as never, E as never);
  expect(f).not.toHaveBeenCalled();
  expect(await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => s.storage.sql.exec('SELECT count(*) AS c FROM spent').one().c)).toBe(0);
});
