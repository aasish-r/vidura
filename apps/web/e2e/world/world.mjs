// The whole service on one machine: the app as it is built, our own function in front, the real vault and relay in Cloudflare's local
// runtime, and a stand-in for the model. Every key here was made up for tests. `node e2e/world/world.mjs`, after `vite build`.
//   OLD=<folder>: the version that is online, checked out and built there. Each door serves the old page or the new one, and the server is the old or the new one, on the same disk (e2e/two).
//   WORLD=4270 moves all of these ports together, so that several worlds can stand side by side.
//   4180: for the test itself: invites, what the model was sent, taking the connection away, putting the server back
//   4181, 4182, 4183: the same service through three doors. A browser keeps the records of each apart, so each is a device of its own, and
//   a passkey made at one works at the others, because a passkey belongs to a name and not to a port.
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare';
import { decode, encode } from '../../../../packages/sync/src/cbor.ts';
import { ACTS } from '../../../../packages/engine/test/shelf-acts.ts';
import { lies, search } from './search.ts';

const root = path.resolve(import.meta.dirname, '../../../..'), BASE = Number(process.env.WORLD ?? 4170), INSIDE = BASE, DOORS = [BASE + 11, BASE + 12, BASE + 13];
/** `new` is this folder. `old` is there only with OLD, and then everything begins with it. */
const ROOTS = { new: root, ...(process.env.OLD ? { old: path.resolve(process.env.OLD) } : {}) }, FRONT = {}, begins = ROOTS.old ? 'old' : 'new';
for (const [k, r] of Object.entries(ROOTS)) FRONT[k] = { ...(await import(path.join(r, 'apps/front/build.ts'))), ...(await import(path.join(r, 'apps/front/policy.ts'))) };
const serves = Object.fromEntries(DOORS.map((d) => [d, begins])); let server = begins;
const known = (v) => { if (!ROOTS[v]) throw new Error(`there is no version called ${v}`); return v; };
/** MODEL=http://…: what the relay asks a model goes there and not to the stand-in. For the personas (evals/personas/play.mjs), which holds the key and counts the tokens. No key ever comes in here. */
const REAL = process.env.MODEL;
const OWNER = 'an owner key that only the tests use', settings = (f) => JSON.parse(readFileSync(path.join(root, f), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const bundleOf = (root) => async (entry, more = {}) => (await build({ ...(more.stdin ? { stdin: more.stdin } : { entryPoints: [path.join(root, entry)] }), bundle: true, format: 'esm', write: false, define: { 'globalThis.CLOSED_PHONE': process.env.CLOSED_PHONE === 'try' ? 'true' : 'undefined', 'globalThis.TO_THE_MINUTE': process.env.TO_THE_MINUTE === 'off' ? 'false' : 'undefined' }, target: 'es2024', conditions: ['workerd', 'worker', 'browser'], external: ['cloudflare:*', 'node:*'], logLevel: 'error' })).outputFiles[0].text;

/** The client id at Google: the switch for the one way in (issue 171). Off, as for every test that was written before it. */
let way = '';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', wasm: 'application/wasm', json: 'application/json', webmanifest: 'application/manifest+json' };
/** What Pages does with the files, with the rules that apps/front/build.ts writes for it. */
function file(req) {
  const v = serves[new URL(req.url).port] ?? begins, dist = path.join(ROOTS[v], 'apps/web/dist'), { page, privacy, AT_WAY, HEADERS } = FRONT[v]; let name = decodeURIComponent(new URL(req.url).pathname);
  const { origin } = new URL(req.url), back = way && name === '/g';
  if (name === '/' || name === '/i' || name === '/link' || name === '/with' || back) name = '/index.html';
  // Pages answers /privacy from privacy.html. Without that the service worker, which takes all of its files or none, is never ready here.
  if (!path.extname(name) && existsSync(path.join(dist, `${name}.html`))) name += '.html';
  const at = path.join(dist, name);
  if (!at.startsWith(dist + path.sep) || !existsSync(at) || !statSync(at).isFile()) return new Response('nothing here', { status: 404, headers: HEADERS });
  if (way && name === '/index.html') return new Response(page(readFileSync(at, 'utf8'), { way }, 'localhost').replaceAll('https://localhost', () => origin), { headers: { ...HEADERS, ...(back ? { 'Content-Security-Policy': AT_WAY } : {}), 'content-type': TYPES.html } });
  // As online: the page about privacy speaks of the way in that there is, and not of the ones from before.
  if (way && name === '/privacy.html') return new Response(privacy(readFileSync(at, 'utf8'), { way }), { headers: { ...HEADERS, 'content-type': TYPES.html } });
  return new Response(readFileSync(at), { headers: { ...HEADERS, 'content-type': TYPES[at.split('.').pop()] ?? 'application/octet-stream' } });
}

/** The stand-in for the model. It writes down everything it is sent, and makes a task of whatever was said. */
let heard = [], mode = 'reads', cut = new Set();
/** What a test handed over for a sentence of its own, with the control `says`. */
const told = new Map();
async function model(req) {
  const asked = await req.json(); heard.push(JSON.stringify(asked));
  if (mode === 'hangs') await new Promise((r) => { setTimeout(r, 20_000); });
  if (mode === 'busy') return Response.json({ type: 'error', error: { type: 'overloaded_error', message: 'later' } }, { status: 529 });
  const what = JSON.stringify(asked.messages), choice = /costumes/.test(what), words = /\\nsaid: ([^"\\]*)/.exec(what)?.[1]?.trim().replace(/^remind me to /i, '') ?? '', title = choice ? 'forty costumes' : /^zephyr/i.test(words) ? 'Oil the gate' : words ? words[0].toUpperCase() + words.slice(1) : 'Something';
  // What is said to a group has its answer from the same list as in the engine's tests.
  const day = /\d{4}-\d\d-\d\d/.exec(/now: [^\\]*/.exec(what)?.[0] ?? '')?.[0], next = day && new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10), raw = /\\nsaid: ([^"\\]*)/.exec(what)?.[1]?.trim() ?? '';
  const OWN = { 'Remind me to call the bank tomorrow at 6 pm': [{ do: 'task', what: 'Call the bank', day: next, time: '18:00' }], 'Remind me to take my BP tablet at 8 every night': [{ do: 'med_set', name: 'BP tablet', times: ['20:00'], every: 'day', medicine: 'yes' }], 'Forget everything': [{ do: 'forget' }] };
  // For the rings in a real Chrome (e2e/chrome): the day and the hour are those of the minute in which it runs.
  const task = /^Remind me to (.+) on (\d{4}-\d\d-\d\d) at (\d\d:\d\d)$/.exec(raw), pill = /^Remind me to take (\w+) at (\d\d:\d\d) every day$/.exec(raw), before = /^Remind me an hour before (.+) on (\d{4}-\d\d-\d\d) at (\d\d:\d\d)$/.exec(raw);
  // What is said of a medicine on record is given by its sign, as the real one is told to.
  const one = /^(Took|Stop|Move) (\w+)(?: to (\d\d:\d\d) today)?$/.exec(raw), id = one && new RegExp(`(M\\d+) ${one[2]}\\b`).exec(what)?.[1];
  if (id) OWN[raw] = [one[1] === 'Took' ? { do: 'med_taken', id } : one[1] === 'Stop' ? { do: 'med_stop', id } : { do: 'med_set', id, times: [one[3]], day, until: day }];
  if (before) OWN[raw] = [{ do: 'event', what: before[1][0].toUpperCase() + before[1].slice(1), day: before[2], time: before[3], remind: 60 }];
  if (task) OWN[raw] = [{ do: 'task', what: task[1][0].toUpperCase() + task[1].slice(1), day: task[2], time: task[3] }]; if (pill) OWN[raw] = [{ do: 'med_set', name: pill[1], times: [pill[2]], every: 'day', medicine: 'yes' }];
  const acts = (told.get(raw) ?? OWN[raw] ?? ACTS[raw])?.map((a) => ({ medicine: 'no', ...a })) ?? [{ do: choice ? 'choice' : 'task', medicine: 'no', what: title }];
  // One that has to be asked about, until it is answered.
  const asks = /\\nsaid: Meet Asha at 6/.test(what) ? { acts: [], sure: false, ask: 'In the morning, or in the evening?', options: ['In the morning', 'In the evening'] } : { acts, sure: true };
  return Response.json({ id: 'msg_test', type: 'message', role: 'assistant', model: asked.model, stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }, content: [{ type: 'text', text: JSON.stringify(asks) }] });
}

/** Every box passes here, inside the vault, on its way to the disk. It is written down, so that a test can find that very box there. `leak`: words that a faulty device sent along unlocked.
 *  Not on the way to the server: a device signs what it sends, and what somebody changed on the way is refused. */
let sent = [], leak;
async function tap(req) {
  const m = decode(new Uint8Array(await req.arrayBuffer()));
  if (leak) m.items = m.items.map((i) => ({ ...i, box: new Uint8Array(Buffer.concat([i.box, ...leak.words.map((w) => Buffer.from(leak.form === 'base64' ? Buffer.from(w).toString('base64') : w))])) }));
  sent.push(...m.items.map((i) => Buffer.from(i.box).toString('hex'))); return new Response(encode(m));
}

const disk = mkdtempSync(path.join(tmpdir(), 'vidura-world-')), kept = path.join(disk, 'now'), early = path.join(disk, 'early');
const vault = settings('workers/vault/wrangler.jsonc'), relay = settings('workers/relay/wrangler.jsonc'), front = settings('apps/front/wrangler.jsonc');
const objects = (c) => Object.fromEntries(c.durable_objects.bindings.map((b) => [b.name, { className: b.class_name, useSQLite: true }]));
const scriptsOf = async (root) => { const bundle = bundleOf(root); return {
  front: await bundle('', { stdin: { resolveDir: root, loader: 'ts', contents: "import { onRequest } from './apps/front/functions/v1/[[path]].ts';\nexport default { async fetch(request, env) { const at = new URL(request.url).pathname; if (env.APART && at === '/v1/ask') { const m = await request.json(); request = new Request(request.url, { method: 'POST', body: JSON.stringify({ ...m, version: m.version + env.APART }) }); } if (env.APART > 0 && at === '/v1/push') return new Response(new Uint8Array([161, 98, 110, 111, 99, 98, 97, 100]), { headers: { 'content-type': 'application/cbor' } }); return at.startsWith('/v1/') ? onRequest({ request, env }) : env.FILES.fetch(request); } };" } }),
  vault: await bundle('', { stdin: { resolveDir: root, loader: 'ts', contents: `import worker, { Door, People, Vault as Real } from './workers/vault/${vault.main}';
import { decode, encode } from './packages/sync/src/cbor.ts';
export { Door, People }; let begun = 0;
export default { fetch(r, env, ctx) { if (r.url.endsWith('/v1/begin') && begun++ < env.ENDS) throw new Error('ended by the runtime'); return worker.fetch(r, env, ctx); } };
export class Vault extends Real { async push(items, who) { const r = await this.env.TAP.fetch('http://tap/', { method: 'POST', body: encode({ items }) }); return super.push(decode(new Uint8Array(await r.arrayBuffer())).items, who); } }` } }),
  relay: await bundle(`workers/relay/${relay.main}`),
}; };
const each = {}; for (const [k, r] of Object.entries(ROOTS)) each[k] = await scriptsOf(r);
/** MAKERS=own: the server sends by itself, as it does online, and nothing is written down here. MAKERS=real: what is to ring goes to the browser's real maker, with a key made for this one run (e2e/chrome). Everywhere else it ends here, and is only written down. */
const own = process.env.MAKERS === 'own', makers = own || process.env.MAKERS === 'real', TEST_KEY = '{"kty":"EC","crv":"P-256","x":"axfR8uEsQkf4vOblY6RA8ncDfYEt6zOg9KE5RdiYwpY","y":"T-NC4v4af5uO5-tKfA-eFivOM1drMV7Oy7ZAaDe_UfU","d":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE"}';
const VAPID = makers ? JSON.stringify(await crypto.subtle.exportKey('jwk', (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])).privateKey)) : TEST_KEY;
async function maker(r) {
  const body = await r.arrayBuffer(), told = { to: makers ? new URL(r.url).host : r.url, long: body.byteLength, how: r.headers.get('content-encoding') }; if (!makers) { pushed.push(told); return new Response(null, { status: 201 }); }
  const drop = new Set(['host', 'content-length', 'connection', 'transfer-encoding', 'mf-original-url']), said = await fetch(r.url, { method: 'POST', body, headers: Object.fromEntries([...r.headers].filter(([k]) => !drop.has(k))) }), words = (await said.text()).slice(0, 300);
  pushed.push({ ...told, at: Date.now(), code: said.status, ...(said.ok ? {} : { words }) }); return new Response(null, { status: said.status });
}
/** Without it: the service before its owner has set a key for the model. */
let key = true, ends = 0, apart = 0;
/** The door is closed and one part needs an invite, as most tests here were written: they show what the switches do in that position. `open-door.spec.ts` sets them as they go online. */
const limits = { ...vault.vars, APP_HOST: 'localhost', JOIN: 'invite', OPEN_FOR_ALL: 'choices' }, SHIPPED = Object.fromEntries(['JOIN', 'OPEN_FOR_ALL', 'PERSON_DOLLARS', 'FIRST_DOLLARS', 'NEW_DOLLARS'].map((k) => [k, vault.vars[k]]));
/** How far the server's clock is ahead of this machine's. The app puts its own clock right by the server's, so whoever plays another day has to move both. */
let ahead = 0;
const moved = (script) => (ahead ? `{ const R = Date, now = () => R.now() + ${ahead}; globalThis.Date = new Proxy(R, { construct: (t, a, n) => Reflect.construct(t, a.length ? a : [now()], n), apply: () => new R(now()).toString(), get: (t, k) => (k === 'now' ? now : Reflect.get(t, k)) }); }\n${script}` : script);
const options = () => ({ ...convertV4MiniflareOptions({
  port: INSIDE, host: '127.0.0.1', workers: [
    { name: 'front', modules: true, script: moved(each[server].front), compatibilityDate: front.compatibility_date, bindings: { APART: apart }, serviceBindings: { VAULT: 'vault', RELAY: 'relay', FILES: file } },
    { name: 'vault', modules: true, script: moved(each[server].vault), compatibilityDate: vault.compatibility_date, durableObjects: objects(vault), r2Buckets: (vault.r2_buckets ?? []).map((b) => b.binding), ...(own ? {} : { outboundService: maker }), serviceBindings: { TAP: tap }, bindings: { ...limits, ENDS: ends, ID_KEY: 'AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA', TICKET_KEY: 'a ticket key that only the tests use', OWNER_KEY: OWNER, VAPID },
      ratelimits: Object.fromEntries(vault.ratelimits.map((r) => [r.name, { namespace_id: r.namespace_id, simple: { limit: 100_000, period: 60 } }])) },        // every test comes from one address
    { name: 'relay', modules: true, script: moved(each[server].relay), compatibilityDate: relay.compatibility_date, durableObjects: objects(relay), serviceBindings: { PEOPLE: { name: 'vault', entrypoint: 'People' } }, bindings: { ...relay.vars, TICKET_KEY: 'a ticket key that only the tests use', ...(key ? { MODEL_KEY: 'a model key that only the tests use' } : {}) }, outboundService: REAL ? async (req) => { const r = await fetch(REAL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: await req.text() }); return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json' } }); } : model },
  ],
}), resourcePersistencePath: kept });
let mf = new Miniflare(options()); await mf.ready;

// The doors. A door that is cut hangs up on whoever is connected and takes nobody new, which is what a tunnel does to a phone.
const held = new Map(DOORS.map((d) => [d, new Set()]));
for (const door of DOORS) net.createServer((c) => {
  if (cut.has(door)) { c.destroy(); return; }
  const on = net.connect(INSIDE, '127.0.0.1'), all = held.get(door), end = () => { c.destroy(); on.destroy(); all.delete(end); };
  all.add(end); for (const s of [c, on]) { s.on('error', end); s.on('close', end); } c.pipe(on); on.pipe(c);
}).listen(door, '127.0.0.1');

/** The kinds of all changes to the ring of each vault, by the vault's file, as they lie in the server's own tables. A test looks which file is new, and that one is its own. */
const eachVault = (dir, of) => Object.fromEntries(readdirSync(dir, { recursive: true }).map(String).filter((x) => x.endsWith('.sqlite')).flatMap((f) => {
  // A copy, with the journal beside it: what was written last may still lie there.
  const own = mkdtempSync(path.join(tmpdir(), 'ring-')); let db;
  try {
    for (const e of ['', '-wal']) if (existsSync(path.join(dir, f + e))) cpSync(path.join(dir, f + e), path.join(own, `x${e}`));
    db = new DatabaseSync(path.join(own, 'x')); if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'ring'").get()) return [];
    return [[path.basename(f), of(db)]];
  } finally { db?.close(); rmSync(own, { recursive: true, force: true }); }
}));
const changesOf = (dir) => eachVault(dir, (db) => db.prepare('SELECT body FROM ring WHERE id < 1000000 ORDER BY id').all().map((r) => JSON.parse(Buffer.from(r.body).toString()).kind));
/** How many parts of files each vault holds. */
const filesOf = (dir) => Object.values(eachVault(dir, (db) => db.prepare('SELECT count(*) AS n FROM file').get().n)).reduce((a, b) => a + b, 0);
const soon = async (work) => { for (let left = 50; ; left--) try { return await work(); } catch (e) { if (!left) throw e; await new Promise((r) => { setTimeout(r, 300); }); } };
/** The server with other settings. Changed in the moment in which it has just begun, it says "fetch failed": then once more. */
const anew = () => soon(async () => { await mf.setOptions(options()); await mf.ready; });
/** Asks the server itself. It begins anew whenever a setting changes, and for that moment nobody is there: many planted faults were "caught" by that alone. After a quarter of a minute it is really gone. */
const inside = (at, how) => soon(() => fetch(`http://127.0.0.1:${INSIDE}${at}`, how));
/** What the vault handed to the makers of browsers. */
const pushed = [];
const controls = {
  pushed: () => pushed,
  /** `4181=new`: that door serves the page of this version from now on. `server`: the vault, the relay and the front of it, on the same disk. */
  serve: (x) => { const [door, v] = x.split('='); serves[door] = known(v); }, server: async (v) => { known(v); await mf.dispose(); server = v; mf = new Miniflare(options()); await mf.ready; },
  /** What still waits in the vault to be handed to a browser's maker: when, in seconds, and the locked words. The clock of the vault's own alarm cannot be moved, so whoever plays another day hands these over at their hour (evals/personas). */
  waits: () => Object.values(eachVault(kept, (db) => db.prepare('SELECT id, at, body FROM remind ORDER BY at, id').all().map((r) => ({ id: r.id, at: r.at, body: Buffer.from(r.body).toString('base64') })))).flat(),
  google: (id) => { way = id; },
  changes: () => changesOf(kept),
  files: () => filesOf(kept),
  /** `opens`: a word that the link opens for whoever uses it, such as `choices`. */
  async invite(opens) {
    const r = await inside('/v1/invites', { method: 'POST', headers: { 'x-owner': OWNER }, body: encode({ count: 1, days: 1, ...(opens ? { opens: opens.split(',') } : {}) }) });
    return decode(new Uint8Array(await r.arrayBuffer())).codes[0];
  },
  /** What the stand-in reads in these sentences: {"the sentence, as the model gets it": [acts]}. */
  says: (json) => { for (const [k, v] of Object.entries(JSON.parse(json))) told.set(k, v); },
  heard: () => heard, forgetHeard: () => { heard = []; }, mode: (m) => { mode = m; },
  cut: (door) => { cut.add(Number(door)); for (const end of [...held.get(Number(door))]) end(); }, mend: (door) => { cut.delete(Number(door)); },
  /** In which forms the server's disk holds these words: text, base64, hex, squeezed. */
  holds: (words) => search(kept, words),
  sent: () => sent.map((b) => b.slice(0, 64)), forgetSent: () => { sent = []; }, leak: (json) => { leak = json ? JSON.parse(json) : undefined; },
  /** Is that box in the log, in the row where its words would lie? */
  lies: (start) => lies(kept, 'log', Buffer.from(start, 'hex')),
  /** Takes the key for the model away, or sets it. Nothing else is touched, as with `wrangler secret put`. */
  key: async (has) => { if (key === (has === 'yes')) return; key = has === 'yes'; await anew(); },
  /** So many of the next requests that make an account are ended half-way, as the runtime does it. */
  ends: async (n) => { if (ends === Number(n)) return; ends = Number(n); await anew(); },
  /** 1: the page is one version ahead of the relay and says something that the vault does not take. -1: it is one behind the relay. 0: they fit. */
  apart: async (n) => { if (apart === Number(n)) return; apart = Number(n); await anew(); },
  limits: async (json) => { if (Object.entries(JSON.parse(json)).every(([k, v]) => limits[k] === v)) return; Object.assign(limits, JSON.parse(json)); await anew(); },
  /** The switches as wrangler.jsonc has them, but for the limits on one address: every test comes from one. */
  shipped: () => controls.limits(JSON.stringify({ ...SHIPPED, NEW_A_DAY: 'none', NEW_FROM_ONE: 'none', NEW_FROM_NET: 'none' })),
  /** Another day, for the whole server: so many milliseconds ahead of this machine. */
  ahead: async (ms) => { ahead = Number(ms); await anew(); },
  /** Remember the server as it is now, and later put it back to that. Nothing else changes: the same address, the same keys. */
  async remember() { await mf.dispose(); rmSync(early, { recursive: true, force: true }); cpSync(kept, early, { recursive: true }); mf = new Miniflare(options()); await mf.ready; },
  async putBack() { await mf.dispose(); rmSync(kept, { recursive: true, force: true }); cpSync(early, kept, { recursive: true }); mf = new Miniflare(options()); await mf.ready; },
};
http.createServer(async (req, res) => {
  const [, name, more = ''] = req.url.split('/');
  try { const out = Object.hasOwn(controls, name) ? await controls[name](decodeURIComponent(more)) : 'ready'; res.end(JSON.stringify(out ?? null)); } catch (e) { res.statusCode = 500; res.end(String(e)); }
}).listen(BASE + 10, '127.0.0.1', () => { console.log('the world is up'); });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { void mf.dispose().finally(() => { rmSync(disk, { recursive: true, force: true }); process.exit(0); }); });
