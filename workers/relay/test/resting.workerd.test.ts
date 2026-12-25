import { runInDurableObject } from 'cloudflare:test';
import { expect, test, vi } from 'vitest';
import relay from '../src/index.ts';
import { ask, E, till } from './ask.ts';

test('without a model key the clock is off: it asks nobody, writes nothing down and does not end in an error, also when there was a key before', async () => {
  const f = vi.fn(); vi.stubGlobal('fetch', f); await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => { s.storage.kv.put('asked:understand', Date.now() - 50 * 60_000); s.storage.kv.put('cold:understand', 9); });
  for (const key of [undefined, '']) await relay.scheduled({} as never, { ...E, MODEL_KEY: key } as never); expect(f).not.toHaveBeenCalled();
  expect(await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => [s.storage.sql.exec('SELECT count(*) AS c FROM spent').one().c, s.storage.kv.get('kept:understand')])).toEqual([0, undefined]);
});
test('without a model key the relay rests: it calls nobody and uses up no ticket', async () => {
  const f = vi.fn(); vi.stubGlobal('fetch', f);
  expect(await ask()).toEqual({ no: 'resting' });
  expect(await ask({ job: 'nothing' })).toEqual({ no: 'early' });
  expect(f).not.toHaveBeenCalled();
  expect(await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => s.storage.sql.exec('SELECT count(*) AS c FROM spent').one().c)).toBe(0);
});
