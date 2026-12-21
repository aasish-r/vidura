import { runInDurableObject } from 'cloudflare:test';
import { expect, test, vi } from 'vitest';
import { ask, till } from './ask.ts';

test('without a model key the relay rests: it calls nobody and uses up no ticket', async () => {
  const f = vi.fn(); vi.stubGlobal('fetch', f);
  expect(await ask()).toEqual({ no: 'resting' });
  expect(await ask({ job: 'nothing' })).toEqual({ no: 'job' });
  expect(f).not.toHaveBeenCalled();
  expect(await runInDurableObject(till() as never, (_: unknown, s: DurableObjectState) => s.storage.sql.exec('SELECT count(*) AS c FROM spent').one().c)).toBe(0);
});
