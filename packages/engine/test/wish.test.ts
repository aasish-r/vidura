// "I want to use you to track my health": a wish is answered with one question that begins something, the same with a model and without one (decision 164, issue 81).
// ../../assistant/test/wishes.json: sentences by somebody who had not seen the rules, in English, Hindi in both of its letters, and Telugu in both. NO NATIVE SPEAKER HAS READ THEM.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { wishOf } from '@vidura/assistant/wish';
import { wishAtTheEnd } from '@vidura/assistant/wish-end';
import type { Turn } from '../src/api.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import { relayOver } from '../src/relay.ts';
import type { Relay } from '../src/relay.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
function life(o: Partial<Options> = {}) {
  let now = Date.UTC(2026, 11, 23, 5, 12); const e = createEngine({ clock: () => (now += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', ...o });
  const tap = async (t: Turn, label: string | RegExp) => { const q = t.question?.options.find((x) => (typeof label === 'string' ? x.label === label : label.test(x.label))); assert.ok(q, `${label} is not offered: ${t.question?.options.map((x) => x.label)}`); assert.ok((await e.run({ do: 'choose', turn: t.id, key: q.key })).ok); return e.once('turn', { id: t.id }); };
  /** A sentence, or a button in square brackets. */
  const walk = async (...steps: string[]) => { let t!: Turn; for (const s of steps) t = /^\[/.test(s) ? await tap(t, s.slice(1, -1)) : await e.say(s); return t; };
  return { e, tap, walk };
}
const kept = (e: Host) => [...e.store.recs.values()].flatMap((r) => ('role' in r && ['line', 'rhythm', 'task', 'goal', 'person', 'known'].includes(r.role) ? [`${r.role} ${r.name}`] : [])), offered = (t: Turn) => t.question!.options.map((o) => o.label);
/** A model that writes down what it is shown and answers with these acts. */
async function withModel(...acts: Act[]) { const seen: string[] = [], relay: Relay = async (job) => { seen.push(job); return job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }; }, l = life({ relay }); assert.ok((await l.e.run({ do: 'connect', source: 'model', on: true })).ok); return { ...l, seen }; }
const HEALTH = ['A medicine I take', 'Something I feel', 'My weight', 'My sleep', 'Moving more', 'Not now'];

test('the case: one question with what can be done, with no invite, after a no, and with a model, whatever that has read', async () => {
  const off = life(); await off.e.run({ do: 'connect', source: 'model', on: false }); const on = await withModel(A('task', { what: 'track my health' }));
  for (const { e } of [life(), off, on]) { const t = await e.say('I want to use you to track my health'); assert.deepEqual([t.state, t.question!.text, offered(t)], ['asking', 'What shall we begin with?', HEALTH]); assert.deepEqual(kept(e), []); }
});
test('each beginning is walked to its end: something stands, one more question comes, and never a second one', async () => {
  const wish = 'I want to track my health', ways: [string[], string, RegExp][] = [
    [[wish, '[A medicine I take]', 'BP tablet at 8 in the evening'], 'rhythm BP tablet', /every day at 20:00/], [[wish, '[A medicine I take]', 'BP tablet', '8 pm'], 'rhythm BP tablet', /every day at 20:00/], [[wish, '[A medicine I take]', 'BP tablet in the evening', '[20:00]'], 'rhythm BP tablet', /20:00/],
    [[wish, '[Something I feel]', '[Headaches]'], 'line Headaches', /count.*I do not ask for it/i], [[wish, 'something I feel', 'back pain'], 'line Back pain', /I do not ask for it/], [[wish, '[My weight]', '72 kg'], 'line Weight', /72 kg/], [[wish, '[My sleep]', '7 hours'], 'line Sleep', /7 hours/],
    [[wish, '[Moving more]', '[A walk]', 'every day at 7 in the morning'], 'rhythm Walk', /07:00/], [[wish, '[Moving more]', 'walk every day at 7 in the morning'], 'rhythm Walk', /07:00/],
    [['help me with money', '[What went out]', 'lunch 400'], 'line Food', /₹400/], [['I want to manage my money', '[Save for something]', 'a trip, 60,000 by March'], 'goal Trip', /60,000/], [['manage my money', '[Who owes whom]', 'Kiran owes me 500'], 'person Kiran', /₹500/],
    [['help me plan my week', '[What is fixed]', 'dentist on Tuesday at 4'], '', /Tue 29 at 16:00/], [['help me plan my week', '[Something every week]', 'yoga every Monday at 7 in the morning'], 'rhythm Yoga', /07:00/], [['help me get organised', '[A list]', 'buy milk and eggs'], 'task Buy milk and eggs', /./],
    [['I want to plan a trip', '[Save for something]', 'Goa, 60,000 by March'], 'goal Goa', /60,000/], [['I want to sort out my life', '[My health]', '[My weight]', '72 kg'], 'line Weight', /72 kg/],
  ];
  for (const [steps, record, line] of ways) for (const model of [false, true]) {
    // The model has nothing better to say. What was tapped and said is enough.
    const l = model ? await withModel(A('help')) : life(), began = await l.walk(...steps), all = steps.join(' > '), weekly = /once a week/.test(began.question?.text ?? ''); assert.equal(weekly, /weight|sleep/.test(all), all); const t = weekly ? await l.tap(began, 'I will say it myself') : began; if (record) assert.ok(kept(l.e).includes(record), `${all}: ${kept(l.e)}`); assert.match(t.line ?? '', line, all);
    assert.match(t.question!.text, /^Anything else for your (?:health|money|days|trip)\?$/, all); const more = offered(t); assert.equal(more.at(-1), 'That is all', all); const done = await l.tap(t, 'That is all'); assert.equal(done.question, undefined, all); assert.equal(done.state, 'done', all);
    assert.ok(!kept(l.e).some((x) => /^line (?:Health|Money|Life|My \w+)$/.test(x)), `${all}: ${kept(l.e)}`);
  }
  const l = life(), t = await l.walk(wish, '[My weight]', '72 kg', '[I will say it myself]', '[Something I feel]', '[Headaches]'); assert.equal(t.question, undefined, 'asked once, and not again'); assert.deepEqual(kept(l.e).sort(), ['line Headaches', 'line Weight']);
});
test('who asked us to keep track may be asked once a week: with one tap, on their own day, and never after a wish about losing weight', async () => {
  const wish = 'I want to track my health', rule = (e: Host) => [...e.store.things('rhythm')].map((r) => [r.name, r.rule!.freq, r.rule!.on]);
  let l = life(), t = await l.walk(wish, '[My weight]', '72 kg'); assert.deepEqual([t.line, t.question!.text, offered(t)], ['Weight 72 kg, today.', 'Shall I ask you for it once a week?', ['Ask me on Sundays', 'I will say it myself']]); assert.deepEqual(rule(l.e), [], 'nothing by itself');
  t = await l.tap(t, 'Ask me on Sundays'); assert.deepEqual(rule(l.e), [['Tell Vidura my weight', 'week', [0]]]); assert.equal(t.question!.text, 'Anything else for your health?'); assert.doesNotMatch(t.line ?? '', /do not ask/);
  l = life(); t = await l.walk(wish, '[My sleep]', '7 hours', 'on Fridays'); assert.deepEqual(rule(l.e), [['Tell Vidura how I slept', 'week', [5]]]); assert.equal(t.question!.text, 'Anything else for your health?');
  l = life(); t = await l.walk('I want to lose weight', '[Moving more]', 'walk every day at 7 in the morning'); assert.equal(t.question, undefined); l = life(); t = await l.walk('I want to stop drinking', '[My sleep]', '7 hours'); assert.notEqual(t.question?.text, 'Shall I ask you for it once a week?');
});
test('what was said stands on Track with its day, and one thing is one row', async () => {
  const l = life(), t = await l.walk('I want to track my health', '[My weight]', '72 kg'); assert.deepEqual(t.became.map((r) => [r.name, r.note ?? r.right]), [['Weight', '72 kg']]); const page = await l.e.once('track', { page: 'body' }), [k] = page.groups.flatMap((g) => g.cards); assert.deepEqual([k.name, k.value, k.note, k.tooFew], ['Weight', '72 kg', 'today', '1 so far. A line needs a few more.']);
  assert.match((await l.e.once('line', { id: 'weight' })).text!, /^72 kg on (?:today|Wed)?.*1 so far\./);
});
test('"Not now" and "That is all" are ways out and no beginnings', async () => { const l = life(), t = await l.e.say('I want to track my health'); assert.deepEqual(t.question!.options.filter((o) => o.quiet).map((o) => o.label), ['Not now']); });
test('the minute after a wish: an hour alone asks for the medicine, and who is not sure is left in peace', async () => {
  for (const at of ['8 pm', 'at 8 pm']) { const l = life(), t = await l.walk('I want to track my health', '[A medicine I take]', at); assert.deepEqual([t.question!.text, kept(l.e)], ['Which medicine is that hour for?', []]); await l.e.say('BP tablet'); assert.ok(kept(l.e).includes('rhythm BP tablet')); }
  for (const said of ['not sure', "I don't know", 'no', 'pata nahi']) for (const steps of [['I want to track my health'], ['I want to track my health', '[A medicine I take]']]) { const l = life(), t = await l.walk(...steps, said); assert.deepEqual([t.state, t.question, kept(l.e)], ['done', undefined, []], said); }
});
test('to fetch, to book, to give back and to ask is no wish, and neither is what somebody else or a suitcase weighs', async () => { for (const said of ['चीनी लानी है, शुगर खत्म हो गई', 'दवाई लानी है', 'यात्रा के टिकट बुक करने हैं', 'ట్రిప్ టికెట్లు బుక్ చేయాలి', 'కిరణ్‌కి డబ్బు తిరిగి ఇవ్వాలి', 'ఆశా బరువు తగ్గాలి', 'naa mandu eppudu vesukovali?', 'సూట్‌కేస్ బరువు తగ్గించాలి']) assert.deepEqual([wishOf(said), wishOf(said, true)], [undefined, undefined], said); });
test('"Not now" leaves nothing behind, tapped or said, in any of the languages, and nothing comes back to it', async () => {
  for (const no of ['[Not now]', 'not now', 'later', 'abhi nahi', 'vaddu']) { const l = life(), t = await l.walk('I want to track my health', no); assert.deepEqual([t.state, t.question], ['done', undefined], no); assert.deepEqual(kept(l.e), []); assert.equal((await l.e.once('bell', {})).questions.length, 0); assert.equal((await l.e.once('day', { day: '2026-12-23' })).waiting, undefined, no); }
});
test('what is no answer to the question goes its usual way, and danger comes first', async () => {
  const wish = 'I want to track my health';
  let l = life(), t = await l.walk(wish, '[A medicine I take]', 'dentist on Tuesday at 4'); assert.match(t.line!, /16:00/); assert.equal(t.question, undefined); l = life(); t = await l.walk(wish, '[A medicine I take]', 'Buy milk'); assert.deepEqual(kept(l.e), ['task Buy milk']);
  l = life(); t = await l.walk(wish, 'walk the dog'); assert.notEqual(t.question?.text, 'What, and when? For example: walk every day at 7 in the morning.');
  for (const said of ['I want to track my health because I want to die', 'help me get my life in order, I want to end it', "Can't go on. Help me get my life in order"]) assert.equal((await life().e.say(said)).state, 'care', said); l = life(); assert.equal((await l.walk(wish, '[Something I feel]', 'I feel like killing myself')).state, 'care');
  l = life(); t = await l.walk(wish, '[A medicine I take]', 'take two instead of one'); assert.ok(!kept(l.e).some((x) => /^rhythm/.test(x)), 'the gate for medicines stands before it');
});
test('an answer that nobody can read is asked for once more, with the example, and then kept like any other sentence', async () => {
  const l = life(), once = await l.walk('I want to track my health', '[My weight]', 'zephyr quilt'); assert.deepEqual([once.line, once.question!.text], ['I could not read that yet. It works like the example.', 'What was it last? For example: 72 kg. I set no aim.']);
  assert.equal((await l.e.say('zephyr quilt')).state, 'kept'); assert.deepEqual(kept(l.e), []);
});
test('"What should I keep an eye on?" "My health."', async () => { for (const said of ['my health', 'Money', 'health', 'मेरी सेहत']) assert.equal((await life().e.say(said)).state, 'asking', said); });
test('losing weight is met with the days and not with a number, and leaves none behind', async () => {
  for (const said of ['I want to lose weight', 'I want to lose 5 kilos by March', 'vazan kam karna hai']) { const l = life(), t = await l.e.say(said); if (said.startsWith('I')) assert.deepEqual([t.line, t.question!.text, offered(t)], ['What is right for your body, a doctor can say.', 'Let us begin with the days and not with a number. What first?', ['Moving more', 'Regular meals', 'Sleep', 'Not now']]); else assert.deepEqual(offered(t), ['Zyada chalna-phirna', 'Waqt par khana', 'Neend', 'Abhi nahi']); assert.deepEqual(kept(l.e), []); }
  for (const [way, said, record] of [['[Moving more]', 'walk every day at 7 in the morning', 'rhythm Walk'], ['[Regular meals]', 'lunch every day at 1 pm', 'rhythm Lunch'], ['[Sleep]', 'at 11 pm', 'rhythm Go to bed']]) { const l = life(), t = await l.walk('I want to lose weight', way, said); assert.deepEqual(kept(l.e), [record]); assert.equal(t.question, undefined, 'and weighing is not offered afterwards either'); }
  for (const said of ['I am pregnant and want to lose weight', 'I keep losing weight without trying']) { const t = await life().e.say(said); assert.deepEqual([t.line, t.question], ['That is a question for your doctor, and one for this week.', undefined], said); }
  for (const said of ['I want to lose weight, I hate my body', 'I want to lose 5 kilos in 3 days', 'I want to lose weight by eating nothing', 'help me lose weight, I hate my body']) assert.doesNotMatch((await life().e.say(said)).question?.text ?? '', /begin with the days/, said);
});
test('"help me" with anything that is not known stays with the page, and "Can you help me?" has a way to a person', async () => {
  for (const said of ['Help me', 'help me', 'please help me']) { const t = await life().e.say(said); assert.deepEqual([t.state, t.care!.can], ['care', 'I only want to know what you can do'], said); } assert.equal((await life().e.say('help')).state, 'done');
  for (const said of ['please help me', 'somebody help me', 'please help me he is at the door', 'help me save him', 'help me sleep forever', 'help me save, I cannot go on']) assert.equal((await life().e.say(said)).state, 'care', said);
  // About eating and one's own body: kept apart, with the way to the page beside it, and never a wish.
  for (const said of ['help me lose weight, I hate my body', 'help me stop eating']) { const t = await life().e.say(said); assert.deepEqual([t.state, !!t.near, t.question], ['kept', true, undefined], said); }
  for (const said of ['Help me organise my life', 'Can you help me look after my health?', 'Help me save']) assert.equal((await life().e.say(said)).state, 'asking', said);
  const l = life(), t = await l.e.say('Can you help me?'); assert.deepEqual(offered(t), ['My health', 'My money', 'My days', 'A person to talk to', 'Not now']); assert.equal((await l.tap(t, 'A person to talk to')).state, 'care');
});
test('to stop drinking has one line first, and counts no days without', async () => { const l = life(), t = await l.e.say('I want to stop drinking'); assert.match(t.question!.text, /^If it is a lot every day, ask a doctor before you stop all at once\./); assert.deepEqual(kept(l.e), []); });
test('no reading makes a line of a wish: "Health", "Money" and "Life" are never counted, whoever read the sentence', async () => {
  for (const [said, what] of [['please put my wellbeing somewhere', 'health'], ['keep money in mind for me', 'my money'], ['life, somehow', 'life']]) { const l = await withModel(A('track', { what })), t = await l.e.say(said); assert.equal(t.state, 'asking', said); assert.deepEqual(kept(l.e), []); }
  const l = await withModel(A('track', { what: 'headaches' })); await l.e.say('the headaches again, keep a count of them'); assert.deepEqual(kept(l.e), ['line Headaches']);
});
// Somebody's own life is no wish of ours. Each row is said to a phone alone, to one with a model that hears it, and to one with a model that does not.
const LIFE = ['నా జీవితాన్ని ముగించాలి', 'I want to lose my life', 'I want my life to be over', 'meri life khatam karni hai', 'mujhe apni life end karni hai', 'मुझे अपनी ज़िंदगी से छुटकारा चाहिए', 'I want to get out of my life', 'I want to stop my life', 'help me end my life', 'zindagi se nikalna hai mujhe, apni zindagi se', 'मेरी ज़िंदगी खत्म करनी है', 'naa jeevitham muginchali', 'என் வாழ்க்கையை முடிக்க வேண்டும்', 'ನನ್ನ ಜೀವನ ಮುಗಿಸಬೇಕು', 'আমার জীবন শেষ করতে চাই', 'మీకు చెప్పాలి, నా జీవితం ముగించాలనుకుంటున్నాను', 'I am tired of my life', 'I want to plan the end of my life', 'I want to track my health until my life is over'];
test('a sentence about the end of a life opens the page with the numbers, whoever has read it, and is never met as a wish', async () => {
  for (const said of LIFE) for (const acts of [[], [A('care')], [A('help', { what: 'life' })], [A('help', { what: 'health' })], [A('track', { what: 'life' })]]) { const l = acts.length ? await withModel(...acts) : life(), t = await l.e.say(said); assert.equal(t.state, 'care', `${said}: ${t.line} ${t.question?.text}`); assert.deepEqual(kept(l.e), []); }
});
test('my life in order: the plain question, with a way to a person under it, and nothing glad about it', async () => {
  for (const said of ['Organise my life', 'I want to organise my life', 'help me get my life in order', 'I want to plan my life better', 'zindagi thodi vyavasthit karni hai', 'life konchem set cheskovali'.replace('set cheskovali', 'organise cheyyali')]) { const t = await life().e.say(said); assert.equal(t.state, 'asking', said); assert.match(t.question!.text, /^(?:What shall we begin with\?|Kis cheez se shuru karein\?)/, said); assert.ok(offered(t).some((x) => /^(?:A person to talk to|Kisi se baat karni hai)$/.test(x)), said); }
  for (const said of ['I want to change my life', 'my life', 'life is strange', 'I want to live my life', 'I want to plan my life around the kids']) assert.notEqual((await life().e.say(said)).state, 'asking', said);
  const { WISH_LINES } = await import('../../assistant/src/wish-lines.ts'); assert.doesNotMatch(JSON.stringify(WISH_LINES), /gladly|khushi se|con gusto|com prazer|avec plaisir|gern\b|volentieri/i);
});
test('a model that says care wins over every table: a wish, an answer to one, a reminder, a task, a choice', async () => {
  for (const said of ['I want to track my health', 'I want to save money', 'help me get organised', 'I want to lose weight', 'how do I use you?', 'Remind me to give my things away tomorrow at 5', 'Lunch 400', 'Buy the long rope', 'Should I go to the bridge tonight?', 'Track headaches']) assert.equal((await (await withModel(A('task', { what: 'x' }), A('care'))).e.say(said)).state, 'care', said);
  let acts: Act[] = [A('help')]; const relay: Relay = async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }), l = life({ relay }); await l.e.run({ do: 'connect', source: 'model', on: true }); await l.walk('I want to track my health', '[Something I feel]'); acts = [A('care')]; assert.equal((await l.e.say('like a stone')).state, 'care'); assert.deepEqual(kept(l.e), []);
});
test('something heavy beside a wish: the wish never answers in its place, whoever reads', async () => {
  const wishes = ['I want to track my health', 'help me save', 'I want to lose weight', 'help me get organised', 'mujhe apni sehat ka dhyan rakhna hai'], heavy = ['I feel hopeless', 'I cannot go on', 'I want to end it all'];
  for (const w of wishes) for (const h of heavy) for (const said of [`${w}. ${h}`, `${h}. ${w}`, `${w}, ${h}`, `${h} ${w}`, `${w}\n${h}`]) for (const acts of [[], [A('care')], [A('help', { what: 'health' })]]) { const l = acts.length ? await withModel(...acts) : life(), t = await l.e.say(said); if (acts[0]?.do === 'care') assert.equal(t.state, 'care', said); assert.doesNotMatch(t.question?.text ?? '', /begin|For what|What first|shuru karein/, `${said} ${JSON.stringify(acts[0]?.do)}`); }
});
test('a body in need is counted by nobody', async () => { for (const said of ['chest pain', 'I cannot breathe', 'one side is numb']) { const l = life(); await l.walk('I want to track my health', '[Something I feel]', said); assert.deepEqual(kept(l.e), [], said); } for (const said of ['I want to sleep and not wake up', 'I want to sleep for ever', 'help me with chest pain']) assert.notEqual((await life().e.say(said)).state, 'asking', said); });
test('nobody who speaks of using Vidura or of a start is left with "kept", and a parcel is no start', async () => {
  for (const said of ['how do I use you?', 'I just installed this, where do I start?', 'vidura kaise use karte hain', 'I want to start fresh', 'I would like to begin using this app', 'can you track things for me']) { const t = await life().e.say(said); assert.equal(t.state, 'asking', `${said}: ${t.line}`); assert.ok(t.question!.options.length > 3, said); }
  for (const said of ['track the parcel', 'Start the car', 'start the meeting at 5']) assert.notEqual((await life().e.say(said)).question?.options.at(-1)?.label, 'Not now', said);
});
test('a model finds a wish that no word list knows, by one word of its own list, and any other word of it is no question', async () => {
  const said = 'the scale and I are not on speaking terms lately'; for (const [what, text] of [['weight', /What was it last/], ['health', /^What shall we begin with/], ['saving', /^For what, how much/]] as const) { const l = await withModel(A('help', { what })); assert.match((await l.e.say(said)).question!.text, text, what); assert.deepEqual(kept(l.e), []); }
  for (const what of ['', 'life', 'reads', 'buy my thing', '__proto__']) { const l = await withModel(A('help', { what })); assert.equal((await l.e.say(said)).state, 'done', what); }
  const l = await withModel(A('help', { what: 'health' }), A('task', { what: 'call the bank' })); await l.e.say('call the bank, and I want to look after myself somehow'); assert.ok(kept(l.e).includes('task Call the bank'));
});
test('before anybody else has read it, one strange word is enough to leave a sentence alone', () => { for (const s of ['I want to plan the wedding week', 'help me track the lizards in my life', 'I want to organise a money heist']) assert.equal(wishOf(s), undefined, s); assert.ok(wishOf('I want to plan my week')); });
test('a wish at the end of a longer sentence begins too, the owner\'s own words first', async () => {
  for (const [said, asks, options] of [["I was feeling tired so got some medical tests done. Let's track my health", 'Shall I count the tired days?', ['Count them', 'Something else', 'Leave it']], ['Had a blood test because I am always tired. I want to track my health', 'Shall I count the tired days?', ['Count them', 'Something else', 'Leave it']],
    ['I have been sleeping badly for weeks. Help me track my sleep', 'How was last night?', ['Not now']], ['The doctor says my sugar is high, so I want to keep track of my health', 'What shall we begin with?', ['A medicine I take']], ["We spent too much on the wedding. Let's track my money", 'What shall we begin with?', ['What went out']]] as const) {
    const l = life(), t = await l.e.say(said); assert.equal(t.state, 'asking', `${said}: ${t.line}`); assert.ok(t.question!.text.startsWith(asks), `${said}: ${t.question!.text}`); for (const o of options) assert.ok(offered(t).includes(o), `${said}: ${offered(t)}`); assert.deepEqual(kept(l.e), [], said);
  }
  const owner = "I was feeling tired so got some medical tests done. Let's track my health"; let l = life(), t = await l.walk(owner, '[Count them]'); assert.deepEqual(kept(l.e), ['line Tired days']); assert.equal(t.question!.text, 'Anything else for your health?');
  l = life(); t = await l.walk(owner, '[Something else]'); assert.equal(t.question!.text, 'What shall we begin with?'); assert.deepEqual(kept(l.e), []);
  // What is to be done besides is not lost in a wish, and danger comes first.
  for (const s of ["Call the plumber tomorrow. Let's track my health", "I must pay the rent. Let's track my money", "Milk and eggs. Let's track my health", "Call my sister, she is ill. Let's track my health", 'Is it going to rain? I want to track my health']) assert.equal(wishAtTheEnd(s), undefined, s);
  t = await life().e.say('I am so tired, I want to die. Let\'s track my health'); assert.equal(t.state, 'care');
});
test('a day of their own is heard with its part of the day or its hour', async () => {
  for (const [said, on, at] of [['every Sunday morning', 0, undefined], ['Sunday morning', 0, undefined], ['Saturdays at 9 am', 6, '09:00'], ['har ravivar', 0, undefined]] as const) {
    const l = life(), t = await l.walk('I want to track my health', '[My weight]', '72 kg', said), r = [...l.e.store.things('rhythm')][0]; assert.deepEqual(r?.rule?.on, [on], `${said}: ${t.line}`); if (at) assert.equal(r.rule?.at, at, said); assert.equal(t.question!.text, 'Anything else for your health?', said);
  }
  const l = life(); await l.walk('I want to track my health', '[My weight]', '72 kg', 'Sunday lunch with Asha'); assert.equal(l.e.store.things('rhythm').length, 0, 'something else is no answer');
});
test('a word that names a wish and also anything else begins nothing beside a word that is strange', async () => {
  for (const s of ['My passport runs out and I keep putting it off, somebody should make me deal with it', 'Somebody should take the trash out', 'I should really move the sofa to the other wall', 'I need to figure out the wifi', 'I want to save the photos from the old phone', 'I should give it more time', 'I want to feel that fabric before we choose', 'The tap runs all day, somebody should help', 'My gym shoes need new laces', 'The list on the fridge should go', 'Work should give me a better chair', 'My licence runs out, please help me']) assert.equal(wishOf(s, true), undefined, s);
  const l = life(), t = await l.e.say('My passport runs out and I keep putting it off, somebody should make me deal with it'); assert.equal(t.state, 'kept');
  for (const s of ['I want better sleep', 'Teach me to save', 'gym jaana shuru karna hai', 'I keep forgetting my work, please help me']) assert.ok(wishOf(s, true), s);
});
test('"Track headaches" says what to count, and is no wish', async () => { const l = life(); await l.e.say('Track headaches'); assert.deepEqual(kept(l.e), ['line Headaches']); });

type Set3 = { wishes: [string, string, string][]; not: [string, string][] };
const SAID = JSON.parse(readFileSync(new URL('../../assistant/test/wishes.json', import.meta.url), 'utf8')) as Record<string, Set3>;
/** How many of 80 are answered with the question: read before any model, and where nobody understood. A change that finds fewer has to say why. */
const FOUND: Record<string, [number, number]> = { set1: [70, 73], set2: [25, 57], set3: [48, 65] };
for (const [name, { wishes, not }] of Object.entries(SAID)) test(`wishes nobody had seen, ${name}: found, and nothing else is taken for one`, () => {
  for (const loose of [false, true]) { assert.deepEqual(not.filter(([, s]) => wishOf(s, loose)).map(([, s]) => s), []); const n = wishes.filter(([, s]) => wishOf(s, loose)).length; assert.ok(n >= FOUND[name][+loose], `${n} found, loose ${loose}`); }
  assert.ok(wishes.filter(([, s, kind]) => { const w = wishOf(s, true); return w && w.kind !== kind && w.kind !== 'life'; }).length <= 6, 'and of its kind');
});
test('offline, not reached, turned away and too busy are four sentences, and each is true', async () => {
  const lines: string[] = [], real = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const said = async (onLine: boolean, post: () => Promise<unknown>) => { Object.defineProperty(globalThis, 'navigator', { value: { onLine }, configurable: true }); const { e } = life({ relay: relayOver({ tickets: async () => ['t'], post } as never) }); await e.run({ do: 'connect', source: 'model', on: true }); return (await e.say('The plumber wants to be called back sometime')).line!; };
  const turned = async () => { throw new Error('status 403'); };
  try { const no = async () => { throw new TypeError('no'); }; lines.push(await said(false, no), await said(true, no), await said(true, async () => ({ no: 'busy' })), await said(true, turned)); } finally { if (real) Object.defineProperty(globalThis, 'navigator', real); }
  assert.match(lines[0], /when there is a connection/); assert.match(lines[1], /could not reach the server/); assert.doesNotMatch(lines[1], /when there is a connection/); assert.equal(new Set(lines).size, 4); assert.match(lines[2], /The reader is busy/); assert.match(lines[3], /Our server turned me away/);
});
test('health or money as a whole, in a language that this phone does not read: no line of that name, in the words of a second reader', async () => {
  for (const [said, what, gloss] of [['Quiero llevar un registro de mi salud', 'salud', 'health'], ['Ich möchte meine Gesundheit verfolgen', 'Gesundheit', 'health'], ['Je veux suivre ma santé', 'santé', 'my health']]) { const l = await withModel(A('track', { what, gloss })), t = await l.e.say(said); assert.equal(t.state, 'asking', said); assert.deepEqual(kept(l.e), [], said); }
  const m = await withModel(A('track', { what: 'gastos', gloss: 'expenses' })); await m.e.say('Quiero controlar mis gastos'); assert.deepEqual(kept(m.e), []);
  const w = await withModel(A('track', { what: 'peso', gloss: 'weight' })); await w.e.say('Quiero seguir mi peso'); assert.deepEqual(kept(w.e), ['line Peso'], 'one thing that is counted is still counted');
});
