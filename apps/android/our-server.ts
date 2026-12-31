// Our own server on this computer, for a check with a phone: the real vault in Cloudflare's local runtime, as the world tests of the web app start it (apps/web/e2e/world). Beside it a second device, which is the engine in Node.
// The app on the phone is not changed for it. It asks for Vidura's own address, the web view's debugging door holds each of those questions, and the answer comes from here. The first question about another origin comes along, so our door has to let the phone's page in.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createEngine, type Host } from '@vidura/engine/host';
import { rand } from '@vidura/crypto';
import { httpTransport } from '@vidura/sync';
import type { Joins } from '../../packages/engine/src/host.ts';
import { nodeSql } from '../../packages/engine/test/node-sql.ts';

/** What the debugging door says of a question that it holds. */
export interface Held { requestId: string; request: { url: string; method: string; headers: Record<string, string>; postDataEntries?: { bytes?: string }[] } }
export interface OurServer {
  /** An invite, how many parts of files lie there. See the controls in world.mjs. */
  ask<T>(what: string): Promise<T>;
  /** The answer to a question that the phone's page asked, ready for `Fetch.fulfillRequest`. */
  answer(h: Held): Promise<{ requestId: string; responseCode: number; responseHeaders: { name: string; value: string }[]; body: string }>;
  /** Another device of the same person. */
  other: Host; /** Where it answers on this computer. */ port: number; /** What it has logged: names of calls and codes, and nothing of anybody. */ told: string[];
  /** A sentence on that other device, with what the AI reads in it. */
  say(text: string, ...acts: object[]): Promise<void>; end(): void;
}
/** `makers`: `own` lets it ask Google itself to wake somebody, as it does online. Without it that ends here, and is only written down. `host`: the address that the app on the phone was built for. The keys of a vault belong to it, so both devices and the server have to say the same. */
export async function ourServer(host: string, base = 4270, makers = ''): Promise<OurServer> {
  const it = spawn(process.execPath, [fileURLToPath(new URL('../web/e2e/world/world.mjs', import.meta.url))], { env: { ...process.env, WORLD: String(base), CLOSED_PHONE: 'try', ...(makers ? { MAKERS: makers } : {}) }, stdio: ['ignore', 'pipe', 'inherit'] }), door = `http://127.0.0.1:${base + 11}`;
  const told: string[] = [];
  await new Promise<void>((ok, no) => { it.on('exit', () => { no(new Error('our own server did not start')); }); it.stdout.on('data', (s) => { told.push(...String(s).split('\n').filter((l) => l.startsWith('{'))); if (String(s).includes('the world is up')) ok(); }); });
  const ask = async <T>(what: string) => { const r = await fetch(`http://127.0.0.1:${base + 10}/${what}`); if (!r.ok) throw new Error(await r.text()); return await r.json() as T; };
  await ask(`limits/${encodeURIComponent(JSON.stringify({ APP_HOST: host }))}`);
  const kept = new Map<string, Uint8Array>(), seeds = { load: async (w: string) => kept.get(w) ?? null, save: async (w: string, s: Uint8Array) => { kept.set(w, s); } } as unknown as Joins['seeds'];
  let next: object[] | undefined; const relay = (async (job: string) => (job === 'act' && next ? { ok: true, out: { acts: next.map((a) => ({ medicine: 'no', ...a })), sure: true } } : { ok: false, why: 'offline' })) as never;
  const other = createEngine({ relay, clock: () => Date.now(), random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN', files: true, sql: nodeSql(), joins: { base: door, host, name: 'A computer', seeds, transport: httpTransport(door), post: async () => ({ no: 'resting' }), send: async () => ({ ok: false }) } });
  return {
    other, ask, port: base + 11, told,
    async say(text, ...acts) {
      await other.run({ do: 'connect', source: 'model', on: true }); next = acts; const t = await other.say(text); await other.idle(); next = undefined; const rows = t.medicines?.rows;
      if (rows?.length) { const d = await other.run({ do: 'medicines', turn: t.id, rows: rows.map((r) => ({ key: r.key })) }); if (!d.ok) throw new Error(d.line ?? 'the card was refused'); } else if (!t.became.length) throw new Error(`"${text}" became nothing: ${JSON.stringify(t).slice(0, 300)}`);
    },
    async answer({ requestId, request: q }) {
      const { pathname } = new URL(q.url), body = Buffer.concat((q.postDataEntries ?? []).map((x) => Buffer.from(x.bytes ?? '', 'base64')));
      const headers = Object.fromEntries(Object.entries(q.headers).filter(([k]) => /^(origin|authorization|content-type|x-proof|access-control-.*)$/i.test(k)));
      const r = await fetch(door + pathname, { method: q.method, headers, ...(q.method === 'POST' ? { body } : {}) });
      return { requestId, responseCode: r.status, responseHeaders: [...r.headers].filter(([k]) => !/^(content-encoding|content-length|transfer-encoding|connection)$/.test(k)).map(([name, value]) => ({ name, value })), body: Buffer.from(await r.arrayBuffer()).toString('base64') };
    },
    end() { other.stop(); it.removeAllListeners('exit'); it.kill(); },
  };
}
