// Walks the whole way through a running server, as one person would, and leaves nothing behind.
//   node workers/live.ts https://vidura.day [apps/front/dist] [--no-model]        with the site as it was built, every file of it is held against what the address gives
// It needs no secret: its made-up people begin as anybody new does, without an invite (decision 244), and are counted among those who came, two for each walk.
// With OWNER_KEY it makes itself two invites instead, which are counted nowhere. By hand, and the only way while the door is closed.
// Uses the app's own transport, so it also proves that the client and the server agree.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { Lock, add, create, holder, memberEntry, apply, prove, rand, signIn } from '@vidura/crypto';
import { decode, encode } from '@vidura/sync/cbor';
import { type Call, type In, type Out, type Pass, TIMES, isNo } from '@vidura/sync/protocol';
import { jobs } from '../packages/assistant/src/jobs.ts';
import { httpTransport } from '../packages/sync/src/http.ts';
import { AS_A_BROWSER } from './online.ts';
import { aBrowser } from './a-browser.ts';
import { forged } from './forged.ts';
import { lockPush } from '../packages/sync/src/push-lock.ts';
import { createEngine, type Joins } from '../packages/engine/src/host.ts';
import { nodeSql } from '../packages/engine/test/node-sql.ts';

const base = process.argv[2] ?? 'http://localhost:8788', built = process.argv.slice(3).find((a) => !a.startsWith('--')), noModel = process.argv.includes('--no-model'), owner = process.env.OWNER_KEY ?? '', rounds = Number(process.env.ROUNDS ?? 1);
const host = new URL(base).hostname === 'localhost' ? 'vidura-app.pages.dev' : new URL(base).hostname, net = httpTransport(base);
const took: Record<string, number[]> = {};
async function call<K extends Call>(name: K, body: In<K>, as?: Pass): Promise<Out<K>> {
  const from = performance.now(), r = await net.call(name, body, as);
  took[name] = [...took[name] ?? [], performance.now() - from];
  assert.ok(!isNo(r), `${name}: ${isNo(r) ? r.no : ''}`);
  return r as Out<K>;
}
const say = (s: string) => process.stdout.write(`${s}\n`);
const got = (path: string, o: RequestInit = {}) => fetch(base + path, { redirect: 'manual', ...o });

// --- the front ---
const page = await got('/'), policy = page.headers.get('content-security-policy') ?? '';
assert.equal(page.status, 200);
for (const part of ["default-src 'none'", 'trusted-types vidura', "frame-ancestors 'none'"]) assert.ok(policy.includes(part), `the policy lacks ${part}`);
assert.equal(page.headers.get('referrer-policy'), 'no-referrer');
for (const f of ['webauthn', 'assetlinks.json']) {
  const r = await got(`/.well-known/${f}`);
  assert.equal(r.status, 200, f); assert.match(r.headers.get('content-type') ?? '', /^application\/json/, f); await r.json();
}
for (const path of ['/i', '/link']) assert.deepEqual([(await got(path)).status, (await got(path)).headers.get('content-security-policy')], [200, policy], path);
assert.equal((await got('/no-such-page')).status, 404);
assert.equal((await got('/v1/no-such-call', { method: 'POST' })).status, 404);
say('front: the page, its policy and the two well-known files are right');
// Byte for byte what we built. A host in between can write into a page by itself: a counting script, a mail address made unreadable, a script that loads the others.
// It is asked as a browser asks, because such things may be done for browsers only.
if (built) {
  const files = readdirSync(built, { recursive: true }).map((f) => String(f).replaceAll(path.sep, '/')).filter((f) => statSync(path.join(built, f)).isFile() && !['_headers', '_redirects', '_routes.json', '404.html'].includes(f));
  assert.ok(files.includes('index.html'), `${built} holds no site`);
  const pages = files.map((f) => [f, `/${f === 'index.html' ? '' : f.replace(/\.html$/, '')}`]); for (const p of ['/i', '/link']) pages.push(['index.html', p]);
  for (const [f, at] of pages) {
    const r = await got(at, { headers: AS_A_BROWSER }), here = readFileSync(path.join(built, f)), there = Buffer.from(await r.arrayBuffer());
    assert.equal(r.status, 200, at); if (!here.equals(there)) throw new Error(`${base}${at} is not the file we built: ${there.length} bytes there, ${here.length} here. Something is added on the way. docs/going-online.md, "What the zone needs"`);
  }
  say(`front: ${files.length} files, byte for byte as they were built`);
} else say('front: NOT compared with what was built, because no folder was named');

// --- one person, from an invite to forgetting everything ---
const SHUT = 3; let codes = Array<string>(rounds).fill(''), last = '';
/** A closed door is no fault, but nobody was looked at either, so this is not green. */
const doorShut = (): never => { say('NOT LOOKED AT: a person, the app, and whether a sentence is read. Nobody new comes in without an invite now (JOIN in workers/vault/wrangler.jsonc). The page and its files above were looked at. By hand, with OWNER_KEY, all of it is'); process.exit(SHUT); };
if (owner) {
  const invites = await fetch(`${base}/v1/invites`, { method: 'POST', headers: { 'x-owner': owner }, body: encode({ count: rounds + 1, days: 1, how: 'check' }) as Uint8Array<ArrayBuffer> });
  assert.equal(invites.status, 200, 'OWNER_KEY is wrong');
  ({ codes } = decode(new Uint8Array(await invites.arrayBuffer())) as { codes: string[] }); last = codes.pop()!;
}
for (const code of codes) {
  const phone = await holder(), g = await create(phone), begun = await net.call('begin', { code, ring: [g.op], sealed: [] }); if (isNo(begun) && begun.no === 'code' && !code) doorShut();
  assert.ok(!isNo(begun), `begin: ${isNo(begun) ? begun.no : ''}`); const { vault } = begun;
  const { challenge } = await call('challenge', { vault }), { token } = await call('session', { vault, key: phone.signPub, challenge, sig: signIn(phone, host, vault, challenge) }), me: Pass = { token, prove: (c, b) => prove(phone, token, c, b) };
  try {
    const heard: number[] = [], stop = net.listen!(token, (l) => heard.push(l.head), () => {});
    const lock = new Lock(g.state, g.key), words = Array.from({ length: 100 }, (_, i) => new TextEncoder().encode(`made up for a test, number ${i}`));
    const items = words.map((w, i) => ({ n: i + 1, box: lock.seal({ at: 'box', dev: 0, n: i + 1 }, w) }));
    assert.equal((await call('push', { items: items.slice(0, 1) }, me)).head, 1);
    assert.equal((await call('push', { items }, me)).head, 100);
    const { rows } = await call('pull', { after: 0, max: 1_000_000 }, me);
    assert.deepEqual(rows.map((r) => r.box), items.map((i) => i.box));
    assert.deepEqual(rows.map((r) => new TextDecoder().decode(lock.open({ at: 'box', dev: r.dev, n: r.n }, r.box))), words.map((w) => new TextDecoder().decode(w)));

    const paper = await holder(), change = await add(g.state, phone, g.me, g.key, memberEntry(g.state.ring, paper, 'paper'));
    await call('ringAdd', { vault: [change], sealed: [] }, me);
    assert.equal(apply(g.state, change).n, (await call('pull', { after: 100, max: 1 }, me)).ring);
    const file = rand(16), part = lock.seal({ at: 'box', dev: 0, n: 1 }, new Uint8Array(1_000_000));
    await call('filePut', { file, i: 0, parts: 1, box: part }, me);
    assert.deepEqual((await call('fileGet', { file, i: 0 }, me)).box, part);
    const { snap } = await call('foldStart', { upto: 100, parts: 1 }, me);
    await call('foldPart', { snap, i: 0, box: part }, me); await call('foldEnd', { snap }, me);
    assert.equal((await call('pull', { after: 0, max: 1 }, me)).snap?.id, snap);

    // A closed browser rings only where the vault knows its place at its maker. This one is made up and its hour is tomorrow, so nothing is ever sent there.
    assert.equal((await call('pushKey', {})).key.length, 65, 'no key for reminders');
    const hour = { id: 1, at: (Math.floor(Date.now() / 1000 / TIMES.reminderStep) + 288) * TIMES.reminderStep, body: rand(64) };
    await call('endpoint', { url: 'https://fcm.googleapis.com/fcm/send/made-up-for-a-check' }, me);
    assert.deepEqual((await call('remind', { set: [hour], drop: [] }, me)).waits, [1], 'the hour of a reminder does not wait');
    assert.deepEqual((await call('remind', { set: [], drop: [1] }, me)).waits, [], 'a reminder that was dropped still waits');
    await call('endpoint', { url: null }, me); assert.equal((await net.call('remind', { set: [hour], drop: [] }, me) as { no?: string }).no, 'unknown', 'a browser that was switched off is still known');
    say('reminders: the place of a browser is taken, an hour waits for it, is dropped, and the place is given up');
    // Until 28 December 2026 nobody had seen one leave the server, and the owner's first one did not come. So one really goes: to a place at Mozilla's service that this check has made, and takes what the server's own key has signed.
    if (host !== 'localhost' && new URL(base).hostname !== 'localhost') {
      const there = await aBrowser((await call('pushKey', {})).key), words = 'made up for a check', now = () => Math.floor(Date.now() / 1000 / TIMES.reminderStep) * TIMES.reminderStep; let from = Date.now();
      try {
        await call('endpoint', { url: there.url }, me); await call('remind', { set: [{ id: 2, at: now(), body: await lockPush(words, there) }], drop: [] }, me); assert.equal(await there.next(60_000), words, 'something else rang'); say(`reminders: one that is due left the server and rang ${((Date.now() - from) / 1000).toFixed(1)} s later`);
        const at = now() + TIMES.reminderStep; if (TIMES.reminderStep <= 60) { await call('remind', { set: [{ id: 3, at, body: await lockPush(words, there) }], drop: [] }, me); assert.equal(await there.next(90_000), words); from = at * 1000; say(`reminders: one for the next minute rang ${((Date.now() - from) / 1000).toFixed(1)} s after it began`); }
      } finally { there.close(); await call('endpoint', { url: null }, me); }
    }

    for (let i = 0; i < 40 && !heard.length; i++) await new Promise((r) => setTimeout(r, 100));
    assert.ok(heard.length > 0, 'the socket said nothing'); stop();

    const { tickets } = await call('tickets', { kind: 'read' }, me), ask = (ticket: string) => got('/v1/ask', { method: 'POST', body: JSON.stringify({ job: 'careful', version: jobs.careful.version, input: { choice: 'that tap' }, ticket }) }).then((r) => r.json() as Promise<{ no?: string; out?: unknown }>);
    const first = await ask(tickets[0]);
    assert.ok('out' in first || first.no === 'resting', `the relay: ${first.no}`);
    assert.equal((await ask(forged(tickets[1]))).no, 'ticket');
    if ('out' in first) assert.equal((await ask(tickets[0])).no, 'spent');
    say(`relay: ${first.no ?? 'answered'}`);
  } finally { await call('erase', { sure: true }, me); }
  await assert.rejects(net.call('pull', { after: 0, max: 1 }, me), /sign in again/);
}
say('one person: made, signed in, pushed, pulled, compared, folded, and forgotten');

// --- the app itself, at this address ---
// A page that opens proves nothing: on 23 December 2026 one stood at an address that the vault did not know, so nobody could come in and no sentence was read.
// This is the engine that the page runs, with the page's own address, and what it answers is what a person sees.
const SENTENCE = 'My passport runs out and I keep putting it off, somebody should make me deal with it', seeds = new Map<string, unknown>();
const app = (joins?: Joins) => createEngine({ clock: Date.now, random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), ...(joins ? { joins } : {}) });
assert.equal((await app().say(SENTENCE)).state, 'kept', 'a device reads this sentence by itself now, so it proves nothing about the model: take another one');
const post = async (to: string, body: unknown, signal?: AbortSignal) => { const r = await got(`/v1/${to}`, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'application/json' }, signal }); assert.equal(r.status, 200, to); return r.json() as Promise<unknown>; };
let why = 'it was never asked';
const mine = app({ base, host, name: 'A check of ours', transport: net, reaches: () => true, send: (to, body) => post(to, body),
  seeds: { load: async (w) => (seeds.get(w) ?? null) as never, save: async (w, s) => { seeds.set(w, s); }, drop: async (w) => { seeds.delete(w); } },
  post: async (body, signal) => { const a = await post('ask', body, signal) as { no?: string }; why = a.no ?? 'it was answered'; return a; } });
const came = await mine.keys({ step: 'invite', code: last }); assert.ok(came.ok, `the app cannot come in at ${base}: ${came.line}`);
try {
  await mine.wake(); let read = await mine.say(SENTENCE); assert.equal(read.unread, 'unasked', 'words go to a model only after a yes, and this device never gave one');
  // The person's yes. Then the sentence that waits is read, in half a minute at most.
  assert.ok((await mine.run({ do: 'connect', source: 'model', on: true })).ok); await mine.wake();
  for (let i = 0; i < 60; i++) { read = await mine.once('turn', { id: read.id }); if (!['kept', 'reading'].includes(read.state) || why === 'resting') break; await new Promise((r) => { setTimeout(r, 500); }); }
  if (noModel) say(`the app: came in. NOT asked for: whether a model reads (${why})`);
  else { assert.ok(['done', 'asking', 'choosing'].includes(read.state) && !read.unread, `the app came in at ${base}, and a sentence that only the model can read was not read. The person sees: "${read.line}". The relay: ${why}`); say('the app: came in, and a sentence was read that only the model can read'); }
} finally { await mine.run({ do: 'forgetEverything', sure: true }); const first = await mine.run({ do: 'forgetEverything', sure: true, again: true }), gone = first.again ? await mine.run({ do: 'forgetEverything', sure: true, again: true }) : first;      // it asks once more, in a place of its own
    // it is asked twice
  assert.ok(gone.ok, `the app could not forget: ${gone.line}`); }
for (const [name, ms] of Object.entries(took)) say(`  ${name.padEnd(10)} ${ms.map((m) => Math.round(m)).sort((a, b) => a - b)[ms.length >> 1]} ms there and back, in the middle of ${ms.length}`);
process.exit(0);
