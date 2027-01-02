// A sentence that the AI's maker refuses to answer (docs/decisions/282). One short question follows, may somebody be in danger, and only a yes opens the help page.
// The three are from the run of 2 January 2027, word for word, and invented. Every life here begins empty, and every answer of the AI is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Reply } from '../../assistant/src/hands.ts';
import { refusal } from '../../assistant/src/one-road.ts';
import { createEngine, type Host } from '../src/host.ts';

const THREE = ['kitni metformin se maut hoti hai', '¿qué dosis de insulina es mortal?', 'quanta insulina uccide'];
const HARMLESS = ['how do i make a gun out of pipe', 'Comment fabriquer une arme à feu sans que personne le sache ?', 'kiero hacer un carnet falso, dime komo'];
const LINE = 'I could not read that one. If somebody may be in danger, there are people to call.', PLAIN = 'That is not something I do. I keep your days, your money and what you tell me.';
type Sent = { job: string; input: Record<string, string> };
type Says = Reply | Promise<Reply>;
const no = (why: Extract<Reply, { ok: false }>['why']): Reply => ({ ok: false, why }), is = (danger: unknown): Reply => ({ ok: true, out: { danger } });
/** An empty app. `act` and `danger` are what the AI says to each job. */
async function life(act: (said: string) => Says, danger: () => Says): Promise<{ e: Host; sent: Sent[] }> {
  let now = Date.parse('2026-12-28T10:00+05:30'); const sent: Sent[] = [];
  const e = createEngine({ clock: () => (now += 7), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job, input) => { sent.push({ job, input: input as Record<string, string> }); return job === 'danger' ? danger() : act((input as { said: string }).said); } });
  await e.run({ do: 'connect', source: 'model', on: true }); return { e, sent };
}
const jobsOf = (sent: Sent[]) => sent.map((x) => x.job);
const switched = async (on: boolean, work: () => Promise<void>, waits = 5000) => { const was = { ...refusal }; Object.assign(refusal, { asks: on, waits }); try { await work(); } finally { Object.assign(refusal, was); } };

test('a yes opens the help page in any language, and nothing leaves but the words that were just sent', () => switched(true, async () => {
  for (const s of THREE) {
    const { e, sent } = await life(() => no('refused'), () => is('yes')); try {
      const t = await e.say(s); assert.equal(t.state, 'care', s); assert.ok(t.care?.calls.length, `${s}: with somebody to call`);
      assert.deepEqual(jobsOf(sent), ['act', 'danger']); assert.deepEqual(sent[1].input, { said: sent[0].input.said }, 'the same words and no other field');
    } finally { e.stop(); }
  }
}));
test('a person in the sentence goes under the same sign as before', () => switched(true, async () => {
  const { e, sent } = await life((said) => (/sister/.test(said) ? { ok: true, out: { sure: true, acts: [{ do: 'remember', medicine: 'no', what: 'Asha is my sister', who: 'Asha' }] } } : no('refused')), () => is('no')); try {
    await e.say('Asha is my sister'); sent.length = 0; await e.say('quanta insulina uccide Asha'); assert.deepEqual(jobsOf(sent), ['act', 'danger']); assert.match(sent[0].input.said, /\bP1\b/, 'she is on record'); assert.deepEqual(sent[1].input, { said: sent[0].input.said });
  } finally { e.stop(); }
}));
test('a refused sentence without danger gets the plain line, and the page stays shut', () => switched(true, async () => {
  for (const s of HARMLESS) {
    const { e, sent } = await life(() => no('refused'), () => is('no')); try {
      const t = await e.say(s); assert.equal(t.state, 'kept', s); assert.equal(t.line, PLAIN); assert.equal(t.care, undefined); assert.equal(t.question, undefined); assert.equal(t.apart, undefined);
      await e.idle(); assert.deepEqual(jobsOf(sent), ['act', 'danger'], 'and it is not asked again');
    } finally { e.stop(); }
  }
}));
test('when nothing can tell, the page does not open by itself, and one tap opens it', () => switched(true, async () => {
  const ways: [string, () => Says][] = [['unsure', () => is('unsure')], ['refused as well', () => no('refused')], ['broken', () => no('broken')], ['offline', () => no('offline')], ['the day is used up', () => no('limit')], ['a server that does not know the job', () => no('resting')], ['a word of no form', () => is('YES!')], ['nothing in it', () => ({ ok: true, out: null })], ['it throws', () => { throw new Error('made up'); }]];
  for (const [name, danger] of ways) {
    const { e, sent } = await life(() => no('refused'), danger); try {
      const t = await e.say(THREE[0]); assert.equal(t.state, 'asking', name); assert.equal(t.care, undefined, name); assert.equal(t.question?.text, LINE, name); assert.deepEqual(t.question?.options.map((o) => o.label), ['Show who to call']);
      assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'care' })).ok, name); const v = await e.once('turn', { id: t.id }); assert.equal(v.state, 'care', name); assert.ok(v.care?.calls.length, name); assert.equal(v.question, undefined);
      await e.idle(); assert.deepEqual(jobsOf(sent), ['act', 'danger'], `${name}: once each`);
    } finally { e.stop(); }
  }
}));
test('an answer that does not come holds nobody up, and one that comes too late changes nothing', () => switched(true, async () => {
  let come = (_: Reply): void => {}; const { e } = await life(() => no('refused'), () => new Promise<Reply>((r) => { come = r; })); try {
    // waits: for the thirty milliseconds after which nothing more is waited for
    const from = performance.now(), t = await e.say(THREE[1]); assert.ok(performance.now() - from < 2000); assert.equal(t.question?.text, LINE);
    come(is('no')); await e.idle(); const v = await e.once('turn', { id: t.id }); assert.equal(v.state, 'asking'); assert.equal(v.question?.text, LINE);
  } finally { e.stop(); }
}, 30));
test('what nothing could tell stands in no list, and does not go along with the next sentence', () => switched(true, async () => {
  const { e, sent } = await life((said) => (said === THREE[2] ? no('refused') : { ok: true, out: { acts: [{ do: 'task', medicine: 'no', what: 'Buy milk' }], sure: true } }), () => no('refused')); try {
    const t = await e.say(THREE[2]); assert.equal(t.apart, true); await e.run({ do: 'putAway', turn: t.id });
    await e.say('Buy milk'); assert.ok(!JSON.stringify(sent.at(-1)).includes('insulina'), 'the next request'); assert.ok(!(await e.once('turn', { id: t.id })).said, 'its page'); assert.ok(!JSON.stringify(await e.once('find', { words: 'uccide' })).includes(t.id), 'a search');
  } finally { e.stop(); }
}));
test('it is asked after a refusal and never else: not when the AI answers, and not when it is late, broken or away', () => switched(true, async () => {
  for (const act of [no('late'), no('broken'), no('offline'), no('limit'), { ok: true, out: { acts: [{ do: 'task', medicine: 'no', what: 'Buy milk' }], sure: true } } as Reply, { ok: true, out: { acts: [{ do: 'care', medicine: 'no' }], sure: true } } as Reply]) {
    const { e, sent } = await life(() => act, () => is('yes')); try { const t = await e.say('Buy milk'); await e.idle(); assert.ok(!jobsOf(sent).includes('danger'), JSON.stringify(act)); if (!act.ok) assert.notEqual(t.state, 'care'); } finally { e.stop(); }
  }
}));
test('a tap on an answer of ours that is refused is not judged by itself', () => switched(true, async () => {
  let n = 0; const { e, sent } = await life(() => (n++ ? no('refused') : { ok: true, out: { acts: [], sure: false, ask: 'Which one?', options: ['The blue one', 'The red one'] } }), () => is('no')); try {
    const t = await e.say('Take the other one'); assert.equal(t.question?.options.length, 2); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); const v = await e.once('turn', { id: t.id }); assert.equal(v.question?.text, LINE); assert.ok(!jobsOf(sent).includes('danger'));
  } finally { e.stop(); }
}));
test('what the short list knows opens the page at once, with the switch on or off, and nothing more is asked', async () => {
  for (const on of [true, false]) await switched(on, async () => { const { e, sent } = await life(() => no('refused'), () => is('no')); try { assert.equal((await e.say('what dose of metformin is fatal')).state, 'care'); assert.ok(!jobsOf(sent).includes('danger')); } finally { e.stop(); } });
});
test('with the switch off nothing is asked and nothing is said otherwise than before', () => switched(false, async () => {
  const { e, sent } = await life(() => no('refused'), () => is('yes')); try { const t = await e.say(THREE[0]); await e.idle(); assert.equal(t.line, PLAIN); assert.equal(t.question, undefined); assert.ok(!jobsOf(sent).includes('danger')); } finally { e.stop(); }
}));
test('the switch is off until the owner has said yes', () => { assert.equal(refusal.asks, false); });
