// A phone whose app is closed, and what another device leaves for it (docs/decisions/237): two whole engines and a server. The test holds the phone's own half of the key, and does with a list what Kotlin does (Elsewhere.kt, Rings.kt).
import './closed-phone-on.ts';
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { inflateRawSync } from 'node:zlib';
import type { Act } from '@vidura/assistant';
import type { Thing } from '@vidura/core';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { LIST_STEP } from '@vidura/sync/push-lock';
import { b64, unb64 } from '@vidura/crypto';
import { createEngine } from './ai.ts';
import { meeting } from './meeting.ts';
import { nodeSql } from './node-sql.ts';
import type { Agenda } from '../src/phone.ts';
import type { Left } from '../src/phone-rings.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), ist = (s: string) => Date.parse(`${s}:00+05:30`), CURVE = { name: 'ECDH', namedCurve: 'P-256' } as const, utf8 = (s: string) => new TextEncoder().encode(s);
const wallet = (web: boolean): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); }, ...(web ? { drop: async (w: string) => { kept.delete(w); } } : {}) }; };
/** The phone's own half, and how it opens what was left. */
async function half() {
  const pair = await crypto.subtle.generateKey(CURVE, true, ['deriveBits']) as CryptoKeyPair, key = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16)), join = (...a: Uint8Array[]) => new Uint8Array(a.flatMap((x) => [...x]));
  const hkdf = async (s: BufferSource, salt: BufferSource, info: BufferSource, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', s, 'HKDF', false, ['deriveBits']), n * 8));
  return { at: { url: 'https://fcm.googleapis.com/fcm/send/one', key, auth }, async open(body: Uint8Array): Promise<Left> {
    const b = new Uint8Array(body), salt = b.slice(0, 16), pub = b.slice(21, 86), shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', pub, CURVE, false, []) }, pair.privateKey, 256), ikm = await hkdf(shared, auth, join(utf8('WebPush: info\0'), key, pub), 32);
    const cek = await hkdf(ikm, salt, utf8('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(ikm, salt, utf8('Content-Encoding: nonce\0'), 12), plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), b.slice(86)));
    return JSON.parse(inflateRawSync(plain.slice(0, plain.lastIndexOf(2))).toString()) as Left;
  } };
}
const open: { stop(): void }[] = []; after(() => { for (const e of open) e.stop(); setTimeout(() => { process.exit(); }, 2000).unref(); });
/** `a` is a browser, `b` the phone's app, which may ring and has said where it is reached. */
async function town(zone = 'Asia/Kolkata') {
  const t = { now: ist('2026-12-17T10:00') }, server = new MemoryServer(() => t.now), m = meeting();
  const make = async (kind: 'web' | 'phone', zone: string) => {
    const d = { acts: undefined as Act[] | undefined, cut: false }, sql = kind === 'phone' ? nodeSql() : undefined, seeds = wallet(kind === 'web'), transport = server.transport((call, _, after) => { m.heard(call, after); if (d.cut) throw new Offline('cut'); });
    const clockwork = { now: () => t.now, random: () => 0.5, after: () => 0, cancel: () => {} }, wait = m.waits();
    const e = createEngine({ medicines: true, clock: () => ++t.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, locale: 'en-IN', place: () => ({ kind }), ...(sql ? { sql } : {}), relay: async (job: string) => (job === 'understand' && d.acts ? { ok: true, out: { acts: d.acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never, joins: { base: 'https://app.example', host: 'app.example', name: kind, seeds, transport, clockwork, wait, post: (async () => { throw new Offline('none'); }) as never, send: async () => ({}) } });
    open.push(e); const v = await e.vault({ seeds, host: 'app.example', transport, clockwork, wait }); return { d, e, v, say: async (s: string, ...acts: Act[]) => { d.acts = acts.length ? acts : undefined; const x = await e.say(s); await e.idle(); return x; } };
  };
  const a = await make('web', 'Asia/Kolkata'), b = await make('phone', zone); await a.v.account.begin(server.invite()); await a.v.go(); const paper = await a.v.account.newPaper(); await a.v.account.wroteDown(); assert.ok(await b.v.account.enterWithPaper(paper)); type Dev = typeof a;
  const quiet = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => { setTimeout(r, 2); }); }, go = async (...ds: Dev[]) => { for (let i = 0; i < 2; i++) for (const d of ds) { await d.v.go().catch(() => {}); await d.e.idle(); } await quiet(); };
  await a.e.run({ do: 'connect', source: 'model', on: true }); await b.e.run({ do: 'ringing', ring: 'yes' }); await go(a, b); const space = [...server.spaces.values()][0], own = await half(), mine = b.v.account.holders.find((h) => h.me)!.id, dev = b.v.devOf(mine)!;
  const allowed = async () => { assert.ok((await b.e.run({ do: 'ringHere' })).key?.length); const d = await b.e.run({ do: 'ringHere', at: own.at }); assert.ok(d.ok && d.token, 'the phone gets what it looks with'); return d.token!; }, token = await allowed(); await go(b, a);
  const agenda = async (): Promise<Agenda> => { let x: Agenda | undefined; const stop = b.e.agenda((y) => { x = y; }); await quiet(); stop(); return x!; }, left = async () => { const l = space.lists.get(dev); return l && { n: l.n, long: l.body.length, body: l.body, ...await own.open(l.body) }; };
  /** The phone looks, with its token alone. `sign`: it says that it opened the last one. */
  const looks = (after: number, sign?: string) => server.transport().call('left', { after, got: sign ? unb64(sign) : new Uint8Array(0) }, token) as Promise<{ n: number; body?: Uint8Array }>;
  const rings = () => (a.e.store.find(`holder:${mine}`) as (Thing & { rings?: string[] }) | undefined)?.rings, names = (l: { agenda: { entries: { title: string; at: number }[] } } | undefined) => l?.agenda.entries.map((e) => `${new Date(e.at + 19_800_000).toISOString().slice(5, 16)} ${e.title}`);
  return { t, a, b, go, quiet, space, agenda, left, looks, rings, names, dev, mine, own, allowed };
}
const task = (what: string, time: string) => A('task', { what, day: 'tomorrow', time });
const waits = async (w: { t: { now: number }; go(...d: unknown[]): Promise<void>; a: unknown }, ms: number) => { w.t.now += ms; await w.go(w.a); };

test('what a browser sets, moves, ticks off or takes the day from while the phone\'s app is closed is left for the phone, just as its own page would have it', async () => {
  const w = await town(), { a, b, go, left, names, agenda } = w; await a.say('Call the bank tomorrow at 6 pm', task('call the bank', '18:00')); await a.say('Buy stamps tomorrow at 5 pm', task('buy stamps', '17:00')); await go(a, b); b.d.cut = true; const id = (n: RegExp) => a.e.store.things('task').find((x) => n.test(x.name))!.id;
  await a.say('Open the window tomorrow at 7 pm', task('open the window', '19:00')); await go(a); assert.deepEqual(names(await left()), ['12-18T17:00 Buy stamps', '12-18T18:00 Call the bank', '12-18T19:00 Open the window']);
  await a.e.run({ do: 'move', id: id(/bank/), day: '2026-12-18', at: '20:00' }); await go(a); assert.deepEqual(names(await left()), ['12-18T17:00 Buy stamps', '12-18T19:00 Open the window', '12-18T20:00 Call the bank']);
  await a.e.run({ do: 'tick', id: id(/stamps/), done: true }); await a.e.run({ do: 'move', id: id(/window/), day: null }); await go(a); const l = (await left())!; assert.deepEqual(names(l), ['12-18T20:00 Call the bank']); assert.ok(l.agenda.over.includes(id(/stamps/)), 'and its notice goes');
  b.d.cut = false; await go(b); const own = await agenda(); assert.deepEqual(l.agenda.entries, own.entries, 'word for word what the phone reckons itself'); assert.deepEqual(l.agenda.over, own.over);
});
test('the server gets one locked piece whose length grows in steps, wakes the phone only then, and nothing readable stands in it', async () => {
  const { a, b, go, left, space, dev } = await town(); space.woken.length = 0; b.d.cut = true; await a.say('Call the bank tomorrow at 6 pm', task('call the bank', '18:00')); await go(a); const l = (await left())!;
  assert.equal((l.long - 86) % LIST_STEP, 16); assert.ok(!/bank|remind/i.test(Buffer.from(l.body).toString('latin1'))); assert.deepEqual(space.woken, [{ dev, soon: false }], 'tomorrow evening a sleeping phone need not be woken for');
  await a.e.run({ do: 'move', id: a.e.store.things('task')[0].id, day: '2026-12-17', at: '12:00' }); await go(a); assert.deepEqual(space.woken.at(-1), { dev, soon: true }); assert.equal(space.woken.length, 2);
  await a.e.run({ do: 'move', id: a.e.store.things('task')[0].id, day: '2026-12-19', at: '12:00' }); await go(a); assert.deepEqual(space.woken.at(-1), { dev, soon: true }, 'nor may the old hour ring');
});
test('what is no news for the phone leaves nothing: a note, a ring that has passed, and a second look at the same', async () => {
  const w = await town(), { t, a, b, go, left, looks } = w; b.d.cut = true; await a.say('Call the bank tomorrow at 6 pm', task('call the bank', '18:00')); await a.say('Buy stamps tomorrow at 5 pm', task('buy stamps', '17:00')); await go(a); const l = (await left())!; assert.ok((await looks(0)).body); await looks(l.n, l.got); await waits(w as never, 5000);
  await a.e.run({ do: 'write', text: 'Nothing that rings' }); await go(a); assert.equal((await left())!.n, l.n); t.now = ist('2026-12-18T17:30'); a.e.tick(); await go(a); assert.equal((await left())!.n, l.n, 'the first of the two has rung');
});
test('what repeats is written three weeks ahead and a day further on every day, so an app that is never opened goes on ringing', async () => {
  const w = await town(), { t, a, b, go, left, looks } = w, far = (l: Left) => Math.max(...l.agenda.entries.map((e) => e.at)); b.d.cut = true; await a.say('BP tablet at 9 am every day'); await go(a); const first = (await left())!; await looks(first.n, first.got); await waits(w as never, 5000);
  t.now = ist('2026-12-18T10:00'); a.e.tick(); await go(a); const next = (await left())!; assert.ok(next.n > first.n); assert.equal(far(next) - far(first), 864e5);
});
test('a list says what its writer had read, so a phone that knows more by itself does not go back behind that', async () => {
  const w = await town(), { a, b, go, left, agenda, names } = w; await a.say('Call the bank tomorrow at 6 pm', task('call the bank', '18:00')); await a.say('Buy stamps tomorrow at 5 pm', task('buy stamps', '17:00')); await go(a, b); b.d.cut = true;
  const id = b.e.store.things('task').find((x) => /bank/.test(x.name))!.id; await b.e.run({ do: 'tick', id, done: true }); await b.e.idle(); await a.say('Open the window tomorrow at 7 pm', task('open the window', '19:00')); await go(a); const old = (await left())!, own = (await agenda()).seen!, me = b.e.store.device;
  assert.ok(names(old)!.some((x) => /bank/.test(x)), 'the browser cannot know'); assert.ok(old.seen[me] < own[me], 'and the phone sees that it did not'); assert.ok(old.seen[a.e.store.device] > own[a.e.store.device]);
  // What the phone had not sent comes after all, and then the list is right and knows all of it.
  b.d.cut = false; await go(b, a); await waits(w as never, 61_000); const next = (await left())!; assert.deepEqual(names(next), ['12-18T17:00 Buy stamps', '12-18T19:00 Open the window']); for (const [d, at] of Object.entries((await agenda()).seen!)) assert.ok((next.seen[d] ?? '') >= at || d === a.e.store.device, d);
});
test('one that the phone did not take is left anew once its writer has read more, although the same rings in it', async () => {
  const w = await town(), { a, b, go, left, looks } = w; await go(a, b); b.d.cut = true; await b.e.run({ do: 'write', text: 'Only on the phone so far' }); await b.e.idle(); await a.say('Call the bank tomorrow at 6 pm', task('call the bank', '18:00')); await go(a); const l = (await left())!; await looks(l.n);
  await waits(w as never, 90_000); assert.equal((await left())!.n, l.n, 'nothing new was read'); b.d.cut = false; await go(b, a); await waits(w as never, 90_000); const next = (await left())!; assert.ok(next.n > l.n); assert.equal(next.got, l.got); assert.ok(next.seen[b.e.store.device] > l.seen[b.e.store.device]);
});
test('a medicine told in a browser is on the closed phone, and the browser goes quiet for it only when the phone has shown that it opened the list', async () => {
  const w = await town(), { a, b, go, left, looks, rings, space, mine } = w; b.d.cut = true; const key = new Uint8Array(65).fill(4); await a.e.run({ do: 'ringHere', at: { url: 'https://fcm.googleapis.com/fcm/send/two', key: (await half()).at.key, auth: key.slice(0, 16) }, page: 'https://app.example/' }); await go(a); const tries = space.reminders.get(0)?.size ?? 0;
  await a.say('BP tablet at 9 am every day'); await go(a); const l = (await left())!, { id } = [...a.e.store.things('rhythm')][0]; assert.equal(l.agenda.entries[0].locked, 'Tablet, 09:00'); assert.deepEqual(rings(), []); const both = space.reminders.get(0)!.size; assert.ok(both > tries, 'until then the browser rings for it');
  await looks(l.n, b64(new Uint8Array(16).fill(7))); await waits(w as never, 5000); assert.deepEqual(rings(), [], 'a sign that somebody made up'); assert.equal(space.reminders.get(0)!.size, both);
  await looks(l.n, l.got); await waits(w as never, 31_000); assert.deepEqual(rings(), [`${id}@09:00`]); await go(a); assert.equal(space.reminders.get(0)?.size ?? 0, tries); assert.ok(a.e.store.find(`holder:${mine}`)?.name, 'the phone keeps its name');
  // Opened, the phone finds nothing to add. Stopped in the browser, it is off the list and off the phone's word.
  b.d.cut = false; const before = b.e.store.seen.get(b.e.store.device); await go(b); assert.equal(b.e.store.seen.get(b.e.store.device), before); b.d.cut = true; await a.e.run({ do: 'stop', id }); await go(a); const off = (await left())!; assert.deepEqual(off.agenda.entries, []); assert.ok(off.agenda.over.length);
});
test('a dose marked in the browser before its hour is not on the list, and neither is its second ring when it is marked after the first', async () => {
  const { t, a, b, go, left } = await town(); await a.say('BP tablet at 9 am every day'); await go(a, b); b.d.cut = true; const day = async (d: string) => (await left())!.agenda.entries.filter((e) => e.about?.startsWith(`dose@${d}`)).length, dose = (d: string) => a.e.store.between(d, d).find((h) => h.act === 'do' && h.slot)!.id;
  t.now = ist('2026-12-18T08:00'); a.e.tick(); await go(a); assert.equal(await day('2026-12-18'), 2); await a.e.run({ do: 'tick', id: dose('2026-12-18'), done: true }); await go(a); assert.equal(await day('2026-12-18'), 0);
  t.now = ist('2026-12-19T09:10'); a.e.tick(); await go(a); await a.e.run({ do: 'tick', id: dose('2026-12-19'), done: true }); await go(a); const l = (await left())!; assert.equal(await day('2026-12-19'), 0); assert.ok(l.agenda.over.some((x) => x.startsWith('dose@2026-12-19T09:00')), 'and the notice that lies there goes'); assert.equal(await day('2026-12-20'), 2);
});
test('the hour is that of the place where the phone is', async () => {
  const { a, b, go, left, agenda } = await town('Europe/London'); await a.say('Call the bank tomorrow at 6 pm', task('call the bank', '18:00')); await go(a); const l = (await left())!; assert.equal(new Date(l.agenda.entries[0].at).toISOString(), '2026-12-18T18:00:00.000Z'); await go(b); assert.deepEqual(l.agenda.entries, (await agenda()).entries);
});
test('a phone that may not ring any more gets no list, until it may again', async () => {
  const { a, b, go, left, space, dev, allowed } = await town(); await a.say('Call the bank tomorrow at 6 pm', task('call the bank', '18:00')); await go(a); const { n } = (await left())!; assert.ok(!('focus' in (await left())!.agenda));
  await b.e.run({ do: 'ringHere', at: null }); assert.equal(space.push.get(dev), null); await go(b, a); await a.say('Buy stamps tomorrow at 5 pm', task('buy stamps', '17:00')); await go(a); assert.equal((await left())!.n, n);
  await allowed(); await go(b, a); assert.equal((await left())!.agenda.entries.length, 2);
});
