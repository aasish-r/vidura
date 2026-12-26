// "Forget everything" is asked once more, in a place of its own. Who means it says so twice.
import assert from 'node:assert/strict';
import type { Done } from '../src/api.ts';
import type { Host } from '../src/host.ts';
export const forgetAll = async (e: Pick<Host, 'run'>): Promise<Done> => {
  const first = await e.run({ do: 'forgetEverything', sure: true }); assert.equal(first.ok, false); assert.match(first.again ?? '', /Nobody|nobody/); return e.run({ do: 'forgetEverything', sure: true, again: true });
};
