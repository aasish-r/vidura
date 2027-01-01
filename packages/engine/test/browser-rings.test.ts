// What rings in a browser that is closed (#67): two whole engines and a server. The test holds the other half of the browser's key, and reads what waits as that browser would.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import type { Act } from './old-act.ts';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { TO_THE_MINUTE } from '@vidura/sync/to-the-minute';
import { agendaOf } from '../src/agenda.ts';
import { browsers, message } from '../src/browser-rings.ts';
import { createEngine } from './ai.ts';
import { meeting } from './meeting.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), ist = (s: string) => Date.parse(`${s}:00+05:30`), CURVE = { name: 'ECDH', namedCurve: 'P-256' } as const, utf8 = (s: string) => new TextEncoder().encode(s);
/** A browser cannot keep a key behind a finger, and its place in the vault says so: by that a phone's app is known. */
const wallet = (web: boolean): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); }, ...(web ? { drop: async (w: string) => { kept.delete(w); } } : {}) }; }, URL1 = 'https://fcm.googleapis.com/fcm/send/one';
/** A browser's own half: it opens what was locked to it. */
async function subscription() {
  const pair = await crypto.subtle.generateKey(CURVE, true, ['deriveBits']) as CryptoKeyPair, key = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16));
  const hkdf = async (s: BufferSource, salt: BufferSource, info: BufferSource, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', s, 'HKDF', false, ['deriveBits']), n * 8)), join = (...a: Uint8Array[]) => new Uint8Array(a.flatMap((x) => [...x]));
  return { at: { url: URL1, key, auth }, async open(body: Uint8Array) {
    const b = new Uint8Array(body), salt = b.slice(0, 16), pub = b.slice(21, 86), shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', pub, CURVE, false, []) }, pair.privateKey, 256), ikm = await hkdf(shared, auth, join(utf8('WebPush: info\0'), key, pub), 32);
    const cek = await hkdf(ikm, salt, utf8('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(ikm, salt, utf8('Content-Encoding: nonce\0'), 12), plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), b.slice(86)));
    return (JSON.parse(new TextDecoder().decode(plain.slice(0, plain.lastIndexOf(2)))) as { notification: { title: string; body?: string; navigate: string; tag: string } }).notification;
  } };
}
const open: { stop(): void }[] = []; after(() => { for (const e of open) e.stop(); setTimeout(() => { process.exit(); }, 2000).unref(); });      // one that was shut out waits on in the clockwork of the test. Not at once: until Node has written down what failed, the end of this would say that all is well
async function town(kinds: ('web' | 'phone')[] = ['web', 'web'], zones = ['Asia/Kolkata', 'Asia/Kolkata']) {
  const t = { now: ist('2026-12-17T10:00') }, server = new MemoryServer(() => t.now), m = meeting();
  const make = async (kind: 'web' | 'phone', zone: string) => {
    const d = { acts: undefined as Act[] | undefined, /** What the AI gives for a medicine. */ road: undefined as object[] | undefined, cut: false, calls: [] as string[] }, sql = kind === 'phone' ? nodeSql() : undefined, seeds = wallet(kind === 'web'), transport = server.transport((call, _, after) => { m.heard(call, after); if (!after) d.calls.push(call); if (d.cut) throw new Offline('cut'); });
    const clockwork = { now: () => t.now, random: () => 0.5, after: () => 0, cancel: () => {} }, wait = m.waits();
    const e = createEngine({ medicines: true, clock: () => ++t.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, locale: 'en-IN', place: () => ({ kind }), ...(sql ? { sql } : {}), relay: async (job: string) => (job === 'act' && d.road ? { ok: true, out: { acts: d.road, sure: true } } : job === 'understand' && d.acts ? { ok: true, out: { acts: d.acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never, joins: { base: 'https://app.example', host: 'app.example', name: kind, seeds, transport, clockwork, wait, post: (async () => { throw new Offline('none'); }) as never, send: async () => ({}) } });
    open.push(e); const v = await e.vault({ seeds, host: 'app.example', transport, clockwork, wait }); return { d, e, v, sql, med: async (s: string, act: object) => { d.road = [{ do: 'task', medicine: 'yes', ...act }]; const x = await e.say(s); d.road = undefined; await e.idle(); return x; }, say: async (s: string, ...acts: Act[]) => { d.acts = acts.length ? acts : undefined; const x = await e.say(s); await e.idle(); return x; } };
  };
  const a = await make(kinds[0], zones[0]), b = await make(kinds[1], zones[1]); await a.v.account.begin(server.invite()); await a.v.go(); const paper = await a.v.account.newPaper(); await a.v.account.wroteDown();
assert.ok(await b.v.account.enterWithPaper(paper)); type Dev = typeof a;
  // Quiet is when nobody has asked the server for a while. After a fixed time it was not, on a busy machine: one test failed there in 5 of 11 runs (1 January 2027).
  const quiet = async () => { const asked = () => a.d.calls.length + b.d.calls.length; for (let i = 0, was = asked(), most = was + 60; i < 60 && was < most; i++) { await new Promise((r) => { setTimeout(r, 2); }); if (asked() !== was) { was = asked(); i = 0; } } }, go = async (...ds: Dev[]) => { for (let i = 0; i < 2; i++) for (const d of ds) { await d.v.go().catch(() => {}); await d.e.idle(); } await quiet(); };
  await a.e.run({ do: 'connect', source: 'model', on: true }); await go(a, b); const space = [...server.spaces.values()][0];
  /** What waits for this browser, opened. */
  const waits = async (of: Awaited<ReturnType<typeof subscription>>, dev = 0) => Promise.all([...space.reminders.get(dev) ?? []].map(async ([, r]) => ({ when: r.at, ring: await of.open(r.body) }))).then((x) => x.filter((r) => r.ring.title !== 'This is how I ring.').sort((p, q) => p.when - q.when).map((r) => ({ at: new Date(r.when * 1000 + 19_800_000).toISOString().slice(5, 16), ...r.ring })));
  return { t, a, b, go, quiet, space, waits, paper };
}
const bank = [A('task', { what: 'call the bank', day: 'tomorrow', time: '18:00' })];
const allowed = async (d: { e: ReturnType<typeof createEngine> }, s: Awaited<ReturnType<typeof subscription>>) => { const k = await d.e.run({ do: 'ringHere' }); assert.ok(k.ok && !!k.key?.length); assert.ok((await d.e.run({ do: 'ringHere', at: s.at, page: 'https://app.example/' })).ok); };

test('a browser that was allowed to ring leaves its hours at the server, locked; and one moved or done on another device follows, while the browser is closed', async () => {
  const { a, b, go, space, waits } = await town(), s = await subscription(); await allowed(a, s); assert.equal(space.reminders.get(0)?.size, 1, 'one ring at once, to try it'); space.reminders.delete(0);
  await a.say('Call the bank tomorrow at 6 pm', ...bank); await go(a); const one = await waits(s); assert.deepEqual(one.map((r) => [r.at, r.title]), [['12-18T18:00', 'Call the bank']]); const { id } = a.e.store.things('task')[0]; assert.equal(one[0].navigate, `https://app.example/#ring=${encodeURIComponent(JSON.stringify({ to: 'task', id }))}`);
  const raw = JSON.stringify([...space.reminders.get(0)!.values()].map((r) => new TextDecoder().decode(r.body))); assert.ok(!/bank|18:00/i.test(raw));
  await go(b); a.d.cut = true; await go(a); await b.e.run({ do: 'move', id, day: '2026-12-18', at: '19:00' }); await go(b); assert.deepEqual((await waits(s)).map((r) => [r.at, r.title]), [['12-18T19:00', 'Call the bank']]);
  await b.e.run({ do: 'tick', id, done: true }); await go(b); assert.deepEqual(await waits(s), []);
  // The one that was closed knows only of 18:00. It hears first what happened, and puts nothing back.
  a.d.calls.length = 0; await a.e.run({ do: 'write', text: 'Said without a connection' }); await go(a); assert.deepEqual(await waits(s), []); a.d.cut = false; await go(a); assert.deepEqual(await waits(s), []); assert.ok(!a.d.calls.includes('remind') || a.d.calls.indexOf('pull') < a.d.calls.indexOf('remind'));
});
// The owner, 1 January 2027: a ring in Chrome says what it is about. So the words lie at our server, and whoever holds all that it has must learn nothing from them.
test('our server and its maker learn no word of a ring, not by its length, its name or its bytes; the browser shows them', async () => {
  const { a, go, space, waits } = await town(), s = await subscription(), names = ['x', 'Call the bank', 'माँ को फ़ोन करना', `Ask Asha about ${'the loan, '.repeat(9)}please`, 'Say "no" to \\ 🙂🙂🙂']; await allowed(a, s); space.reminders.delete(0);
  for (const [i, what] of names.entries()) await a.say(what, A('task', { what, day: 'tomorrow', time: `1${i}:00` })); await a.med('Sertraline', { name: 'Sertraline', times: ['20:00'], day: '2026-12-18', until: '2026-12-18' }); await go(a);
  const all = await waits(s), there = [...space.reminders.get(0)!]; assert.deepEqual(all.map((r) => [r.title.toLowerCase(), r.body]), [...names.map((n, i) => [n.toLowerCase(), `1${i}:00`]), ['medicine, 20:00', 'Sertraline'], ['medicine, 20:00', 'Sertraline']]);
  assert.equal(there.length, names.length + 2); assert.deepEqual([...new Set(there.map(([, r]) => r.body.length))], [1127], 'one length for all');
  const raw = there.map(([id, r]) => `${id} ${r.at} ${Buffer.from(r.body).toString('utf8')} ${Buffer.from(r.body).toString('latin1')}`).join(' '); for (const w of ['bank', 'loan', 'फ़ोन', 'Sertraline', 'Medicine', 'title', 'app.example']) assert.ok(!raw.includes(w), w);
  // The same words twice are not the same bytes, so two days cannot be held against each other.
  const [one, two] = there.filter(([, r]) => r.at % 86_400 === (Date.parse('2026-12-18T14:30:00Z') / 1000) % 86_400 || r.at % 86_400 === (Date.parse('2026-12-18T15:00:00Z') / 1000) % 86_400).map(([, r]) => Buffer.from(r.body).toString('hex')); assert.ok(one && two && one !== two && one.slice(0, 32) !== two.slice(0, 32));
  // Somebody guesses the words right, and everything else in the text too. Without the salt, which lies among the locked records, the number of the hour does not say that the guess is right.
  const words = agendaOf(a.e.ctx()).entries.filter((e) => e.title === 'Call the bank'), rings = browsers(a.e.ctx())[0].rings; assert.equal(words.length, 1); const [e] = words, at = Math.floor(e.at / 1000), text = message(e, rings), number = async (salt: string) => new DataView(await crypto.subtle.digest('SHA-256', utf8(`${salt}${e.id} ${at} ${text}`))).getUint32(0), ids = there.map(([id]) => id);
  assert.ok(ids.includes(await number(`${rings.salt} `)), 'the guess is right, and with the salt it would show'); for (const salt of ['', ' ', 'undefined ']) assert.ok(!ids.includes(await number(salt)));
});
test('a name that is too long is cut and the cut shows, and it rings: also in Hindi, in signs that take more room in the text, and for a tablet', async () => {
  const { a, go, space, waits } = await town(), s = await subscription(); await allowed(a, s); space.reminders.delete(0); const names = ['फ़ोन करना '.repeat(60).trim(), `"\\${'"'.repeat(900)}`, 'word '.repeat(300).trim()];
  a.e.change(() => a.e.store.commit(a.e.ctx().w.me, names.flatMap((name, i) => [{ id: `t${i}`, role: 'task', name, by: a.e.ctx().w.me, via: 'said', made: '2026-12-17T09:00', state: 'open' }, { id: `plan:t${i}`, act: 'do', by: a.e.ctx().w.me, via: 'said', thing: `t${i}`, state: 'planned', effects: [], when: { day: '2026-12-18', start: `2026-12-18T1${i}:00`, minutes: 30 } }]) as never)); await go(a);
  const all = await waits(s); assert.equal(all.length, 3); for (const [i, r] of all.entries()) { assert.ok(r.title.endsWith('…') && r.title.length > 60, r.title); assert.ok(names[i].startsWith(r.title.slice(0, -1).trimEnd())); assert.equal(r.body, `1${i}:00`, 'its hour stays'); }
  assert.deepEqual([...new Set([...space.reminders.get(0)!.values()].map((r) => r.body.length))], [1127]);
  const r = browsers(a.e.ctx())[0].rings, pill = JSON.parse(message({ id: 'd', about: 'dose@2026-12-18T08:00#m', at: 1, until: 2, title: 'Tablet, 08:00', locked: 'Tablet, 08:00', body: `Amma: ${'Methyl'.repeat(300)}` }, r)).notification; assert.equal(pill.title, 'Tablet, 08:00'); assert.match(pill.body, /^Amma: Methyl.*…$/);
});
test('what has just had its hour, and the ring to try it, may be on their way still: a device that looks then does not take them off the server, unless they are done by now', async () => {
  const { t, a, b, go, space, waits } = await town(), s = await subscription(); await allowed(a, s); await a.say('Call the bank tomorrow at 6 pm', ...bank); await a.say('Pay the rent tomorrow at 5 pm', A('task', { what: 'pay the rent', day: 'tomorrow', time: '17:00' })); await go(a, b);
  assert.equal(space.reminders.get(0)?.size, 3, 'the ring to try it waits beside the two'); const change = async (d: Town['a'], text: string) => { await d.e.run({ do: 'write', text }); await d.say('Call Meera tomorrow at 9 pm', A('task', { what: text, day: 'tomorrow', time: '21:00' })); await go(d); };
  t.now = ist('2026-12-18T17:01'); await go(b); await change(b, 'call Meera'); assert.deepEqual((await waits(s)).map((r) => r.at), ['12-18T17:00', '12-18T18:00', '12-19T21:00']);
  await b.e.run({ do: 'tick', id: b.e.store.things('task').find((x) => /rent/i.test(x.name))!.id, done: true }); await go(b); assert.deepEqual((await waits(s)).map((r) => r.at), ['12-18T18:00', '12-19T21:00'], 'done: it is not to ring');
});
test('it rings at its own minute, also one that is a minute or two away; turned off, our server is told of no hour more finely than five minutes', async () => {
  const { t, a, go, space, waits } = await town(), s = await subscription(), mine = a.v.account.holders.find((h) => h.me)!.id, old = `bell:${mine}`; if (TO_THE_MINUTE) a.e.store.commit('meera', [{ id: old, role: 'service', name: 'bell', by: 'meera', via: 'said', made: '2026-12-17T09:00' } as never]); await allowed(a, s); assert.equal(!!a.e.store.find(old), !TO_THE_MINUTE, 'what a version from before left of this browser is gone');
  for (const [i, at] of ['10:01', '10:02', '10:04', '10:07'].entries()) await a.say(`Remind me ${i}`, A('task', { what: `thing ${i}`, day: 'today', time: at })); await go(a); const there = (await waits(s)).map((r) => [r.at, r.title]);
  if (TO_THE_MINUTE) assert.deepEqual(there, [['12-17T10:01', 'Thing 0'], ['12-17T10:02', 'Thing 1'], ['12-17T10:04', 'Thing 2'], ['12-17T10:07', 'Thing 3']]);
  else assert.deepEqual(there, [['12-17T10:05', 'Thing 3']], 'the nearer ones ring only from an open page (packages/phone/src/open-rings.ts)');
  assert.ok(t.now < ist('2026-12-17T10:01')); assert.ok(space.reminders.get(0)!.size === there.length + 1, 'and the ring to try it'); assert.ok([...space.reminders.get(0)!.values()].every((r) => r.at % (TO_THE_MINUTE ? 60 : 300) === 0));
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
// ---- medicines. One hour that rings after the tablet was taken could make somebody take a second one, and one that is silent although it was promised is a tablet missed.
const PILL = 'Remind me to take Thyronorm at 7 am every day', of = (d: { e: ReturnType<typeof createEngine> }, day: string) => `${[...d.e.store.things('rhythm')].find((x) => x.state !== 'dropped' && !!x.rule)!.id}@${day}`, CANNOT = /cannot ring/, WHEN = ['12-18T07:00', '12-18T07:30'];
type Town = Awaited<ReturnType<typeof town>>; const on = async (t: Town, s: Awaited<ReturnType<typeof subscription>>, day: string) => (await t.waits(s)).filter((r) => r.at.startsWith(day)).map((r) => r.at), line = async (d: Town['a'], id: string) => (await d.e.once('turn', { id })).line ?? '';
/** Two browsers, and Thyronorm at seven every day. The first one may ring and is closed afterwards. */
async function pill(kinds?: ('web' | 'phone')[]) { const t = await town(kinds), s = await subscription(); await t.a.e.run({ do: 'ringing', ring: 'yes' }); await allowed(t.a, s); const said = await t.a.say(PILL); await t.go(t.a, t.b); return { ...t, s, said }; }

test('a medicine rings in a browser, twice for each tablet and says which tablet, for three weeks, and then it asks to be opened', async () => {
  const l = await pill(), all = await l.waits(l.s); assert.doesNotMatch(l.said.line ?? '', CANNOT); assert.deepEqual(all.slice(0, 2).map((r) => [r.at, r.title, r.body]), WHEN.map((at) => [at, 'Medicine, 07:00', 'Thyronorm'])); assert.equal(all[0].tag, all[1].tag, 'the second takes the place of the first');
  assert.equal(all.length, 21 * 2 + 1); assert.deepEqual(all.slice(-1).map((r) => [r.at, r.title]), [['01-07T08:30', 'Open Vidura once, so that I can go on reminding you.']]); assert.ok(all.slice(0, -1).every((r) => r.body === 'Thyronorm'));
});
test('taken, left out, moved or stopped on another device: it does not ring in the browser that is closed. An Undo of that lets it ring again', async () => {
  const D = '2026-12-18', l = await pill(), { a, b, go, t, s } = l; a.d.cut = true; assert.deepEqual(await on(l, s, '12-18'), WHEN);
  // Before its hour, between its two rings, and long after.
  const early = await b.e.run({ do: 'tick', id: of(b, D), done: true }); await go(b); assert.deepEqual(await on(l, s, '12-18'), []); assert.deepEqual(await on(l, s, '12-19'), ['12-19T07:00', '12-19T07:30'], 'the next day rings');
  assert.ok((await b.e.run({ do: 'undo', change: early.change! })).ok); await go(b); assert.deepEqual(await on(l, s, '12-18'), WHEN);
  t.now = ist(`${D}T07:10`); b.e.tick(); await b.e.run({ do: 'tick', id: of(b, D), done: true }); await go(b); assert.deepEqual(await on(l, s, '12-18'), [], 'the second ring of a tablet that was taken after the first');
  await b.e.run({ do: 'move', id: of(b, '2026-12-19'), day: '2026-12-19', at: '09:00' }); await go(b); assert.deepEqual(await on(l, s, '12-19'), ['12-19T09:00', '12-19T09:30']);
  assert.ok((await b.e.run({ do: 'stop', id: of(b, D).split('@')[0] })).ok); await go(b); assert.deepEqual(await l.waits(s), [], 'stopped');
  // The one that was closed comes back and has not heard of anything yet: it puts none of it back.
  a.d.cut = false; a.e.tick(); await go(a); assert.deepEqual(await l.waits(s), []);
});
test('marked in the browser that rings, or in another one that rings as well: neither of them rings for it any more', async () => {
  const l = await pill(), other = await subscription(); await l.b.e.run({ do: 'ringing', ring: 'yes' }); await allowed(l.b, other); await l.go(l.a, l.b); const dev = l.b.v.account.dev; assert.deepEqual((await l.waits(other, dev)).slice(0, 2).map((r) => r.at), WHEN);
  await l.a.e.run({ do: 'tick', id: of(l.a, '2026-12-18'), done: true }); await l.go(l.a); for (const [s, d] of [[l.s, 0], [other, dev]] as const) assert.deepEqual((await l.waits(s, d)).slice(0, 1).map((r) => r.at), ['12-19T07:00']);
});
test('a page does not promise a medicine that nobody would wake it for: no leave, a leave that was refused, or a leave without a place at the server', async () => {
  const { a, go } = await town(), said = await a.say(PILL); assert.match(await line(a, said.id), CANNOT, 'nobody knows yet'); await a.e.run({ do: 'ringing', ring: 'ask' }); assert.doesNotMatch(await line(a, said.id), CANNOT); assert.equal((await a.e.once('offer', { turn: said.id, device: { ring: 'ask' } })).offer?.key, 'ring', 'the question stands under it');
  await a.e.run({ do: 'ringing', ring: 'no' }); assert.match(await line(a, said.id), /Notifications are off/); await a.e.run({ do: 'ringing', ring: 'yes' }); assert.match(await line(a, said.id), CANNOT, 'allowed, and the server does not know where it is'); const s = await subscription(); await allowed(a, s); await go(a); assert.doesNotMatch(await line(a, said.id), CANNOT);
  await a.e.run({ do: 'ringHere', at: null }); assert.match(await line(a, said.id), CANNOT);
});
test('beside the app on a phone the tablet rings there and not in the browser, once that phone knows of it. Before that, and where the phone may not ring, the browser does', async () => {
  const l = await pill(['web', 'phone']), { a, b, go, s, t } = l, quiet = 'Your phone app rings for it, and this browser stays quiet.', first = async () => (await l.waits(s)).slice(0, 1).map((r) => r.at);
  // The phone has said nothing, as one that is from before this: it may ring, so the browser does not.
  assert.deepEqual(await first(), []); assert.match(await line(a, l.said.id), /Your phone app rings for it, once it has heard of it, at the latest when you open it there\.$/);
  await b.e.run({ do: 'ringing', ring: 'no' }); await go(b, a); assert.deepEqual(await first(), ['12-18T07:00'], 'its notifications are off'); assert.doesNotMatch(await line(a, l.said.id), /phone app/);
  await b.e.run({ do: 'ringing', ring: 'yes' }); await go(b); assert.deepEqual(await first(), [], 'and on again, while the browser is closed'); await go(a); assert.ok((await line(a, l.said.id)).endsWith(quiet));
  // A second medicine, told in the browser while the phone is closed: nobody else knows of it.
  b.d.cut = true; await a.say('BP tablet at 9 am every day'); await go(a); assert.deepEqual(await first(), ['12-18T09:00']); b.d.cut = false; await go(b, a); assert.deepEqual(await first(), []);
  // Nothing has come from that phone for as long as a phone rings by itself.
  b.d.cut = true; t.now += 22 * 864e5; a.e.tick(); await go(a);
  // waits: on a busy machine the ring reaches the server up to a tenth of a second after everything else is quiet. Two runs in 24 looked before it (31 December 2026).
  for (let i = 0; i < 100 && !(await first()).length; i++) await new Promise((r) => { setTimeout(r, 50); }); assert.equal((await first()).length, 1);
});
test('a change to a medicine that the phone rings for: the answer does not say that the phone rings for it before it was opened there', async () => {
  const later = /Your phone app rings for it, once it has heard of it, at the latest when you open it there\.$/, D = '2026-12-17', M = { name: 'Metformin', times: ['20:00'] };
  for (const [what, first, then] of [['for today', {}, { times: ['21:30'], one: true, day: D, until: D }], ['from Sundays to every day', { every: 'week', on: [0] }, { every: 'day' }], ['a later end', { until: '2026-12-19' }, { every: 'day', until: '2027-02-19' }]] as const) {
    const { a, b, go } = await town(['web', 'phone']), s = await subscription(); await b.e.run({ do: 'ringing', ring: 'yes' }); await a.e.run({ do: 'ringing', ring: 'yes' }); await allowed(a, s); const said = await b.med('Metformin', { ...M, ...first }); await go(b, a, b, a);
    assert.match((await a.e.once('turn', { id: said.id }))!.line!, /and this browser stays quiet\.$/, `${what}: the phone names it, so it has heard of it`); b.d.cut = true; let r = await a.med(what, { id: 'M1', ...then }); if (r.state === 'asking') { assert.equal(r.question?.options[0].key, 'daily', what); await a.e.run({ do: 'choose', turn: r.id, key: 'daily' }); r = await a.e.once('turn', { id: r.id }) as typeof r; } assert.equal(r.state, 'done', what); assert.match(r.line!, later, what); await go(a); assert.match((await a.e.once('turn', { id: r.id }))!.line!, later, what);
  }
});
test('our server is left nothing that lies more than three weeks ahead: no medicine, no task, no last day; the phone has them, and no answer in the browser speaks of a ring', async () => {
  const { t, a, go, space, waits } = await town(), s = await subscription(); await a.e.run({ do: 'ringing', ring: 'yes' }); await allowed(a, s); await go(a);
  const said = [await a.med('the vaccination', { name: 'Vaccine', times: ['09:00'], day: '2027-01-26', until: '2027-01-26' }), await a.med('the injection', { name: 'B12', times: ['09:00'], every: 'month', day: '2027-01-20' }), await a.say('Call the bank on 26 January at 6 pm', A('task', { what: 'call the bank', day: '2027-01-26', time: '18:00' }))]; a.e.change(() => a.e.store.commit(a.e.ctx().w.me, [{ id: 'tax', role: 'task', name: 'Pay the tax', by: a.e.ctx().w.me, via: 'said', made: '2026-12-17T10:00', state: 'open', due: { day: '2027-03-15' } } as never])); await go(a);
  assert.deepEqual(await waits(s), []); assert.ok([...space.reminders.get(0)?.values() ?? []].every((r) => r.at * 1000 < t.now + 22 * 864e5)); const c = a.e.ctx(), phone = agendaOf({ ...c, place: { kind: 'phone' } }).entries; assert.ok(phone.filter((e) => e.at > t.now + 22 * 864e5).length >= 5, 'a phone holds them');
  for (const x of said) { assert.equal(x.state, 'done'); const now = await line(a, x.id); assert.doesNotMatch(now, /remind you|ring/i); assert.notEqual((await a.e.once('offer', { turn: x.id, device: { ring: 'ask' } })).offer?.key, 'ring', 'and it is not asked for leave with that hour'); }
  // Once it is near enough it waits there.
  t.now = ist('2027-01-06T10:00'); a.e.tick(); await go(a); assert.deepEqual((await waits(s)).filter((r) => r.title.startsWith('Medicine')).map((r) => r.at), ['01-20T09:00', '01-20T09:30', '01-26T09:00', '01-26T09:30']);
});
test('more hours than the server takes for one browser: the nearest wait there, and after them the line to open Vidura', async () => {
  const { a, go, space, waits } = await town(), s = await subscription(); await allowed(a, s); for (const [i, n] of ['Telma', 'Pan', 'Ecosprin', 'Metformin', 'Folic'].entries()) await a.med(n, { name: n, times: [`0${i + 5}:10`, `1${i + 5}:10`] }); await go(a);
  const all = await waits(s); assert.ok(space.reminders.get(0)!.size <= 200, `${space.reminders.get(0)!.size}`); assert.ok(all.length > 180, `${all.length}`); assert.match(all.at(-1)!.title, /^Open Vidura/);
});
test('a page knows whether another device holds the records: only without one may it speak of a tablet while it is out of touch', async () => {
  const l = await town(), { a, b, go } = l, only = async (d: Town['a']) => { let x: unknown; const stop = d.e.status((s) => { x = s.only; }); await new Promise((r) => { setTimeout(r, 20); }); stop(); return x; };
  assert.deepEqual([await only(a), await only(b)], [undefined, undefined]); assert.ok(await a.v.account.unlock(l.paper)); await a.v.account.remove([b.v.account.holders.find((h) => h.me)!.id]); await go(a); assert.equal(await only(a), true); a.d.cut = true; await go(a); assert.equal(await only(a), true); await go(b); assert.equal(await only(b), undefined, 'one that was taken out knows that there is another');
});
// Seen on an emulator on 28 December 2026: the phone wrote down that it rings while the medicine itself was still being written. The card said "I could not write that down", and the medicine was not on the disk.
test('a medicine that is told on the phone is written whole, and then the phone says that it rings for it', async () => {
  const { a, go, quiet } = await town(['phone', 'web']); await a.e.run({ do: 'ringing', ring: 'yes' }); await go(a);
  for (const [n, x] of [PILL, 'BP tablet at 9 am every day'].entries()) {
    const t = await a.say(x); assert.equal(t.state, 'done', t.line); await quiet(); const all = [...a.e.store.things('rhythm')], mine = a.e.store.find(`holder:${a.v.account.holders.find((h) => h.me)!.id}`) as { rings?: string[] } | undefined;
    assert.equal(all.length, n + 1); assert.deepEqual(mine?.rings, all.map((r) => `${r.id}@${r.rule!.at}`).sort()); assert.equal(onDisk(a.sql!), whole(a.e.store), 'the disk holds what is shown');
  }
  // And where nothing is written after it, which would put it right by chance.
  const [r] = [...a.e.store.things('rhythm')];
  a.e.change(() => { a.e.store.commit(a.e.ctx().w.me, [{ ...r, id: 'other', rule: { ...r.rule!, at: '13:00' } } as never]); }); await quiet(); assert.equal(onDisk(a.sql!), whole(a.e.store), 'the one change');
});
test('the hour is that of the place where the browser is, whichever device writes it', async () => {
  const { a, b, go, waits } = await town(['web', 'phone'], ['Asia/Kolkata', 'Europe/London']), s = await subscription(); await allowed(a, s); await a.say('Call the bank tomorrow at 6 pm', ...bank); await go(a, b); const { id } = a.e.store.things('task')[0]; a.d.cut = true;
  await b.e.run({ do: 'move', id, day: '2026-12-18', at: '19:00' }); await go(b); assert.deepEqual((await waits(s)).map((r) => [r.at, r.title]), [['12-18T19:00', 'Call the bank']]);
});
test('it may not ring any more: what waits is dropped, the bell says so, and a new yes brings all of it back', async () => {
  const { a, b, go, space, waits } = await town(), s = await subscription(); await allowed(a, s); await a.say('Call the bank tomorrow at 6 pm', ...bank); await go(a, b); await a.e.run({ do: 'ringHere', at: null }); await go(a, b);
  assert.equal(space.reminders.get(0)?.size ?? 0, 0); assert.match((await a.e.once('bell', {})).notice?.text ?? '', /stopped ringing/); assert.equal((await b.e.once('bell', {})).notice, undefined, 'only where it is so'); await a.e.run({ do: 'ringHere', at: null });
  const again = await subscription(); await allowed(a, again); await go(a); assert.equal((await a.e.once('bell', {})).notice, undefined); assert.deepEqual((await waits(again)).map((r) => r.title), ['Call the bank']);
});
test('a browser that was shut out rings no more, and nobody leaves anything for it', async () => {
  const l = await town(), { a, b, go, space } = l, s = await subscription(); await b.e.run({ do: 'ringHere', at: s.at, page: 'https://app.example/' }); await a.say('Call the bank tomorrow at 6 pm', ...bank); await go(a, b); const dev = b.v.account.dev; assert.ok((space.reminders.get(dev)?.size ?? 0) > 0);
  assert.ok(await a.v.account.unlock(l.paper)); await a.v.account.remove([b.v.account.holders.find((h) => h.me)!.id]); await go(a); assert.equal(space.reminders.get(dev)?.size ?? 0, 0); await a.say('Pay the rent tomorrow at 5 pm', A('task', { what: 'pay the rent', day: 'tomorrow', time: '17:00' })); await go(a); assert.equal(space.reminders.get(dev)?.size ?? 0, 0);
});
