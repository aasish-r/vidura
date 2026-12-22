// How much processor time the Worker itself takes for a request, where the free plan gives 10 ms: `node workers/shared/tools/cpu.ts [commit ...]`. Not in CI: it needs a quiet machine.
// The time is that of the whole runtime's process, so the database behind the Worker is played, and what an empty request takes is taken off. A machine of
// Cloudflare's is not this one: hold a version against one that was measured there, and not a number against the limit.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { convertV4MiniflareOptions, Miniflare } from 'miniflare';
import { bundle, folder, HERE, KEYS, tidy, tree } from '../test/service.ts';

const ROUNDS = 16;
/** Nanoseconds on a processor so far, of every thread of the runtime. */
const spent = (pid: string): number => readdirSync(`/proc/${pid}/task`).reduce((n, t) => { try { return n + Number(readFileSync(`/proc/${pid}/task/${t}/schedstat`, 'utf8').split(' ')[0]); } catch { return n; } }, 0);
/** The runtimes that run here, by their number. pgrep fails when there is none. */
const runtimes = (): string[] => { try { return execFileSync('pgrep', ['-x', 'workerd'], { encoding: 'utf8' }).split('\n').filter(Boolean); } catch { return []; } };
const middle = (all: number[]) => all.sort((a, b) => a - b)[all.length >> 1], most = (all: number[]) => Math.max(...all);

async function measure(root: string): Promise<Record<string, number[]>> {
  const file = path.join(folder('cpu'), 'client.mjs');
  writeFileSync(file, await bundle(root, `import { create, holder } from '@vidura/crypto'; import { encode } from '@vidura/sync/cbor'; export const body = async () => encode({ code: 'ABCDEFGHJK', ring: [(await create(await holder())).op], sealed: [] });`, true));
  const { body } = await import(file) as { body(): Promise<Uint8Array<ArrayBuffer>> };
  const script = await bundle(root, `import real from './workers/vault/src/index.ts'; const none = { limit: async () => ({ success: true }) };
    const env = { ...${JSON.stringify(KEYS)}, APP_HOST: 'vidura-app.pages.dev', ALSO_HOSTS: '', BY_ADDRESS: none, BY_LINK: none, BY_SESSION: none, DOOR: { getByName: () => ({ redeem: async () => true }) }, VAULT: { getByName: () => ({ begin: async () => {} }) } };
    export default { fetch: (r, _, ctx) => real.fetch(r, env, ctx) };`);
  const out: Record<string, number[]> = { 'first empty': [], 'first account': [], 'later empty': [], 'later account': [] };
  for (let i = 0; i < ROUNDS; i++) for (const name of ['empty', 'account']) {
    const old = new Set(runtimes()), mf = new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'vault', modules: true, script, compatibilityDate: '2026-12-01' }] }));
    try {
      const url = await mf.ready, pid = runtimes().find((p) => !old.has(p))!;
      const ask = async (n: number): Promise<number> => {      // `n` requests, and how many milliseconds each took
        const all = []; for (let k = 0; k < n; k++) all.push(name === 'empty' ? new Uint8Array(3000) : await body());
        const from = spent(pid); for (const send of all) { const r = await fetch(new URL(name === 'empty' ? '/v1/nothing' : '/v1/begin', url), { method: 'POST', body: send }); await r.arrayBuffer(); if (r.status !== (name === 'empty' ? 404 : 200)) throw new Error(`${name}: ${r.status}`); }
        await new Promise((d) => { setTimeout(d, 20); }); return (spent(pid) - from) / 1e6 / n;
      };
      out[`first ${name}`].push(await ask(1)); await ask(10); out[`later ${name}`].push(await ask(20));
    } finally { await mf.dispose(); }
  }
  return out;
}
for (const c of [...process.argv.slice(2), '']) {
  const m = await measure(c ? tree(c) : HERE), line = (when: string) => { const base = middle([...m[`${when} empty`]]), all = m[`${when} account`].map((x) => x - base); return `${middle([...all]).toFixed(1)} ms in the middle, ${most(all).toFixed(1)} at most`; };
  process.stdout.write(`${(c || 'this version').padEnd(14)} making an account, the first request of a new Worker: ${line('first')}. A later one: ${line('later')}\n`);
}
tidy();
