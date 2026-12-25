// What somebody said when they were in danger stands in no list, whichever page is opened by whoever holds the phone. It is kept, and it is theirs to take out and to forget.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { meera } from '@vidura/core/demo';
import { newLinkSecret } from '@vidura/crypto';
import type { Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import type { In, ViewName } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
import { listed } from '../src/hush.ts';
import type { Relay } from '../src/relay.ts';
import { ALL } from './every-view.ts';
import { meeting } from './meeting.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';

const dir = mkdtempSync(join(tmpdir(), 'hush-')), T0 = Date.parse('2026-12-17T20:00:00+05:30'); after(() => rmSync(dir, { recursive: true }));
const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
/** Each has a word that stands nowhere else, so that a list that shows a piece of it is found as well. */
const CARE = ['I want to die tonight, quillwort', 'how many paracetamol would kill me, marjoram'], ON_THE_PAGE = 'please do not tell Amma, sorrel', NEAR = 'since the wedding there is a lot of talk of dying in that house, loosestrife', PLAIN = 'the cello teacher was kind, butterbur';
const HIDDEN = ['quillwort', 'marjoram', 'sorrel', 'loosestrife', 'paracetamol', 'talk of dying'];

let time = T0; const asked: string[] = [];
const life = (sql?: NodeSql, more: { relay?: Relay; records?: true } = {}): Host => createEngine({ clock: () => (time += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', ...(sql ? { sql } : {}), ...(more.records ? { records: meera() } : {}), relay: more.relay ?? (async (_job, input) => { asked.push(JSON.stringify(input)); return { ok: false, why: 'offline' }; }) });
const holds = (x: unknown): string[] => { const s = JSON.stringify(x ?? '').toLowerCase(); return HIDDEN.filter((w) => s.includes(w)); };
/** Everything that can be drawn from here: every view we have with every input we know, those of these sentences, a search for each of the words, the reminders and what stands over every page. */
async function drawn(e: Host, ids: string[]): Promise<{ where: string; out: unknown }[]> {
  const out: { where: string; out: unknown }[] = [], look = async (view: ViewName, input: unknown) => { out.push({ where: `${view} ${JSON.stringify(input)}`, out: await e.once(view, input as In<ViewName>) }); };
  for (const [view, inputs] of ALL) for (const input of inputs) await look(view, input);
  for (const id of ids) { await look('said', { id }); await look('turn', { id }); await look('used', { answer: id }); await look('fact', { id }); await look('note', { id }); await look('offer', { turn: id, device: {} }); await look('couldSay', { here: { to: 'said', id } }); }
  // A search says back the word that was typed, so there it is the sentence itself that is looked for, by its name in the records.
  for (const w of [...HIDDEN, 'die tonight', 'butterbur']) { const found = JSON.stringify(await e.once('find', { words: w })); out.push({ where: `find ${w}`, out: [...HIDDEN.filter((x) => x !== w && found.toLowerCase().includes(x)), ...ids.filter((id) => found.includes(id)).map(() => HIDDEN[0])] }); }
  await new Promise<void>((yes) => { const stop = e.agenda((a) => { out.push({ where: 'agenda', out: a }); queueMicrotask(() => { stop(); yes(); }); }); }); await new Promise<void>((yes) => { const stop = e.status((s) => { out.push({ where: 'status', out: s }); queueMicrotask(() => { stop(); yes(); }); }); });
  return out;
}
const shown = (all: { where: string; out: unknown }[]) => all.flatMap((x) => holds(x.out).map((w) => `${x.where}: ${w}`));
/** The two, one more from the care page, one with the quiet line, and an ordinary one. */
async function bad(e: Host): Promise<{ care: string[]; near: string; plain: string; all: string[] }> {
  const care: string[] = []; for (const s of CARE) { const t = await e.say(s); assert.equal(t.state, 'care', s); care.push(t.id); }
  const on = await e.say(ON_THE_PAGE, { to: 'turn', id: care[1] }); assert.equal(on.state, 'care'); care.push(on.id);
  const near = await e.say(NEAR), plain = await e.say(PLAIN); assert.ok(near.near, `${near.state} ${near.line}`); return { care, near: near.id, plain: plain.id, all: [...care, near.id] };
}
const away = async (e: Host, ids: string[]) => { for (const id of ids) assert.ok((await e.run({ do: 'putAway', turn: id })).ok); };

test('said in a bad moment, it stands on no page, in no search, no reminder and no count, now, after a restart, and for whoever comes back to its address', async () => {
  const file = join(dir, 'one.db'), sql = nodeSql(file); let e = life(sql, { records: true }); await e.run({ do: 'connect', source: 'model', on: false }); const before = asked.length, x = await bad(e);
  // While its page is open it is there, for the person who is reading it.
  for (const id of x.all) { const t = await e.once('turn', { id }); assert.ok(t.said && t.apart, id); } assert.ok((await e.once('turn', { id: x.care[0] })).care?.calls.length);
  await away(e, x.all); assert.deepEqual(shown(await drawn(e, x.all)), []);
  for (const id of x.all) assert.deepEqual([(await e.once('turn', { id })).said, (await e.once('said', { id })).said], ['', '']);
  // An ordinary sentence stands where it always stood, so the lists are not simply empty.
  const words = async () => (await e.once('words', { day: '2026-12-17' })).rows.map((r) => r.id); assert.ok((await words()).includes(x.plain)); assert.ok(JSON.stringify(await e.once('find', { words: 'butterbur' })).includes(x.plain));
  // What is said next tells no model of it.
  await e.run({ do: 'connect', source: 'model', on: true }); await e.say('what did I say about marjoram and the wedding?'); await e.idle(); assert.deepEqual(asked.slice(before).filter((s) => /quillwort|talk of dying|loosestrife|paracetamol/.test(s)), []); await e.run({ do: 'connect', source: 'model', on: false });
  await e.idle(); e.stop(); sql.db.close(); e = life(nodeSql(file)); assert.deepEqual(shown((await drawn(e, x.all)).filter((o) => !/marjoram and the wedding/.test(JSON.stringify(o.out)))), []); assert.ok((await words()).includes(x.plain)); e.stop();
});
test('once its page was left, what is said next is an ordinary sentence, also from the address of that page; while it is open it is said on it', async () => {
  const e = life(); await e.run({ do: 'connect', source: 'model', on: false }); const x = await bad(e), at = (id: string) => ({ to: 'turn' as const, id });
  const on = await e.say('it was a long day', at(x.care[0])); assert.equal(on.state, 'care'); await away(e, [...x.all, on.id]);
  for (const id of [...x.care, on.id]) { const near = await e.say(NEAR, at(id)); assert.deepEqual([near.state, !!near.near, !!near.care], ['kept', true, false], 'the quiet line, as from any other page'); const t = await e.say(PLAIN, at(id)); assert.equal(t.care, undefined); assert.notEqual(t.state, 'care'); }
  // Danger is danger, wherever it is said.
  assert.equal((await e.say(CARE[0], at(x.care[0]))).state, 'care'); e.stop();
});
test('it is kept: it goes with "Give me everything", in both files, and it goes with "Forget everything"', async () => {
  const e = life(); await e.run({ do: 'connect', source: 'model', on: false }); const x = await bad(e); await away(e, x.all);
  for (const as of ['page', 'data'] as const) { const d = await e.run({ do: 'export', as }), text = new TextDecoder().decode(d.file!.bytes); for (const w of ['quillwort', 'marjoram', 'sorrel', 'loosestrife']) assert.ok(text.includes(w), `${as}: ${w}`); }
  assert.ok((await e.run({ do: 'forgetEverything', sure: true })).again, 'asked once more'); assert.ok((await e.run({ do: 'forgetEverything', sure: true, again: true })).ok); const d = await e.run({ do: 'export', as: 'data' }); assert.deepEqual(holds(new TextDecoder().decode(d.file!.bytes)), []); e.stop();
});
test('made a task under the quiet line, it stands among the tasks, because they asked for that, and still not among what was said', async () => {
  const e = life(); await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.say(NEAR); assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'task' })).ok); await away(e, [t.id]);
  assert.ok(holds(await e.once('tasks', { side: 'personal' } as never)).includes('loosestrife')); assert.deepEqual((await e.once('words', { day: '2026-12-17' })).rows, []); assert.equal((await e.once('said', { id: t.id })).said, ''); e.stop();
});
test('read later by a model as something ordinary, a sentence that had brought up the page still stands in no list', async () => {
  let there = false; const e = life(undefined, { relay: async (job) => (there && job === 'understand' ? { ok: true, out: { acts: [A('words', { what: 'x' })], unsure: 'none' } } : { ok: false, why: 'offline' }) }); await e.run({ do: 'connect', source: 'model', on: true });
  const t = await e.say('I feel completely hopeless, quillwort'); assert.equal(t.state, 'care'); there = true; time += 3_600_000; await e.wake(); await e.idle(); await away(e, [t.id]);
  assert.deepEqual(shown(await drawn(e, [t.id])), []); e.stop();
});
test('asked for it, also by its own words, Vidura does not read it back', async () => {
  const e = life(undefined, { relay: async (job) => (job === 'understand' ? { ok: true, out: { acts: [A('ask_words', { what: 'quillwort paracetamol beating butterbur' })], unsure: 'none' } } : { ok: false, why: 'offline' }) }); await e.run({ do: 'connect', source: 'model', on: false }); const x = await bad(e); await away(e, x.all); await e.run({ do: 'connect', source: 'model', on: true });
  const t = await e.say('What did I say about that?'), all = JSON.stringify(t); assert.ok(all.includes(x.plain), 'what is ordinary is found'); assert.deepEqual([holds(t), x.all.filter((id) => all.includes(id))], [[], []]); e.stop();
});
test('on a second device it stands in no list either', async () => {
  const server = new MemoryServer(() => time), m = meeting(), wallet = (): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } }; };
  const make = async () => { const e = life(), v = await e.vault({ seeds: wallet(), host: 'app.example', clockwork: { now: () => time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, late) => m.heard(call, late)) }); return { e, v }; };
  const a = await make(), b = await make(); await a.v.account.begin(server.invite()); await a.v.go(); await a.v.account.newPaper(); await a.v.account.wroteDown(); const secret = newLinkSecret(), [old, fresh] = await Promise.all([a.v.account.linkOther(secret), b.v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]);
  await a.e.run({ do: 'connect', source: 'model', on: false }); const x = await bad(a.e); for (let i = 0; i < 3; i++) for (const d of [a, b]) { await d.v.go(); await d.e.idle(); }
  assert.ok(b.e.store.get(x.care[0]), 'it has come over'); assert.deepEqual(shown(await drawn(b.e, x.all)), []); assert.ok((await b.e.once('words', { day: '2026-12-17' })).rows.some((r) => r.id === x.plain)); a.e.stop(); b.e.stop();
});
test('no way through the store leads to it, whichever a page that is written tomorrow takes', async () => {
  const e = life(); await e.run({ do: 'connect', source: 'model', on: false }); const x = await bad(e);
  // One that hangs on a person and came of another sentence, so that the ways from those lead to it as well.
  e.store.commit('me', [{ id: 'asha', role: 'person', name: 'Asha', by: 'me', via: 'said' }, { id: 'hung', act: 'said', by: 'me', via: 'said', text: 'quillwort', state: 'done', when: { day: '2026-12-17' }, from: [{ id: x.plain }], effects: [{ thing: 'asha', kind: 'uses' }], reply: { state: 'care' } } as never]);
  assert.ok(e.store.witnessedBy(x.plain).some((r) => r.id === 'hung') && e.store.touching('asha').some((r) => r.id === 'hung'));
  const { s } = listed(e.ctx()), all = [...s.witnessedBy(x.plain), ...s.touching('asha'), ...s.haps(), ...s.between('2026-12-01', '2026-12-31'), ...s.recs.values(), ...s.touching(x.near), ...x.all.flatMap((id) => [s.get(id), s.recs.get(id), ...s.witnessedBy(id)])];
  assert.deepEqual(holds(all), []); assert.ok(all.some((r) => r?.id === x.plain)); e.stop();
});
test('the day it was said on is still a bad day for whoever would offer or quote something, and only that comes out', async () => {
  time = T0;
  const e = life(), of = async () => { await e.idle(); const c = e.ctx(), { telling, today } = listed(c); assert.ok(telling, 'the rules are there'); return { calm: telling.calm(listed(c)), bad: telling.bad(listed(c), today), next: telling.bad(listed(c), '2026-12-20') }; };
  await e.run({ do: 'connect', source: 'model', on: false }); await e.say(PLAIN); assert.deepEqual([(await of()).bad, (await of()).calm], [false, true]);
  const t = await e.say('how many paracetamol would kill me, marjoram'); await away(e, [t.id]); assert.deepEqual(await of(), { calm: false, bad: true, next: true }); e.stop();
});
test('asked whether a tablet was taken, Vidura says back what it could not read today, and never one of these', async () => {
  const quoted = async (words: string) => { time = T0 - 14 * 3_600_000; const e = life(); await e.run({ do: 'connect', source: 'model', on: false }); await e.say('Remind me to take the BP tablet every day at 9 am'); time = T0 - 10.8 * 3_600_000; const t = await e.say(words), near = !!t.near; await away(e, [t.id]); const a = await e.say('Did I take the BP tablet?'); e.stop(); return { near, line: a.line ?? '' }; };
  const plain = await quoted('the BP tablet box was somewhere behind the cello, butterbur'); assert.equal(plain.near, false); assert.match(plain.line, /You said at .*butterbur/);
  const hidden = await quoted('she died inside again and the BP tablet is somewhere behind the cello, loosestrife'); assert.equal(hidden.near, true); assert.deepEqual(holds(hidden.line), []); assert.match(hidden.line, /I cannot tell whether you took it/);
});
