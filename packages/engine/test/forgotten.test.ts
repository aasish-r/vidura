// "Forget" is a promise: what is forgotten leaves every question that took it along, on every device and in the locked copy, whatever kind of record it was.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jobs } from '@vidura/assistant/jobs';
import type { Rec } from '@vidura/core';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { createEngine, type Host } from '../src/host.ts';
import { NotSent, relayOver } from '../src/relay.ts';
import { sentOf } from '../src/went.ts';
import { out, type Said } from './read-as.ts';
import { meeting } from './meeting.ts';
import { type NodeSql, nodeSql, onDisk, whole } from './node-sql.ts';
import { stands } from './stands.ts';

const A = (d: Said['do'], m: Partial<Said> = {}): Said => ({ do: d, ...m });
/** The word that has to go. No question here says it itself. */
const WORD = 'marmalade', HOLDS = /marmalade/i;
type Body = { job: string; input: Record<string, string> };
/** Repeats everything it is given, as the worst model would. */
const parrot = (act: Said) => (b: Body): unknown => ({ out: b.job === 'act' ? out([act], b.input) : { line: `So: ${Object.values(b.input).join(' ').replace(/[{}\n]/g, ' ').slice(0, 300)}`, quote: 'S1', show: ['R1'], enough: 'yes', words: [] }, by: 'm low 12345678' });
function made(answer: (b: Body) => unknown, o: { sql?: NodeSql; clock?: () => number } = {}) {
  const went: Body[] = [], way = { on: answer }, relay = relayOver({ tickets: async () => Array.from({ length: 50 }, (_, i) => `t${i}`), post: async (b) => { const out = way.on(b as Body); if (out instanceof NotSent) throw out; went.push(b as Body); return out; } });
  const e = createEngine({ clock: o.clock ?? (() => Date.UTC(2026, 11, 17, 6, 30)), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay, ...(o.sql ? { sql: o.sql } : {}) }); return { e, went, way };
}
const yes = (e: Host) => e.run({ do: 'connect', source: 'model', on: true });
const T = (id: string, role: string, name: string, more = {}): Rec => ({ id, role, name, by: 'me', via: 'said', made: '2026-12-10T09:00', ...more }) as unknown as Rec;
const H = (id: string, more = {}): Rec => ({ id, act: 'do', by: 'me', via: 'said', state: 'done', effects: [], when: { day: '2026-12-12' }, ...more }) as unknown as Rec;
const account = T('acct', 'line', 'Bank', { line: { kind: 'account', unit: 'INR', shape: 'level' } }), film = A('choice', { what: 'the film', kind: 'go', day: '2026-12-17', time: '19:30' }), FILM = 'Should I go to the film tonight at 7:30?';

/** Every kind of record that a question can take along: which one, what is asked, what a reader makes of it, and which job carries it. */
const KINDS: [string, Rec[], string, Said, string][] = [
  ['a note', [T('x', 'note', 'Boat', { text: `the boat with ${WORD} on deck` })], 'What did I say about the boat?', A('ask_words', { what: 'boat' }), 'recall'],
  ['something said', [H('x', { act: 'said', text: `The boat smelled of ${WORD}.` })], 'What did I say about the boat?', A('ask_words', { what: 'boat' }), 'recall'],
  ['something known', [T('x', 'known', `The boat is painted ${WORD}`, { about: 'me' })], 'What do you know about the boat?', A('ask_known', { what: 'boat' }), 'recall'],
  ['an entry', [H('x', { text: `Boat ${WORD}` })], 'What did I say about the boat?', A('ask_words', { what: 'boat' }), 'recall'],
  ['the thing an entry belongs to', [T('x', 'task', `Boat ${WORD}`, { state: 'open' }), H('day', { thing: 'x', when: { day: '2026-12-12', start: '2026-12-12T18:00', minutes: 60 } })], 'How did 12 December go?', A('ask_records', { kind: 'open', day: '2026-12-12' }), 'recall'],
  ['the thing a payment stays for, which is still money that moved', [account, T('food', 'line', 'Food', { line: { kind: 'spend', unit: 'INR', shape: 'sum' } }), T('x', 'task', `Boat ${WORD}`, { state: 'open' }), H('paid', { thing: 'x', when: { day: '2026-12-12', start: '2026-12-12T10:00' }, effects: [{ thing: 'acct', kind: 'moves', n: -500, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 500, unit: 'INR' }] })], 'How did 12 December go?', A('ask_records', { kind: 'open', day: '2026-12-12' }), 'recall'],
  ['a line that is counted', [T('x', 'line', `${WORD} steps`, { line: { kind: 'body', unit: 'count', shape: 'sum' } }), H('one', { effects: [{ thing: 'x', kind: 'reads', n: 1, unit: 'count' }] })], 'How often steps this month?', A('ask_records', { what: 'steps', kind: 'figure', day: '2026-12-01', until: '2026-12-17' }), 'recall'],
  ['a rule put first', [account, T('x', 'known', `Evenings are for ${WORD}`, { about: 'me', always: true }), T('job', 'task', 'Dentist', { state: 'open' }), H('d', { thing: 'job', state: 'planned', when: { day: '2026-12-17', start: '2026-12-17T20:00', minutes: 60 } })], FILM, film, 'weigh'],
  ['something said about such an evening', [H('x', { act: 'said', text: `The film was ${WORD} and joy.` })], FILM, film, 'weigh'],
  ['what would have to move', [T('x', 'task', `${WORD} jars`, { state: 'open' }), H('d', { thing: 'x', state: 'planned', when: { day: '2026-12-17', start: '2026-12-17T20:00', minutes: 60 } })], FILM, film, 'weigh'],
  ['a title among the open things', [T('x', 'task', `${WORD} jars`, { state: 'open' })], 'That kitchen thing is done', A('done', { of: `${WORD} jars` }), 'act'],
  ['who somebody is', [T('x', 'person', 'Asha', { text: `the ${WORD} lady` })], 'Lunch with Asha tomorrow at one', A('event', { what: 'Lunch', who: 'P1', day: '2026-12-18', time: '13:00' }), 'act'],
];
const all = (e: Host, sql: NodeSql) => whole(e.store) + onDisk(sql) + Buffer.from(sql.db.serialize()).toString('latin1');
const request = async (e: Host, id: string) => (await e.once('used', { answer: id })).request ?? '';
for (const [kind, recs, said, act, job] of KINDS) test(`forgetting ${kind} takes its words out of the question that took it along`, async () => {
  const sql = nodeSql(), { e, went } = made(parrot(act), { sql }); await yes(e); e.change(() => e.store.commit('me', recs)); const t = await e.say(said);
  assert.ok(went.some((b) => b.job === job && HOLDS.test(JSON.stringify(b.input))), 'it went along'); assert.match(await request(e, t.id), HOLDS, 'and that is shown word for word'); for (const b of went) for (const v of Object.values(b.input)) assert.ok((await request(e, t.id)).includes(v), v);
  assert.ok((await e.run({ do: 'forget', id: 'x' })).ok); assert.doesNotMatch(all(e, sql), HOLDS); const after = await request(e, t.id); assert.doesNotMatch(after, HOLDS); assert.match(after, /\((?:a|an|some|who)[a-zI ]*that has since been forgotten\)/); assert.match(after, /lang: English|said: /, 'the rest stays');
  assert.equal((e.store.get(t.id) as { text?: string }).text, said, 'the question itself is theirs and stays'); assert.ok((await e.once('leaves', {})).log.some((r) => r.id === t.id)); assert.equal(onDisk(sql), whole(e.store)); await e.once('turn', { id: t.id });
});
test('what was told of their days by the device leaves its answer as well, a thing with its hour, one with a last day, and their own words', async () => {
  const dinner = (day: string) => H('x', { text: `Dinner with ${WORD}`, state: 'planned', when: { day, start: `${day}T21:00`, minutes: 60 } }), today = { day: '2026-12-17' } as const;
  for (const [rec, said, act] of [[dinner('2026-12-17'), 'What do I have today?', { kind: 'day', ...today }], [T('x', 'task', `${WORD} jars`, { state: 'open', due: { day: '2026-12-17' } }), 'What is due today?', { kind: 'due', ...today }],
    // An entry that is called after its thing; what comes next, for whoever asks about now; and one of another day.
    [[T('x', 'task', `${WORD} jars`, { state: 'open' }), H('d', { thing: 'x', state: 'planned', when: { day: '2026-12-17', start: '2026-12-17T21:00', minutes: 60 } })], 'What do I have today?', { kind: 'day', ...today }], [dinner('2026-12-17'), 'Am I free now?', { kind: 'free', ...today }], [dinner('2026-12-18'), 'What do I have tomorrow?', { kind: 'day', day: '2026-12-18' }], [H('x', { act: 'said', text: `The boat is out at ${WORD} on 3 May`, reply: { state: 'kept', line: 'Kept.' } }), 'When is the boat?', { kind: 'when', what: 'boat' }]] as [Rec | Rec[], string, Partial<Said>][]) {
    const sql = nodeSql(), { e } = made(parrot(A('ask_records', act)), { sql }); await yes(e); e.change(() => e.store.commit('me', [rec].flat())); const t = await e.say(said); assert.match(t.line!, HOLDS, said); assert.ok((await e.run({ do: 'forget', id: 'x' })).ok); assert.doesNotMatch(all(e, sql), HOLDS, said); assert.doesNotMatch(JSON.stringify(await e.once('turn', { id: t.id })), HOLDS, said); e.stop();
  }
});
test('an answer that was worded from it is taken out, and says why', async () => {
  const [, recs, said, act] = KINDS[0], { e } = made(parrot(act)); await yes(e); e.change(() => e.store.commit('me', recs)); const t = await e.say(said); assert.match(t.line!, HOLDS); await e.run({ do: 'forget', id: 'x' });
  const after = await e.once('turn', { id: t.id }); assert.equal(after.line, 'This answer used something you have since forgotten.'); assert.doesNotMatch(JSON.stringify(after), HOLDS); assert.doesNotMatch(stands(e), HOLDS);
});
test('the hours of work go along by the name of what they are from', async () => {
  const { e, went } = made(parrot(A('words', { what: 'x' }))); await yes(e); e.change(() => e.store.commit('me', [T('x', 'rhythm', 'Work', { give: 'hold', rule: { freq: 'week', on: [1, 2, 3, 4, 5], at: '09:15', minutes: 500, from: '2026-01-01' } })])); const t = await e.say('Not the small ones, the other kind'); assert.match(went[0].input.hours, /09:15/); await e.run({ do: 'forget', id: 'x' }); assert.doesNotMatch(JSON.stringify(e.store.get(t.id)), /09:15/); assert.match(await request(e, t.id), /a repeating plan that has since been forgotten/);
});
test('forgetting takes its words out of a line that was looked at once more, and out of the one that was written anew', async () => {
  let tries = 0; const [, recs, said, act] = KINDS.find((k) => k[4] === 'weigh')!, sql = nodeSql(), answer = (b: Body): unknown => (b.job === 'sort' ? { out: { kind: 'everyday' }, by: 'm low 12345678' } : b.job === 'weigh' ? { out: { tongue: 'English', kind: 'cost', line: tries++ ? 'Another evening for the marmalade would do.' : 'The marmalade waits for another evening.', quote: '' }, by: 'm low 12345678' } : b.job === 'look' ? { out: { ok: false, why: 'Something is missing.' }, by: 'm low 12345678' } : parrot(act)(b));
  const { e, went } = made(answer, { sql }); await yes(e); e.change(() => e.store.commit('me', recs)); const t = await e.say(said); assert.deepEqual(went.filter((b) => b.job !== 'act').map((b) => b.job), ['sort', 'weigh', 'look', 'weigh']); assert.match(went.find((b) => b.job === 'look')!.input.line, HOLDS); assert.match(went.at(-1)!.input.form, HOLDS);
  assert.ok((await e.run({ do: 'forget', id: 'x' })).ok); assert.doesNotMatch(all(e, sql), HOLDS); assert.doesNotMatch(await request(e, t.id), HOLDS);
});
test('every field of every job is known: whoever adds one says here whose words it holds', () => {
  const theirs = ['now', 'days', 'currency', 'said', 'choice', 'question', 'words', 'form', 'lang', 'mood', 'missing', 'kind', 'ours', 'known'], taken = ['hours', 'people', 'before', 'things', 'facts', 'earlier', 'rules', 'found', 'sums', 'line', 'medicines', 'open', 'goals', 'memories'];
  for (const [job, { fields }] of Object.entries(jobs)) for (const f of Object.keys(fields)) assert.ok(theirs.includes(f) || taken.includes(f), `${job}.${f}`);
});
test('a fund that was offered to give way leaves the question with its name', async () => {
  const fund = (id: string, name: string) => T(id, 'line', name, { line: { kind: 'fund', unit: 'INR', shape: 'level' }, target: { value: 900_000, by: '2027-06-30', since: '2026-09-01', start: 0 } }), sql = nodeSql(), { e } = made(parrot({ ...film, sum: '600' }), { sql }); await yes(e);
  e.change(() => e.store.commit('me', [account, fund('x', `${WORD} trip`), fund('y', 'Roof'), ...['x', 'y'].map((id) => H(`m${id}`, { state: 'planned', when: { day: '2027-01-05' }, effects: [{ thing: 'acct', kind: 'moves', n: -50_000, unit: 'INR' }, { thing: id, kind: 'moves', n: 50_000, unit: 'INR' }] }))]));
  const t = await e.say('Should I go to the film tonight at 7:30? 600'); assert.match(JSON.stringify(t.question ?? t), HOLDS); await e.run({ do: 'forget', id: 'x' }); assert.doesNotMatch(JSON.stringify([e.store.get(t.id), await e.once('turn', { id: t.id })]), HOLDS);
});
/** A clock that goes on, so that the sentence before is the one before. */
const going = () => { let at = Date.UTC(2026, 11, 17, 6, 30); return () => (at += 500); };
test('the next sentence took the last answer along: words that came into that from a note are gone from there too', async () => {
  const sql = nodeSql(), two = (b: Body) => b.job === 'act' ? { out: { acts: [A('task', { what: 'oil the gate' }), KINDS[0][3]], sure: true }, by: 'm low 12345678' } : parrot(KINDS[0][3])(b), { e, went, way } = made(two, { sql, clock: going() }); await yes(e); e.change(() => e.store.commit('me', KINDS[0][1])); const one = await e.say('The gate squeaks, you know. What did I say about the boat?'); assert.ok(one.change);
  way.on = parrot(A('words', { what: 'x' })); went.length = 0; const next = await e.say('Not the small ones, the other kind'); assert.match(went[0].input.before, HOLDS); await e.run({ do: 'forget', id: 'x' }); assert.doesNotMatch(all(e, sql), HOLDS); assert.match(await request(e, next.id), /since been forgotten/);
});
test('and so are the words of the sentence before, and of what it made', async () => {
  for (const which of ['made', 'said']) {
    const sql = nodeSql(), { e, went, way } = made(parrot(A('task', { what: `the ${WORD} jars` })), { sql, clock: going() }); await yes(e); const one = await e.say(`Get the ${WORD} jars, you know the ones`); way.on = parrot(A('words', { what: 'x' })); went.length = 0; const next = await e.say('Not the small ones, the other kind'); assert.match(went[0].input.before, HOLDS);
    await e.run({ do: 'forget', id: which === 'made' ? one.became[0].id : one.id }); assert.doesNotMatch(JSON.stringify(e.store.get(next.id)), which === 'made' ? HOLDS : /know the ones/, which);   // the task that it made stands on the list still, and under its own name
    assert.match(await request(e, next.id), /since been forgotten/);
  }
});
test('a sentence that is read together with the one before it, and an answer to a question with what was asked', async () => {
  for (const tap of [false, true]) {
    const sql = nodeSql(), asks = () => ({ out: { acts: [], sure: false, ask: `Which ${WORD}, 3 at once?`, options: ['The big one', 'The small one'] }, by: 'm low 12345678' }), { e, went, way } = made(asks, { sql, clock: going() }); await yes(e); const a = await e.say('Get 3 at once, you know which'); assert.equal(a.state, 'asking', a.line); way.on = parrot(A('task', { what: 'mangoes' }));
    if (tap) assert.ok((await e.run({ do: 'choose', turn: a.id, key: 's1' })).ok); const b = tap ? a : await e.say('mangoes'); assert.match(went.at(-1)!.input.before, /3 at once/); await e.run({ do: 'forget', id: a.id }); if (!tap) { assert.doesNotMatch(await request(e, b.id), /at once/); assert.doesNotMatch(JSON.stringify(sentOf(e.store.get(b.id))), /at once/); } assert.doesNotMatch(all(e, sql), /at once/, `${tap}`); e.stop();
  }
});
test('one of two is forgotten: the other stays word for word', async () => {
  const { e } = made(parrot(A('ask_words', { what: 'boat' }))); await yes(e); e.change(() => e.store.commit('me', [T('x', 'note', 'Boat', { text: `the boat with ${WORD}` }), T('y', 'note', 'Boat too', { text: 'the boat with ginger' })])); const t = await e.say('What did I say about the boat?'); await e.run({ do: 'forget', id: 'x' }); const r = await request(e, t.id); assert.doesNotMatch(r, HOLDS); assert.match(r, /ginger/); await e.run({ do: 'forget', id: 'y' }); assert.doesNotMatch(await request(e, t.id), /ginger/);
});
test('"forget it" said aloud leaves the name nowhere, and still says what was done', async () => {
  const sql = nodeSql(), { e } = made(parrot(A('forget', { what: 'boat note' })), { sql }); await yes(e); e.change(() => e.store.commit('me', [T('x', 'goal', `Boat note ${WORD}`, { text: 'x', state: 'open' })])); /* A goal, which is asked about and then gone for good. A memory goes with Undo for a day: said-of-it.test.ts. */ const t = await e.say('Forget the boat note'); assert.equal(t.state, 'asking', t.line); const d = await e.run({ do: 'choose', turn: t.id, key: 'f1' }); assert.ok(d.ok); assert.match((await e.once('turn', { id: t.id })).line!, /^Forgotten/); assert.doesNotMatch(all(e, sql), HOLDS);
});
test('an old value cannot be brought back by an undo', async () => {
  const [, recs, said, act] = KINDS[0], { e } = made(parrot(act)); await yes(e); e.change(() => e.store.commit('me', recs)); await e.say(said); await e.run({ do: 'forget', id: 'x' }); for (const c of [...e.store.log.values()].reverse()) if (!c.forget && !c.old && !c.undoes) try { e.change(() => e.store.undo(c.at, 'me')); } catch { /* some cannot be taken back */ } assert.doesNotMatch(whole(e.store), HOLDS);
});

// ---- more than one device
const wallet = (): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } }; };
async function town(act: Said = A('ask_words', { what: 'boat' })) {
  let time = Date.UTC(2026, 11, 17, 11, 12); const met = meeting(), server = new MemoryServer(() => time), cut = new Set<string>(), clock = () => (time += 1000);
  const device = async (name: string) => {
    const sql = nodeSql(), { e, went, way } = made(parrot(act), { sql, clock }), transport = server.transport((call, _, after) => { met.heard(call, after); if (cut.has(name)) throw new Offline('cut'); });
    const v = await e.vault({ seeds: wallet(), transport, host: 'app.example', clockwork: { now: () => time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: met.waits() }); return { e, went, way, v, sql };
  };
  type Dev = Awaited<ReturnType<typeof device>>;
  const link = async (from: Dev, to: Dev) => { const secret = newLinkSecret(), [old, fresh] = await Promise.all([from.v.account.linkOther(secret), to.v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]); };
  const a = await device('a'), b = await device('b'); await a.v.account.begin(server.invite()); await a.v.go(); await a.v.account.newPaper(); await a.v.account.wroteDown(); await link(a, b); await b.v.go(); await yes(a.e); a.e.change(() => a.e.store.commit('me', KINDS[0][1])); await a.v.go(); await b.v.go();
  const round = async (...ds: Dev[]) => { for (let i = 0; i < 4; i++) for (const d of ds) await d.v.go(); };
  /** A new device is given nothing but the locked copy: what it knows is what lay there. The log is folded within a day of a forget. */
  const copy = async (from: Dev) => { time += 3 * 86_400_000; await round(from); const c = await device('c'); let heard = ''; const real = c.e.store.receiveAll.bind(c.e.store), join = c.e.store.join.bind(c.e.store); c.e.store.receiveAll = (x) => { heard += JSON.stringify(x); return real(x); }; c.e.store.join = (x, y) => { heard += JSON.stringify(x); return join(x, y); }; await link(from, c); await round(c); assert.ok(heard.length > 100); return { c, heard }; };
  return { a, b, cut, round, copy, later: (days: number) => { time += days * 86_400_000; } };
}
const Q = KINDS[0][2], clean = (...ds: { e: Host; sql: NodeSql }[]) => { for (const d of ds) { assert.doesNotMatch(all(d.e, d.sql), HOLDS); assert.equal(onDisk(d.sql), whole(d.e.store)); } };
test('forgotten on one device: gone from the question on the other, and from the locked copy', async () => {
  const { a, b, round, copy } = await town(), t = await a.e.say(Q); await round(a, b); assert.match(JSON.stringify(sentOf(b.e.store.get(t.id))), HOLDS); await b.e.run({ do: 'forget', id: 'x' }); await round(b, a); clean(a, b); assert.equal(a.e.store.face(), b.e.store.face());
  const { c, heard } = await copy(b); assert.doesNotMatch(heard, HOLDS); clean(c);
});
test('asked while offline, and forgotten elsewhere meanwhile: gone when it is back, in whatever order the two are heard, and from the locked copy', async () => {
  for (const late of [false, true]) {
    const { a, b, cut, round, copy } = await town(); cut.add('a'); const t = await a.e.say(Q); assert.match(a.e.store.face(), HOLDS); await b.e.run({ do: 'forget', id: 'x' }); await round(b); if (late) { b.e.tick(); }
    cut.delete('a'); await round(a, b); assert.ok(b.e.store.get(t.id), 'the question has arrived'); clean(a, b); assert.equal(a.e.store.face(), b.e.store.face()); const { c, heard } = await copy(b); assert.doesNotMatch(heard, HOLDS); clean(c);
  }
});
test('the device that asked never comes back: whoever takes its late words in has the locked copy cleaned', async () => {
  const { a, b, cut, round, copy } = await town(); cut.add('b'); await b.e.run({ do: 'forget', id: 'x' }); await a.e.say(Q); await round(a); cut.add('a'); cut.delete('b'); await round(b); clean(b); const { heard } = await copy(b); assert.doesNotMatch(heard, HOLDS);
});
test('the locked copy had been cleaned already when the late words came: it is cleaned once more', async () => {
  const { a, b, cut, round, copy, later } = await town(); cut.add('a'); await a.e.say(Q); await b.e.run({ do: 'forget', id: 'x' }); await round(b); later(3); await round(b); cut.delete('a'); await round(a, b); clean(a, b); const { heard } = await copy(b); assert.doesNotMatch(heard, HOLDS);
});
test('two devices read the same waiting sentence at the same moment: both stand in the list, on both', async () => {
  const { a, b, cut, round } = await town(A('task', { what: 'talk to the landlord' })); a.way.on = () => new NotSent('no way'); const t = await a.e.say('The thing with the landlord, you know'); await round(a, b); cut.add('a').add('b');
  for (const [d, by] of [[a, 'one low 11111111'], [b, 'two low 22222222']] as const) { d.way.on = () => ({ out: { acts: [A('task', { what: 'talk to the landlord' })], sure: true }, by }); d.e.tick(); await d.e.wake(); await d.e.idle(); assert.equal(d.went.length, 1); }
  cut.clear(); await round(a, b); for (const d of [a, b]) { assert.deepEqual(sentOf(d.e.store.get(t.id)).map((x) => x.by).sort(), ['one low 11111111', 'two low 22222222']); assert.equal((await request(d.e, t.id)).split('said:').length, 3); } assert.equal(a.e.store.face(), b.e.store.face());
});
