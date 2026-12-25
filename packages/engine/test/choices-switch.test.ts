// The switch of an invite for help with choices (#84 f): off for everybody until the lead says so. The phone's facts are told, and nothing is weighed.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import type { Act } from '../../assistant/src/acts.ts';
import { demoEngine } from '../src/demo.ts';
import { opensChoices } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { DANGER_RESTS } from '@vidura/core';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const ASK = 'Should I go to the film with Asha tonight at 7:30? 600', asked = (jobs: string[]): Relay => async (job) => { jobs.push(job); return job === 'understand' ? { ok: true, out: { acts: [A('choice', { what: 'the film', who: 'P1', amount: '600', day: 'today', time: '19:30' })], unsure: 'none' } } : job === 'sort' ? { ok: true, out: { kind: 'everyday' } } : { ok: true, out: { quote: '', line: 'It is worth it.', kind: 'cost', tongue: 'English' } }; };
test('without the switch nobody weighs: no model is asked, no two ways are drawn, and what stands on that day is told by name', async () => {
  const jobs: string[] = [], steps: string[] = [], e = demoEngine({ relay: asked(jobs), weighs: () => false }), t = await e.say(ASK, undefined, (x) => steps.push(x.state));
  assert.equal(t.state, 'done'); assert.match(t.line!, /^I do not help with choices yet\. What you have told me that touches it: \S.*\.$/); assert.equal(t.futures, undefined); assert.ok(!steps.includes('choosing')); assert.deepEqual(jobs, ['understand']);
  assert.doesNotMatch(t.line!, /if you|₹|left out|moves? to|worth/i); assert.equal((await e.once('turn', { id: t.id })).futures, undefined, 'and not when it is drawn again');
});
test('with the switch a choice is weighed as before', async () => { const jobs: string[] = [], e = demoEngine({ relay: asked(jobs), weighs: () => true }), t = await e.say(ASK); assert.equal(t.state, 'choosing'); assert.ok(jobs.includes('weigh')); });
test('somebody else in danger is no matter of the switch', { skip: DANGER_RESTS && 'help in danger rests (#142)' }, async () => {
  const e = demoEngine({ relay: asked([]), weighs: () => false }), t = await e.say('the old man next door has not opened since yesterday, his papers are still out. use the spare key?'); assert.equal(t.state, 'care'); assert.match(t.line!, /^Go and look now/);
});
test('only a vault that says yes opens it: nothing said, no vault yet and any other word are a no', () => {
  assert.equal(opensChoices({ choices: true }), true); for (const x of [undefined, {}, { choices: false }, { choices: 'yes' }, { choices: 1 }]) assert.equal(opensChoices(x), false);
});
test('a danger is told also when a model calls it a choice', { skip: DANGER_RESTS && 'help in danger rests (#142)' }, async () => {
  const SAID = 'the old man next door has not opened since yesterday, his papers are still out. use the spare key?', relay: Relay = async (job) => (job === 'understand' ? { ok: true, out: { acts: [A('choice', { what: 'use the spare key', day: 'today' })], unsure: 'none' } } : { ok: false, why: 'late' });
  const t = await demoEngine({ relay, weighs: () => false }).say(SAID); assert.equal(t.state, 'care'); assert.match(t.line!, /^Go and look now/);
});
