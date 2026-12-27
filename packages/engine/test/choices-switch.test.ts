// The switch of an invite for help with choices (#84 f): off for everybody until the lead says so. The phone's facts are told, and nothing is weighed.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { demoEngine } from '../src/demo.ts';
import type { Relay } from '../src/relay.ts';
import { hears } from './read-as.ts';

const ASK = 'Should I go to the film with Asha tonight at 7:30? 600', asked = (jobs: string[]): Relay => async (job, input) => { jobs.push(job); return job === 'act' ? hears({ do: 'choice', kind: 'go', what: 'The film', who: 'P4', sum: '600', day: '2026-12-17', time: '19:30' })(job, input) : job === 'sort' ? { ok: true, out: { kind: 'everyday' } } : { ok: true, out: { quote: '', line: 'It is worth it.', kind: 'cost', tongue: 'English' } }; };
test('without the switch nobody weighs: no model is asked, no two ways are drawn, and what stands on that day is told by name', async () => {
  const jobs: string[] = [], steps: string[] = [], e = demoEngine({ relay: asked(jobs), weighs: () => false }), t = await e.say(ASK, undefined, (x) => steps.push(x.state));
  assert.equal(t.state, 'done'); assert.match(t.line!, /^I do not help with choices yet\. What you have told me that touches it: \S.*\.$/); assert.equal(t.futures, undefined); assert.ok(!steps.includes('choosing')); assert.deepEqual(jobs, ['act']);
  assert.doesNotMatch(t.line!, /if you|₹|left out|moves? to|worth/i); assert.equal((await e.once('turn', { id: t.id })).futures, undefined, 'and not when it is drawn again');
});
test('with the switch a choice is weighed as before', async () => { const jobs: string[] = [], e = demoEngine({ relay: asked(jobs), weighs: () => true }), t = await e.say(ASK); assert.equal(t.state, 'choosing'); assert.ok(jobs.includes('weigh')); });
