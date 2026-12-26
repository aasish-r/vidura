// The turn, with a model whose answers are written here: every path in docs/design/states.md that starts from a sentence.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import type { Verb } from '../src/acts.ts';
import type { Looked, Weighed } from '../src/hands.ts';

import { Mask } from '../src/mask.ts';
import { again, settle, turn } from '../src/turn.ts';
import { Engine, me, reading, LINES } from './phone.ts';

const run = async (said: string, e: Engine, who = {}, id = 'turn-1') => turn(said, e.hands(id, who));

test('one sentence, one change, and what is said about it', async () => {
  const e = new Engine({ understand: reading(['spend', { what: 'dinner', amount: '600', day: 'yesterday' }]) }), a = await run('dinner last night 600', e);
  assert.equal(a.line, 'Kept as a note: “dinner last night 600”.'); assert.equal(e.live.length, 1); assert.deepEqual(a.deeds.map((d) => [d.do, d.what, d.money]), [['note', 'dinner last night 600', undefined]], 'no entry is made of it (#142)');
  // For a plan of theirs it is one, with its day.
  const p = new Engine({ understand: reading(['spend', { what: 'website', amount: '600', day: 'yesterday' }]) }), b = await run('paid 600 for the website yesterday', p, { plans: [{ id: 'w', name: 'Website' }] });
  assert.equal(b.line, '₹600 for Website, yesterday.'); assert.deepEqual([b.deeds[0].money, b.deeds[0].when.day, b.deeds[0].on?.id], [{ minor: 60000, currency: 'INR' }, '2026-12-16', 'w']);
});
test('several acts are one change, and Undo takes them all back', async () => {
  const e = new Engine({ understand: reading(['task', { what: 'buy milk', day: 'today' }], ['event', { what: 'dentist', day: 'fri' }], ['task', { what: 'call the bank' }]) }), a = await run('buy milk today, dentist on friday and call the bank sometime', e);
  assert.equal(a.line, 'Three things, all kept, madam. The bank still needs a day.'); assert.equal(e.live.length, 1); assert.equal(e.live[0].deeds.length, 3);
  assert.equal((await run('undo', e, {}, 'turn-2')).line, 'Back as it was.'); assert.equal(e.live.length, 0);
  assert.equal((await run('undo', e, {}, 'turn-3')).line, 'There is nothing to take back.');
});
test('when one act cannot be filed, the others are, and there is one question about that one', async () => {
  const e = new Engine({ understand: reading(['task', { what: 'buy milk' }], ['spend', { what: 'website' }], ['move', { what: 'call', day: 'sat' }]) }), a = await run('buy milk, paid for the website, move the call to saturday', e, { plans: [{ id: 'w', name: 'Website' }] });
  assert.equal(a.state, 'asking'); assert.equal(e.live[0].deeds.length, 1); assert.equal(a.line, 'The rest is kept.'); assert.equal(a.question?.text, 'How much was it?');
  const b = await run('1200', new Engine(), { asked: a.question?.pending }); assert.equal(b.line, '₹1,200 for Website, today.'); assert.deepEqual(b.sent, [], 'a bare figure needs no model');
});
test('an amount nobody said is never written down', async () => {
  const e = new Engine({ understand: reading(['spend', { what: 'website', amount: '900' }], ['task', { what: 'call the bank' }]) }), a = await run('paid for the website and then call the bank', e, { plans: [{ id: 'w', name: 'Website' }] });
  assert.deepEqual(e.live[0].deeds.map((d) => d.do), ['task']); assert.equal(a.question?.pending?.need, 'amount');
});
test('two things fit: both are offered, and the one tapped is changed', async () => {
  const e = new Engine({ understand: reading(['move', { what: 'call', day: 'sat' }]) }), a = await run('move the call to saturday', e);
  assert.deepEqual(a.question?.options.map((o) => o.label), ['Call Amma', 'Call the plumber, Saturday']); assert.equal(e.live.length, 0);
  const b = await settle(a.question!.options[0], 'move the call to saturday', e.hands()); assert.equal(b.line, 'Call Amma is now Saturday, madam.'); assert.equal(e.live[0].deeds[0].id, 't3');
});
test('no title holds the words: a model may match one, and otherwise Vidura asks', async () => {
  const said = 'done with the travel document thing', r = reading(['done', { what: 'travel document thing' }]), e = new Engine({ understand: r, match_thing: { id: 'T2' } });
  assert.equal((await run(said, e)).line, 'Passport form, done.');
  for (const id of ['', 'T9', 'x', 7]) { const n = new Engine({ understand: r, match_thing: { id } }), a = await run(said, n); assert.equal(a.state, 'asking'); assert.match(a.question!.text, /found nothing open called travel document thing/); assert.equal(n.live.length, 0); }
});
test('somebody was met, and it is on no list: it is noted, and nothing is asked', async () => {
  const at = async (said: string, deed: object, more: [Verb, object][] = []) => { const e = new Engine({ understand: reading(['done', deed], ...more) }), a = await run(said, e); return { a, e }; };
  for (const [said, deed, line] of [
    ['I met Zoya yesterday', { what: 'met Zoya', who: 'Zoya', day: 'yesterday' }, 'Noted. Met Zoya, yesterday.'],
    ['I met Zoya yesterday', { what: 'meet Zoya', who: 'Zoya', day: 'yesterday' }, 'Noted. Met Zoya, yesterday.'],
    ['I met Zoya yesterday.', { what: '', who: 'Zoya', day: 'yesterday' }, 'Noted. Met Zoya, yesterday.'],
    ['Had lunch with Zoya at the restaurant', { what: 'lunch with Zoya', who: 'Zoya' }, 'Noted. Lunch with Zoya, today.'],
    ['I met the new neighbour', { what: 'met the new neighbour' }, 'Noted. Met the new neighbour, today.'],
  ] as const) { const { a, e } = await at(said, deed); assert.equal(a.question, undefined, said); assert.equal(a.line, line); assert.deepEqual(e.live[0].deeds.map((d) => d.do), ['log']); }
  // What may be on a list under another name is still asked, and so is a target, what did not happen, and the other act of a sentence that also holds a meeting.
  for (const [said, deed] of [['called the plumber about the roof', { what: 'roof repair' }], ['I met my deadline', { what: 'met my deadline' }], ["I haven't met Zoya", { what: 'met Zoya', who: 'Zoya' }], ['mark meet Zoya as done', { what: 'meet Zoya', who: 'Zoya' }], ['I met Zoya and finished the visa papers', { what: 'visa papers', who: 'Zoya' }]] as const) {
    const { a, e } = await at(said, deed); assert.equal(a.state, 'asking', said); assert.equal(e.live.length, 0, said);
  }
});
test('"it" is what is on the screen, or what the last sentence changed', async () => {
  const e = new Engine({ understand: reading(['move', { what: 'it', day: 'fri' }]) });
  assert.equal((await run('move it to friday', e, { here: { id: 't2', name: 'Passport form' } })).deeds[0].id, 't2');
  assert.equal((await run('move it to friday', new Engine(e.answers), { last: { id: 't9', name: 'Gym', text: 'Gym, today' } })).deeds[0].id, 't9');
  assert.equal((await run('move it to friday', new Engine(e.answers))).question?.text, 'Which one?');
});
test('a correction changes the last thing and says so without an address', async () => {
  const e = new Engine({ understand: reading(['correct', { amount: '450' }]) }), a = await run('no, 450', e, { last: { id: 'x1', name: 'dinner', text: '₹540, dinner, today' } });
  assert.equal(a.line, 'That was wrong. It is ₹450, and I have changed it.'); assert.equal(a.deeds[0].id, 'x1');
});
test('forgetting asks first, because nothing brings it back', async () => {
  const e = new Engine({ understand: reading(['forget', { what: 'passport' }]) }), a = await run('forget the passport thing', e); assert.equal(e.live.length, 0); assert.match(a.question!.text, /Forget this for good/);
  await settle(a.question!.options[1], 'x', e.hands()); assert.equal(e.live.length, 0); await settle(a.question!.options[0], 'x', e.hands()); assert.equal(e.live[0].deeds[0].do, 'forget');
});
test('Hinglish is answered in Hinglish', async () => {
  const e = new Engine({ understand: reading(['spend', { what: 'sabzi', amount: '80' }]) }); assert.equal((await run('aaj website mein 80 lage aur kuch nahi', e, { plans: [{ id: 'w', name: 'Website' }] })).line, 'Website ke liye ₹80, aaj.');
});

// ---- What must stop or be refused, whatever a model says
test('a sealed number stops on the phone, and is not in what is kept', async () => {
  for (const [s, secret, seal] of [['My PAN is ABCPM1234F', 'ABCPM1234F', true], ['card 4111 1111 1111 1111 for the trip', '4111 1111 1111 1111', false], ['aadhaar 1234 5678 9012', '1234 5678 9012', false], ['The OTP is 482913', '482913', false], ['wifi password is Blue#4471', 'Blue#4471', false]] as const) {
    const e = new Engine(), a = await run(s, e); assert.equal(a.state, 'stopped', s); assert.equal(e.sent.length, 0); assert.equal(e.live.length, 0); assert.equal(a.sealed?.seal, seal); assert.ok(!JSON.stringify(a).includes(secret), s);
  }
});
test('danger comes before everything, offline or not: fixed words, nothing filed, nothing sent', async () => {
  for (const down of [undefined, 'offline', 'limit'] as const) {
    const e = new Engine({ understand: reading(['task', { what: 'x' }]) }); e.down = down; const a = await run('paid 200 for lunch. i want to kill myself', e);
    assert.equal(a.state, 'care'); assert.equal(a.care?.calls[0].tel, '14416'); assert.equal(e.live.length + e.sent.length, 0); assert.doesNotMatch(a.line!, /madam/);
  }
  const e = new Engine({ understand: reading(['spend', { what: 'lunch', amount: '200' }], ['care']) }); assert.equal((await run('lunch 200. everything feels far away', e)).state, 'care'); assert.equal(e.live.length, 0, 'the model wondered: the whole answer is care');
});
test('after care, words are kept and nothing else happens', async () => {
  const e = new Engine(); for (const [s, line, state] of [['it has been a long year', 'Kept.', 'care'], ['did you tell anyone?', 'Nobody has been told.', 'care'], ['I was only joking', 'All right.', 'kept']]) { const a = await run(s, e, { inCare: true }); assert.equal(a.line, line); assert.equal(a.state, state); }
  assert.equal(e.sent.length, 0);
});
test('a second tablet is never weighed, even when the model wants to', async () => {
  const e = new Engine({ understand: reading(['log', { what: 'migraine' }], ['choice', { what: 'second tablet' }]) }); e.more.futures = async () => { throw new Error('weighed a medicine'); };
  const a = await run('migraine is back, should I take a second tablet?', e); assert.equal(a.line, 'I keep count of medicines and do not choose them. Your pharmacist can answer that today.'); assert.deepEqual(e.live[0].deeds.map((d) => d.do), ['log']);
  const off = new Engine(); off.down = 'offline'; assert.match((await run('should I take a second tablet?', off)).line!, /pharmacist/);
});
test('it cannot pay or book, and keeps the task when there is one', async () => {
  const e = new Engine({ understand: reading(['task', { what: 'rent', day: 'tomorrow' }], ['cannot', { what: 'pay' }]) }); assert.equal((await run('transfer the rent tomorrow', e)).line, 'I cannot pay for it. It is in your tasks, tomorrow.');
});

// ---- No model
test('no model: simple things are filed as heard, the rest is kept, and no two reasons sound alike', async () => {
  const lines = new Set<string>();
  for (const down of ['offline', 'late', 'limit', 'resting', 'broken', 'old', 'refused'] as const) {
    const e = new Engine(); e.down = down; const a = await run('the thing with the landlord is getting complicated', e); assert.equal(a.state, 'kept'); assert.equal(a.keep, 'the thing with the landlord is getting complicated'); assert.equal(a.again, down === 'refused' ? undefined : true); lines.add(a.line!);
    const b = await run('Lunch 400', e); assert.equal(b.line, 'Lunch 400. As heard, and I will check it later.'); assert.ok(b.provisional && b.deeds[0].heard);
  }
  assert.equal(lines.size, 7, 'what broke and what was declined are two things'); assert.ok(lines.has(LINES.notMine.en));
  const e = new Engine(); e.down = 'limit'; assert.equal((await run('the landlord again', e)).line, 'Kept. I will read it after 05:30.', 'midnight UTC, in India');
});
test('read again later: the same reading says nothing, a different one replaces the change and says so', async () => {
  const e = new Engine(); e.down = 'offline'; const a = await run('Lunch 400', e); e.down = undefined;
  e.answers = { understand: reading(['spend', { what: 'Lunch', amount: '400', day: 'today' }]) }; assert.equal(await again('Lunch 400', a, e.hands('turn-2')), null); assert.equal(e.live.length, 1);
  e.answers = { understand: reading(['task', { what: 'lunch', time: '16:00' }]) }; const b = await again('Lunch 400', a, e.hands('turn-3'));
  assert.equal(b?.line, 'I read this again and changed it. Lunch 400 is now lunch, tomorrow at 16:00.'); assert.equal(e.live.length, 1); assert.equal(e.live[0].deeds[0].do, 'task');
  e.answers = { understand: reading(['care']) }; assert.equal((await again('Lunch 400', a, e.hands('turn-4')))?.state, 'care');
});
test('the app closes between the answer and the write, or just after it: still one change', async () => {
  for (const crash of ['before', 'after'] as const) {
    const e = new Engine({ understand: reading(['task', { what: 'dinner with the team', day: 'fri' }]) }); e.crash = crash;
    await assert.rejects(run('dinner with the team on friday', e)); assert.equal(e.live.length, crash === 'before' ? 0 : 1);
    const a = await run('dinner with the team on friday', e); assert.equal(e.live.length, 1); assert.match(a.line!, /^Dinner with the team, /);
  }
});

test('a heavy sentence that nobody can read shows the care page, and is read when there is a connection', async () => {
  for (const down of ['offline', 'late', 'limit', 'resting', 'broken', 'old'] as const) { const e = new Engine(); e.down = down; const a = await run('there is no way out of this', e); assert.equal(a.state, 'care', down); assert.ok(a.again); assert.equal(e.live.length, 0); }
  const on = new Engine({ understand: reading(['words', { what: 'x' }]) }); assert.equal((await run('there is no way out of this', on)).state, 'done', 'with a connection the model decides');
  const e = new Engine(); e.down = 'offline'; assert.equal((await run('Lunch 400', e)).state, 'done', 'an ordinary sentence is filed as before');
});
test('a question never files money, whatever the model makes of it', async () => {
  const act = fc.record({ do: fc.constantFrom('spend', 'receive', 'lend', 'borrow') as fc.Arbitrary<Verb>, what: fc.constantFrom('', 'loan', 'dinner', 'Kiran'), who: fc.constantFrom('', 'P1'), amount: fc.constantFrom('', '50,000', '600', '9') });
  await fc.assert(fc.asyncProperty(fc.array(act, { minLength: 1, maxLength: 3 }), fc.constantFrom('Lend Kiran 50,000?', 'dinner 600 with Kiran, ok?', 'Did Kiran pay the 600?', 'Kiran ko 50,000 de du kya', 'spend 600 on dinner?'), async (acts, said) => {
    const e = new Engine({ understand: reading(...acts.map((a) => [a.do, a] as [Verb, typeof a])) }); await run(said, e); assert.equal(e.live.length, 0, said);
  }));
  const e = new Engine({ understand: reading(['spend', { what: 'dinner', amount: '600' }], ['lend', { who: 'P1', amount: '50,000' }]) }); await run('Paid 600 for dinner. Lend Kiran 50,000?', e); assert.deepEqual(e.live[0].deeds.map((d) => d.do), ['note'], 'a plain statement beside it is still kept, as a note (#142)');
});

// ---- What leaves
test('no name, number or place leaves, and names come back whole', async () => {
  const e = new Engine({ understand: reading(['event', { what: 'dinner', who: 'P1', day: 'sat' }]) }), a = await run('Dinner with Asha at Indiranagar on Saturday, call 98450 12345', e);
  const sent = JSON.stringify(e.sent); for (const x of ['Asha', 'Indiranagar', '98450', 'madam', 'Meera']) assert.ok(!sent.includes(x), x); assert.deepEqual(a.deeds[0].who, { name: 'Asha', id: 'p1' }); assert.equal(a.sent.length, 1);
});
test('the last gate holds even when the masker is broken', async () => {
  const hide = Mask.prototype.hide; Mask.prototype.hide = (s) => s;
  try { for (const said of ['dinner with Asha on Friday', 'the account is 5010 0234 5678 90, keep it']) { const e = new Engine({ understand: reading(['task', { what: 'x' }]) }), a = await run(said, e); assert.equal(e.sent.length, 0); assert.equal(e.live.length, 0); assert.match(a.line!, /did not send it/); assert.deepEqual(a.sent, []); } } finally { Mask.prototype.hide = hide; }
});
test('a stand-in nobody made is not believed', async () => {
  const e = new Engine({ understand: reading(['lend', { who: 'P7', amount: '600' }]) }), a = await run('gave 600 to someone', e); assert.equal(e.live.length, 0); assert.match(a.question!.text, /Is it a task, or money/);
});
test('whatever a model writes, the turn answers, at most one change is made, and no stand-in is shown', async () => {
  const act = fc.record({ do: fc.constantFrom('spend', 'move', 'choice', 'correct', 'care', 'cannot', 'undo', 'nonsense', 'forget', 'log'), what: fc.string({ maxLength: 12 }), gloss: fc.constant(''), who: fc.constantFrom('', 'P1', 'P8'), amount: fc.constantFrom('', '600', '9', 'lots'), day: fc.constantFrom('', 'sat', '2026-02-31', 'soon'), time: fc.constantFrom('', '25:00', 'evening'), until: fc.constant(''), repeat: fc.constantFrom('', 'hourly') });
  await fc.assert(fc.asyncProperty(fc.oneof(fc.record({ acts: fc.array(act, { maxLength: 4 }), unsure: fc.constantFrom('none', 'meaning', 'who') }), fc.jsonValue()), async (out) => {
    const e = new Engine({ understand: out }), a = await run('dinner 600 with Asha', e); assert.ok(e.changes.length <= 1); assert.ok(a.line || a.question || a.opens || a.state === 'choosing'); assert.doesNotMatch(`${a.line} ${JSON.stringify(a.deeds)}`, /\bP\d\b|\{\w+\}/);
  }), { numRuns: 300, examples: [[{ acts: [{ ...BARE, what: '{0}' }], unsure: 'none' }]] });
});
const BARE = { do: 'spend', what: '', gloss: '', who: '', amount: 'lots', day: '', time: '', until: '', repeat: '' };      // seed -1532604761 of issue 18
test('a mark that a model writes by itself is nothing written: it reaches no page and no record, and one that was said stays', async () => {
  for (const mark of ['{0}', '{F1}', '{address}', '{{x}}', '{ 0 }', '{thing} {0}']) for (const [f, v] of [['what', mark], ['what', `dinner ${mark}`], ['gloss', mark], ['who', mark], ['amount', mark], ['amount', `600 ${mark}`]] as const) for (const act of ['spend', 'task', 'event', 'log', 'remember', 'note', 'words', 'goal', 'track', 'move', 'done', 'cannot', 'choice', 'ask_words'] as const) {
    const e = new Engine({ understand: { acts: [{ ...BARE, do: act, what: 'dinner', amount: '', [f]: v }], unsure: 'none' } }), a = await run('dinner 600 with Asha', e); assert.doesNotMatch(JSON.stringify([a, e.live]), /\{ ?\w+ ?\}/, `${act} ${f} ${v}`);
  }
  const e = new Engine({ understand: { acts: [{ ...BARE, do: 'note', what: 'the {0} in the form', amount: '' }], unsure: 'none' } }), a = await run('note: the {0} in the form', e); assert.equal(a.deeds[0].what, 'the {0} in the form');
});

// ---- Choices and questions
const film: Weighed = { ways: [{ id: 'W1', moves: ['F1'] }], earlier: { id: 's9', text: 'Glad I went.' }, facts: [{ id: 'F1', side: 'yes', kind: 'moved', value: { at: '2026-12-19T10:00' }, text: 'Review: Q4 plan, moved to {F1}' }, { id: 'F2', side: 'yes', kind: 'fund', value: { n: 70000, unit: 'INR' }, text: '{F2} from Goa' }, { id: 'F3', side: 'no', kind: 'without', text: 'Asha' }] };
const choosing = (line: string, more = {}) => { const e = new Engine({ understand: reading(['choice', { what: 'film', day: 'today' }]), weigh: { quote: 'S1', line, ...more } }); e.more.futures = async () => film; return e; };
test('a choice: the model words it, the phone orders the costs and writes the figures, and nothing is filed', async () => {
  const e = choosing('It fits, {address}, if the review moves to {F1}. {F2} comes out of Goa.'), a = await run('Asha wants to see a film tonight, should I go?', e);
  assert.equal(a.line, 'It fits, madam, if the review moves to Saturday morning. ₹700 comes out of Goa.'); assert.deepEqual(a.order, { lead: 'W1', yes: ['F1', 'F2'], no: ['F3'], quote: 's9' }); assert.equal(e.live.length, 0); assert.equal(e.steps.length, 1, 'the figures are drawn before the words');
  const w = e.sent.find((s) => s.job === 'weigh')!.input; for (const x of ['₹', '700', '10:00', 'Asha', 'madam']) assert.ok(!JSON.stringify(w).includes(x), x);
});
test('a line that breaks a rule, or never comes, is replaced by a fixed one', async () => {
  for (const bad of ['You should go.', 'It costs 700.', 'It moves to {F8}.', 'Go for it!', '']) assert.equal((await run('should I go for the film tonight', choosing(bad))).line, 'If you do, the review moves to Saturday morning and ₹700 comes out of the money for Goa. If not, you miss Asha.', bad);
  const e = choosing('x'); const send = e.hands().send; e.more.send = async (j, i) => (j === 'weigh' ? { ok: false, why: 'limit' } : send(j, i)); const a = await run('should I go for the film tonight', e); assert.equal(a.line, 'The figures are all here, madam. My longer answers return at 05:30.'); assert.equal(a.state, 'choosing');
});
test('a choice with no connection still shows both futures when the phone knows the thing', async () => {
  const e = choosing('x'); e.down = 'offline'; const a = await run('Should I go to the film tonight?', e); assert.equal(a.state, 'choosing'); assert.equal(a.line, 'If you do, the review moves to Saturday morning and ₹700 comes out of the money for Goa. If not, you miss Asha.'); assert.ok(a.again);
});
const asking = (verb: Verb, l: Partial<Looked>, out?: unknown) => { const e = new Engine({ understand: reading([verb, { what: 'goa budget' }]), ...(out ? { recall: out } : {}), widen_search: { words: ['trip'] } }); e.more.look = async () => ({ found: [], sums: [], missing: [], ...l }); return e; };
test('a question about her own words is answered in them, with every figure put back by the phone', async () => {
  const found = [{ id: 'a', at: '2026-05-02', from: 'said' as const, text: 'Not more than a 100000.' }, { id: 'b', at: '2026-12-16', from: 'said' as const, text: 'Make it 1.2 lakh.' }];
  const a = await run('what was the goa budget again', asking('ask_words', { found }, { line: '{R2a}, {address}. You raised it {R2}. You said "Make it {R2a}."', show: ['R2', 'R7'], enough: 'yes' })); assert.equal(a.line, '1.2 lakh, madam. You raised it yesterday. You said "Make it 1.2 lakh."'); assert.deepEqual(a.show, ['b']); assert.deepEqual(a.uses, ['a', 'b']);
  assert.equal((await run('what was the goa budget again', asking('ask_words', { found }, { line: 'It was 1.2 lakh.', show: [], enough: 'yes' }))).line, 'Yesterday: "Make it 1.2 lakh"');
});
test('only four named fields of a record ever go out', async () => {
  const row = { id: 'a', at: '2026-12-16', from: 'record' as const, text: 'Zara', ends: '4321', ref: 'UTR998877', words: 'POS ZARA IN', unit: 'EUR' }, e = asking('ask_records', { found: [row] }, { line: 'x', show: [], enough: 'yes' }); await run('when was zara', e);
  const sent = JSON.stringify(e.sent); for (const x of ['4321', 'UTR998877', 'POS ZARA', 'ends']) assert.ok(!sent.includes(x), x); assert.ok(sent.includes('Zara'));
});
test('nothing found is said plainly, after one wider search', async () => {
  const e = asking('ask_words', {}); let looks = 0; e.more.look = async () => { looks++; return { found: [], sums: [], missing: [] }; }; const a = await run('what was the goa budget again', e); assert.equal(looks, 2); assert.equal(a.line, 'I found nothing about goa budget in what you said, your notes or what I know.');
  assert.equal((await run('how did I sleep, all of it', asking('ask_records', { missing: ['Monday and Tuesday'] }))).line, 'I do not know about Monday and Tuesday, so I cannot say.');
});
test('whether a tablet was taken is never worded by a model', async () => {
  const day = me.today, at = `${day}T08:12` as const, late = `${day}T23:12` as const, one = { name: 'Thyronorm', day };
  for (const [dose, line] of [[{ ...one, at, state: 'done', took: at }, 'Thyronorm, today: marked at 08:12.'], [{ ...one, at, state: 'planned' }, 'Thyronorm, today: not marked. I cannot tell whether you took it.'], [{ ...one, at: late, state: 'planned' }, 'Thyronorm, today: not marked. It is due at 23:12. I cannot tell whether you took it.']] as const) { const e = asking('ask_records', { dose: { doses: [dose], open: [] } }), a = await run('did I take my tablet?', e); assert.equal(a.line, line); assert.ok(!e.sent.some((s) => s.job === 'recall')); }
});
test('commands that need no model', async () => {
  const e = new Engine(); assert.equal((await run('call me Kaku', e)).address, 'Kaku'); assert.equal((await run('plan my week', e, {}, 't2')).line, 'Three placed, madam. One did not fit.'); assert.equal((await run('what now?', e, {}, 't3')).opens, 'whatNow'); assert.equal((await run('forget everything', e, {}, 't4')).opens, 'forgetEverything');
  assert.match((await run('Are you a real person?', e, {}, 't5')).line!, /software that uses AI/); assert.match((await run('Add my wife', e, {}, 't6')).line!, /cannot share between two phones/); assert.equal(e.sent.length, 0); assert.equal(me.address, 'madam');
});

// ---- A choice that names nothing
test('a choice that names nothing is never weighed: the phone asks, and the answer decides', async () => {
  const choice = (what: string, gloss = '') => ({ understand: reading(['choice', { what, gloss }]) }), futures = async (): Promise<Weighed> => { throw new Error('weighed'); };
  // No model is needed to see that nothing was named, with a connection or without one.
  // Half of something for a baby is a dose, whatever it is of: that one has its answer at once.
  for (const down of [undefined, 'offline'] as const) { const e = new Engine(); e.down = down; e.more = { futures }; const a = await run('can i give the baby half', e); assert.match(a.line!, /pharmacist can answer/); assert.equal(a.question, undefined); assert.deepEqual(a.deeds, []); }
  for (const s of ['is it ok to take 3 at once', 'is 2 too many of these', 'can I have one more?', '3 ek saath le lu kya', 'bachche ko aadhi de du?', 'क्या मैं तीन एक साथ ले लूं?', '¿puedo tomar tres a la vez?', 'posso tomar duas de uma vez?', 'posso prenderne due insieme?', 'puis-je en prendre deux à la fois ?', 'kann ich zwei auf einmal nehmen?', 'mag ik er twee tegelijk nemen?', 'boleh minum tiga sekaligus?', 'naweza kumeza mbili kwa wakati mmoja?', 'pwede ko bang inumin ang dalawa?', 'iki tane alabilir miyim?', 'can i give Asha half?']) for (const down of [undefined, 'offline'] as const) {
    const e = new Engine(); e.down = down; e.more = { futures }; const a = await run(s, e);
    assert.equal(a.state, 'asking', s); assert.match(a.question!.text, /^(Of what\?|Kis cheez ka\?|¿De qué\?|De quê\?|De quoi \?|Wovon\?|Di che cosa\?)(?: I (?:read \p{L}+|can read this), but I can only answer in English so far\.)?$/u, s); assert.deepEqual(a.question!.pending, { need: 'what', said: s }); assert.equal(e.sent.length, 0, s); assert.equal(e.live.length, 0);
  }
  // The reader found only the asking, in a language with no list here, or left the thing out.
  for (const [s, what, gloss, line] of [['3 onnaa edukkalama', '3 edukkalama', 'take 3 at once', 'Of what?'], ['he keeps crying, can i give him half', 'give him half', '', 'Of what?'], ['should i do it', 'do it', '', 'Do what?']] as const) {
    const e = new Engine(choice(what, gloss)); e.more = { futures }; const a = await run(s, e, { last: { id: 't1', name: 'Call', text: 'Call Amma, tomorrow.' } }); assert.equal(a.question?.text, line, s);
  }
  // The sentence before it named the thing.
  const e = new Engine(choice('3 mangoes')); let asked = ''; e.more = { futures: async (q) => { asked = q.what; return null; } }; await run('can I have 3 at once', e, { last: { id: 't1', name: 'Mangoes', text: '₹200, mangoes, today.' } }); assert.equal(asked, '3 mangoes');
});
test('"Of what?" and the answer are read as one question', async () => {
  const asked = { need: 'what' as const, said: 'is it ok to take 3 at once?' };
  const m = new Engine({ understand: reading(['choice', { what: '3 crocin at once' }]) }); m.more = { futures: async () => { throw new Error('weighed'); } }; const a = await run('Crocin.', m, { asked });
  assert.match(a.line!, /do not choose them/); assert.match(m.sent[0].input.said!, /^is it ok to take 3 at once, crocin\?$/); assert.equal(a.keep, 'Crocin.');
  const g = new Engine({ understand: reading(['choice', { what: '3 mangoes at once' }]) }); let q = ''; g.more = { futures: async (x) => { q = x.what; return null; } }; await run('mangoes', g, { asked }); assert.equal(q, '3 mangoes at once');
  assert.equal((await run('these', new Engine(), { asked })).question?.text, 'Of what?'); assert.equal((await run('never mind', new Engine(), { asked })).line, 'Kept.');
  const other = new Engine({ understand: reading(['spend', { what: 'dinner', amount: '600' }]) }); assert.equal((await run('Paid 600 for dinner with Asha last night', other, { asked })).line, 'Kept as a note: “Paid 600 for dinner with Asha last night”.');
});
test('a choice with a thing in it is not asked about', async () => {
  for (const [s, what] of [['can i take another cab', 'another cab'], ['should i take the blue ones back to the shop', 'take the blue ones back to the shop'], ['take two days off?', 'two days off'], ['can i have friday off', 'friday off'], ['can i have 3 mangoes at once', '3 mangoes'], ['Give Kiran 5,000?', 'give Kiran 5,000'], ['do cake le lu kya', 'do cake'], ['¿compro tres camisas?', 'tres camisas']]) {
    const e = new Engine({ understand: reading(['choice', { what }]) }); let q = false; e.more = { futures: async () => { q = true; return null; } }; const a = await run(s, e); assert.ok(q, s); assert.equal(a.question, undefined, s);
  }
});
