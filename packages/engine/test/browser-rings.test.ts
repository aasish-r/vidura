// What rings in a browser that is closed (#67): two whole engines and a server. The test holds the other half of the browser's key, and reads what waits as that browser would.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { createEngine } from '../src/host.ts';
import { meeting } from './meeting.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), ist = (s: string) => Date.parse(`${s}:00+05:30`), CURVE = { name: 'ECDH', namedCurve: 'P-256' } as const, utf8 = (s: string) => new TextEncoder().encode(s);
const wallet = (): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } }; }, URL1 = 'https://fcm.googleapis.com/fcm/send/one';
/** A browser's own half: it opens what was locked to it. */
async function subscription() {
  const pair = await crypto.subtle.generateKey(CURVE, true, ['deriveBits']) as CryptoKeyPair, key = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16));
  const hkdf = async (s: BufferSource, salt: BufferSource, info: BufferSource, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', s, 'HKDF', false, ['deriveBits']), n * 8)), join = (...a: Uint8Array[]) => new Uint8Array(a.flatMap((x) => [...x]));
  return { at: { url: URL1, key, auth }, async open(body: Uint8Array) {
    const b = new Uint8Array(body), salt = b.slice(0, 16), pub = b.slice(21, 86), shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', pub, CURVE, false, []) }, pair.privateKey, 256), ikm = await hkdf(shared, auth, join(utf8('WebPush: info\0'), key, pub), 32);
    const cek = await hkdf(ikm, salt, utf8('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(ikm, salt, utf8('Content-Encoding: nonce\0'), 12), plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), b.slice(86)));
    return (JSON.parse(new TextDecoder().decode(plain.slice(0, plain.lastIndexOf(2)))) as { notification: { title: string; navigate: string; tag: string } }).notification;
  } };
}
const open: { stop(): void }[] = []; after(() => { for (const e of open) e.stop(); setTimeout(() => { process.exit(); }, 2000).unref(); });      // one that was shut out waits on in the clockwork of the test. Not at once: until Node has written down what failed, the end of this would say that all is well
async function town(kinds: ('web' | 'phone')[] = ['web', 'web'], zones = ['Asia/Kolkata', 'Asia/Kolkata']) {
  const t = { now: ist('2026-12-17T10:00') }, server = new MemoryServer(() => t.now), m = meeting();
  const make = async (kind: 'web' | 'phone', zone: string) => {
    const d = { acts: undefined as Act[] | undefined, cut: false, calls: [] as string[] }, seeds = wallet(), transport = server.transport((call, _, after) => { m.heard(call, after); if (!after) d.calls.push(call); if (d.cut) throw new Offline('cut'); });
    const clockwork = { now: () => t.now, random: () => 0.5, after: () => 0, cancel: () => {} }, wait = m.waits();
    const e = createEngine({ rules: true, medicines: true, clock: () => ++t.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, locale: 'en-IN', place: () => ({ kind }), relay: async (job) => (job === 'understand' && d.acts ? { ok: true, out: { acts: d.acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never, joins: { base: 'https://app.example', host: 'app.example', name: kind, seeds, transport, clockwork, wait, post: (async () => { throw new Offline('none'); }) as never, send: async () => ({}) } });
    open.push(e); const v = await e.vault({ seeds, host: 'app.example', transport, clockwork, wait }); return { d, e, v, say: async (s: string, ...acts: Act[]) => { d.acts = acts.length ? acts : undefined; const x = await e.say(s); await e.idle(); return x; } };
  };
  const a = await make(kinds[0], zones[0]), b = await make(kinds[1], zones[1]); await a.v.account.begin(server.invite()); await a.v.go(); await a.v.account.newPaper(); await a.v.account.wroteDown();
  const secret = newLinkSecret(), [old, fresh] = await Promise.all([a.v.account.linkOther(secret), b.v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]); type Dev = typeof a;
  const quiet = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => { setTimeout(r, 2); }); }, go = async (...ds: Dev[]) => { for (let i = 0; i < 2; i++) for (const d of ds) { await d.v.go().catch(() => {}); await d.e.idle(); } await quiet(); };
  await a.e.run({ do: 'connect', source: 'model', on: true }); await go(a, b); const space = [...server.spaces.values()][0];
  /** What waits for this browser, opened. */
  const waits = async (of: Awaited<ReturnType<typeof subscription>>, dev = 0) => Promise.all([...space.reminders.get(dev) ?? []].map(async ([, r]) => ({ at: new Date(r.at * 1000 + 19_800_000).toISOString().slice(5, 16), ...await of.open(r.body) }))).then((x) => x.filter((r) => r.title !== 'This is how I ring.').sort((p, q) => (p.at < q.at ? -1 : 1)));
  return { t, a, b, go, quiet, space, waits };
}
const bank = [A('task', { what: 'call the bank', day: 'tomorrow', time: '18:00' })];
const allowed = async (d: { e: ReturnType<typeof createEngine> }, s: Awaited<ReturnType<typeof subscription>>) => { const k = await d.e.run({ do: 'ringHere' }); assert.ok(k.ok && !!k.key?.length); assert.ok((await d.e.run({ do: 'ringHere', at: s.at, page: 'https://app.example/' })).ok); };

test('a browser that was allowed to ring leaves its hours at the server, locked; and one moved or done on another device follows, while the browser is closed', async () => {
  const { a, b, go, space, waits } = await town(), s = await subscription(); await allowed(a, s); assert.equal(space.reminders.get(0)?.size, 1, 'one ring at once, to try it'); space.reminders.delete(0);
  await a.say('Call the bank tomorrow at 6 pm', ...bank); await go(a); const one = await waits(s); assert.deepEqual(one.map((r) => [r.at, r.title]), [['12-18T18:00', 'A reminder, 18:00']]); const { id } = a.e.store.things('task')[0]; assert.equal(one[0].navigate, `https://app.example/#ring=${encodeURIComponent(JSON.stringify({ to: 'task', id }))}`);
  const raw = JSON.stringify([...space.reminders.get(0)!.values()].map((r) => new TextDecoder().decode(r.body))); assert.ok(!/bank|reminder/i.test(raw));
  await go(b); a.d.cut = true; await go(a); await b.e.run({ do: 'move', id, day: '2026-12-18', at: '19:00' }); await go(b); assert.deepEqual((await waits(s)).map((r) => [r.at, r.title]), [['12-18T19:00', 'A reminder, 19:00']]);
  await b.e.run({ do: 'tick', id, done: true }); await go(b); assert.deepEqual(await waits(s), []);
  // The one that was closed knows only of 18:00. It hears first what happened, and puts nothing back.
  a.d.calls.length = 0; await a.e.run({ do: 'write', text: 'Said without a connection' }); await go(a); assert.deepEqual(await waits(s), []); a.d.cut = false; await go(a); assert.deepEqual(await waits(s), []); assert.ok(!a.d.calls.includes('remind') || a.d.calls.indexOf('pull') < a.d.calls.indexOf('remind'));
});
test('one that has not heard of a move a moment ago takes it in first, and does not leave the old hour again', async () => {
  const { a, b, go, quiet, space, waits } = await town(), s = await subscription(); await allowed(a, s); await a.say('Call the bank tomorrow at 6 pm', ...bank); await a.say('Pay the rent tomorrow at 5 pm', A('task', { what: 'pay the rent', day: 'tomorrow', time: '17:00' })); await go(a, b);
  // The laptop has slept: nothing told it of what came, and it still says that it has everything.
  for (const l of [...space.lines]) space.lines.delete(l);
  const of = (name: RegExp) => a.e.store.things('task').find((x) => name.test(x.name))!.id; await b.e.run({ do: 'move', id: of(/bank/i), day: '2026-12-18', at: '19:00' }); await go(b); assert.deepEqual((await waits(s)).map((r) => r.at), ['12-18T17:00', '12-18T19:00']);
  // Now another hour is changed on it. Looked at is each hour that waits at any moment: the one that writes may be closed the next.
  const ever = new Set<string>(), put = space.reminders.set.bind(space.reminders); space.reminders.set = (d, m) => { for (const r of m.values()) ever.add(new Date(r.at * 1000 + 19_800_000).toISOString().slice(11, 16)); return put(d, m); };
  await a.e.run({ do: 'move', id: of(/rent/i), day: '2026-12-18', at: '17:30' }); await quiet(); assert.ok(ever.has('17:30') && !ever.has('18:00'), [...ever].join()); assert.deepEqual((await waits(s)).map((r) => r.at), ['12-18T17:30', '12-18T19:00']);
});
test('what waits already is not written again, and what is there is asked for only when something has changed', async () => {
  const { a, b, go, space } = await town(), s = await subscription(); await allowed(a, s); space.reminders.delete(0); await a.say('Call the bank tomorrow at 6 pm', ...bank); await go(a, b); const was = [...space.reminders.get(0)!.values()][0].body; await go(a, b); a.d.calls.length = 0; b.d.calls.length = 0;
  await a.e.run({ do: 'write', text: 'Something else' }); await go(a, b); assert.equal([...space.reminders.get(0)!.values()][0].body, was); assert.deepEqual([a, b].flatMap((x) => x.d.calls.filter((c) => c === 'remind')), []);
});
test('a medicine does not ring in a browser yet, and the answer says so; a task does', async () => {
  const { a, go, waits } = await town(), s = await subscription(); await a.e.run({ do: 'ringing', ring: 'yes' }); await allowed(a, s); const pill = await a.say('Remind me to take Thyronorm at 7 am every day'); assert.match(pill.line ?? '', /This page cannot ring/); const task = await a.say('Call the bank tomorrow at 6 pm', ...bank); assert.doesNotMatch(task.line ?? '', /cannot ring/);
  await go(a); assert.deepEqual((await waits(s)).map((r) => r.title), ['A reminder, 18:00']);
});
test('the hour is that of the place where the browser is, whichever device writes it', async () => {
  const { a, b, go, waits } = await town(['web', 'phone'], ['Asia/Kolkata', 'Europe/London']), s = await subscription(); await allowed(a, s); await a.say('Call the bank tomorrow at 6 pm', ...bank); await go(a, b); const { id } = a.e.store.things('task')[0]; a.d.cut = true;
  await b.e.run({ do: 'move', id, day: '2026-12-18', at: '19:00' }); await go(b); assert.deepEqual((await waits(s)).map((r) => [r.at, r.title]), [['12-18T19:00', 'A reminder, 19:00']]);
});
test('it may not ring any more: what waits is dropped, the bell says so, and a new yes brings all of it back', async () => {
  const { a, b, go, space, waits } = await town(), s = await subscription(); await allowed(a, s); await a.say('Call the bank tomorrow at 6 pm', ...bank); await go(a, b); await a.e.run({ do: 'ringHere', at: null }); await go(a, b);
  assert.equal(space.reminders.get(0)?.size ?? 0, 0); assert.match((await a.e.once('bell', {})).notice?.text ?? '', /stopped ringing/); assert.equal((await b.e.once('bell', {})).notice, undefined, 'only where it is so'); await a.e.run({ do: 'ringHere', at: null });
  const again = await subscription(); await allowed(a, again); await go(a); assert.equal((await a.e.once('bell', {})).notice, undefined); assert.deepEqual((await waits(again)).map((r) => r.title), ['A reminder, 18:00']);
});
test('a browser that was shut out rings no more, and nobody leaves anything for it', async () => {
  const { a, b, go, space } = await town(), s = await subscription(); await b.e.run({ do: 'ringHere', at: s.at, page: 'https://app.example/' }); await a.say('Call the bank tomorrow at 6 pm', ...bank); await go(a, b); const dev = b.v.account.dev; assert.ok((space.reminders.get(dev)?.size ?? 0) > 0);
  await a.v.account.remove([b.v.account.holders.find((h) => h.me)!.id]); await go(a); assert.equal(space.reminders.get(dev)?.size ?? 0, 0); await a.say('Pay the rent tomorrow at 5 pm', A('task', { what: 'pay the rent', day: 'tomorrow', time: '17:00' })); await go(a); assert.equal(space.reminders.get(dev)?.size ?? 0, 0);
});
