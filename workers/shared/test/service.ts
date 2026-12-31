// The whole service in Cloudflare's local runtime: our function in front, the vault and the relay, from this tree or from an older commit, over tables on a
// disk that the next one takes over. For tests that ask what happens on the day a new version goes online. Every key here was made up.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare';

export const HERE = path.resolve(import.meta.dirname, '../../..');
export const KEYS = {
  ID_KEY: 'AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA', TICKET_KEY: 'a ticket key that only the tests use', OWNER_KEY: 'an owner key that only the tests use', COUNT_KEY: 'a counting key that only the tests use',
  VAPID: '{"kty":"EC","crv":"P-256","x":"axfR8uEsQkf4vOblY6RA8ncDfYEt6zOg9KE5RdiYwpY","y":"T-NC4v4af5uO5-tKfA-eFivOM1drMV7Oy7ZAaDe_UfU","d":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE"}',
};
const made: string[] = [];
export const folder = (name: string): string => { const d = mkdtempSync(path.join(tmpdir(), `vidura-${name}-`)); made.push(d); return d; };
export const tidy = (): void => { for (const d of made.splice(0)) rmSync(d, { recursive: true, force: true }); };

const git = (...a: string[]) => execFileSync('git', a, { cwd: HERE, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
/** The tree of a commit that this repository knows, in a folder of its own, or a copy of what lies `here`, with files `changed`. It uses the packages from outside that are installed here, and its own of ours. */
export function tree(commit: string, changed: Record<string, (text: string) => string> = {}): string {
  const at = folder('tree'), parts = ['packages', 'workers', 'apps/front', 'package.json'];
  if (commit === 'here') for (const p of parts) cpSync(path.join(HERE, p), path.join(at, p), { recursive: true, filter: (f) => !/\/(node_modules|dist|\.wrangler)$/.test(f) });
  else {
    execFileSync('tar', ['-x', '-C', at], { input: git('archive', commit, ...parts) });
  }
  for (const [f, change] of Object.entries(changed)) writeFileSync(path.join(at, f), change(readFileSync(path.join(at, f), 'utf8')));
  const own = path.join(at, 'node_modules'); mkdirSync(path.join(own, '@vidura'), { recursive: true });
  for (const n of readdirSync(path.join(HERE, 'node_modules'))) if (n !== '@vidura' && !n.startsWith('.')) symlinkSync(path.join(HERE, 'node_modules', n), path.join(own, n));
  for (const dir of ['packages', 'workers', 'apps']) for (const n of readdirSync(path.join(at, dir))) {
    const p = path.join(at, dir, n, 'package.json'); if (!existsSync(p)) continue;
    symlinkSync(path.join(at, dir, n), path.join(own, (JSON.parse(readFileSync(p, 'utf8')) as { name: string }).name));
  }
  return at;
}
export async function bundle(root: string, contents: string, node = false): Promise<string> {
  const { outputFiles } = await build({ stdin: { resolveDir: root, loader: 'ts', contents }, bundle: true, format: 'esm', write: false, target: 'es2024', logLevel: 'error', ...(node ? { platform: 'node' } : { conditions: ['workerd', 'worker', 'browser'], external: ['cloudflare:*', 'node:*'] }) });
  return outputFiles[0].text;
}
interface Settings { main: string; compatibility_date: string; vars: Record<string, string>; durable_objects: { bindings: { name: string; class_name: string }[] }; r2_buckets?: { binding: string; bucket_name: string }[]; ratelimits?: { name: string; namespace_id: string; simple: { limit: number; period: 10 | 60 } }[] }
const settings = (root: string, file: string) => JSON.parse(readFileSync(path.join(root, file), 'utf8').replace(/^\s*\/\/.*$/gm, '')) as Settings;
const objects = (s: Settings) => Object.fromEntries(s.durable_objects.bindings.map((b) => [b.name, { className: b.class_name, useSQLite: true }]));

/** What Pages does with the files that apps/front/build.ts writes, for the few rules we have. */
async function pages(root: string, dist?: string): Promise<(r: { url: string }) => Response> {
  const front = await import(pathToFileURL(path.join(root, 'apps/front/build.ts')).href) as typeof import('../../../apps/front/build.ts'), { HEADERS } = await import(pathToFileURL(path.join(root, 'apps/front/policy.ts')).href) as typeof import('../../../apps/front/policy.ts');
  const text = front.files(front.site(readFileSync(path.join(root, 'workers/vault/wrangler.jsonc'), 'utf8'), readFileSync(path.join(root, 'apps/front/android.json'), 'utf8'))), page = readFileSync(dist ? path.join(dist, 'index.html') : path.join(root, 'apps/front/public/index.html'), 'utf8');
  return ({ url }) => {
    const at = new URL(url).pathname;
    if (at === '/' || front.PLACES.includes(at)) return new Response(page, { headers: { ...HEADERS, 'content-type': 'text/html' } });
    if (dist && at.startsWith('/assets/') && existsSync(path.join(dist, at))) return new Response(readFileSync(path.join(dist, at)), { headers: { ...HEADERS, 'content-type': 'text/javascript' } });
    return (at.startsWith('/.well-known/') || at === '/phone-app.json') && text[at.slice(1)] ? new Response(text[at.slice(1)], { headers: { ...HEADERS, 'content-type': 'application/json' } }) : new Response('nothing here', { status: 404, headers: HEADERS });
  };
}
export interface Service { url: string; stop(): Promise<void> }
export interface Wish {
  /** Where the tables lie. The next service on the same disk finds them. */
  disk: string; version?: string; vars?: Record<string, string>; /** What the relay says it is, when that is not `version`. */ relayVersion?: string;
  /** The model's side. Without it the relay has no key, as before the owner sets one. */
  model?: (asked: { model: string }) => unknown;
  /** The page as it was built. Without it, the plain one of that tree. */
  dist?: string;
  /** Another vault, relay or front than those of `root`: which tree each comes from. */
  from?: Partial<Record<'vault' | 'relay' | 'front', string>>;
}
export async function service(root: string, o: Wish): Promise<Service> {
  const at = { vault: root, relay: root, front: root, ...o.from }, vault = settings(at.vault, 'workers/vault/wrangler.jsonc'), relay = settings(at.relay, 'workers/relay/wrangler.jsonc'), named = o.version ? { VERSION: o.version } : {};
  const first = (dir: string, name: string, main: string) => bundle(dir, `export { default } from './workers/${name}/${main}'; export * from './workers/${name}/${main}';`);
  const workers = [
    { name: 'front', modules: true, compatibilityDate: vault.compatibility_date, serviceBindings: { VAULT: 'vault', RELAY: 'relay', FILES: await pages(at.front, o.dist) },
      script: await bundle(at.front, "import { onRequest } from './apps/front/functions/v1/[[path]].ts';\nexport default { async fetch(request, env) { return new URL(request.url).pathname.startsWith('/v1/') ? onRequest({ request, env }) : env.FILES.fetch(request); } };") },
    { name: 'vault', modules: true, script: await first(at.vault, 'vault', vault.main), compatibilityDate: vault.compatibility_date, durableObjects: objects(vault), r2Buckets: Object.fromEntries((vault.r2_buckets ?? []).map((b) => [b.binding, b.bucket_name])), bindings: { ...vault.vars, ...KEYS, ...named, ...o.vars },
      ratelimits: Object.fromEntries((vault.ratelimits ?? []).map((r) => [r.name, { namespace_id: r.namespace_id, simple: { limit: 100_000, period: 60 } }])) },     // every device here comes from one address
    { name: 'relay', modules: true, script: await first(at.relay, 'relay', relay.main), compatibilityDate: relay.compatibility_date, durableObjects: objects(relay),
      // An older vault has no such way in, and an older relay does not ask.
      ...(existsSync(path.join(at.vault, 'workers/vault/src/people.ts')) ? { serviceBindings: { PEOPLE: { name: 'vault', entrypoint: 'People' } } } : {}), bindings: { ...relay.vars, TICKET_KEY: KEYS.TICKET_KEY, COUNT_KEY: KEYS.COUNT_KEY, ...named, ...(o.relayVersion === undefined ? {} : { VERSION: o.relayVersion }), ...(o.model ? { MODEL_KEY: 'a model key that only the tests use' } : {}) },
      outboundService: async (r: { json(): Promise<unknown> }) => (o.model ? Response.json(o.model(await r.json() as { model: string })) : new Response(null, { status: 599 })) },
  ];
  const mf = new Miniflare({ ...convertV4MiniflareOptions({ port: 0, host: '127.0.0.1', workers } as unknown as Parameters<typeof convertV4MiniflareOptions>[0]), resourcePersistencePath: o.disk });
  try { return { url: (await mf.ready).origin, stop: () => mf.dispose() }; } catch (e) { await mf.dispose().catch(() => {}); throw e; }
}

/** All that a device keeps when it is closed, as plain values, so that a newer version of the app can open it again. */
export interface Kept { slots: Record<string, Uint8Array>; pending: Uint8Array[]; boxes: { n: number; box: Uint8Array }[]; seeds: Record<string, Uint8Array>; recs: [string, string][]; log: [string, string][]; rest: string }
export interface Device {
  account: { begin(code: string): Promise<void>; newPaper(): Promise<string>; wroteDown(): Promise<void>; enterWithPaper(typed: string): Promise<boolean>; holders: { id: string; kind: string; me: boolean }[]; remove(ids: string[]): Promise<boolean>; linkOther(secret: Uint8Array): Promise<{ digits: string; letIn(): Promise<void> }>; linkHere(secret: Uint8Array): Promise<{ digits: string; come(): Promise<void> }>; call(name: string, body: object): Promise<Record<string, unknown>>; erase(): Promise<void> };
  sync: { round(): Promise<unknown>; fold(): Promise<boolean>; sendFile(id: Uint8Array, body: Uint8Array): Promise<void>; getFile(id: Uint8Array): Promise<Uint8Array | null>; differs: boolean };
  hide(record: string, text: string): Promise<Uint8Array>; show(record: string, box: Uint8Array): Promise<string>;
  note(id: string, text: string): void; forget(id: string): void; notes(): Record<string, string>; keep(): Kept;
}
export interface App { device(url: string, kept?: Kept): Promise<Device>; secret(): Uint8Array }
/** The app's own way to the server, as it was in that tree: the account, the keys, sync and the core. */
export async function app(root: string): Promise<App> {
  const text = await bundle(root, `
    import { packChange } from '@vidura/core'; import { Account, Sync, httpTransport, tagOf } from '@vidura/sync'; import { newLinkSecret, Sealed } from '@vidura/crypto'; import { Disk } from './packages/sync/test/disk.ts';
    class Shelf extends Disk {
      slots = {}; pend = []; left = [];
      write(w) { super.write(w); for (const [k, v] of Object.entries(w.slots ?? {})) if (v) this.slots[k] = v; else delete this.slots[k];
        this.pend = [...this.pend.slice(w.took ?? 0), ...(w.pend ?? [])]; this.left = [...this.left.filter((b) => b.n > (w.done ?? 0)), ...(w.boxes ?? [])]; }
    }
    export const secret = newLinkSecret;
    export async function device(url, kept) {
      const disk = new Shelf(), seeds = { ...kept?.seeds };
      if (kept) { disk.write({ slots: kept.slots, pend: kept.pending, boxes: kept.boxes }); disk.recs = new Map(kept.recs); disk.log = new Map(kept.log); disk.rest = kept.rest; }
      const account = await Account.open({ store: disk, seeds: { load: async (w) => seeds[w] ?? null, save: async (w, s) => { seeds[w] = s; } }, transport: httpTransport(url), host: 'vidura-app.pages.dev', wait: () => new Promise((d) => { setTimeout(d, 5); }) });
      let clock = Date.now;      // what is on the disk is read before there is a Sync to ask
      const { core, merge } = disk.open(tagOf(account.dev), () => clock(), 2000), sync = new Sync({ store: disk, merge, account, now: Date.now }); clock = () => sync.now();
      const sent = (c) => sync.add([{ at: c.at, change: packChange(c) }], !!c.forget);
      return { account, sync, hide: (record, text) => account.conceal(record, 'number', new Sealed(text)), show: async (record, box) => (await account.reveal(record, 'number', box)).use((x) => x), note: (id, text) => sent(core.commit('me', [{ id, role: 'note', name: '', by: 'me', via: 'said', ...core.find(id), text }])), forget: (id) => sent(core.forget(id, 'me')),
        notes: () => Object.fromEntries([...core.recs.values()].filter((r) => r.role === 'note' && !r.gone).map((r) => [r.id, r.text]).sort()),
        keep: () => structuredClone({ slots: disk.slots, pending: disk.pend, boxes: disk.left, seeds, recs: [...disk.recs], log: [...disk.log], rest: disk.rest }) };
    }`, true);
  const file = path.join(folder('app'), 'app.mjs'); writeFileSync(file, text); return import(pathToFileURL(file).href) as Promise<App>;
}
