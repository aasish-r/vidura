// The version that people have beside the one that is to go online: two whole engines with one life. Weeks can pass before a phone is updated.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from './old-act.ts';
import type { Happening, Rec } from '@vidura/core';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import * as fc from 'fast-check';
import { readFileSync } from 'node:fs';
import type { Command, Status } from '../src/api.ts';
import type { Host } from '../src/host.ts';
import { createOwn } from './ai.ts';
import { meeting } from './meeting.ts';
import { nodeSql } from './node-sql.ts';
import { online, type Version, version } from './version.ts';

const old = await version(online()), ours: Version = { engine: await import('../src/host.ts'), core: await import('@vidura/core'), at: '' };
/** Fields that take over what an older one said (029, 146). A version that does not know them cannot take them back, so what is done there last on such a record does not hold. No other field may do that:
 *  whoever needs one raises `FORMAT` or finds another way. Once the version that is online knows them, nothing is let off any more. */
const TAKES_OVER = ['did', 'lasts'], schema = readFileSync(`${old.at}/packages/core/src/schema.ts`, 'utf8'), unknown = TAKES_OVER.filter((f) => !new RegExp(`^  ${f}\\?:`, 'm').test(schema));

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), ist = (s: string) => Date.parse(`${s}:00+05:30`), D = '2026-12-18';
function life(v: Version) {
  let now = ist('2026-12-17T10:00'), acts: Act[] | undefined, of = v; const sql = nodeSql();
  const make = (): Host => createOwn({ clock: () => ++now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, relay: async (job: string) => (job === 'understand' && acts ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never }, of.engine.createEngine);
  let e = make(); return {
    get e() { return e; }, get core() { return of.core; }, at(ms: number) { now = ms; e.tick(); }, async say(s: string, ...as: Act[]) { acts = as.length ? as : undefined; const t = await e.say(s); await e.idle(); return t; },
    /** The same disk under another version. One command first, because what was joined by hand is written with the next change. */
    async becomes(x: Version) { await e.run({ do: 'write', text: 'Whatever is said next writes all of it' }); await e.idle(); e.stop(); of = x; e = make(); await e.idle(); },
  };
}
type Life = ReturnType<typeof life>;
const meet = (a: Life, b: Life) => { const x = a.e.store.snapshot(), y = b.e.store.snapshot(); a.e.store.join(y); b.e.store.join(x); a.e.tick(); b.e.tick(); }, face = (l: Life) => l.core.mergeOf(l.e.store as never).face();
/** What a person sees of a record: whether it is there, how it stands, and when. */
const seen = (r: Rec | undefined) => { if (!r || r.gone) return 'gone'; const w = (r as Happening).when; return JSON.stringify([r.state, w?.day, w?.start, w?.minutes, (r as { name?: string }).name, (r as Happening).text]); };
const lies = (l: Life, id: string) => l.e.store.asWritten(id) as unknown as Record<string, unknown> | undefined;
async function pair() {
  const a = life(old), b = life(ours); for (const l of [a, b]) await l.e.run({ do: 'connect', source: 'model', on: true });
  await a.say('Remind me to take Thyronorm at 7 am every day'); await a.say('Call the bank tomorrow', A('task', { what: 'call the bank', day: 'tomorrow' })); await a.say('Dentist on Saturday at 10 am', A('event', { what: 'dentist', day: 'sat', time: '10:00' })); meet(a, b); meet(a, b);
  const s = b.e.store, ids = { dose: s.between(D, D).find((h) => h.slot)!.id, bank: s.things('task').find((t) => /bank/i.test(t.name))!.id, dentist: s.between('2026-12-19', '2026-12-19').find((h) => /dentist/i.test(h.text ?? ''))!.id }; return { a, b, ids };
}

const SUNDAYS = 'Zorbix on Sundays at ten in the evening', W = 'I take Zorbix every day at ten now, and buy milk', ACTS: Record<string, object[]> = { [SUNDAYS]: [{ do: 'task', medicine: 'yes', name: 'Zorbix', every: 'week', on: [0], times: ['22:00'] }], [W]: [{ do: 'task', medicine: 'yes', name: 'Zorbix', every: 'day', times: ['22:00'] }, { do: 'task', what: 'Buy milk' }] };
/** Two linked devices of two versions. The question of one sentence, whether a tablet of Sundays is for every day now, is answered on both while they are apart, each in another way. */
async function answered(first: Version, second: Version) {
  const time = { now: ist('2026-12-17T10:00') }, server = new MemoryServer(() => time.now), m = meeting(), cut = { on: false };
  const make = async (v: Version) => {
    const e = v.engine.createEngine({ clock: () => ++time.now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), relay: async (job: string, input: unknown) => (job === 'act' ? { ok: true, out: { acts: ACTS[(input as { said: string }).said], sure: true } } : { ok: false, why: 'offline' }) as never });
    const vault = await e.vault({ seeds: wallet() as never, host: 'app.example', clockwork: { now: () => time.now, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, after) => { m.heard(call, after); if (cut.on) throw new Offline('cut'); }) as never }); return { e, vault, go: async () => { await vault.go().catch(() => {}); await e.idle(); } };
  };
  const a = await make(first), b = await make(second), round = async (n: number) => { for (let i = 0; i < n; i++) for (const x of [a, b]) { time.now += 60_000; await x.go(); } }; await a.vault.account.begin(server.invite()); await a.go(); await a.vault.account.newPaper(); await a.vault.account.wroteDown();
  const secret = newLinkSecret(), [host, guest] = await Promise.all([a.vault.account.linkOther(secret), b.vault.account.linkHere(secret)]); await Promise.all([host.letIn(), guest.come()]); await a.e.run({ do: 'connect', source: 'model', on: true }); for (const said of [SUNDAYS, W]) { await a.e.say(said); await a.e.idle(); } await round(2);
  const id = b.e.store.between('2026-12-17', '2026-12-17').find((h) => h.act === 'said' && h.text === W)!.id; cut.on = true; for (const [i, x] of [a, b].entries()) { time.now += 60_000; assert.ok((await x.e.run({ do: 'choose', turn: id, key: ['leave', 'daily'][i] })).ok); await x.e.idle(); } cut.on = false;
  return { a, b, round };
}
test('two versions that even out an answer differently come to rest: neither corrects the other again and again (proposal 050)', async () => {
  // One that never gives a record back that somebody had taken off, and has no brake. The brake of ours is enough.
  const other = await version('here', [['packages/engine/src/twins.ts', 'c.s.agree(h.id, (x, id) => ats.has(x.at) || (!gone &&', 'c.s.agree(h.id, (x, id) => ats.has(x.at) || (gone &&'], ['packages/core/src/store.ts', 'return !had || since(had.at, o.id);', 'return true;']]);
  for (const [first, second] of [[other, ours], [ours, other]]) {
    const { a, b, round } = await answered(first, second);
    await round(6); const wrote = [a, b].map((x) => x.e.store.log.size); await round(6); assert.deepEqual([a, b].map((x) => x.e.store.log.size), wrote, 'nobody writes any more');
    for (const x of [a, b]) { assert.deepEqual(x.e.store.things('task').map((y) => y.name), ['Buy milk']); assert.deepEqual(x.e.store.things('rhythm').filter((y) => y.state !== 'dropped').map((y) => `${y.name} ${y.rule!.freq} ${y.rule!.at}`), ['Zorbix day 22:00'], 'it rings as the later answer says'); } a.e.stop(); b.e.stop();
  }
});

test('what ours deletes stays gone on the version that is online, whatever that one did without having heard of it, and rings on neither', async () => {
  const acts: [string, (l: Life, id: string) => Promise<unknown>][] = [['nothing', async () => {}], ['name', (l, id) => l.e.run({ do: 'edit', id, set: { name: 'Ring the bank' } })], ['tick', (l, id) => l.e.run({ do: 'tick', id, done: true })], ['move', (l, id) => l.e.run({ do: 'move', id, day: '2026-12-21', at: '11:00' })]];
  for (const on of ['bank', 'dentist'] as const) for (const [what, act] of acts) {
    if (on === 'dentist' && what === 'name') continue; const { a, b, ids } = await pair(), id = ids[on]; a.at(ist(`${D}T08:00`)); b.at(ist(`${D}T08:00`)); assert.ok((await b.e.run({ do: 'delete', id })).ok); a.at(ist(`${D}T08:10`)); await act(a, id); b.at(ist(`${D}T08:20`));
    meet(a, b); b.e.change(() => { b.e.store.takeOffAgain('me'); }); meet(a, b); const seenOn = async (l: Life) => { const out: string[] = []; for (const day of [D, '2026-12-19', '2026-12-21']) { const v = await l.e.once('day', { day }); out.push(...[...v.above, ...v.today, ...v.below].map((r) => r.name).filter((n) => (on === 'bank' ? /bank/i : /dentist/i).test(n))); } return out; };
    for (const l of [a, b]) { assert.equal(l.e.store.get(id), undefined, `${on}, ${what}`); assert.deepEqual(await seenOn(l), [], `${on}, ${what}, ${l === a ? 'online' : 'ours'}`); } assert.equal(face(a), face(b)); await a.becomes(ours); meet(a, b); assert.equal(face(a), face(b)); assert.equal(a.e.store.get(id), undefined); a.e.stop(); b.e.stop();
  }
});

test('the version that is online and ours in any order: each shows the same, nothing is lost, and both agree once both are updated', { timeout: 300_000 }, async () => {
  const step = fc.record({ who: fc.constantFrom('old', 'ours'), what: fc.constantFrom('done', 'open', 'move', 'long', 'off', 'name', 'undo', 'say', 'meet'), on: fc.constantFrom('dose', 'bank', 'dentist'), n: fc.integer({ min: 0, max: 3 }) }); let differed = 0;
  await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 3, maxLength: 10 }), async (steps) => {
    const { a, b, ids } = await pair(); let now = ist(`${D}T07:01`), k = 0; const last = new Map<Life, string>();
    try {
      for (const { who, what, on, n } of steps) {
        const l = who === 'old' ? a : b, id = ids[on as keyof typeof ids]; now += 600_000; a.at(now); b.at(now);
        const cmd = { done: { do: 'tick', id, done: true }, open: { do: 'tick', id, done: false }, move: { do: 'move', id, day: `2026-12-2${n}`, at: '11:00' }, long: { do: 'edit', id, set: { minutes: 15 * (n + 1) } }, off: { do: 'move', id, day: null }, name: { do: 'edit', id, set: { name: `Name ${k++}` } }, undo: { do: 'undo', change: last.get(l) ?? '' }, say: { do: 'write', text: `Note ${k++}` } }[what as 'say'] as Command | undefined;
        if (!cmd) { meet(a, b); continue; } if (what === 'undo' && !last.has(l)) continue; const r = await l.e.run(cmd).catch(() => undefined); if (r?.ok && r.change) last.set(l, r.change);
      }
      meet(a, b); meet(a, b); let apart = false;
      for (const [id, r] of b.e.store.recs) { const w = lies(b, id); if (unknown.some((f) => w && f in w)) { apart ||= seen(r) !== seen(a.e.store.recs.get(id)); for (const f of unknown) if (w && f in w) assert.deepEqual((a.e.store.recs.get(id) as unknown as Record<string, unknown> | undefined)?.[f], w[f], `${f} was not kept`); continue; } assert.equal(seen(a.e.store.recs.get(id)), seen(r), `${id} on the older and on ours`); }
      assert.equal(a.e.store.recs.size, b.e.store.recs.size); if (apart) differed++; else if (![...b.e.store.recs.keys()].some((id) => unknown.some((f) => f in (lies(b, id) ?? {})))) assert.equal(face(a), face(b), 'and they do not take each other for different');
      await a.becomes(ours); meet(a, b); meet(a, b); for (const id of new Set([...a.e.store.recs.keys(), ...b.e.store.recs.keys()])) assert.equal(seen(a.e.store.recs.get(id)), seen(b.e.store.recs.get(id)), `${id} after the update`); assert.equal(face(a), face(b));
    } finally { a.e.stop(); b.e.stop(); }
  }), { numRuns: Number(process.env.RUNS ?? 60) });
  if (!unknown.length) assert.equal(differed, 0);
});

// The three of proposal 029. What is done on the older one last does not hold there where a new field took over. It is known, and over with the update of the one that is online. Then this says so by being red.
test('what is known not to hold: a mark taken off, a finished task moved, a length changed on the older one', { skip: !unknown.length && 'the version that is online knows these fields' }, async () => {
  for (const [on, first, then] of [['dose', { do: 'tick', done: true }, { do: 'tick', done: false }], ['bank', { do: 'tick', done: true }, { do: 'tick', done: false }], ['dentist', { do: 'edit', set: { minutes: 90 } }, { do: 'edit', set: { minutes: 45 } }]] as const) {
    const { a, b, ids } = await pair(), id = ids[on]; for (const l of [a, b]) l.at(ist(`${D}T07:01`)); await b.e.run({ ...first, id } as Command); meet(a, b); for (const l of [a, b]) l.at(ist(`${D}T07:10`)); await a.e.run({ ...then, id } as Command); meet(a, b);
    const of = (l: Life) => l.e.store.between('2026-12-17', '2026-12-31').filter((h) => h.id === id || h.thing === id).filter((h) => h.when.day === D || on === 'dentist').map(seen).join(); assert.notEqual(of(a), of(b)); const was = of(b); await a.becomes(ours); meet(a, b); assert.deepEqual([of(a), of(b)], [was, was], 'one of the two holds, and it is the same on both'); a.e.stop(); b.e.stop();
  }
});

// The brake for a change that an older app must not meet: the first byte of every box. Nobody has pulled it yet. This tries it with the app that is online and one of tomorrow.
const wallet = (): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } }; };
test('a version that raises FORMAT stops the app that is online: it asks for its update, keeps its words, and goes on when it has it', async () => {
  const next = await version('here', [['packages/sync/src/format.ts', 'export const FORMAT = 1;', 'export const FORMAT = 2;']]), time = { now: ist('2026-12-17T10:00') }, server = new MemoryServer(() => time.now), m = meeting();
  const make = async (v: Version, sql = nodeSql(), seeds = wallet()) => {
    const e = v.engine.createEngine({ clock: () => ++time.now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql }), vault = await e.vault({ seeds: seeds as never, host: 'app.example', clockwork: { now: () => time.now, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, after) => { m.heard(call, after); }) as never });
    return { e, vault, sql, seeds, go: async () => { await vault.go().catch(() => {}); await e.idle(); }, notes: async () => (await e.once('notes', {})).items.map((x) => x.title).sort(), status: () => new Promise<Status>((y) => { const stop = e.status((s) => { queueMicrotask(() => { stop(); }); y(s); }); }) };
  };
  // Two of today share a vault. One of them is updated, and what it finds there it can still read.
  let a = await make(ours); const b = await make(old); await a.vault.account.begin(server.invite()); await a.go(); await a.vault.account.newPaper(); await a.vault.account.wroteDown();
  const secret = newLinkSecret(), [host, guest] = await Promise.all([a.vault.account.linkOther(secret), b.vault.account.linkHere(secret)]); await Promise.all([host.letIn(), guest.come()]); await b.e.run({ do: 'write', text: 'From before' }); for (const x of [a, b, a]) await x.go();
  a.e.stop(); a = await make(next, a.sql, a.seeds); await b.e.run({ do: 'write', text: 'By the older one' }); await b.go(); await a.go(); assert.deepEqual(await a.notes(), ['By the older one', 'From before']);
  await a.e.run({ do: 'write', text: 'Of tomorrow' }); await a.go(); await b.go(); const s = await b.status(); assert.equal(s.stopped, 'update'); assert.match(s.copy ?? '', /newer Vidura/); assert.ok(!(await b.notes()).includes('Of tomorrow'));
  assert.ok((await b.e.run({ do: 'write', text: 'Said while it waits' })).ok); await b.go(); assert.deepEqual(await b.notes(), ['By the older one', 'From before', 'Said while it waits']);
  b.e.stop(); const c = await make(next, b.sql, b.seeds); for (const x of [c, a, c]) await x.go(); assert.equal((await c.status()).stopped, undefined); for (const x of [a, c]) assert.deepEqual(await x.notes(), ['By the older one', 'From before', 'Of tomorrow', 'Said while it waits']); assert.equal(a.e.store.face(), c.e.store.face()); a.e.stop(); c.e.stop();
});

