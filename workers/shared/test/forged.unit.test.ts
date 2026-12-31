import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forged } from '../../forged.ts';
import { makeTicket, readTicket } from '../src/sign.ts';
import { KEYS } from './service.ts';

// The live check shows the relay a forged ticket. It once wrote "AA" over the last two letters, and one good ticket in 256 ends so already: it stayed good, and the check was red for nothing.
test('a forged ticket is never the good one, whatever that ends with', async () => {
  const seen = new Set<string>(), odd: string[] = [];
  for (let i = 0; i < 20_000 && seen.size < 256; i++) {
    const good = await makeTicket(KEYS.TICKET_KEY, 20_000, 'read', new Uint8Array(60).fill(i)), end = good.slice(-2); if (seen.has(end)) continue; seen.add(end);
    const bad = forged(good), bytes = Buffer.from(bad, 'base64url'); assert.ok(await readTicket(KEYS.TICKET_KEY, good));
    if (await readTicket(KEYS.TICKET_KEY, bad) || bytes.length !== 85 || bytes.toString('base64url') !== bad) odd.push(end);
  }
  assert.equal(seen.size, 256, 'every ending there is came by'); assert.deepEqual(odd, []);
});
