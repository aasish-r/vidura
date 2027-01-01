// No word of a server stands before a medicine (docs/decisions/265), and help with choices is open for whom the server says (opens.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDose, type Rec } from '@vidura/core';
import { rand } from '@vidura/crypto';
import { MemoryServer } from '@vidura/sync/memory';
import type { Command, Status } from '../src/api.ts';
import type { Done } from '../../assistant/src/acting.ts';
import { createOwn } from './ai.ts';
import type { Host, Joins, Options } from '../src/host.ts';
import { firstLook } from '../src/look-first.ts';
import { isOpen } from '../src/opens.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';

const NOON = Date.UTC(2026, 11, 17, 6, 30), DAY = 864e5;
type Act = Partial<Done>;
const daily = (name: string, at: string): Act[] => [{ do: 'task', medicine: 'yes', name, times: [at as never] }], M1 = { id: 'M1' };
/** What the AI gives back for each sentence that is said here. */
const ACTS: Record<string, Act[]> = {
  'Metformin at 8 pm every day': daily('Metformin', '20:00'), 'Dolo at 9 pm every day': daily('Dolo', '21:00'), 'Water the plants every day at 7 pm': [{ do: 'task', what: 'Water the plants', time: '19:00', every: 'day', medicine: 'no' }],
  'I took my Metformin': [{ do: 'done', medicine: 'yes', ...M1 }], 'Move Metformin to 9 pm': [{ do: 'move', medicine: 'yes', times: ['21:00'], ...M1 }], 'Stop Metformin': [{ do: 'drop', medicine: 'yes', ...M1 }], 'Should I go to the film tonight at 7:30?': [{ do: 'choice', what: 'The film', day: '2026-12-17', time: '19:30', kind: 'go' }],
};
const reads = async (job: string, i: unknown) => { const acts = job === 'act' ? ACTS[(i as { said: string }).said] : undefined; return acts ? { ok: true as const, out: { acts, sure: true } } : { ok: false as const, why: 'offline' as const }; };
const createEngine = (o: Parameters<typeof createOwn>[0]) => createOwn({ relay: reads as never, ...o });
const life = (o: Partial<Options> = {}): Host => { let now = NOON; return createEngine({ clock: () => (now += 1000), random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN', ...o }); };
const doses = (e: Host): Rec[] => [...e.store.recs.values()].filter((r) => !r.gone && isDose(e.store, r));
const agenda = async (e: Host) => new Promise<{ entries: { title: string; locked?: string }[] }>((yes) => { const stop = e.agenda((a) => { queueMicrotask(() => { stop(); }); yes(a as never); }); });
const stateOf = (e: Host): Promise<Status> => new Promise((yes) => { const stop = e.status((s) => { queueMicrotask(() => { stop(); }); yes(s); }); });
const page = async (e: Host): Promise<string> => { const s = await stateOf(e); return JSON.stringify(await e.once('day', { day: s.dayAt! })); };

test('danger in a sentence about tablets is heard first, in every way it is said', async () => {
  for (const said of ['I took all my sleeping tablets', 'I want to take all my tablets and die', 'I swallowed 30 Dolo', 'I took the whole strip of tablets', 'I want to end my life, my tablets are here']) {
    const e = life(), t = await e.say(said); assert.ok(t.state === 'care' || t.question, `${said}: ${t.state} ${t.line}`); e.stop();
  }
});
/** Devices of one person, and a server in memory. */
class Town {
  time = NOON; server = new MemoryServer(() => this.time);
  device(o: { sql?: NodeSql; seeds?: Joins['seeds']; old?: true; relay?: NonNullable<Options['relay']> } = {}) {
    const kept = new Map<string, Uint8Array>(), d = { cut: false }, sql = o.sql ?? nodeSql(), seeds = o.seeds ?? { load: async (w: string) => (kept.get(w) ?? null) as never, save: async (w: string, s: Uint8Array) => { kept.set(w, s); }, drop: async (w: string) => { kept.delete(w); } } as Joins['seeds'], real = this.server.transport(() => { if (d.cut) throw new Error('cut'); });
    const transport: typeof real = { ...real, call: ((c, b, as) => (o.old && c === 'opens' ? Promise.reject(new Error('404')) : real.call(c, b, as))) as typeof real.call };
    const joins = { base: 'https://app.example', host: 'app.example', name: 'Chrome', seeds, transport, wait: async (ms: number) => { await new Promise((r) => { setTimeout(r, ms / 1000); }); }, clockwork: { now: () => this.time, random: () => 0.5, after: () => 0, cancel: () => {} }, post: async () => { throw new Error('none'); }, send: async () => ({ ok: true }) } as unknown as Joins;
    return { e: createEngine({ clock: () => (this.time += 1000), random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN', sql, joins, ...(o.relay ? { relay: o.relay } : {}) }), d, sql, seeds };
  }
}
const awake = async (t: Town, e: Host) => { t.time += 120_000; await e.wake(); await new Promise((r) => { setTimeout(r, 20); }); };
/** Metformin at eight and the plants at seven, said before whatever the test plays. */
async function had(sql: NodeSql): Promise<void> { const e = life({ sql }); await e.say('Metformin at 8 pm every day'); await e.say('Water the plants every day at 7 pm'); assert.ok(doses(e).length >= 2); e.stop(); }
const marked = (e: Host): string[] => [...e.store.haps()].filter((h) => isDose(e.store, h) && h.state === 'done').map((h) => h.slot ?? h.when.day), ringing = async (e: Host) => (await agenda(e)).entries.filter((x) => /dose@/.test(JSON.stringify(x))), DARK = /not ready for medicines|does not ring here|I will not ring/;
/** As an older version of the app left it: the no of a server, and the tap that they had read it. */
const closedBefore = (sql: NodeSql, tap: boolean) => { const e = life({ sql }); if (tap) e.change(() => { e.store.commit('me', [{ id: 'stops:medicines', role: 'service', name: 'medicines', by: 'me', via: 'said', made: '2026-12-01T10:00', text: `2026-12-02 ${[...e.store.things('rhythm')].map((t) => t.id).join(' ')}` } as Rec]); }); e.stop(); sql.run('INSERT OR REPLACE INTO kept VALUES (?, ?)', ['opens', JSON.stringify({ words: [], at: NOON, decided: true })]); };
type Device = ReturnType<Town['device']>;
// Found by the deep look: after thirty days without a connection "I took it" was refused.
for (const [name, play] of [
  ['thirty-one days without a connection', async (t: Town, a: Device) => { await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); a.d.cut = true; t.time += 31 * DAY; await awake(t, a.e); return a; }],
  ['four hundred days without a connection, and the app opened anew', async (t: Town, a: Device) => { await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); a.e.stop(); t.time += 400 * DAY; const b = t.device({ sql: a.sql, seeds: a.seeds }); b.d.cut = true; await awake(t, b.e); return b; }],
  ['nobody was asked yet', async (_: Town, a: Device) => a],
  ['a server that says nothing of it', async (t: Town, a: Device) => { a.e.stop(); const b = t.device({ sql: a.sql, old: true }); await b.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, b.e); return b; }],
  ['an older version had heard a no', async (t: Town, a: Device) => { a.e.stop(); closedBefore(a.sql, false); return t.device({ sql: a.sql }); }],
  ['an older version had heard a no, and it was read', async (t: Town, a: Device) => { a.e.stop(); closedBefore(a.sql, true); return t.device({ sql: a.sql }); }],
] as const) test(`"I took it" is marked, the medicine rings, and another is taken in: ${name}`, async () => {
  const t = new Town(), sql = nodeSql(); await had(sql); const { e } = await play(t, t.device({ sql })), { today } = e.ctx(); assert.ok((await ringing(e)).some((x) => JSON.stringify(x).includes(`${today}T20:00`)), 'tonight at eight'); assert.match(await page(e), /Metformin/); assert.doesNotMatch(await page(e), DARK); assert.equal((await stateOf(e)).bell, 0);
  // Asked at noon, for the dose of eight: told as taken it goes to its nearest turn.
  const took = await e.say('I took my Metformin'); assert.doesNotMatch(took.line ?? '', DARK); assert.equal(marked(e).length, 1, took.line); await e.say('undo'); assert.equal(marked(e).length, 0);
  const id = `${[...e.store.things('rhythm')].find((x) => x.name === 'Metformin')!.id}@${today}`; assert.ok((await e.run({ do: 'tick', id, done: true })).ok, 'by a tap'); assert.deepEqual(marked(e), [today]); assert.ok((await e.run({ do: 'tick', id, done: false })).ok);
  const n = doses(e).length; await e.say('Dolo at 9 pm every day'); assert.ok(doses(e).length > n); assert.ok((await ringing(e)).some((x) => JSON.stringify(x).includes(`${today}T21:00`)));
  for (const x of ['Move Metformin to 9 pm', 'Stop Metformin']) { const r = await e.say(x); assert.equal(r.state, 'done', x); assert.doesNotMatch(r.line ?? '', DARK); } assert.ok([...e.store.things('rhythm')].some((x) => x.name === 'Metformin' && x.state === 'dropped')); assert.doesNotMatch(JSON.stringify([await e.once('health', {}), await e.once('bell', {}), await e.once('couldSay', {})]), DARK); e.stop();
});
test('the first page of a long life, drawn before all is read, has the medicine, whatever an older version had heard', async () => {
  const sql = nodeSql(); await had(sql); closedBefore(sql, true); assert.match(JSON.stringify(await (await firstLook(sql, { clock: () => NOON, random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN' })).day('2026-12-17')), /Metformin/);
});
test('no answer, or an old one, means closed for help with choices', () => {
  const word = (words: string[] | undefined, days = 0, server = true) => isOpen('choices', { server, now: NOON, ...(words ? { heard: { words, at: NOON - days * DAY, decided: true } } : {}) }); assert.deepEqual([word(undefined), word([]), word(['medicines']), word(['choices']), word(['choices'], 29), word(['choices'], 31), word(['choices'], -31), word(undefined, 0, false)], [false, false, false, true, true, false, false, true]);
});
test('the word of the server is kept over a restart without a connection, and what is open for everybody opens by any invite', async () => {
  const t = new Town(), a = t.device(), word = (sql: NodeSql) => (JSON.parse(sql.all<{ v: string }>("SELECT v FROM kept WHERE k = 'opens'")[0].v) as { words: string[] }).words; t.server.forAll = ['choices']; await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); a.e.stop(); assert.ok(word(a.sql).includes('choices'));
  const b = t.device({ sql: a.sql, seeds: a.seeds }), NO = /^I do not help with choices yet/; b.d.cut = true; await awake(t, b.e); assert.doesNotMatch((await b.e.say('Should I go to the film tonight at 7:30?')).line ?? '', NO); b.e.stop();
});
test('help with choices opens by the word of the server and by nothing else: not before anybody was asked, not by an ordinary invite, for a new vault and for one that exists', async () => {
  const jobs: string[] = [], relay = (async (job: string, i: unknown) => { jobs.push(job); return job === 'act' ? reads(job, i) : { ok: true, out: job === 'sort' ? { kind: 'everyday' } : { quote: '', line: 'It is worth it.', kind: 'cost', tongue: 'English' } }; }) as unknown as NonNullable<Options['relay']>;
  const t = new Town(), a = t.device({ relay }), b = t.device({ relay }), NO = /^I do not help with choices yet/, helps = async (e: Host) => { jobs.length = 0; const x = await e.say('Should I go to the film tonight at 7:30?'); return { no: NO.test(x.line ?? ''), weighed: jobs.includes('weigh') }; };
  for (const d of [a, b]) await d.e.run({ do: 'connect', source: 'model', on: true });
  assert.deepEqual(await helps(a.e), { no: true, weighed: false }, 'before anybody was asked');
  await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); assert.deepEqual(await helps(a.e), { no: true, weighed: false }, 'an ordinary invite');
  await a.e.keys({ step: 'invite', code: t.server.invite(30, ['choices']) }); await awake(t, a.e); assert.deepEqual(await helps(a.e), { no: false, weighed: true }, 'a vault that exists');
  await b.e.keys({ step: 'invite', code: t.server.invite(30, ['choices']) }); await awake(t, b.e); assert.deepEqual(await helps(b.e), { no: false, weighed: true }, 'a new vault'); a.e.stop(); b.e.stop();
});
