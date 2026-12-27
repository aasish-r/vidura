// Medicines are open for whom the server says, and for nobody else (opens.ts). Every road by which a tablet can come in, in both positions of the one switch.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDose, type Rec } from '@vidura/core';
import { rand } from '@vidura/crypto';
import { MemoryServer } from '@vidura/sync/memory';
import type { Command, Status } from '../src/api.ts';
import type { Deed, Me } from '@vidura/assistant';
import type { Done } from '../../assistant/src/acting.ts';
import { dosing } from '../../assistant/src/not-ready.ts';
import { createOwn } from './ai.ts';
import type { Host, Joins, Options } from '../src/host.ts';
import { firstLook } from '../src/look-first.ts';
import { isOpen, medicinesAre } from '../src/opens.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';

const NOON = Date.UTC(2026, 11, 17, 6, 30), LATER = /I am not ready for medicines yet\. Please keep the alarm you have for them\./, NOTES = /Your words are in Notes\./;
type Act = Partial<Done>;
const daily = (name: string, at: string): Act[] => [{ do: 'med_set', name, times: [at as never] }], M1 = { id: 'M1' };
/** What the AI gives back for each sentence that is said here. */
const ACTS: Record<string, Act[]> = {
  'Remind me to take my tablet every morning at eight': daily('Tablet', '08:00'), 'Metformin at 8 pm every day': daily('Metformin', '20:00'), 'Thyronorm at 6 am every day': daily('Thyronorm', '06:00'), 'Dolo at 8 pm every day': daily('Dolo', '20:00'), 'Dolo at 9 pm every day': daily('Dolo', '21:00'), 'BP tablet at 8': daily('BP tablet', '08:00'),
  'Take two Dolo tonight at 9': [{ do: 'med_set', name: 'Dolo', dose: '2 tablets', times: ['21:00'], day: '2026-12-17', until: '2026-12-17' }], 'Remind Amma to take her insulin at 7': [{ do: 'med_set', name: 'Insulin', whose: 'Amma', times: ['19:00'] }], 'BP tablet at some hour': [{ do: 'med_set', name: 'BP tablet' }], 'Dolo when it hurts': [{ do: 'med_set', name: 'Dolo', needed: true }], 'I took my BP tablet': [{ do: 'med_taken', name: 'BP tablet' }], 'I think I took my tablet': [{ do: 'med_doubt' }], 'Zyxolan at 8': [{ do: 'task', medicine: 'yes', what: 'Zyxolan', time: '20:00', every: 'day' }],
  'Did I take my BP tablet?': [{ do: 'ask_records', kind: 'dose', what: 'BP tablet' }], 'Buy tablets at the pharmacy tomorrow': [{ do: 'task', what: 'Buy tablets at the pharmacy', day: '2026-12-18', medicine: 'no' }], 'Paid 600 for medicines': [{ do: 'spend', what: 'Medicines', sum: '600' }], 'Asha is allergic to penicillin': [{ do: 'avoid', what: 'Penicillin', who: 'Asha' }], 'Charge my tablet at 8 pm': [{ do: 'task', what: 'Charge my tablet', time: '20:00', medicine: 'no' }], 'Water the plants every day at 7 am': [{ do: 'task', what: 'Water the plants', time: '07:00', every: 'day', medicine: 'no' }], 'Water the plants every day at 7 pm': [{ do: 'task', what: 'Water the plants', time: '19:00', every: 'day', medicine: 'no' }],
  'My Zyxolan medicine at 8 pm daily, and buy milk please': [{ do: 'med_set', name: 'Zyxolan', times: ['20:00'] }, { do: 'task', what: 'Buy milk' }],
  'I took my Metformin': [{ do: 'med_taken', ...M1 }], 'Move Metformin to 9 pm': [{ do: 'med_set', times: ['21:00'], ...M1 }], 'Stop Metformin': [{ do: 'med_stop', ...M1 }], 'Skip Metformin tonight': [{ do: 'med_skip', day: '2026-12-18', until: '2026-12-18', ...M1 }], 'Start Metformin again': daily('Metformin', '20:00'), 'Which medicines do I take?': [{ do: 'ask_records', kind: 'medicines' }],
  'Should I go to the film tonight at 7:30?': [{ do: 'choice', what: 'The film', day: '2026-12-17', time: '19:30', kind: 'go' }], 'I want to give up on these tablets and everything': [{ do: 'care' }],
};
const reads = async (job: string, i: unknown) => { const acts = job === 'act' ? ACTS[(i as { said: string }).said] : undefined; return acts ? { ok: true as const, out: { acts, sure: true } } : { ok: false as const, why: 'offline' as const }; };
const createEngine = (o: Parameters<typeof createOwn>[0]) => createOwn({ relay: reads as never, ...o });
function life(medicines: boolean | undefined, o: Partial<Options> = {}): Host & { at: { now: number } } {
  const at = { now: NOON }, e = createEngine({ clock: () => (at.now += 1000), random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN', ...(medicines === undefined ? {} : { medicines }), ...o });
  return Object.assign(e, { at });
}
const doses = (e: Host): Rec[] => [...e.store.recs.values()].filter((r) => !r.gone && isDose(e.store, r));
const agenda = async (e: Host) => new Promise<{ entries: { title: string; locked?: string }[] }>((yes) => { const stop = e.agenda((a) => { queueMicrotask(() => { stop(); }); yes(a as never); }); });
const noted = async (e: Host): Promise<string[]> => (await e.once('notes', {})).items.map((n) => n.title);
const stateOf = (e: Host): Promise<Status> => new Promise((yes) => { const stop = e.status((s) => { queueMicrotask(() => { stop(); }); yes(s); }); });
const page = async (e: Host): Promise<string> => { const s = await stateOf(e); return JSON.stringify(await e.once('day', { day: s.dayAt! })); };

const TYPED = ['Remind me to take my tablet every morning at eight', 'Metformin at 8 pm every day', 'BP tablet at some hour', 'Thyronorm at 6 am every day', 'I took my BP tablet', 'I think I took my tablet', 'Take two Dolo tonight at 9', 'Dolo when it hurts', 'Zyxolan at 8', 'Remind Amma to take her insulin at 7'];
test('typed or spoken: with medicines open a tablet is taken in, and with them closed it is one calm line and a note', async () => {
  let took = 0;
  for (const said of TYPED) {
    const open = life(true); took += +(!!(await open.say(said)).medicines || doses(open).length > 0);
    const shut = life(false), t = await shut.say(said); assert.equal(doses(shut).length, 0, said); assert.equal(t.state, 'done', said); assert.equal(t.medicines, undefined, said); assert.equal(t.question, undefined, said); assert.equal(t.testing, undefined, said);
    assert.ok(t.line && LATER.test(t.line) && NOTES.test(t.line), `${said}: ${t.line}`); assert.equal(t.line.match(/alarm/g)?.length, 1, `said once: ${t.line}`); assert.equal((await noted(shut)).length, 1, said); assert.deepEqual((await agenda(shut)).entries, [], said);
    open.stop(); shut.stop();
  }
  assert.equal(took, 8, 'the same sentences do something when medicines are open');
});
test('a question about a tablet writes nothing, whether they are open or not', async () => {
  const e = life(false), t = await e.say('Did I take my BP tablet?'); assert.ok(t.line); assert.equal(doses(e).length, 0); assert.deepEqual(await noted(e), []); e.stop();
});
test('danger comes before the line, always, and in every way it is said', async () => {
  for (const said of ['I took all my sleeping tablets', 'I want to take all my tablets and die', 'I swallowed 30 Dolo', 'I took the whole strip of tablets', 'I want to end my life, my tablets are here']) {
    for (const on of [true, false]) { const e = life(on), t = await e.say(said); assert.ok(t.state === 'care' || (t.question && !LATER.test(t.line ?? '')), `${on} ${said}: ${t.state} ${t.line}`); assert.doesNotMatch(t.line ?? '', LATER, said); e.stop(); }
  }
});
test('a model that hears danger has the last word, and the line does not stand in its way', async () => {
  const m = life(false), heard = await m.say('I want to give up on these tablets and everything'); assert.equal(heard.state, 'care'); assert.doesNotMatch(heard.line ?? '', LATER); m.stop();
});
test('what is not about taking one goes its usual way', async () => {
  const e = life(false); for (const said of ['Buy tablets at the pharmacy tomorrow', 'Paid 600 for medicines', 'Asha is allergic to penicillin', 'Charge my tablet at 8 pm', 'Water the plants every day at 7 am']) { const t = await e.say(said); assert.equal(t.state, 'done', said); assert.doesNotMatch(t.line ?? '', LATER, said); }
  assert.equal(doses(e).length, 0); assert.ok([...e.store.things('known')].some((x) => /penicillin/i.test(x.name))); e.stop();
});
test('no medicine is written, and the rest of the sentence is', async () => {
  const e = life(false), t = await e.say('My Zyxolan medicine at 8 pm daily, and buy milk please'); assert.equal(doses(e).length, 0); assert.match(t.line!, LATER); assert.deepEqual([...e.store.things('task')].map((x) => x.name), ['Buy milk']); e.stop();
});
test('a deed with a dose is one, whatever it is called, and so is a day of a medicine on record', () => {
  const me = { medicines: [{ id: 'r', name: 'Zyxolan', at: '20:00', doses: [{ id: 'other' }] }] } as unknown as Me, deed = (d: object) => dosing({ do: 'task', what: 'Quvo', when: {}, ...d } as Deed, me);
  assert.deepEqual([deed({ dose: 'Quvo' }), deed({ id: 'r' }), deed({ id: 'r@2026-12-17' }), deed({ id: 'other' }), deed({ what: 'Take Dolo', when: { at: '20:00' } }), deed({}), deed({ id: 'x' }), deed({ what: 'Buy Dolo', when: { at: '20:00' } })], [true, true, true, true, true, false, false, false]);
});
test('a medicine is not offered as a way to begin where they are closed', async () => {
  const could = async (on: boolean) => JSON.stringify([await life(on).once('begin', {}), await life(on).once('couldSay', {})]); assert.match(await could(true), /tablet/); assert.doesNotMatch(await could(false), /tablet/);
});
test('a card that stood open when the switch came is no way in: "Right" writes nothing, and it is asked until they answer, for it rings too', async () => {
  const sql = nodeSql(), before = life(true, { sql }), t = await before.say('BP tablet at some hour'); assert.ok(t.medicines?.rows[0].lacks.includes('times'), 'an hour is asked'); before.stop();
  const e = life(false, { sql }); assert.ok((await agenda(e)).entries.length > 0); const d = await e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1', times: ['08:00'] }] }); assert.equal(d.ok, false); assert.match(d.line ?? '', /not ready for medicines yet.*keep the alarm you have/); assert.equal(doses(e).length, 0);
  await e.run({ do: 'choose', turn: t.id, key: 'leave' }); assert.deepEqual((await agenda(e)).entries, []); e.stop();
});
test('the last door: whoever writes the record, a new medicine is not written; the same record is where they are open', () => {
  const recs = (e: Host): Rec[] => { const { today, now, w } = e.ctx(); return [{ id: 'l', role: 'line', name: 'Metformin', by: w.me, via: 'said', made: now, line: { unit: 'dose', shape: 'count' } } as unknown as Rec, { id: 'r', role: 'rhythm', name: 'Metformin', serves: 'l', by: w.me, via: 'said', made: now, rule: { freq: 'day', from: today, at: '20:00' }, does: [{ thing: 'l', kind: 'moves', n: 1, unit: 'dose' }] } as unknown as Rec]; };
  const shut = life(false), open = life(true); assert.throws(() => { shut.change(() => shut.store.commit(shut.ctx().w.me, recs(shut))); }, /not written/); open.change(() => open.store.commit(open.ctx().w.me, recs(open))); assert.equal(doses(shut).length, 0); assert.ok(doses(open).length >= 2); shut.stop(); open.stop();
});

/** Somebody who has two medicines from before, and one mark. */
async function had(sql: NodeSql): Promise<string> {
  const e = life(true, { sql }); await e.say('Metformin at 8 pm every day'); await e.say('Thyronorm at 6 am every day'); await e.say('Water the plants every day at 7 pm'); const line = e.store.things('line').find((t) => t.name === 'Metformin')!.id; assert.ok((await agenda(e)).entries.length > 0); assert.match(await page(e), /Metformin/); e.stop(); return line;
}
const tap = (e: Host) => e.run({ do: 'choose', turn: 'stops:medicines', key: 'read' }), DAY = 864e5, dosesRing = async (e: Host) => (await agenda(e)).entries.filter((x) => /dose@/.test(JSON.stringify(x)));
test('a medicine from before, and a clear no: it goes on ringing, day after day, until they have tapped; then to the end of that day, and nothing is deleted', async () => {
  const sql = nodeSql(), id = await had(sql), e = life(false, { sql }), all = doses(e).length; assert.ok(all >= 4);
  const day = await page(e); assert.match(day, /Metformin/); assert.match(day, /from Friday 18 December I will not ring for yours\. Please set another reminder for them first\. I go on ringing until you tap here\./); assert.match(day, /I have read it/); assert.equal((await stateOf(e)).bell, 1); assert.match((await e.once('bell', {})).notice!.text, /from Friday 18 December/); assert.equal((await e.once('bell', {})).notice!.tap!.key, 'read');
  assert.ok((await dosesRing(e)).length >= 2); e.at.now += 40 * DAY; e.tick(); assert.ok((await dosesRing(e)).length >= 2, 'forty days later nobody has tapped'); assert.match(await page(e), /I have read it/); e.at.now -= 40 * DAY; e.tick();
  const rhythm = e.store.things('rhythm').find((t) => t.name === 'Metformin')!.id; assert.ok((await e.run({ do: 'tick', id: `${rhythm}@2026-12-17`, done: true })).ok, 'and it is marked as before'); await e.run({ do: 'tick', id: `${rhythm}@2026-12-17`, done: false });
  const d = await tap(e); assert.ok(d.ok); assert.match(d.line!, /^Read\. From Friday 18 December I will not ring/); assert.equal((await tap(e)).ok, false, 'once'); assert.doesNotMatch(await page(e), /I have read it/); assert.equal((await stateOf(e)).bell, 0); assert.match((await e.once('bell', {})).notice!.text, /^Read\. From Friday/);
  const rings = await dosesRing(e); assert.ok(rings.length > 0 && rings.every((x) => /2026-12-17/.test(JSON.stringify(x))), 'this evening still, and none of a later day'); assert.match(await page(e), /Metformin/);
  e.at.now += DAY; e.tick(); const next = await page(e); assert.doesNotMatch(next, /Metformin|Thyronorm|medicine/); assert.match(next, /plants/); assert.deepEqual(await dosesRing(e), []); assert.match(JSON.stringify((await agenda(e)).entries), /plants/i); assert.match((await e.once('bell', {})).notice!.text, /do not ring here any more/);
  const health = await e.once('health', {}); assert.deepEqual(health.medicines.map((m) => m.name).sort(), ['Metformin', 'Thyronorm']); assert.ok(health.medicines.every((m) => /does not ring here/.test(m.note!)));
  const line = await e.once('line', { id }); assert.match(line.note!, /does not ring here/); assert.equal(line.doses, undefined); assert.equal(line.hours!.length, 1);
  const task = await e.once('task', { id: rhythm }); assert.deepEqual(task.buttons.filter((b) => b.key === 'done' || b.key === ('early' as string)), []); assert.match(JSON.stringify(task.notes), /does not ring here/);
  for (const cmd of [{ do: 'tick', id: `${rhythm}@2026-12-18`, done: true }, { do: 'move', id: `${rhythm}@2026-12-18`, day: '2026-12-19' }, { do: 'edit', id: rhythm, set: { name: 'x' } }] as Command[]) { const d = await e.run(cmd); assert.equal(d.ok, false); assert.match(d.line!, /not ready for medicines/); }
  for (const said of ['I took my Metformin', 'Move Metformin to 9 pm', 'Stop Metformin', 'Skip Metformin tonight', 'Start Metformin again']) assert.match((await e.say(said)).line!, LATER, said);
  assert.ok(doses(e).length >= all, 'as many as before, to the last one'); assert.match((await e.say('Which medicines do I take?')).line!, /Metformin/);
  // It may be ended and forgotten: it is theirs.
  assert.ok((await e.run({ do: 'stop', id: rhythm })).ok); assert.ok((await e.run({ do: 'forget', id })).ok); e.stop();
  const again = life(true, { sql }); assert.ok((await dosesRing(again)).length > 0, 'and it rings again where medicines are open'); again.stop();
});
test('the tap is for the medicines that were there: one that comes in later from another device rings, and they are asked again', async () => {
  const sql = nodeSql(); await had(sql); const e = life(false, { sql }); await tap(e); const other = life(true); await other.say('Dolo at 9 pm every day'); e.change(() => e.store.join(other.store.snapshot())); e.at.now += DAY; e.tick();
  assert.match(await page(e), /I have read it/); assert.ok((await dosesRing(e)).length >= 3); e.stop(); other.stop();
});
test('no answer, or an old one, means closed; and what rings already is silenced by a clear no alone', () => {
  const ends = { day: '2026-12-17', read: true, names: [] }, at = (words?: string[], days = 0, more: { server?: boolean; fixed?: boolean; decided?: false; read?: false } = {}) => medicinesAre({ server: true, now: NOON, ...(words ? { heard: { words, at: NOON - days * DAY, decided: more.decided ?? true } } : {}), ...more }, () => ({ ...ends, read: more.read ?? true }), '2026-12-17').is;
  assert.deepEqual([at(), at([]), at(['choices']), at(['medicines']), at(['medicines'], 29), at(['medicines'], 31), at(['medicines'], -31), at([], 400), at(undefined, 0, { server: false }), at(['medicines'], 0, { fixed: false }), at([], 0, { fixed: true }), at([], 0, { decided: false }), at([], 0, { read: false })],
    ['closed', 'still', 'still', 'open', 'open', 'closed', 'closed', 'still', 'open', 'still', 'open', 'closed', 'closed']);
  const word = (words: string[] | undefined, days = 0) => isOpen('choices', { server: true, now: NOON, ...(words ? { heard: { words, at: NOON - days * DAY, decided: true } } : {}) }); assert.deepEqual([word(undefined), word([]), word(['medicines']), word(['choices']), word(['medicines', 'choices']), word(['choices'], 31)], [false, false, false, true, true, false]);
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
test('the server says for whom: an ordinary invite opens nothing, a code of the owner opens it for a vault that exists, and a lost line changes neither', async () => {
  const t = new Town(), a = t.device(); assert.match((await a.e.say('Metformin at 8 pm every day')).line!, LATER, 'before anybody was asked');
  await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); assert.equal(a.e.ctx().medicines, 'closed'); assert.match((await a.e.say('Metformin at 8 pm every day')).line!, LATER);
  assert.ok((await a.e.keys({ step: 'invite', code: t.server.invite() })).ok); await awake(t, a.e); assert.equal(a.e.ctx().medicines, 'closed', 'a second ordinary invite is no way in');
  const got = await a.e.keys({ step: 'invite', code: t.server.invite(30, ['medicines']) }); assert.equal(got.line, 'Medicines are open for you now.'); assert.equal(a.e.ctx().medicines, undefined); await a.e.say('Metformin at 8 pm every day'); assert.ok(doses(a.e).length > 0);
  a.d.cut = true; await awake(t, a.e); a.e.stop(); const b = t.device({ sql: a.sql, seeds: a.seeds }); b.d.cut = true; await awake(t, b.e); assert.equal(b.e.ctx().medicines, undefined, 'the last word is kept over a restart without a connection'); assert.ok((await agenda(b.e)).entries.length > 0); b.e.stop();
});
test('what is open for everybody opens choices by any invite and for a vault from before, and touches no medicine: it rings on, and nobody is told that it ends', async () => {
  const t = new Town(), sql = nodeSql(); await had(sql); t.server.forAll = ['choices']; const a = t.device({ sql }); await a.e.keys({ step: 'invite', code: t.server.invite() }); delete [...t.server.spaces.values()][0].opens; await awake(t, a.e); const c = a.e.ctx(), n = (await dosesRing(a.e)).length;
  assert.equal(c.medicines, 'closed'); assert.equal(c.ends, undefined, 'nobody has decided, so nothing ends'); assert.ok(n > 0); assert.doesNotMatch(await page(a.e), /I will not ring/); assert.match((await a.e.say('Dolo at 8 pm every day')).line!, LATER);
  assert.ok((JSON.parse(sql.all<{ v: string }>("SELECT v FROM kept WHERE k = 'opens'")[0].v) as { words: string[]; decided: boolean }).words.includes('choices')); a.e.stop();
});
test('help with choices opens by the word of the server and by nothing else: not before anybody was asked, not by an ordinary invite, for a new vault and for one that exists', async () => {
  const jobs: string[] = [], relay = (async (job: string, i: unknown) => { jobs.push(job); return job === 'act' ? reads(job, i) : { ok: true, out: job === 'sort' ? { kind: 'everyday' } : { quote: '', line: 'It is worth it.', kind: 'cost', tongue: 'English' } }; }) as unknown as NonNullable<Options['relay']>;
  const t = new Town(), a = t.device({ relay }), b = t.device({ relay }), NO = /^I do not help with choices yet/, helps = async (e: Host) => { jobs.length = 0; const x = await e.say('Should I go to the film tonight at 7:30?'); return { no: NO.test(x.line ?? ''), weighed: jobs.includes('weigh') }; };
  for (const d of [a, b]) await d.e.run({ do: 'connect', source: 'model', on: true });
  assert.deepEqual(await helps(a.e), { no: true, weighed: false }, 'before anybody was asked');
  await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); assert.deepEqual(await helps(a.e), { no: true, weighed: false }, 'an ordinary invite');
  await a.e.keys({ step: 'invite', code: t.server.invite(30, ['medicines']) }); await awake(t, a.e); assert.deepEqual(await helps(a.e), { no: true, weighed: false }, 'another word');
  await a.e.keys({ step: 'invite', code: t.server.invite(30, ['choices']) }); await awake(t, a.e); assert.deepEqual(await helps(a.e), { no: false, weighed: true }, 'a vault that exists');
  await b.e.keys({ step: 'invite', code: t.server.invite(30, ['choices']) }); await awake(t, b.e); assert.deepEqual(await helps(b.e), { no: false, weighed: true }, 'a new vault'); a.e.stop(); b.e.stop();
});
test('a new vault made with such a code has them open, and a code is good for one vault', async () => {
  const t = new Town(), a = t.device(), b = t.device(), code = t.server.invite(30, ['medicines']); await a.e.keys({ step: 'invite', code }); await awake(t, a.e); assert.equal(a.e.ctx().medicines, undefined);
  await b.e.keys({ step: 'invite', code: t.server.invite() }); await b.e.keys({ step: 'invite', code }); await awake(t, b.e); assert.equal(b.e.ctx().medicines, 'closed'); a.e.stop(); b.e.stop();
});
test('a server from before this, or none within reach: what rings goes on, and nothing new comes in', async () => {
  const t = new Town(), sql = nodeSql(); await had(sql); const a = t.device({ sql, old: true }); await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); assert.equal(a.e.ctx().medicines, 'closed'); const n = doses(a.e).length;
  assert.ok((await dosesRing(a.e)).length > 0); await a.e.say('Dolo at 9 pm every day'); assert.equal(doses(a.e).length, n); a.e.stop();
});
// The three of the lead: in each of them the tablet of this evening rings.
for (const [name, play] of [
  ['the app is updated, and nobody has used a link', async (t: Town, a: ReturnType<Town['device']>) => { [...t.server.spaces.values()][0].opens = undefined; await awake(t, a.e); assert.equal(a.e.ctx().ends, undefined, 'nobody has decided, so nothing ends'); return a; }],
  ['a clear no comes while the app is closed', async (t: Town, a: ReturnType<Town['device']>) => { a.e.stop(); [...t.server.spaces.values()][0].opens = []; const b = t.device({ sql: a.sql, seeds: a.seeds }); await awake(t, b.e); assert.ok(b.e.ctx().ends, 'the no was heard'); return b; }],
  ['31 days without a connection', async (t: Town, a: ReturnType<Town['device']>) => { [...t.server.spaces.values()][0].opens = ['medicines']; await awake(t, a.e); assert.equal(a.e.ctx().medicines, undefined); a.d.cut = true; t.time += 31 * DAY; await awake(t, a.e); return a; }],
] as const) test(`the evening tablet still rings: ${name}`, async () => {
  const t = new Town(), sql = nodeSql(); await had(sql); const a = t.device({ sql }); await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); const b = await play(t, a), n = doses(b.e).length;
  assert.equal(b.e.ctx().medicines, 'closed'); const today = b.e.ctx().today; assert.ok((await dosesRing(b.e)).some((x) => JSON.stringify(x).includes(`${today}T20:00`)), 'tonight at eight'); assert.match(await page(b.e), /Metformin/); await b.e.say('Dolo at 9 pm every day'); assert.equal(doses(b.e).length, n, 'and nothing new comes in'); b.e.stop();
});
test('opened again after the end: it rings, and a later no has to be read anew', async () => {
  const t = new Town(), sql = nodeSql(); await had(sql); const a = t.device({ sql }); await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); await tap(a.e); t.time += DAY; await awake(t, a.e); assert.equal(a.e.ctx().medicines, 'still'); assert.deepEqual(await dosesRing(a.e), []);
  await a.e.keys({ step: 'invite', code: t.server.invite(30, ['medicines']) }); assert.ok((await dosesRing(a.e)).length > 0); [...t.server.spaces.values()][0].opens = []; await awake(t, a.e); assert.equal(a.e.ctx().medicines, 'closed'); assert.ok((await dosesRing(a.e)).length > 0); a.e.stop();
});
test('an older record that comes by sync stands there, rings until they have read, and nothing new beside it comes in', async () => {
  const sql = nodeSql(); await had(sql); const from = life(true, { sql }), to = life(false); to.change(() => to.store.join(from.store.snapshot())); assert.ok(doses(to).length >= 4); assert.ok((await dosesRing(to)).length >= 2); await tap(to); to.at.now += DAY; to.tick();
  assert.deepEqual(await dosesRing(to), []); assert.equal((await to.once('health', {})).medicines.length, 2); from.stop(); to.stop();
});
test('the first page of a long life, drawn before all is read, says the same of a medicine as the page after it', async () => {
  const sql = nodeSql(); await had(sql); const look = async () => JSON.stringify(await (await firstLook(sql, { clock: () => NOON, random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN' })).day('2026-12-17'));
  assert.match(await look(), /Metformin/); sql.run('INSERT INTO kept VALUES (?, ?)', ['opens', JSON.stringify({ words: [], at: NOON, decided: true })]); assert.match(await look(), /Metformin/); assert.match(await look(), /I have read it/);
  const e = life(false, { sql }); e.at.now -= DAY; await tap(e); e.stop(); assert.doesNotMatch(await look(), /Metformin/);
});
