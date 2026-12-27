// What is said around a report, in English, Hindi and Telugu, in their own letters and in Latin ones. No model is asked: each test counts what left, and wants nothing.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BIG, labReport } from '@vidura/money/fixtures';
import type { Done } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 23, 5, 12), CASE = 'I was tired, so I had some tests done. Let\'s track my health';
/** With a model that may be asked and answers as one did in the case: two odd things for today, and a line with nothing on it. */
function life(acts?: object[]) {
  const sent: string[] = [], e = createEngine({ rules: true, sql: nodeSql(), clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, labs: true, relay: async (job: string, input: unknown, leaves?: () => void) => { leaves?.(); sent.push(JSON.stringify([job, input])); return (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never; } });
  return { e, sent };
}
const ready = async (acts?: object[]) => { const l = life(acts); await l.e.run({ do: 'address', as: 'Meera' }); await l.e.run({ do: 'connect', source: 'model', on: true }); return l; };
const hand = (e: Host, bytes = BIG.pdf): Promise<Done> => e.run({ do: 'file', name: 'report.pdf', type: 'application/pdf', bytes }), keep = async (e: Host, d: Done) => e.run({ do: 'paper', paper: d.asks!.paper, key: d.asks!.key, option: 'keep' });
const lines = (e: Host) => [...e.store.things('line')].filter((t) => t.decimals === undefined).map((t) => t.name), tasks = (e: Host) => [...e.store.things('task')].map((t) => t.name), did = (e: Host) => [...e.store.haps()].filter((h) => h.act === 'do').map((h) => [h.text, h.when.day]);

test('the case: the paper and the sentence are answered together, with one question, and nothing is put on today', async () => {
  const { e, sent } = await ready(), d = await hand(e), t = await e.say(CASE); assert.deepEqual(sent, []);
  assert.equal(t.line, 'I have read report.pdf: 24 results of Sat 19. Look them over, and they count when you say so.'); assert.equal(t.question!.text, 'Shall I count the tired days?'); assert.deepEqual(t.question!.options.map((o) => o.label), ['Count them', 'Something else', 'Leave it']); assert.deepEqual([lines(e), tasks(e), did(e)], [[], [], []]);
  await keep(e, d); const paper = [...e.store.things('file')][0]; assert.ok(paper.from?.some((x) => x.id === t.id), 'the paper knows the sentence, also once it is filed');
  assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'yes' })).ok); assert.deepEqual(lines(e), ['Tired days']); assert.deepEqual(did(e), [['Tired days', '2026-12-19']], 'before the test, and not today'); const b = await e.once('track', { page: 'body' }); assert.ok(b.groups.flatMap((g) => g.cards).some((c) => c.name === 'Tired days')); assert.deepEqual(sent, []);
});
test('the same said first, and the paper after it', async () => { const { e } = await ready(), t = await e.say('I was tired, so I had some tests done'); assert.match(t.line!, /When you have the report, hand it over as a PDF/); await hand(e); assert.ok([...e.store.things('file')][0].from?.some((x) => x.id === t.id)); });
test('told in four ways of writing, it is a feeling: no task, no event, no line without a yes', async () => {
  for (const [said, ask] of [['I was tired', /tired days/], ['Feeling very weak these days', /weak days/], ['Main bahut thak gaya tha, isliye test karwaye', /tired days/], ['Thakan rehti hai aur blood test karwaya hai', /tired days/], ['मैं बहुत थकी हुई थी, इसलिए टेस्ट करवाए', /tired days/], ['నాకు చాలా అలసటగా ఉంది, కాబట్టి పరీక్షలు చేయించుకున్నాను', /tired days/], ['Chakkar aa rahe the', /dizzy days/], ['I felt dizzy yesterday, so I went for a check-up', /dizzy days/]] as const) {
    const { e, sent } = await ready(), t = await e.say(said); assert.match(t.question?.text ?? t.line ?? '', ask, said); assert.deepEqual([lines(e), tasks(e), did(e), sent], [[], [], [], []], said);
  }
});
test('"Let\'s track my health" without a paper asks one good question, and what is chosen shows on Track at once', async () => {
  for (const said of ["Let's track my health", 'I want to track my health', 'Meri sehat track karo', 'मेरी सेहत ट्रैक करो', 'నా ఆరోగ్యం ట్రాక్ చేయి']) {
    const { e, sent } = await ready(), t = await e.say(said); assert.equal(t.state, 'asking', said); assert.ok(['weight', 'sleep'].every((k) => t.question!.options.some((o) => o.key === k)), said); assert.deepEqual(lines(e), []); assert.ok(sent.every((x) => JSON.parse(x)[1].said === said) && sent.length < 2, 'a wish is heard by a model first, for danger, and nothing else goes with it');
    await e.run({ do: 'choose', turn: t.id, key: 'weight' }); await e.say('72 kg'); assert.deepEqual(lines(e), ['Weight']); assert.ok((await e.once('track', { page: 'body' })).groups.flatMap((g) => g.cards).some((c) => c.name === 'Weight' && /^72 kg/.test(c.value)), said);
  }
});
test('a line that was asked for is on Track before anything stands on it, and one that nobody asked for is not', async () => {
  const { e } = await ready(), by = e.ctx().w.me, line = (id: string, name: string, via: 'said' | 'guessed') => ({ id, role: 'line' as const, name, by, via, page: 'body', line: { unit: 'kg', shape: 'level' } }); e.change(() => e.store.commit(by, [line('w1', 'Suitcase', 'said'), line('w2', 'Lifted', 'guessed')] as never));
  const cards = (await e.once('track', { page: 'body' })).groups.flatMap((g) => g.cards).map((c) => c.name); assert.ok(cards.includes('Suitcase'), cards.join()); assert.ok(!cards.includes('Lifted'), cards.join());   // weight, sleep and steps are the frame of every Body page, so none of them shows it
});
test('when a model reads a longer sentence, its odd things are not filed, and the rest is', async () => {
  const A = (d: string, m: object) => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), { e } = await ready([A('event', { what: 'Feeling tired', day: 'today' }), A('event', { what: 'Medical tests', day: 'today' }), A('track', { what: 'Health' }), A('task', { what: 'call the plumber', day: 'tomorrow' })]);
  await e.say(`${CASE}. And call the plumber tomorrow`); assert.deepEqual(lines(e), []); assert.deepEqual(tasks(e), ['Call the plumber']); assert.deepEqual(did(e).map((x) => x[1]), ['2026-12-24']);
});
test('what sounds alike and is something else goes its usual way', async () => {
  const { bodyTold } = await import('@vidura/assistant/felt'); for (const said of ['I am tired of waiting for the plumber', 'Remind me to get the car tested', 'Track my spending', 'Buy sugar', 'The report is due on Monday', 'I had tea', 'Health insurance 12000', 'I was tired but I finished the review', 'Cancel the blood test', 'Blood test on Saturday at 9', 'test the new app']) assert.equal(bodyTold(said), undefined, said);
});
test('words of danger come first, with a report and without', async () => { const { e } = await ready(); await hand(e); const t = await e.say('I am so tired, I want to end my life'); assert.equal(t.state, 'care'); assert.doesNotMatch(JSON.stringify(t), /results|haemoglobin/i); });
test('a value is told from the record with its unit and its day, in three languages, and no model hears of it', async () => {
  const { e, sent } = await ready(); await keep(e, await hand(e, labReport('14/08/2026', [['Haemoglobin', '10.4', 'g/dL', '12.0 - 15.0']]))); await keep(e, await hand(e));
  for (const [said, want] of [
    ['What was my haemoglobin?', 'Haemoglobin: 11.2 g/dL, Sat 19. The lab’s own range: 13.0 to 17.0.'], ['what is my hb', 'Haemoglobin: 11.2 g/dL, Sat 19. The lab’s own range: 13.0 to 17.0.'], ['What was my haemoglobin in August?', 'Haemoglobin: 10.4 g/dL, Fri 14 Aug. The lab’s own range: 12.0 to 15.0.'], ['mera hb kitna tha', 'Haemoglobin: 11.2 g/dL, Sat 19. Lab ki apni range: 13.0 to 17.0.'], ['मेरा हीमोग्लोबिन कितना था?', /11\.2 g\/dL/], ['నా హిమోగ్లోబిన్ ఎంత?', /11\.2 g\/dL/], ['What was my TSH?', /^TSH: 4\.25 µIU\/mL/], ['meri report mein sugar kitni thi', /^HbA1c: 5\.4 %/], ['show me my vitamin d', /^Vitamin D: 18\.4 ng\/mL/], ['What is my A1c?', /^HbA1c: 5\.4 %/],
  ] as const) { const t = await e.say(said); if (typeof want === 'string') assert.equal(t.line, want, said); else assert.match(t.line ?? '', want, said); assert.deepEqual(sent, [], said); }
  for (const said of ['Show my last blood test', 'meri last report dikhao', 'show me my latest lab results']) { const t = await e.say(said); assert.equal(t.line, said.startsWith('meri') ? 'Sat 19 ki 24 values.' : '24 values of Sat 19.', said); assert.equal(t.lists![0].rows.length, 24); }
  assert.match((await e.say('What was my ferritin?')).line!, /^I have no value of Ferritin/); assert.deepEqual(sent, []);
});
test('what a value means is not for Vidura, in any of these words', async () => { const { e } = await ready(); await keep(e, await hand(e)); for (const said of ['Is my haemoglobin too low?', 'Is 11.2 bad for haemoglobin?', 'What does my cholesterol mean?', 'mera hb kam hai kya', 'Should I take iron tablets for my haemoglobin?', 'Which supplement for vitamin D?', 'Why is my vitamin D low?', 'How do I increase my haemoglobin?', 'What food raises my iron?', 'mera hb kyun kam hai', 'Do I have diabetes, my A1c is what?']) assert.match((await e.say(said)).line ?? '', /doctor|pharmacist/i, said); });
test('a value that is told stands on the same line, in the unit that it can only mean, or asks for one', async () => {
  const { e, sent } = await ready(); assert.equal((await e.say('haemoglobin 11.2')).line, 'Haemoglobin, 11.2 g/dL, today.'); assert.equal((await e.say('my TSH was 4.25 yesterday')).line, 'TSH, 4.25 µIU/mL, yesterday.'); assert.match((await e.say('platelets 2.5')).line!, /in which unit\?.*lakh/); assert.equal((await e.say('platelets 2.5 lakh')).line, 'Platelets, 2.5 lakh/µL, today.'); assert.match((await e.say('haemoglobin 112 g/dL')).line!, /cannot be Haemoglobin/); assert.deepEqual(sent, []);
  await keep(e, await hand(e)); const v = (await e.once('line', { id: 'lab:hb' })).values!; assert.deepEqual(v.map((x) => x.right), ['11.2 g/dL', '11.2 g/dL']); const u = await e.say('haemoglobin 11.4'); await e.run({ do: 'undo', change: u.change! }); assert.equal((await e.once('line', { id: 'lab:hb' })).values!.length, 2);
  for (const said of ['sugar 142', 'iron 120', 'Buy vitamin d 60']) assert.doesNotMatch((await e.say(said)).line ?? '', /mg\/dL|µg\/dL|ng\/mL/, said);
});
test('with a model at hand no value, no name and no word of a report leaves, whatever is asked', async () => {
  const { e, sent } = await ready(); await keep(e, await hand(e)); for (const said of ['How has my health been lately?', 'Should I go to the film tonight or rest?', 'What did I say about my report?', 'Tell me about my cholesterol and my week', 'Plan my week around my health', 'What happened on 19 December?']) await e.say(said);
  const all = sent.join('\n'); assert.ok(sent.length, 'something was asked'); for (const x of ['11.2', '212', '18.4', '4.25', 'g/dL', 'SAMPLE', 'Lab report', 'MCV', '13.0']) assert.ok(!all.includes(x), `${x} in ${all.slice(0, 400)}`);
});

test('a value of somebody else is never answered with their own', async () => {
  const { e } = await ready(); await keep(e, await hand(e)); for (const q of ["What was Arjun's haemoglobin?", "What was my mother's haemoglobin?", 'Amma ka hb kitna tha?', "Show Asha's sugar"]) { const t = await e.say(q); assert.doesNotMatch(JSON.stringify(t), /11\.2|92 mg/, q); assert.match(t.line!, /no value|koi value nahi/, q); }
  assert.match((await e.say("What was my blood test's haemoglobin?")).line!, /11\.2/);
});
test('whether it is normal, healthy, enough or a problem is not for Vidura, and another year has its own values', async () => {
  const { e } = await ready(); await keep(e, await hand(e)); for (const q of ['Is my haemoglobin abnormal?', 'Is my haemoglobin healthy?', 'Is my haemoglobin a problem?', 'Is my vitamin D enough?', 'Is my vitamin D deficient?', 'What is the ideal haemoglobin?', 'Is my haemoglobin 11?']) assert.doesNotMatch(JSON.stringify(await e.say(q)), /11\.2|18\.4/, q);
  for (const q of ['What was my haemoglobin in 2024?', 'What was my haemoglobin yesterday?']) assert.match((await e.say(q)).line!, /no value/, q); assert.match((await e.say('What was my haemoglobin in 2026?')).line!, /11\.2/);
});
