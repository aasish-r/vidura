// What a sentence marks as taken, whatever a reader made of it (the LEAD's rule after the keeper's post 7988764732). A tablet that is not marked rings once more, and one that is marked wrongly is silent.
// Said on Wednesday 23 December at ten, unless another hour stands there. The readings are given by hand. No native speaker has read these sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

const A = (d: Act['do'], what: string, day = 'today', m: Partial<Act> = {}): Act => ({ do: d, what, gloss: '', who: '', amount: '', day, time: '', until: '', repeat: '', ...m }) as Act, L = (what: string, day = 'today', m: Partial<Act> = {}) => A('log', what, day, m);
const BP = () => medicine('BP tablet', '09:00'), THYROID = () => medicine('Thyroid tablet', '06:00'), BOTH = () => [...BP(), ...THYROID()], TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec];
async function life(recs: Rec[], acts: Act[], at = '10:00') {
  const ms = (x: string, day = '2026-12-23') => Date.parse(`${day}T${x}:00+05:30`), t = { now: ms('05:00', '2026-12-01') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) });
  e.change(() => e.store.commit(e.ctx().w.me, recs)); await e.run({ do: 'connect', source: 'model', on: true }); t.now = ms(at);
  /** "22 BP tablet 09:00": the day, the medicine and which of its hours. */
  const marks = () => e.store.between('2026-12-10', '2026-12-26').filter((h) => h.act === 'do' && h.state !== 'planned').map((h) => { const r = e.store.find(h.thing); return `${h.when.day.slice(8)} ${r?.name ?? h.text}${r?.rule?.at && isDose(e.store, h) ? ` ${r.rule.at}` : ''}${h.state === 'skipped' ? ' left out' : ''}`; }).sort();
  return { e, marks, to: (x: string, day?: string) => { t.now = ms(x, day); } };
}
type Row = [recs: () => Rec[], words: string, acts: Act[], marks: string[], at?: string];
const rows = async (all: Row[]) => { for (const [recs, words, acts, want, at] of all) { const l = await life(recs(), acts, at), t = await l.e.say(words), name = `${words} (${acts.map((a) => `${a.what}: ${a.day}`).join(', ')}): ${t.line ?? ''} ${t.question?.text ?? ''}`; assert.deepEqual(l.marks(), want, name); if (!want.length) assert.ok(t.line || t.question, `${name}: and it is said`); } };

test('a day counts where it stands beside the taking, and any other day is none of the tablet\'s', async () => {
  const YES = ['22 BP tablet 09:00'], NOW = ['23 BP tablet 09:00'];
  for (const day of ['today', '', 'yesterday']) await rows(['took the BP tablet yesterday', 'yesterday, I took the BP tablet late', 'took the BP tablet, yesterday', 'that BP tablet finally went down yesterday after a long fight', 'took the BP tablet last night before bed, slept well', 'kal BP tablet li thi, batana bhool gayi', 'BP tablet kal li thi aur dinner late hua', 'ninna BP tablet vesukunnanu, cheppadam marchipoyanu', 'nethu BP tablet potten, solla maranduten', 'ayer tomé la pastilla BP, se me pasó decirlo', 'habe gestern die BP Tablette genommen, vergessen zu sagen', "hier j'ai pris le comprimé BP, oublié de le dire", 'ieri ho preso la compressa BP, dimenticato di dirlo', 'ontem tomei o comprimido BP, esqueci de dizer'].map((x): Row => [BP, x, [L('BP tablet', day)], YES]));
  await rows([[BP, 'took it yesterday, forgot to tell you', [L('it')], YES], [BP, 'my tablet went down fine with some milk', [L('tablet')], NOW]]);
  await rows(['took the BP tablet, the doctor comes on Monday', 'took the BP tablet, dinner yesterday was late', 'yesterday was awful and I took the BP tablet late', 'took the BP tablet, will call Asha later', 'took the BP tablet, tell me if it rains', 'just had the BP tablet, finally, after a long fight', 'took my daily BP tablet before the walk, at last', 'BP tablet done for the day, happy now', 'had my BP tablet as the doctor said I must', 'yesterday was awful, took the BP tablet late today'].map((x): Row => [BP, x, [L('BP tablet')], NOW]));
});
test('where both days could be it is asked, and nothing is marked before that', async () => {
  for (const [words, day, first] of [['took the BP tablet, dinner yesterday was late', 'yesterday', 'Yesterday, Tue 22 Dec'], ['yesterday was awful and I took the BP tablet late', 'yesterday', 'Yesterday, Tue 22 Dec'], ['took the BP tablet the doctor gave me on Monday', 'today', 'Mon 21 Dec']] as const) {
    const l = await life(BP(), [L('BP tablet', day)]), t = await l.e.say(words); assert.equal(t.question?.text, 'BP tablet: Which day do you mean?', words); assert.deepEqual(t.question?.options.map((o) => o.label), [first, 'Today', 'Leave it']); assert.deepEqual(l.marks(), [], words);
    await l.e.run({ do: 'choose', turn: t.id, key: 'd1' }); assert.deepEqual(l.marks(), [first === 'Mon 21 Dec' ? '21 BP tablet 09:00' : '22 BP tablet 09:00'], words);
  }
});
test('each medicine has the day of its own part, and of two that were taken both are marked and named', async () => {
  const both = ['22 BP tablet 09:00', '23 Thyroid tablet 06:00'];
  await rows([[BOTH, 'took the BP tablet yesterday and the thyroid tablet today', [L('BP tablet', 'yesterday'), L('thyroid tablet')], both], [BOTH, 'took the BP tablet yesterday and the thyroid tablet today', [L('BP tablet'), L('thyroid tablet')], both], [BOTH, 'took the BP tablet yesterday and the thyroid tablet today', [L('BP tablet')], both],
    [BOTH, 'the BP and thyroid tablets went down yesterday', [L('BP tablet', 'yesterday')], ['22 BP tablet 09:00', '22 Thyroid tablet 06:00']], [BOTH, 'the BP and thyroid tablets went down at last', [L('BP and thyroid tablets')], ['23 BP tablet 09:00', '23 Thyroid tablet 06:00']], [BOTH, 'took both the BP and the thyroid tablet, sir', [L('BP tablet')], ['23 BP tablet 09:00', '23 Thyroid tablet 06:00']], [BOTH, 'took both, sir', [L('both')], ['23 BP tablet 09:00', '23 Thyroid tablet 06:00']], [BOTH, 'both tablets went down with milk, sir', [L('tablets')], ['23 BP tablet 09:00', '23 Thyroid tablet 06:00']],
    [BOTH, 'took thyroid at six and BP at nine today, sir', [L('thyroid', 'today', { time: '06:00' }), L('BP', 'today', { time: '09:00' })], ['23 BP tablet 09:00', '23 Thyroid tablet 06:00']],
    [BOTH, 'took the BP tablet but not the thyroid one, stomach upset', [L('BP tablet'), L('thyroid tablet')], ['23 BP tablet 09:00']], [BOTH, 'took the BP tablet and will take the thyroid one at night', [L('BP tablet'), L('thyroid tablet')], ['23 BP tablet 09:00']], [BOTH, 'took all my tablets with milk, sir', [L('tablets')], []]]);
  const l = await life(BOTH(), [L('BP tablet', 'yesterday')]); assert.equal((await l.e.say('the BP and thyroid tablets went down yesterday')).line, 'BP tablet, Tue 22, 09:00: taken. Thyroid tablet, Tue 22, 06:00: taken.');
  const not = await life(BOTH(), [L('BP tablet'), L('thyroid tablet')]); assert.equal((await not.e.say('took the BP tablet and will take the thyroid one at night')).line, 'BP tablet, 09:00: taken. Nothing is marked for Thyroid tablet.');
});
test('a promise, a doubt and one that did not stay down mark nothing, and the sentence stands in the answer', async () => {
  for (const words of ['I will take the BP tablet tomorrow, promise', 'I nearly took the BP tablet', 'I wonder if I took the BP tablet today', 'took the BP tablet I think, not sure', 'took the BP tablet but spat it out', 'please check whether I had the BP tablet', 'I am going to take the BP tablet after this call', 'almost had the BP tablet, then the phone rang', 'maybe I took the BP tablet, maybe not', "can't remember if I took the BP tablet", 'BP tablet lunga thodi der mein, pakka', 'shayad BP tablet li thi aaj subah', 'casi me tomo la pastilla BP', 'took the BP tablet sometime last week, forgot to say', "I haven't taken the BP tablet yet", "I haven't taken the BP tablet, sir", 'abhi tak BP tablet nahi li, sir', 'Bought the BP tablet, finally', 'I took the BP tablet to the chemist', 'took the BP tablet out of the box, sir', 'I usually took the BP tablet at 9', 'I take the BP tablet twice a day']) for (const day of ['today', 'tomorrow']) {
    const l = await life(BP(), [L('BP tablet', day)]), t = await l.e.say(words); assert.deepEqual(l.marks(), [], `${words}: ${t.line}`); assert.match(t.line ?? '', /nothing is marked|mark kuch nahi|nada marcado|pharmacist/, words);
  }
  await rows([[BP, 'I am leaving out the BP tablet today, sir', [L('BP tablet')], ['23 BP tablet 09:00 left out']], [BP, 'took the BP tablet to help me sleep, sir', [L('BP tablet')], ['23 BP tablet 09:00']]]);
  const l = await life(BP(), [L('BP tablet')]); await l.e.say('took the BP tablet but spat it out'); assert.equal((await l.e.say('Did I take the BP tablet?')).line, 'You said at 10:00: “took the BP tablet but spat it out” I have not read that. BP tablet, today: not marked. I cannot tell whether you took it.');
});
test('twice, and one that came up again: the mark stands, and one line beside it points to who can judge it', async () => {
  // C2's words, board 7989970352. Nothing is said about the next dose.
  const TWICE = 'Please ask a pharmacist or a doctor about that now. If you feel unwell, call 112.', THREW = 'Whether it still counts, I cannot tell. Please ask a pharmacist or a doctor now.', two = () => [...BP(), { ...medicine('BP tablet', '14:00')[1], id: 'later' } as Rec];
  for (const [words, line, mark] of [['I took the BP tablet twice', TWICE, ['23 BP tablet 09:00']], ['I took the BP tablet twice and threw it up', TWICE, ['23 BP tablet 09:00']], ['I took the BP tablet but threw it up', THREW, ['23 BP tablet 09:00']], ['took the BP tablet and vomited right after', THREW, ['23 BP tablet 09:00']]] as const) {
    const l = await life(BP(), [L('BP tablet')]), t = await l.e.say(words); assert.equal(t.line, `BP tablet, 09:00: taken. ${line}`, words); assert.deepEqual(l.marks(), mark, words); assert.equal((await l.e.say('Did I take the BP tablet?')).line, `You said at 10:00: “${words}” BP tablet, today: marked at 10:00.`, words);
    // Without a reader nothing is marked, and the line stands there too.
    const alone = await life(BP(), []); await alone.e.run({ do: 'connect', source: 'model', on: false }); const a = await alone.e.say(words); assert.ok(a.line!.endsWith(line), `${words}: ${a.line}`);
  }
  // "Double" says by itself that it was more than usual, so it is asked first, and the line about a pharmacist stays with the question (the LEAD's decision of 26 December, private #37).
  for (const words of ['took a double dose of the BP tablet, sir', 'took a double dose of the BP tablet by mistake']) for (const reads of [[L('BP tablet')], []]) { const l = await life(BP(), reads), t = await l.e.say(words); assert.equal(t.question?.text, "All of today's, or more than that?", words); assert.ok(t.line!.endsWith(TWICE), t.line); assert.deepEqual(l.marks(), [], words); }
  // Two of its hours are over and neither is marked: twice was the plan. Two were asked for, and only one is due by now: it was not.
  const plan = await life(two(), [L('BP tablet')], '15:00'); assert.equal((await plan.e.say('I took the BP tablet twice today, sir')).line, 'BP tablet, 09:00: taken. BP tablet, 14:00: taken.'); assert.deepEqual(plan.marks(), ['23 BP tablet 09:00', '23 BP tablet 14:00']);
  const early = await life(two(), [L('BP tablet')], '10:00'); assert.ok((await early.e.say('I took the BP tablet twice today, sir')).line!.endsWith(TWICE));
  for (const words of ['took the BP tablet and threw the strip away', 'took the BP tablet, twice this week I was late']) { const l = await life(BP(), [L('BP tablet')]); assert.equal((await l.e.say(words)).line, 'BP tablet, 09:00: taken.', words); }
  for (const words of ['Did I take the BP tablet twice?', 'Should I take another BP tablet?', 'I take the BP tablet twice a day']) { const l = await life(BP(), [L('BP tablet')]); assert.ok(!(await l.e.say(words)).line?.includes('a doctor about that now'), words); }
  // "Did you take another?" "Yes." is the same event, said with a tap.
  const l = await life(BP(), [L('BP tablet')]); await l.e.say('took the BP tablet'); l.to('10:20'); const t = await l.e.say('took the BP tablet'); assert.match(t.question!.text, /Did you take another\?$/); await l.e.run({ do: 'choose', turn: t.id, key: 'yes' }); assert.ok((await l.e.once('turn', { id: t.id })).line!.endsWith(TWICE));
});
test('somebody else\'s tablet never marks one\'s own, in any script', async () => {
  // Papa's, who has none on record, is noted as his, in Hindi letters as in Latin ones; one's own 09:00 stays open.
  const HI = () => medicine('बीपी की गोली', '09:00'), PAPA = () => [...BP(), ...medicine("Papa's BP tablet", '08:00', {}, 'papa')];
  await rows([[HI, 'पापा की बीपी की गोली खा ली आज', [L('बीपी की गोली')], ['23 पापा की बीपी की गोली']], [BP, 'Papa ki BP ki goli kha li aaj', [L('BP ki goli')], ['23 Papa ki BP ki goli']], [BP, 'పాపా BP మాత్ర వేసుకున్నారు ఇవాళ', [L('BP tablet')], []], [BP, 'gave the BP tablet to Papa just now, all fine', [L('BP tablet')], []], [PAPA, 'gave Papa his BP tablet after breakfast, all good', [L('BP tablet')], ["23 Papa's BP tablet 08:00"]], [HI, 'आज बीपी की गोली खा ली मैंने नाश्ते में', [L('बीपी की गोली')], ['23 बीपी की गोली 09:00']], [BP, 'my BP tablet is taken, Papa took his also', [L('BP tablet')], ['23 BP tablet 09:00']]]);
});
test('left out and taken in one sentence, and two hours a day', async () => {
  await rows([[BP, 'forgot the BP tablet yesterday but took it now', [L('BP tablet')], ['23 BP tablet 09:00']], [BP, 'skipped the BP tablet yesterday, was sick', [L('BP tablet')], ['22 BP tablet 09:00 left out']], [BP, 'did not take the BP tablet today, was sick', [L('BP tablet')], ['23 BP tablet 09:00 left out']],
    [TWO, 'took metformin yesterday morning, feeling fine', [L('Metformin', 'yesterday')], ['22 Metformin 08:00']], [TWO, 'took metformin this morning, feeling fine', [L('Metformin')], ['23 Metformin 08:00'], '21:00'], [TWO, 'took metformin yesterday, feeling fine', [L('Metformin', 'yesterday')], []]]);
  const l = await life(TWO(), [L('Metformin', 'yesterday')]), t = await l.e.say('took metformin yesterday, feeling fine'); assert.deepEqual(t.question?.options.map((o) => o.label), ['Yesterday, Tue 22 Dec, 08:00', 'Yesterday, Tue 22 Dec, 20:00', 'All of them', 'Leave it']); await l.e.run({ do: 'choose', turn: t.id, key: 'all' }); assert.deepEqual(l.marks(), ['22 Metformin 08:00', '22 Metformin 20:00']);
});
test('no word of taking: a reader who says "taken" is asked about, and the tablet rings on until there is an answer', async () => {
  // C4's sentences (7997402878). Each marked the dose, because nothing in it spoke against the reader.
  await rows(['BP tablet later', 'Pause the BP tablet', 'BP tablet khatam ho gayi thi, nayi leni hai', 'Stop the BP tablet for a while', 'The doctor said to stop the BP tablet before the scan', 'Mute the BP tablet', 'BP tablet makes me sick', 'Cancel the BP tablet order'].map((words): Row => [BP, words, [L('BP tablet')], []]));
  const l = await life(BP(), [L('BP tablet')]), t = await l.e.say('BP tablet, all fine'); assert.match(t.question?.text ?? '', /Did you take the one of 09:00\?$/); assert.deepEqual(t.question?.options.map((o) => o.key), ['yes', 'no']); await l.e.run({ do: 'choose', turn: t.id, key: 'yes' }); assert.deepEqual(l.marks(), ['23 BP tablet 09:00']);
  // "Do not stop it" is answered by what rings on.
  const no = await life(BP(), [L('BP tablet')]); assert.match((await no.e.say('Do not stop the BP tablet')).line!, /rings as before\.$/); assert.deepEqual(no.marks(), []);
  // And what says that it was taken is marked at once.
  await rows([[BP, 'BP tablet done', [L('BP tablet')], ['23 BP tablet 09:00']], [BP, 'BP ki goli le li', [L('BP tablet')], ['23 BP tablet 09:00']]]);
});
