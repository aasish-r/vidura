// Made-up answers, the whole way: through our own front to the relay, which asks the real vault's Worker how many people there are.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { decode, encode } from '../../../packages/sync/src/cbor.ts';
import { app, folder, KEYS, service, tidy, tree } from './service.ts';

after(tidy);
test('one person and fifty answers to one question: nothing of that quarter is shown', { timeout: 60_000 }, async () => {
  // The month and the quarter are shown before they are over here, and only here: nobody can turn this server's clock.
  const soon = (s: string) => { const out = s.replaceAll('WHERE month < ?', 'WHERE month <= ?').replaceAll('WHERE quarter < ?', 'WHERE quarter <= ?').replaceAll(/'DELETE FROM (\w+) WHERE (\w+) <= \?'/g, "'DELETE FROM $1 WHERE $2 < ?'"); assert.notEqual(out, s); return out; };
  const root = tree('here', { 'workers/vault/src/door.ts': soon, 'workers/relay/src/tally.ts': soon }), s = await service(root, { disk: folder('disk') });
  try {
    const post = (at: string, body: object, headers: object = {}) => fetch(`${s.url}/v1/${at}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }).then((r) => r.json());
    const sums = async () => (await post('sums', {}, { 'x-count': KEYS.COUNT_KEY }) as { quarters: { all?: number; held?: true }[] }).quarters, answer = async (yes: boolean) => assert.deepEqual(await post('count', { ask: 'tasks', yes, on: 'web' }), { ok: true });
    const r = await fetch(`${s.url}/v1/invites`, { method: 'POST', headers: { 'x-owner': KEYS.OWNER_KEY }, body: encode({ count: 1, days: 1 }) as BodyInit }), { codes } = decode(new Uint8Array(await r.arrayBuffer())) as { codes: string[] };
    const d = await (await app(root)).device(s.url); await d.account.begin(codes[0]); await d.sync.round();
    await answer(true); assert.deepEqual((await sums()).map((q) => [q.all, q.held]), [[1, undefined]], 'the relay heard from the vault that there is one person');
    for (let i = 0; i < 49; i++) await answer(i < 25); assert.deepEqual((await sums()).map((q) => [q.all, q.held]), [[undefined, true]]);
  } finally { await s.stop(); }
});
