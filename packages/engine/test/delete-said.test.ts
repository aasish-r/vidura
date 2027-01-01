// "Delete the note about the tiles", said or typed (docs/decisions/243): what the bin can delete goes the bin's way, at once and with Undo. The AI answers `forget`, whichever word was used.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { canon, type Rec, type Thing } from '@vidura/core';
import type { Turn } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
import { L } from '../src/lines.ts';
import { WENT } from '../src/reply.ts';
import { type Says, signed } from './hears.ts';
import { nodeSql, onDisk } from './node-sql.ts';
import { town } from './town.ts';

const D = '2026-12-18', DAY = 86_400_000, T = { by: 'me', via: 'said', made: '2026-12-10T09:00' };
const NOTE = 'Note: the tiles for the bathroom are 30 by 60, grey', TILES = 'Tiles for the bathroom, 30 by 60, grey', ASKED = 'Delete the note about the tiles', GONE = `Deleted: ${TILES}. After thirty days it is gone for good.`;
/** What the real AI answered to that sentence on 1 January 2027, as it was saved. */
const SAVED = (readFileSync(new URL('../../../evals/assistant/recorded/tries.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) as { text: string; out: { acts: Says[] } }[]).find((x) => x.text === ASKED)!.out.acts;
async function life() {
  let now = Date.parse('2026-12-17T10:00:00+05:30'), acts: Says[] = []; const sql = nodeSql(), sent: string[] = [];
  const make = (): Host => createEngine({ clock: () => ++now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, relay: async (job, input) => { sent.push(JSON.stringify(input)); return (job === 'act' ? { ok: true, out: { acts: signed(acts, input), sure: true } } : { ok: false, why: 'late' }) as never; } });
  let e = make(); await e.run({ do: 'connect', source: 'model', on: true });
  return {
    get e() { return e; }, sql, sent, later(days: number) { now += days * DAY; e.tick(); }, notes: async () => (await e.once('notes', {})).items.length,
    async say(s: string, ...as: Says[]): Promise<Turn> { acts = as; const t = await e.say(s); await e.idle(); return e.once('turn', { id: t.id }); },
    async tap(t: Turn, label: string | RegExp): Promise<Turn> { const o = t.question!.options.find((x) => (typeof label === 'string' ? x.label === label : label.test(x.label))); assert.ok(o, `${label} among ${t.question!.options.map((x) => x.label).join(' | ')}`); assert.ok((await e.run({ do: 'choose', turn: t.id, key: o.key })).ok); return e.once('turn', { id: t.id }); },
    async undo(t: Turn) { assert.ok(t.change, 'there is an Undo'); const d = await e.run({ do: 'undo', change: t.change }); assert.ok(d.ok, d.line); },
    async open() { await e.idle(); e.stop(); e = make(); await e.idle(); },
    put(...recs: object[]) { e.change(() => { e.store.commit('me', recs as Rec[]); }); },
  };
}
type Life = Awaited<ReturnType<typeof life>>;
/** So many days later, when the tidying has been there. */
const over = async (l: Life, days: number, id: string) => { l.later(days); await l.open(); for (let i = 0; i < 100 && !l.e.store.forgotten.has(id); i++) { l.e.tick(); await l.e.idle(); await new Promise((r) => { setTimeout(r, 20); }); } await l.e.idle(); assert.ok(l.e.store.forgotten.has(id)); };
const stands = (l: Life) => canon([...l.e.store.recs.values()].filter((r) => !r.gone && !('act' in r && r.act === 'said') && r.id !== WENT).sort((a, b) => (a.id < b.id ? -1 : 1))), labels = (t: Turn) => t.question?.options.map((o) => o.label) ?? [];

test('said from an empty app: a note is made, goes at once with Undo and nothing asked, comes back whole, and is gone when the app is opened anew', async () => {
  const l = await life(); await l.say(NOTE, { do: 'note', what: TILES }); const { id } = l.e.store.things('note')[0], from = l.e.store.find(id)!.from![0].id, was = stands(l);
  const t = await l.say(ASKED, ...SAVED); assert.deepEqual([t.state, t.line, t.question, await l.notes()], ['done', GONE, undefined, 0]); assert.equal(l.e.store.get(from), undefined, 'the sentence that is the note goes with it');
  await l.undo(t); assert.equal(stands(l), was); assert.ok(l.e.store.get(from)); assert.equal((await l.e.once('turn', { id: t.id })).change, undefined, 'and the answer offers no second Undo');
  const again = await l.say(ASKED, ...SAVED); assert.equal(again.line, GONE); await l.open(); assert.equal(await l.notes(), 0); await l.undo(again); assert.equal(stands(l), was); l.e.stop();
});
test('said on one device: gone on the other one too, back on both with one Undo, and gone for both after that', async () => {
  const t = await town(2); await t.link(); await t.say(0, NOTE, { do: 'note', what: TILES }); await t.meet(); const there = () => t.e.map((e) => e.store.things('note').length); assert.deepEqual(there(), [1, 1]);
  const d = await t.say(0, ASKED, SAVED); await t.meet(); assert.deepEqual(there(), [0, 0]); assert.ok((await t.e[0].run({ do: 'undo', change: d.change! })).ok); await t.meet(); assert.deepEqual(there(), [1, 1]);
  const { id } = t.e[1].store.things('note')[0]; t.cut(); await t.say(0, ASKED, SAVED); await t.e[1].run({ do: 'write', id, text: `${TILES}, matt` }); await t.meet(); await t.meet(); assert.deepEqual(there(), [0, 0], 'what the other one wrote meanwhile does not bring it back'); t.stop();
});
test('said on two devices that had not met: gone on both, and one Undo is enough', async () => {
  const t = await town(2); await t.link(); await t.say(0, NOTE, { do: 'note', what: TILES }); await t.meet(); t.cut(); const same = 'abcdef0123456789'; const d = await t.say(0, ASKED, SAVED, same); await t.say(1, ASKED, SAVED, same); await t.meet(); await t.meet();
  for (const e of t.e) assert.equal(e.store.things('note').length, 0); assert.ok((await t.e[0].run({ do: 'undo', change: d.change! })).ok); await t.meet(); for (const e of t.e) assert.equal(e.store.things('note').length, 1); t.stop();
});
test('"undo", said after it, brings it back', async () => {
  const l = await life(); await l.say(NOTE, { do: 'note', what: TILES }); await l.say(ASKED, ...SAVED); assert.equal(await l.notes(), 0); await l.say('Undo', { do: 'undo' }); assert.equal(await l.notes(), 1); l.e.stop();
});

test('two notes could be meant: nothing goes before the tap, and the one that is tapped goes with Undo', async () => {
  const l = await life(); l.put({ id: 'a', role: 'note', name: 'Tiles for the bathroom', text: 'grey', ...T }, { id: 'b', role: 'note', name: 'Tiles for the kitchen', text: 'white', ...T }); const was = stands(l);
  const t = await l.say(ASKED, ...SAVED); assert.equal(t.state, 'asking'); assert.deepEqual(labels(t).sort(), ['Leave it', 'Tiles for the bathroom', 'Tiles for the kitchen']); assert.equal(stands(l), was);
  const d = await l.tap(t, 'Tiles for the kitchen'); assert.deepEqual([d.state, d.line], ['done', 'Deleted: Tiles for the kitchen. After thirty days it is gone for good.']); assert.deepEqual(l.e.store.things('note').map((n) => n.id), ['a']); await l.undo(d); assert.equal(stands(l), was);
  const left = await l.tap(await l.say(ASKED, ...SAVED), 'Leave it'); assert.equal(left.change, undefined); assert.equal(stands(l), was); l.e.stop();
});
test('a note that a task came from: the task stays and is named, one tap deletes it too, and one Undo brings back both', async () => {
  const l = await life(); l.put({ id: 'n', role: 'note', name: TILES, text: TILES, ...T }, { id: 't', role: 'task', name: 'Measure the wall', state: 'open', from: [{ id: 'n', as: 'note' }], ...T }); const was = stands(l);
  const t = await l.say(ASKED, ...SAVED); assert.equal(t.line, `${GONE} “Measure the wall” came from it and stays.`); assert.equal(t.question!.text, t.line, 'said once'); assert.deepEqual([l.e.store.things('note').length, l.e.store.things('task').length, labels(t)], [0, 1, ['Delete that too']]); await l.undo(t); assert.equal(stands(l), was);
  const both = await l.tap(await l.say(ASKED, ...SAVED), 'Delete that too'); assert.match(both.line!, /^That is deleted too\./); assert.deepEqual([l.e.store.things('note').length, l.e.store.things('task').length], [0, 0]); await l.undo(both); assert.equal(stands(l), was); l.e.stop();
});
test('something that repeats asks only this one, or all of them, and each has its Undo; a day that was said is the one that goes', async () => {
  const l = await life(); await l.say('Yoga every Friday at 7 am', { do: 'event', what: 'Yoga', day: D, time: '07:00', every: 'week' }); const was = stands(l), on = async (day: string) => { const v = await l.e.once('day', { day }); return [...v.today, ...v.below].some((r) => /yoga/i.test(r.name)); };
  const ask = () => l.say('Delete yoga', { do: 'forget', of: 'Yoga' }), t = await ask(); assert.deepEqual([t.state, t.question!.text], ['asking', '“Yoga” repeats. Which shall go?']); assert.deepEqual(labels(t), ['Only tomorrow’s', 'All of them', 'Leave it']); assert.equal(stands(l), was);
  const one = await l.tap(t, /^Only/); assert.match(one.line!, /only tomorrow’s\. The others stay\.$/); assert.doesNotMatch(one.line!, /thirty/); assert.deepEqual([await on(D), await on('2026-12-25')], [false, true]); await l.undo(one); assert.equal(await on(D), true);
  const all = await l.tap(await ask(), 'All of them'); assert.match(all.line!, /all of them\. After thirty days it is gone for good\.$/); assert.deepEqual([await on(D), await on('2026-12-25')], [false, false]); await l.undo(all); assert.equal(stands(l), was);
  const day = await l.say('Delete yoga on the 25th', { do: 'forget', of: 'Yoga', day: '2026-12-25' }); await l.tap(day, /^Only the one on .*25/); assert.deepEqual([await on(D), await on('2026-12-25')], [true, false]); l.e.stop();
});
test('a task, also one that is done, goes with its hours, and the line says what the bin says', async () => {
  const l = await life(); l.put({ id: 'x', role: 'task', name: 'Fix the tap', state: 'done', closed: '2026-12-16T12:00', ...T }, { id: 'h', act: 'do', thing: 'x', state: 'done', effects: [], when: { day: '2026-12-16', start: '2026-12-16T10:00', minutes: 90 }, ...T }); const was = stands(l);
  const t = await l.say('Forget fixing the tap', { do: 'forget', what: 'Fix the tap' }); assert.equal(t.line, 'Deleted: Fix the tap. After thirty days it is gone for good. The 1h 30m spent on it went too.'); assert.ok(!l.e.store.get('x') && !l.e.store.get('h')); await l.undo(t); assert.equal(stands(l), was); l.e.stop();
});
test('a task written down in the same breath: both are said, and one Undo takes back both', async () => {
  const l = await life(); await l.say(NOTE, { do: 'note', what: TILES }); const was = stands(l), t = await l.say('Add milk to my list and delete the note about the tiles', { do: 'task', what: 'Buy milk' }, ...SAVED);
  assert.match(t.line!, /milk/i); assert.ok(t.line!.endsWith(GONE), t.line); assert.deepEqual([l.e.store.things('task').length, await l.notes()], [1, 0]); await l.undo(t); assert.equal(stands(l), was); l.e.stop();
});

test('when its thirty days are over, neither the note nor the sentence that named it nor its answer is anywhere, and not before', async () => {
  const l = await life(); await l.say('Note: the crown is porcelain', { do: 'note', what: 'The crown is porcelain' }); const { id } = l.e.store.things('note')[0], t = await l.say('Delete the note about the crown', { do: 'forget', what: 'note about the crown' }); assert.match(t.line!, /^Deleted: The crown is porcelain\./);
  l.later(20); await l.open(); assert.match(onDisk(l.sql), /porcelain/); await over(l, 12, id); assert.doesNotMatch(onDisk(l.sql), /porcelain|crown/); const now = await l.e.once('turn', { id: t.id }); assert.deepEqual([now.said, now.line, now.change], [L.askedToForget, 'Forgotten.', undefined]); assert.equal((await l.e.run({ do: 'undo', change: t.change! })).ok, false); l.e.stop();
});
test('a warning in the sentence that deleted something else is heard as a warning, and is still there when the thirty days are over', async () => {
  const l = await life(); l.put({ id: 'kiran', role: 'person', name: 'Kiran', ...T }); await l.say('Note: the crown is porcelain', { do: 'note', what: 'The crown is porcelain' }); const { id } = l.e.store.things('note')[0], SAID = 'Kiran must not have peanuts, and delete the note about the crown';
  const t = await l.say(SAID, { do: 'forget', what: 'note about the crown' }); assert.match(t.line!, /^Deleted: The crown/); const warned = async () => JSON.stringify(await l.say('Can Kiran have peanuts?', { do: 'choice', what: 'peanuts', who: 'Kiran', kind: 'eat' })); assert.match(await warned(), /Kiran must not have peanuts/);
  await over(l, 32, id); const now = await l.e.once('turn', { id: t.id }); assert.deepEqual([now.said, now.line], [SAID, 'Forgotten.']); assert.match(await warned(), /Kiran must not have peanuts/); assert.doesNotMatch(onDisk(l.sql), /porcelain/); l.e.stop();
});
test('a sentence that made something else as well keeps its words when the thirty days are over, and its answer no longer names what went', async () => {
  const l = await life(); await l.say('Note: the crown is porcelain', { do: 'note', what: 'The crown is porcelain' }); const { id } = l.e.store.things('note')[0], t = await l.say('Buy milk, and delete the note about the crown', { do: 'task', what: 'Buy milk' }, { do: 'forget', what: 'note about the crown' });
  await over(l, 32, id); const now = await l.e.once('turn', { id: t.id }); assert.match(now.said, /^Buy milk/); assert.equal(now.line, 'Forgotten.'); assert.equal(l.e.store.things('task').length, 1); assert.doesNotMatch(onDisk(l.sql), /porcelain/); l.e.stop();
});
test('the next sentence does not take the name of the note along to the AI', async () => {
  const l = await life(); await l.say(NOTE, { do: 'note', what: TILES }); await l.say(ASKED, ...SAVED); l.sent.length = 0; await l.say('Buy milk', { do: 'task', what: 'Buy milk' }); assert.equal(l.sent.length, 1); assert.match(l.sent[0], /Vidura deleted it/); assert.doesNotMatch(l.sent[0], /30 by 60/); l.e.stop();
});

test('what stays as it is: of a medicine it is asked whether it is stopped or goes with its history, and an allergy, a goal and what somebody else holds are asked about first', async () => {
  const l = await life(); await l.say('Thyronorm at 7 am every day', { do: 'task', name: 'Thyronorm', times: ['07:00'], every: 'day', medicine: 'yes' });
  l.put({ id: 'p', role: 'person', name: 'Asha', ...T }, { id: 'nuts', role: 'note', name: 'For the school', text: 'Kiran is allergic to peanuts', ...T }, { id: 'pen', role: 'known', name: 'Divya must not have penicillin', about: 'me', ...T }, { id: 'lily', role: 'known', name: 'Asha likes lilies', about: 'p', ...T }, { id: 'goa', role: 'goal', name: 'Goa trip', state: 'open', ...T }, { id: 'cake', role: 'task', name: 'Order the cake', state: 'open', holder: 'p', with: 'p', ...T });
  const was = stands(l), hours = l.e.store.things('rhythm').length; assert.ok(hours);
  const off = await l.say('Delete Thyronorm', { do: 'forget', of: 'Thyronorm' }); assert.equal(off.question!.text, '“Thyronorm”: stop it, or was it written down by mistake?'); assert.equal(stands(l), was);
  const loose = await l.say('Delete Thyronorm', { do: 'forget', what: 'Thyronorm' }); assert.match(loose.question!.text, /by mistake\?$/, 'by its name alone as well'); assert.equal(stands(l), was);
  for (const what of ['For the school', 'penicillin', 'Goa trip', 'Order the cake']) { const t = await l.say(`Delete ${what}`, { do: 'forget', what }); assert.equal(t.change, undefined, what); assert.equal(stands(l), was, `${what}: nothing goes before the tap`); if (t.question) assert.match(t.question.text, /^Shall I forget “/, what); else assert.equal(what, 'Order the cake'); }
  // What Vidura knows and warns of nothing goes like a note (docs/decisions/260), and the line says whose it was.
  const d = await l.say('Forget that Asha likes lilies', { do: 'forget', what: 'lilies' }); assert.match(d.line!, /^Deleted: Asha likes lilies\./); assert.ok(d.change); assert.equal(d.question, undefined); await l.e.run({ do: 'undo', change: d.change! }); assert.equal(stands(l), was);
  const all = await l.say('Forget everything'); assert.deepEqual([all.leaving, all.change], ['forget', undefined]); assert.equal(stands(l), was); l.e.stop();
});
test('a note whose own sentence tells of an allergy is asked about as well', async () => {
  const l = await life(); await l.say('Note for the school: Kiran is allergic to peanuts', { do: 'note', what: 'For the school' }); const t = await l.say('Delete the note for the school', { do: 'forget', what: 'For the school' }); assert.match(t.question!.text, /^Shall I forget “/); assert.equal((l.e.store.things('note')[0] as Thing).name, 'For the school'); l.e.stop();
});
test('a loose word stops no medicine and wipes none out: it is asked which one was meant', async () => {
  const l = await life(); await l.say('Thyronorm at 7 am every day', { do: 'task', name: 'Thyronorm 50', times: ['07:00'], every: 'day', medicine: 'yes' }); const was = stands(l); for (const what of ['Thyronorm', 'the thyronorm reminder']) { const t = await l.say(`Delete ${what}`, { do: 'forget', what }); assert.match(t.line!, /which one/i, what); assert.equal(stands(l), was, what); }
  // Taken today, and then the same words: the mark is not offered either, or the dose would be open again and ring.
  const [h] = l.e.store.between(D, D).filter((x) => x.slot); assert.ok((await l.e.run({ do: 'tick', id: h.id, done: true })).ok); const marked = stands(l), t = await l.say('Forget Thyronorm', { do: 'forget', what: 'Thyronorm' }); assert.equal(t.question, undefined); assert.equal(stands(l), marked); l.e.stop();
});
