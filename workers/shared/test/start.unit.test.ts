// Each Worker is started once from its own first file and its own settings, as it is when it goes online. The other tests load the files in a way of their own, and
// would not notice a first file that Cloudflare's runtime refuses. Nothing goes out: there is no address to call, and no real key.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { build } from 'esbuild';
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare';
import { decode, encode } from '../../../packages/sync/src/cbor.ts';

const workers = path.resolve(import.meta.dirname, '../..');
interface Settings { main: string; compatibility_date: string; vars: Record<string, string>; durable_objects: { bindings: { name: string; class_name: string }[] }; ratelimits?: { name: string; namespace_id: string; simple: { limit: number; period: 10 | 60 } }[]; secrets: { required: string[] } }
const KEYS: Record<string, string> = { ID_KEY: 'AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA', TICKET_KEY: 'a ticket key that only the tests use', OWNER_KEY: 'an owner key that only the tests use', VAPID: '{}' };

/** `also`: more lines in the first file, for the test of this test. */
async function start(name: string, also = ''): Promise<Miniflare> {
  const at = path.join(workers, name), s = JSON.parse(readFileSync(path.join(at, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '')) as Settings;
  const { outputFiles } = await build({ stdin: { resolveDir: at, loader: 'ts', contents: `${readFileSync(path.join(at, s.main), 'utf8').replaceAll("'./", `'./${path.dirname(s.main)}/`)}\n${also}` }, bundle: true, format: 'esm', write: false, target: 'es2024', conditions: ['workerd', 'worker', 'browser'], external: ['cloudflare:*', 'node:*'], logLevel: 'error' });
  const mf = new Miniflare(convertV4MiniflareOptions({ workers: [{ name, modules: true, script: outputFiles[0].text, compatibilityDate: s.compatibility_date,
    durableObjects: Object.fromEntries(s.durable_objects.bindings.map((b) => [b.name, { className: b.class_name, useSQLite: true }])), bindings: { ...s.vars, ...Object.fromEntries(s.secrets.required.map((k) => { assert.ok(KEYS[k], `a new secret, ${k}: give it a made-up value here`); return [k, KEYS[k]]; })) },
    ratelimits: Object.fromEntries((s.ratelimits ?? []).map((r) => [r.name, { namespace_id: r.namespace_id, simple: r.simple }])), outboundService: () => new Response(null, { status: 503 }) }] }));
  try { await mf.ready; return mf; } catch (e) { await mf.dispose().catch(() => {}); throw e; }
}

test('the vault starts, and answers', { timeout: 60_000 }, async () => {
  const mf = await start('vault');
  try { const r = await mf.dispatchFetch('http://vault/v1/find', { method: 'POST', body: encode({ name: new Uint8Array(16) }) }); assert.equal(r.status, 200); assert.deepEqual(decode(new Uint8Array(await r.arrayBuffer())), { no: 'unknown' }); } finally { await mf.dispose(); }
});
test('the relay starts, and answers', { timeout: 60_000 }, async () => {
  const mf = await start('relay'); try {
    const status = async (method: string, headers = {}) => (await mf.dispatchFetch('http://relay/v1/ask', { method, headers })).status;
    assert.deepEqual([await status('GET'), await status('POST', { 'cf-connecting-ip': '192.0.2.1' })], [404, 400], 'it answers itself, and turns away what says where somebody is');
  } finally { await mf.dispose(); }
});
test('the way in that the relay asks for is one that the vault has', async () => {
  const s = JSON.parse(readFileSync(path.join(workers, 'relay/wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '')) as { services: { binding: string; service: string; entrypoint?: string }[] }, first = readFileSync(path.join(workers, 'vault/src/index.ts'), 'utf8');
  // Without `entrypoint` it would be the whole vault that answers.
  assert.deepEqual(s.services, [{ binding: 'PEOPLE', service: 'vidura-vault', entrypoint: 'People' }]); assert.match(first, /^export \{ People \} from/m);
});
test('a first file that the runtime refuses is noticed', { timeout: 60_000 }, async () => {
  for (const name of ['vault', 'relay']) await assert.rejects(async () => { const mf = await start(name, "export const WORDS = 'not a handler and not a class';"); await mf.dispose(); }, name);
});
