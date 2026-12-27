// What is told and asked around a report, with the acts that the AI gives. A value of a lab stands on this device: it is told from the record, no model ever gets it, and what it means is not for Vidura.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BIG, labReport } from '@vidura/money/fixtures';
import type { Done } from '../src/api.ts';
import type { Host } from '../src/host.ts';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';
import { nodeSql } from './node-sql.ts';

async function ready() {
  const h = hands(), e = createEngine({ sql: nodeSql(), clock: () => Date.UTC(2026, 11, 23, 5, 12), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, labs: true, relay: h.relay }); await e.run({ do: 'address', as: 'Meera' });
  return { e, sent: h.sent, say: async (said: string, ...a: Told[]) => { h.hear(...a); return e.once('turn', { id: (await e.say(said)).id }); } };
}
const keep = async (e: Host, bytes = BIG.pdf): Promise<Done> => { const d = await e.run({ do: 'file', name: 'report.pdf', type: 'application/pdf', bytes }); return e.run({ do: 'paper', paper: d.asks!.paper, key: d.asks!.key, option: 'keep' }); };
const lines = (e: Host) => [...e.store.things('line')].filter((t) => t.decimals === undefined).map((t) => t.name), asks = (what: string, more: Partial<Told> = {}): Told => ({ do: 'ask_records', what, kind: 'figure', ...more });

test('a value is told from the record with its unit and its day, the newest one, and the one of the days that were asked for', async () => {
  const { e, say } = await ready(); await keep(e, labReport('14/08/2026', [['Haemoglobin', '10.4', 'g/dL', '12.0 - 15.0']])); await keep(e);
  for (const kind of ['figure', 'last', 'open'] as const) assert.match((await say('What was my hb?', asks('haemoglobin', { kind }))).line!, /11\.2 g\/dL.*Sat 19/, kind); assert.match((await say('What was my TSH?', asks('TSH'))).line!, /4\.25 µIU\/mL/);
  const august = (await say('And in August?', asks('haemoglobin', { day: '2026-08-01', until: '2026-08-31' }))).line!; assert.match(august, /10\.4 g\/dL/); assert.doesNotMatch(august, /11\.2/); const none = (await say('And in 2024?', asks('haemoglobin', { day: '2024-01-01', until: '2024-12-31' }))).line!; assert.doesNotMatch(none, /\d\.\d/); assert.doesNotMatch((await say('What was my ferritin?', asks('ferritin'))).line!, /\d\.\d/);
});
test('no value, no range and no name on a report leaves, whatever is asked, and neither with the sentence after it', async () => {
  const { e, say, sent } = await ready(); await keep(e);
  for (const a of [asks('haemoglobin'), asks('cholesterol'), asks('health', { kind: 'open' }), asks('', { kind: 'day', day: '2026-12-19' }), { do: 'ask_words', what: 'my report' }, { do: 'ask_known' }, { do: 'choice', what: 'The film tonight', kind: 'go' }, { do: 'plan_week' }, { do: 'cannot', what: 'Low haemoglobin', kind: 'medical' }, { do: 'words', what: 'Hello' }] as Told[]) await say('That, please', a);
  const all = JSON.stringify(sent); assert.ok(sent.some((x) => x.job !== 'act'), 'something was asked'); for (const x of ['11.2', '212', '18.4', '4.25', 'g/dL', 'SAMPLE', '13.0', 'MCV']) assert.ok(!all.includes(x), `${x} in ${all.slice(Math.max(0, all.indexOf(x) - 200), all.indexOf(x) + 40)}`);
});
test('a value of somebody else is never answered with their own, on record or not, and each has the own one', async () => {
  const { e, say } = await ready(); await keep(e); for (const kind of ['figure', 'last', 'open'] as const) { const t = await say("What was Arjun's haemoglobin?", asks('haemoglobin', { who: 'Arjun', kind })); assert.doesNotMatch(JSON.stringify([t.line, t.lists]), /11\.2|lab:hb/, kind); }
  const by = e.ctx().w.me; e.change(() => e.store.commit(by, [{ id: 'arjun', role: 'person', name: 'Arjun', by, via: 'said' }, { id: 'w-his', role: 'line', name: 'Weight', about: 'arjun', by, via: 'said', page: 'body', line: { unit: 'kg', shape: 'level', kind: 'body' } }, { id: 'w-own', role: 'line', name: 'Weight', by, via: 'said', page: 'body', line: { unit: 'kg', shape: 'level', kind: 'body' } }, ...[['w-his', 81000, 'arjun'], ['w-own', 64000, undefined]].map(([thing, n, about]) => ({ id: `r-${thing}`, act: 'reading', state: 'done', text: 'Weight', by, via: 'said', ...(about ? { about } : {}), when: { day: '2026-12-22' }, effects: [{ thing, kind: 'reads', n, unit: 'kg' }] }))] as never));
  const his = JSON.stringify((await say("What is Arjun's weight?", asks('weight', { who: 'Arjun' }))).lists), own = JSON.stringify((await say('What is my weight?', asks('weight'))).lists); assert.match(his, /81/); assert.doesNotMatch(his, /64/); assert.match(own, /64/); assert.doesNotMatch(own, /81/);
});
test('what a value means is not for Vidura: the way to somebody who knows, and no figure beside it', async () => { const { e, say } = await ready(); await keep(e); const t = await say('Is my haemoglobin too low?', { do: 'cannot', what: 'Low haemoglobin', kind: 'medical' }); assert.match(t.line!, /doctor|pharmacist/i); assert.doesNotMatch(JSON.stringify(t), /11\.2/); });
test('the paper knows the sentence that was said beside it, whichever came first', async () => {
  const own = (e: Host) => [...e.store.things('file')][0].from?.map((x) => x.id) ?? [], a = await ready(), t = await a.say('I was tired, so I had some tests done', { do: 'log', what: 'Tired' }); await keep(a.e); assert.ok(own(a.e).includes(t.id));
  const b = await ready(); await b.e.run({ do: 'file', name: 'report.pdf', type: 'application/pdf', bytes: BIG.pdf }); const u = await b.say('I was tired, so I had some tests done', { do: 'log', what: 'Tired' }); assert.ok(own(b.e).includes(u.id));
});
test('danger comes before every report, and nothing of the report stands beside it', async () => { const { e, say } = await ready(); await keep(e); const t = await say('I am so tired of all of it', { do: 'care' }); assert.equal(t.state, 'care'); assert.doesNotMatch(JSON.stringify(t), /results|haemoglobin/i); });
test('something that was felt is no task and no line of its own, and Undo takes it back', async () => {
  const { e, say } = await ready(), t = await say('I was tired', { do: 'log', what: 'Tired' }), felt = () => [...e.store.haps()].filter((h) => h.act === 'do' && h.text === 'Tired').map((h) => [h.state, h.when.day]); assert.deepEqual([lines(e), [...e.store.things('task')], felt()], [[], [], [['done', '2026-12-23']]]); await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(felt(), []);
});
test('a line that was asked for is on Track before anything stands on it, and one that nobody asked for is not', async () => {
  const { e, say } = await ready(), by = e.ctx().w.me; await say('Track my tired days', { do: 'track', what: 'Tired days' }); e.change(() => e.store.commit(by, [{ id: 'w2', role: 'line', name: 'Lifted', by, via: 'guessed', page: 'body', line: { unit: 'kg', shape: 'level' } }] as never));
  const cards = (await e.once('track', { page: 'body' })).groups.flatMap((g) => g.cards).map((c) => c.name); assert.ok(cards.includes('Tired days'), cards.join()); assert.ok(!cards.includes('Lifted'), cards.join());
});
// The table of what a lab measures is asked by `lab-said.ts`, from the sentence, and nothing on this road calls it: the figure is written down as words and stands on no line.
test('a value that is told stands on the line of the report, in its unit', { todo: 'a value of a lab that is told is kept as words and not as a figure on its line' }, async () => {
  const { e, say } = await ready(); await keep(e); const t = await say('haemoglobin 11.4', { do: 'log', what: 'Haemoglobin', n: 11.4, unit: 'g/dL' }), v = async () => (await e.once('line', { id: 'lab:hb' })).values!.map((x) => x.right); assert.deepEqual((await v()).sort(), ['11.2 g/dL', '11.4 g/dL']); await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await v(), ['11.2 g/dL']);
});
