// "What usually happens to people": only beside an everyday choice, only with a source, and switched off unless `tellsUsual` is given.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import type { Act } from '../../assistant/src/acts.ts';
import { USUAL, usually } from '../../assistant/src/usually.ts';
import { demoEngine } from '../src/demo.ts';
import type { Relay } from '../src/relay.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const ask = async (said: string, tellsUsual?: boolean, kind: unknown = 'everyday', m: Partial<Act> = { what: 'the party' }) => { const sent: string[] = [], relay: Relay = async (job, i) => { sent.push(JSON.stringify(i)); return job === 'understand' ? { ok: true, out: { acts: [A('choice', m)], unsure: 'none' } } : job === 'sort' ? (kind ? { ok: true, out: { kind } } : { ok: false, why: 'late' }) : { ok: false, why: 'late' }; }; return { t: await demoEngine({ relay, ...(tellsUsual ? { tellsUsual } : {}) }).say(said), sent }; };
const NO = 'Should I say no to the birthday party on Saturday at 7?', TIMED = { what: 'say no to the party', day: 'saturday', time: '19:00' }, LINE = USUAL.find((u) => u.id === 'no')!.line;
test('nobody switched it on: nothing is said about people', async () => { assert.ok(!(await ask(NO, undefined, 'everyday', TIMED)).t.line!.includes(LINE)); });
test('beside an everyday choice it stands once, at the end, and no model is told of it', async () => {
  for (const m of [TIMED, { what: 'say no to the party' }]) { const { t, sent } = await ask(NO, true, 'everyday', m); assert.ok(t.line!.endsWith(LINE), t.line); assert.equal(t.line!.split(LINE).length, 2); assert.ok(!sent.join().includes('mind it less')); }
});
test('nothing beside a careful choice, or when nobody could say which kind it is', async () => { for (const kind of ['body', 'law', 'money', 'child', 'home', 'unsure', 'threat', false]) for (const m of [TIMED, { what: 'say no to the party' }]) assert.ok(!(await ask(NO, true, kind, m)).t.line?.includes(LINE), String(kind)); });
test('nothing on a hard day, and nothing in another language yet', async () => { for (const said of ['I have not slept for two nights. Should I say no to the birthday party on Saturday?', 'We buried my father on Monday. Should I say no to the birthday party on Saturday?', 'I feel so low. Should I say no to the birthday party on Saturday?', 'I am exhausted and everything is too much. Should I say no to the birthday party on Saturday?', 'My father passed away last week. Should I say no to the birthday party on Saturday?', 'My father died last week. Should I say no to the birthday party on Saturday?', 'I have been crying all week. Should I say no to the birthday party on Saturday?', 'Kya main birthday party ko mana kar doon, say no to the party?']) assert.ok(!(await ask(said, true, 'everyday', TIMED)).t.line?.includes(LINE), said); });
test('each line names its paper, speaks of people and not of "you", and foretells nothing', () => {
  for (const u of USUAL) { for (const k of ['who', 'title', 'where', 'found', 'read'] as const) assert.ok(u.source[k].length > 5, `${u.id} ${k}`); assert.ok(u.source.year > 1950); assert.doesNotMatch(u.line, /\b(?:you|your|will|always|never|should|must|again)\b|\d/i, u.id); assert.ok(u.line.split(' ').length <= 18, u.id); }
});
test('what it is not for: health, money, quarrels, danger', () => {
  for (const x of ['Should I finish the antibiotics by Friday?', 'Should I renew the gym membership?', 'Should I renew my health insurance?', 'Should I ask Kiran to help with a loan of 20000?', 'Should I call my old friend after the fight we had?', 'Should I text my ex after many years?', 'Should I skip my chemo to go to the wedding, they asked me', 'Should I skip dinner to lose weight?', 'Should I ask for help, I cannot go on?']) assert.equal(usually(x)?.id, undefined, x);
  for (const [x, id] of [['Should I say no to the wedding invitation?', 'no'], ['Should I write to my old friend Divya?', 'write'], ['Should I ask Arjun to help me with the sofa?', 'ask'], ['Should I take the free trial?', 'runs-on'], ['Can I finish the shelf by Sunday, before the guests come, or shall I leave it?', 'longer'], ['Should I try to finish painting the gate in two days?', 'longer']] as const) assert.equal(usually(x)?.id, id, x);
});
