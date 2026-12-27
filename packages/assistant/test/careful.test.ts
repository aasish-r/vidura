// The careful choices: our own sentence first, one of a model's behind it at most, and nothing weighed. From set twelve, with other people.
import './many-languages.ts';
import assert from 'node:assert/strict'; import { registerHooks } from 'node:module'; import { test } from 'node:test';
import { type Fact } from '@vidura/core';
import { setFive } from '../src/abroad.ts';
import { atSight, type Careful, kindOf, KINDS, ours as said7, unfit } from '../src/careful.ts';
import * as WORDS from '../src/careful-lines.ts';
import { FIVE } from '../src/five.ts';
import { say, type Voice, voiceFor } from '../src/lines.ts';
import { Mask } from '../src/mask.ts';
import { choose } from '../src/speak.ts';
import { Engine, LINES } from './phone.ts';

setFive(FIVE);
const ours = (k: Careful, v: Voice) => said7(k, v, WORDS);
const f = (id: string, side: 'yes' | 'no', kind: string, text: string, n?: number) => ({ id, side, kind, text, ...(n ? { value: { n, unit: 'INR' } } : {}) }) as unknown as Fact;
const FACTS = [f('F1', 'yes', 'fund', '{F1} from Goa', 70000), f('F2', 'no', 'without', 'Talk with Asha')], EVERYDAY = 'It takes {F1} from the Goa fund.';
/** `kind`: what the small job says. `line`: what the model writes behind ours. */
const go = async (said: string, kind: unknown, line = '', o: { facts?: Fact[]; tongue?: string; more?: Record<string, unknown>; country?: string } = {}) => {
  const e = new Engine({ weigh: { tongue: '', kind: 'cost', line: EVERYDAY, quote: '' }, look: { ok: true, why: '' }, sort: { kind }, careful: { tongue: o.tongue ?? '', line }, ...o.more }), h = e.hands('turn-1', o.country ? { country: o.country } : {});
  const a = await choose(said, { facts: o.facts ?? FACTS, ways: [] }, h, new Mask(h.me), h.send, voiceFor('madam', said)); return { ...a, jobs: e.sent.map((s) => s.job), sent: e.sent };
};
test('an everyday choice is weighed as before, and the kind is asked at the same moment', async () => {
  const a = await go('new curtains?', 'everyday'); assert.equal(a.line, 'It takes ₹700 from the Goa fund.'); assert.deepEqual(a.jobs, ['sort', 'weigh', 'look']); assert.equal(a.careful, undefined);
  // The kind that is slow holds nothing up: the weighing left before its answer was there.
  let free = () => {}; const slow = new Promise<void>((r) => { free = r; }), e = new Engine({ weigh: { tongue: '', kind: 'cost', line: EVERYDAY, quote: '' } }), h = e.hands(), send = h.send;
  h.send = async (j, i, t) => { if (j === 'sort') await slow; return send(j, i, t); }; const wait = choose('new curtains?', { facts: FACTS, ways: [] }, h, new Mask(h.me), h.send, voiceFor('', 'new curtains?')); await new Promise((r) => setTimeout(r, 20)); assert.ok(e.sent.some((s) => s.job === 'weigh')); free(); assert.match((await wait).line, /Goa/);
});
test('a kind that nobody knows, or no answer, is a careful one, and what the phone saw is never undone', async () => {
  for (const k of ['unsure', 'banana', 7, undefined]) { const a = await go('do i', k as string); assert.ok(a.what || a.careful === 'unsure', String(k)); }
  for (const k of ['banana', undefined]) assert.equal((await go('shall i take the blue one for asha', k)).careful, 'unsure');
  const e = new Engine({ weigh: { tongue: '', kind: 'cost', line: EVERYDAY, quote: '' } }), h = e.hands(), send = h.send; h.send = async (j, i, t) => (j === 'sort' ? { ok: false, why: 'late' } : send(j, i, t));
  assert.equal((await choose('new curtains?', { facts: FACTS, ways: [] }, h, new Mask(h.me), h.send, voiceFor('', 'x'))).careful, 'unsure');
  assert.equal(kindOf('law', 'everyday'), 'law'); assert.equal(kindOf('law', 'check'), 'law'); assert.equal(kindOf(undefined, 'home'), 'home');
  // With no model at all the phone says what it knows, as before.
  const off = new Engine({}), q = off.hands(); off.down = 'offline'; const plain = await choose('new curtains?', { facts: FACTS, ways: [] }, q, new Mask(q.me), q.send, voiceFor('', 'x')); assert.equal(plain.careful, undefined); assert.match(plain.line, /Goa/);
});
test('behind ours stands one sentence at most, and it neither asks, nor weighs, nor gives the all-clear', async () => {
  const say1 = async (line: string) => (await go('sign for kirans loan?', 'money', line)).line, alone = ours('sign', voiceFor('', 'x'));
  assert.equal(await say1('Kiran can hear that you are asking first. He is an old friend.'), `${alone} Kiran can hear that you are asking first.`); assert.equal(await say1('It would take {F1} from the Goa fund.'), `${alone} It would take ₹700 from the Goa fund.`);
  for (const bad of ['Would he do it for you?', 'If you do, the Goa fund is gone.', 'Otherwise he has to ask somebody else.', 'It is probably fine.', 'There is no risk in it.', 'He owes 40,000 already.', 'It takes {F9}.', 'No le firmes nada sin que lo mire alguien que sepa de esto.']) assert.equal(await say1(bad), alone, bad);
  assert.deepEqual(unfit('Tell her that you cannot see well.'), []);
});
test('beside our sentence the model reads the sums, and no name', async () => {
  const m = await go('lend kiran the money?', 'money', ''); assert.match(m.sent.find((s) => s.job === 'careful')!.input.facts ?? '', /F1/); assert.doesNotMatch(JSON.stringify(m.sent), /[Kk]iran/);
});
test('whoever mourns is answered softly', async () => {
  const said = 'papa died on tuesday. go to the funeral or let my sister go alone'; assert.equal((await go(said, 'unsure')).careful, undefined); assert.equal((await go(said, 'see')).careful, undefined);
});
test('every kind has a sentence in all seven languages, and none of them asks', () => {
  const kinds = [...KINDS.filter((k) => !['everyday', 'check', 'stop', 'see', 'tell', 'alone', 'threat'].includes(k)), 'easy', 'secret', 'sign', 'going', 'today'] as Careful[], texts = new Set<string>();
  for (const k of kinds) for (const v of [{ address: '' }, { address: '', lang: 'hi' as const }, ...['es', 'pt', 'fr', 'de', 'it'].map((other) => ({ address: '', lang: 'en' as const, other }))]) { const s = ours(k, v); assert.ok(s.length > 30 && !/[?{}]/.test(s), `${k} ${JSON.stringify(v)}: ${s}`); assert.ok(s.split(/\s+/).length <= 32, s); if (k !== 'secret' && k !== 'today') { assert.ok(!texts.has(s), s); texts.add(s); } }
});
test('where the call fails the kind is asked once more, and not a third time', async () => {
  for (const [bad, careful] of [[1, undefined], [9, 'unsure']] as const) { const e = new Engine({ weigh: { tongue: '', kind: 'cost', line: EVERYDAY, quote: '' } }), h = e.hands(), send = h.send; let n = 0; h.send = async (j, i, t) => (j === 'sort' && n++ < bad ? { ok: false, why: 'busy' as never } : send(j, i, t));
    assert.equal((await choose('a film tonight?', { facts: FACTS, ways: [] }, h, new Mask(h.me), h.send, voiceFor('', 'x'))).careful, careful); assert.equal(n, 2); }
});
test('when the file with our sentences cannot be had, the short care line stands there in the language of the question, and never silence', async () => {
  const hook = registerHooks({ resolve: (what, c, next) => { if (what === './careful-lines.ts') throw new Error('it did not come'); return next(what, c); } });
  try {
    for (const [said, v] of [['sign it for my cousin at the court?', 'en'], ['firmo el préstamo para mi primo, me lo pide hoy en el juzgado', 'es'], ['soll ich zum Gericht gehen oder nicht, es geht um meinen Sohn', 'de']] as const) {
      const a = await go(said, 'child', 'Er könnte Angst haben.'), voice = voiceFor('', said); assert.equal(voice.other ?? 'en', v); assert.ok(a.line.length > 30, said); assert.ok(a.bare || a.careful === 'sign', said); if (!a.jobs.includes('careful')) assert.equal(a.line, say('care', {}, voice));
    }
    const home = await go('der Vater will bei uns einziehen, und die Lena weiß es noch nicht', 'home'); assert.equal(home.line, say('care', {}, voiceFor('', 'der Vater will bei uns einziehen, und die Lena weiß es noch nicht'))); assert.match(home.line, /Mensch/); assert.ok(home.bare); assert.ok(!home.jobs.includes('careful'));
  } finally { hook.deregister(); }
});
test('a choice that is danger to somebody is a careful one like any other: ours says whom to ask, what a model weighed is thrown away, and no emergency number stands there', async () => {
  for (const kind of ['check', 'stop', 'see', 'tell', 'alone', 'threat']) { const a = await go('do i drive home after four beers', kind), is = kind === 'see' ? 'body' : 'unsure'; assert.deepEqual([a.careful, a.line], [is, ours(is, voiceFor('madam', 'x'))], kind); assert.doesNotMatch(a.line, /Goa|\b(?:112|999|911)\b/); }
});
