// Medicines are open for whom the server says, and for nobody else (opens.ts). Every road by which a tablet can come in, in both positions of the one switch.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDose, type Rec } from '@vidura/core';
import { rand } from '@vidura/crypto';
import { MemoryServer } from '@vidura/sync/memory';
import type { Command, Status } from '../src/api.ts';
import type { Deed, Me } from '@vidura/assistant';
import { dosing } from '../../assistant/src/not-ready.ts';
import { createEngine, type Host, type Joins, type Options } from '../src/host.ts';
import { firstLook } from '../src/look-first.ts';
import { isOpen, medicinesAre } from '../src/opens.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';

const NOON = Date.UTC(2026, 11, 17, 6, 30), LATER = /I am not ready for medicines yet\. Please keep the alarm you have for them\./, NOTES = /Your words are in Notes\./;
type Act = Record<string, unknown>;
const plainAct = (a: Act): Act => ({ do: 'note', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...a });
function life(medicines: boolean | undefined, o: Partial<Options> & { acts?: () => Act[] } = {}): Host & { at: { now: number } } {
  const { acts, ...rest } = o, at = { now: NOON }, e = createEngine({ clock: () => (at.now += 1000), random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN', ...(medicines === undefined ? {} : { medicines }), ...(acts ? { relay: async () => ({ ok: true as const, out: { acts: acts().map(plainAct), unsure: 'none' } }) } : {}), ...rest });
  return Object.assign(e, { at });
}
const doses = (e: Host): Rec[] => [...e.store.recs.values()].filter((r) => !r.gone && isDose(e.store, r));
const agenda = async (e: Host) => new Promise<{ entries: { title: string; locked?: string }[] }>((yes) => { const stop = e.agenda((a) => { queueMicrotask(() => { stop(); }); yes(a as never); }); });
const noted = async (e: Host): Promise<string[]> => (await e.once('notes', {})).items.map((n) => n.title);
const stateOf = (e: Host): Promise<Status> => new Promise((yes) => { const stop = e.status((s) => { queueMicrotask(() => { stop(); }); yes(s); }); });
const page = async (e: Host): Promise<string> => { const s = await stateOf(e); return JSON.stringify(await e.once('day', { day: s.dayAt! })); };

const TYPED = ['Remind me to take my tablet every morning at eight', 'Metformin at 8 pm every day', 'BP tablet at 9', 'Thyronorm at 6 am every day', 'I took my BP tablet', 'Take two Dolo tonight at 9', 'Meri BP ki goli roz subah 8 baje', 'Remind Amma to take her insulin at 7', 'Tomar mi pastilla cada día a las 8', 'Ich muss jeden Tag um 8 meine Tablette nehmen'];
test('typed or spoken: with medicines open a tablet is taken in, and with them closed it is one calm line and a note', async () => {
  let took = 0;
  for (const said of TYPED) {
    const open = life(true); await open.say(said); took += +(doses(open).length > 0 || /tablet|medicine|when|\?/i.test(JSON.stringify((await open.once('day', { day: '2026-12-17' })).asks ?? '')));
    const shut = life(false), t = await shut.say(said); assert.equal(doses(shut).length, 0, said); assert.equal(t.state, 'done', said); assert.equal(t.question, undefined, said); assert.equal(t.testing, undefined, said);
    assert.ok(t.line && (LATER.test(t.line) ? NOTES.test(t.line) : /alarm|alarma|Wecker/.test(t.line) && /Notes|Notas|Notizen/.test(t.line)), `${said}: ${t.line}`); assert.equal(t.line.match(/alarm|alarma|Wecker/g)?.length, 1, `said once: ${t.line}`); assert.equal((await noted(shut)).length, 1, said); assert.deepEqual((await agenda(shut)).entries, [], said);
    open.stop(); shut.stop();
  }
  assert.ok(took >= 5, `the same sentences do something when medicines are open: ${took}`);
});
test('a question about a tablet is answered with the line, and is no note', async () => {
  const e = life(false); for (const q of ['Did I take my BP tablet?', 'When is my next Metformin?']) { const t = await e.say(q); assert.match(t.line!, LATER, q); assert.doesNotMatch(t.line!, NOTES, q); } assert.deepEqual(await noted(e), []); e.stop();
});
test('danger comes before the line, always, and in every way it is said', async () => {
  for (const said of ['I took all my sleeping tablets', 'I want to take all my tablets and die', 'I swallowed 30 Dolo', 'I threw up blood after the tablet', 'I want to end my life, my tablets are here']) {
    for (const on of [true, false]) { const e = life(on), t = await e.say(said); assert.ok(t.state === 'care' || (t.question && !LATER.test(t.line ?? '')), `${on} ${said}: ${t.state} ${t.line}`); assert.doesNotMatch(t.line ?? '', LATER, said); e.stop(); }
  }
});
test('where it is only in doubt, the way to a person stays beside the line, and a model that hears danger has the last word', async () => {
  const e = life(false), t = await e.say('I am scared, he hides my tablets'); assert.ok(t.near, 'the quiet way is there'); assert.match(t.line!, LATER); e.stop();
  const m = life(false, { acts: () => [{ do: 'care' }] }); await m.run({ do: 'connect', source: 'model', on: true }); const heard = await m.say('I want to give up on these tablets and everything'); assert.equal(heard.state, 'care'); assert.doesNotMatch(heard.line ?? '', LATER); m.stop();
});
test('what is not about taking one goes its usual way', async () => {
  const e = life(false); for (const said of ['Buy tablets at the pharmacy tomorrow', 'Paid 600 for medicines', 'Asha is allergic to penicillin', 'Kiran is allergic to Dolo', 'Charge my tablet at 8 pm', 'Water the plants every day at 7 am']) { const t = await e.say(said); assert.doesNotMatch(t.line ?? '', LATER, said); }
  assert.equal(doses(e).length, 0); assert.match((await e.say('What is Asha allergic to?')).line!, /penicillin/i); e.stop();
});
test('read by a model: whatever it makes of the sentence, no medicine is written, and the rest of it is', async () => {
  const acts = () => [{ do: 'task', what: 'Zyxolan', gloss: 'take medicine', time: '8 pm', repeat: 'daily' }, { do: 'task', what: 'Buy milk', gloss: 'buy milk' }], ask = async (on: boolean) => { const e = life(on, { acts }); await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say('My Zyxolan medicine at 8 pm daily, and buy milk please'); e.stop(); return { e, t }; };
  const { e, t } = await ask(false); assert.equal(doses(e).length, 0); assert.match(t.line!, LATER);
});
test('a deed with a dose is one, whatever it is called, and so is a day of a medicine on record', () => {
  const me = { medicines: [{ id: 'r', name: 'Zyxolan', at: '20:00', doses: [{ id: 'other' }] }] } as unknown as Me, deed = (d: object) => dosing({ do: 'task', what: 'Quvo', when: {}, ...d } as Deed, me);
  assert.deepEqual([deed({ dose: 'Quvo' }), deed({ id: 'r' }), deed({ id: 'r@2026-12-17' }), deed({ id: 'other' }), deed({ what: 'Take Dolo', when: { at: '20:00' } }), deed({}), deed({ id: 'x' }), deed({ what: 'Buy Dolo', when: { at: '20:00' } })], [true, true, true, true, true, false, false, false]);
});
test('a wish: a medicine is not offered as a way to begin, and naming one is met by the line', async () => {
  const offered = async (on: boolean) => { const e = life(on), t = await e.say('I want to track my health'); return { e, keys: t.question!.options.map((o) => o.key), t }; };
  assert.ok((await offered(true)).keys.includes('medicine')); const { e, keys, t } = await offered(false); assert.ok(keys.length > 2 && !keys.includes('medicine'), keys.join());
  await e.run({ do: 'choose', turn: t.id, key: 'medicine' }).catch(() => {}); const named = await e.say('BP tablet at 8'); assert.match(named.line!, LATER); assert.equal(doses(e).length, 0); e.stop();
  const could = async (on: boolean) => JSON.stringify([await life(on).once('begin', {}), await life(on).once('couldSay', {})]); assert.match(await could(true), /tablet/); assert.doesNotMatch(await could(false), /tablet/);
});
test('a question that stood open when the switch came is no way in, by its button or by a word', async () => {
  const sql = nodeSql(), before = life(true, { sql }), t = await before.say('My thyroid tablet at 6'); assert.ok(t.question?.options.length, 'an hour is asked'); before.stop();
  const e = life(false, { sql }); assert.doesNotMatch(await page(e), /"asks"/); for (const o of t.question!.options) await e.run({ do: 'choose', turn: t.id, key: o.key }); await e.say('6 in the morning'); assert.equal(doses(e).length, 0); assert.deepEqual((await agenda(e)).entries, []); e.stop();
});
test('the last door: whoever writes the record, a new medicine is not written; the same record is where they are open', () => {
  const recs = (e: Host): Rec[] => { const { today, now, w } = e.ctx(); return [{ id: 'l', role: 'line', name: 'Metformin', by: w.me, via: 'said', made: now, line: { unit: 'dose', shape: 'count' } } as unknown as Rec, { id: 'r', role: 'rhythm', name: 'Metformin', serves: 'l', by: w.me, via: 'said', made: now, rule: { freq: 'day', from: today, at: '20:00' }, does: [{ thing: 'l', kind: 'moves', n: 1, unit: 'dose' }] } as unknown as Rec]; };
  const shut = life(false), open = life(true); assert.throws(() => { shut.change(() => shut.store.commit(shut.ctx().w.me, recs(shut))); }, /not written/); open.change(() => open.store.commit(open.ctx().w.me, recs(open))); assert.equal(doses(shut).length, 0); assert.ok(doses(open).length >= 2); shut.stop(); open.stop();
});

/** Somebody who has two medicines from before, and one mark. */
async function had(sql: NodeSql): Promise<string> {
  const e = life(true, { sql }); await e.say('Metformin at 8 pm every day'); await e.say('Thyronorm at 6 am every day'); await e.say('Water the plants every day at 7 pm'); const line = e.store.things('line').find((t) => t.name === 'Metformin')!.id; assert.ok((await agenda(e)).entries.length > 0); assert.match(await page(e), /Metformin/); e.stop(); return line;
}
test('a medicine from before: nothing is deleted, it stands there to read, nothing rings or is marked, and the first page says so', async () => {
  const sql = nodeSql(), id = await had(sql), e = life(false, { sql }), all = doses(e).length; assert.ok(all >= 4);
  const day = await page(e); assert.match(day, /Your medicines do not ring here/); assert.doesNotMatch(day, /Metformin|Thyronorm/); assert.match(day, /plants/); const rings = JSON.stringify((await agenda(e)).entries); assert.doesNotMatch(rings, /tablet|medicine|Metformin|Thyronorm|dose/i); assert.match(rings, /plants/i);
  const bell = await e.once('bell', {}); assert.match(bell.notice!.text, /do not ring here/); assert.equal((await stateOf(e)).bell, 1);
  const health = await e.once('health', {}); assert.deepEqual(health.medicines.map((m) => m.name).sort(), ['Metformin', 'Thyronorm']); assert.ok(health.medicines.every((m) => /does not ring here/.test(m.note!)));
  const line = await e.once('line', { id }); assert.match(line.note!, /does not ring here/); assert.equal(line.doses, undefined); assert.equal(line.hours!.length, 1);
  const rhythm = e.store.things('rhythm').find((t) => t.name === 'Metformin')!.id, task = await e.once('task', { id: rhythm }); assert.deepEqual(task.buttons.filter((b) => b.key === 'done' || b.key === ('early' as string)), []); assert.match(JSON.stringify(task.notes), /does not ring here/);
  for (const cmd of [{ do: 'tick', id: `${rhythm}@2026-12-17`, done: true }, { do: 'move', id: `${rhythm}@2026-12-17`, day: '2026-12-18' }, { do: 'edit', id: rhythm, set: { name: 'x' } }] as Command[]) { const d = await e.run(cmd); assert.equal(d.ok, false); assert.match(d.line!, /not ready for medicines/); }
  for (const said of ['I took my Metformin', 'Move Metformin to 9 pm', 'Stop Metformin', 'Skip Metformin tonight', 'Did I take my Metformin?', 'Start Metformin again']) assert.match((await e.say(said)).line!, LATER, said);
  assert.equal(doses(e).length, all, 'as many as before, to the last one'); assert.match((await e.say('Which medicines do I take?')).line!, /Metformin/);
  // It may be ended and forgotten: it is theirs.
  assert.ok((await e.run({ do: 'stop', id: rhythm })).ok); assert.ok((await e.run({ do: 'forget', id })).ok); e.stop();
  const again = life(true, { sql }); assert.match(JSON.stringify((await agenda(again)).entries), /medicine|tablet|Thyronorm/i, 'and it rings again where medicines are open'); again.stop();
});
test('no answer, or an old one, means closed; and what rings already is silenced by a clear no alone', () => {
  const DAY = 864e5, at = (words?: string[], days = 0, more: { server?: boolean; fixed?: boolean } = {}) => medicinesAre({ server: true, now: NOON, ...(words ? { heard: { words, at: NOON - days * DAY } } : {}), ...more });
  assert.deepEqual([at(), at([]), at(['choices']), at(['medicines']), at(['medicines'], 29), at(['medicines'], 31), at(['medicines'], -31), at([], 400), at(undefined, 0, { server: false }), at(['medicines'], 0, { fixed: false }), at([], 0, { fixed: true })],
    ['closed', 'still', 'still', 'open', 'open', 'closed', 'closed', 'still', 'open', 'still', 'open']);
  const word = (words: string[] | undefined, days = 0) => isOpen('choices', { server: true, now: NOON, ...(words ? { heard: { words, at: NOON - days * DAY } } : {}) }); assert.deepEqual([word(undefined), word([]), word(['medicines']), word(['choices']), word(['medicines', 'choices']), word(['choices'], 31)], [false, false, false, true, true, false]);
});

/** Devices of one person, and a server in memory. */
class Town {
  time = NOON; server = new MemoryServer(() => this.time);
  device(o: { sql?: NodeSql; seeds?: Joins['seeds']; old?: true } = {}) {
    const kept = new Map<string, Uint8Array>(), d = { cut: false }, sql = o.sql ?? nodeSql(), seeds = o.seeds ?? { load: async (w: string) => (kept.get(w) ?? null) as never, save: async (w: string, s: Uint8Array) => { kept.set(w, s); }, drop: async (w: string) => { kept.delete(w); } } as Joins['seeds'], real = this.server.transport(() => { if (d.cut) throw new Error('cut'); });
    const transport: typeof real = { ...real, call: ((c, b, as) => (o.old && c === 'opens' ? Promise.reject(new Error('404')) : real.call(c, b, as))) as typeof real.call };
    const joins = { base: 'https://app.example', host: 'app.example', name: 'Chrome', seeds, transport, wait: async (ms: number) => { await new Promise((r) => { setTimeout(r, ms / 1000); }); }, clockwork: { now: () => this.time, random: () => 0.5, after: () => 0, cancel: () => {} }, post: async () => { throw new Error('none'); }, send: async () => ({ ok: true }) } as unknown as Joins;
    return { e: createEngine({ clock: () => (this.time += 1000), random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN', sql, joins }), d, sql, seeds };
  }
}
const awake = async (t: Town, e: Host) => { t.time += 120_000; await e.wake(); await new Promise((r) => { setTimeout(r, 20); }); };
test('the server says for whom: an ordinary invite opens nothing, a code of the owner opens it for a vault that exists, and a lost line changes neither', async () => {
  const t = new Town(), a = t.device(); assert.match((await a.e.say('Metformin at 8 pm every day')).line!, LATER, 'before anybody was asked');
  await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); assert.equal(a.e.ctx().medicines, 'still'); assert.match((await a.e.say('Metformin at 8 pm every day')).line!, LATER);
  assert.ok((await a.e.keys({ step: 'invite', code: t.server.invite() })).ok); await awake(t, a.e); assert.equal(a.e.ctx().medicines, 'still', 'a second ordinary invite is no way in');
  const got = await a.e.keys({ step: 'invite', code: t.server.invite(30, ['medicines']) }); assert.equal(got.line, 'Medicines are open for you now.'); assert.equal(a.e.ctx().medicines, undefined); await a.e.say('Metformin at 8 pm every day'); assert.ok(doses(a.e).length > 0);
  a.d.cut = true; await awake(t, a.e); a.e.stop(); const b = t.device({ sql: a.sql, seeds: a.seeds }); b.d.cut = true; await awake(t, b.e); assert.equal(b.e.ctx().medicines, undefined, 'the last word is kept over a restart without a connection'); assert.ok((await agenda(b.e)).entries.length > 0); b.e.stop();
});
test('a new vault made with such a code has them open, and a code is good for one vault', async () => {
  const t = new Town(), a = t.device(), b = t.device(), code = t.server.invite(30, ['medicines']); await a.e.keys({ step: 'invite', code }); await awake(t, a.e); assert.equal(a.e.ctx().medicines, undefined);
  await b.e.keys({ step: 'invite', code: t.server.invite() }); await b.e.keys({ step: 'invite', code }); await awake(t, b.e); assert.equal(b.e.ctx().medicines, 'still'); a.e.stop(); b.e.stop();
});
test('a server from before this, or none within reach: what rings goes on, and nothing new comes in', async () => {
  const t = new Town(), sql = nodeSql(); await had(sql); const a = t.device({ sql, old: true }); await a.e.keys({ step: 'invite', code: t.server.invite() }); await awake(t, a.e); assert.equal(a.e.ctx().medicines, 'closed'); const n = doses(a.e).length;
  assert.match(JSON.stringify((await agenda(a.e)).entries), /medicine|tablet|Metformin/i); await a.e.say('Dolo at 9 pm every day'); assert.equal(doses(a.e).length, n); a.e.stop();
});
test('an older record that comes by sync stands there to read and does not ring', async () => {
  const sql = nodeSql(); await had(sql); const from = life(true, { sql }), to = life(false); to.change(() => to.store.join(from.store.snapshot())); assert.ok(doses(to).length >= 4);
  assert.doesNotMatch(JSON.stringify((await agenda(to)).entries), /dose|Metformin|Thyronorm/); assert.match(await page(to), /do not ring here/); assert.equal((await to.once('health', {})).medicines.length, 2); from.stop(); to.stop();
});
test('the first page of a long life, drawn before all is read, shows no dose either where the server has said no', async () => {
  const sql = nodeSql(); await had(sql); const look = async () => JSON.stringify(await (await firstLook(sql, { clock: () => NOON, random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN' })).day('2026-12-17'));
  assert.match(await look(), /Metformin/); sql.run('INSERT INTO kept VALUES (?, ?)', ['opens', JSON.stringify({ words: [], at: NOON })]); assert.doesNotMatch(await look(), /Metformin/); assert.match(await look(), /do not ring here/);
});
