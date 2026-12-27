// Which medicine is meant is settled in one place, before every act on one (the LEAD's rule of 23 December): a name that the person did not say is never a reason to act, whoever wrote it.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose, type Rec } from '@vidura/core';
import { type Deed, WRITES } from '../../assistant/src/acts.ts';
import type { Hands, Medicine } from '../../assistant/src/hands.ts';
import { plainVoice } from '../../assistant/src/confirm.ts';
import { voiceFor } from '../../assistant/src/lines.ts';
import { which } from '../../assistant/src/which.ts';
import { meantIn, whoMeant } from '../../assistant/src/who-meant.ts';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

const DAY = '2026-12-23', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`), act = (d: Act['do'], what: string, m: Partial<Act> = {}): Act => ({ do: d, what, gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
type Med = [name: string, at: string];
async function life(at: string, meds: Med[]) {
  let acts: Act[] | undefined; const t = { now: ms('05:00', '2026-12-22') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, meds.flatMap(([n, h], i): Rec[] => medicine(n, h, {}, meds.findIndex(([m]) => m === n) < i ? `${n.toLowerCase()}${i}` : undefined)))); t.now = ms(at); e.tick(); await e.run({ do: 'connect', source: 'model', on: true });
  /** Every dose from today on, with its hour and how it stands. */
  const doses = (name?: string) => e.store.between(DAY, '2027-01-10').filter((h) => h.act === 'do' && isDose(e.store, h)).map((h) => `${e.store.find(h.thing ?? '')?.name} ${h.when.start?.slice(5)} ${h.state}`).filter((x) => !name || x.startsWith(name)).sort();
  const say = async (words: string, ...by: Act[]) => { acts = by.length ? by : undefined; const was = doses().join('\n'), a = await e.say(words); await e.idle(); const v = await e.once('turn', { id: a.id }); return { id: a.id, state: v.state, line: v.line, question: v.question, changed: doses().join('\n') !== was }; };
  const tap = async (id: string, label: string) => { const v = await e.once('turn', { id }), o = v.question?.options.find((x) => x.label === label); assert.ok(o, `${label} of ${v.question?.options.map((x) => x.label)}`); await e.run({ do: 'choose', turn: id, key: o.key }); await e.idle(); return e.once('turn', { id }); };
  return { e, doses, say, tap };
}
const VITAMINS: Med[] = [['Vitamin D', '09:00'], ['Vitamin B12', '20:00']], TWO: Med[] = [['Metformin', '20:00'], ['Thyronorm', '07:00']], STRENGTHS: Med[] = [['Thyronorm 25', '07:00'], ['Thyronorm 50', '20:00']], PEOPLE: Med[] = [['BP tablet', '20:00'], ["Papa's BP tablet", '08:00']];

test('the words name a medicine only where no other one carries them as well', () => {
  const is = (said: string, meds: Med[]) => { const x = meantIn(said, meds.map(([name], i) => ({ id: String(i), name }))); return [x.sure, ...x.of.map((m) => m.name)]; };
  for (const [said, meds, want] of [
    ['Stop the vitamin', VITAMINS, [false, 'Vitamin D', 'Vitamin B12']], ['Stop vitamin D', VITAMINS, [true, 'Vitamin D']], ['Stop B12', VITAMINS, [true, 'Vitamin B12']],
    ['Skip Thyronorm today', STRENGTHS, [false, 'Thyronorm 25', 'Thyronorm 50']], ['Skip Thyronorm 50 today', STRENGTHS, [true, 'Thyronorm 50']],
    ['Stop the BP tablet', PEOPLE, [true, 'BP tablet']], ["Stop Papa's BP tablet", PEOPLE, [true, "Papa's BP tablet"]], ["Stop Papa's tablet", PEOPLE, [true, "Papa's BP tablet"]],
    ['Stop the tablet', TWO, [false]], ['Stop Metformin and Thyronorm', TWO, [true, 'Metformin', 'Thyronorm']], ['मेटफॉर्मिन बंद करो', TWO, [true, 'Metformin']],
  ] as [string, Med[], (boolean | string)[]][]) assert.deepEqual(is(said, meds), want, said);
});
/** The one place by itself: what it is asked about, whatever stood before it. */
const settled = (said: string, now: string, meds: Med[], ...deeds: Partial<Deed>[]): string[] | 'at once' => {
  const all = meds.map(([name, at], i): Medicine => ({ id: `m${i}`, name, daily: true, at: at as Medicine['at'], doses: [{ id: `m${i}@${DAY}`, at: `${DAY}T${at}` as `${string}T${string}` as NonNullable<Medicine['doses']>[number]['at'] }] })), h = { me: { today: DAY, now: `${DAY}T${now}`, medicines: all } } as unknown as Hands;
  const x = whoMeant(deeds.map((d) => ({ do: 'drop', what: d.dose ?? '', when: {}, id: all.find((m) => m.name === d.dose)?.id, ...d }) as Deed), said, h, plainVoice(voiceFor('', said))); return 'question' in x ? x.question.options.map((o) => o.label) : 'at once';
};
test('the one place asks by itself, also when nothing in front of it does', () => {
  const both = ['Metformin', 'Thyronorm', 'Leave it'], took = { do: 'log' as const }, left = { do: 'log' as const, left: true as const };
  assert.deepEqual(settled('I took my tablet', '20:05', TWO, { ...took, dose: 'Metformin' }), both, 'two are due'); assert.equal(settled('I took my tablet', '10:00', TWO, { ...took, dose: 'Thyronorm' }), 'at once', 'one is due');
  assert.deepEqual(settled('I took my tablet', '10:00', TWO, { ...took, dose: 'Metformin' }), both, 'one is due, and the reader wrote the other');
  assert.deepEqual(settled('Skip the tablet today', '10:00', TWO, { ...left, dose: 'Thyronorm' }), both, 'a wish can be about the one to come'); assert.equal(settled('I skipped my tablet', '10:00', TWO, { ...left, dose: 'Thyronorm' }), 'at once', 'told is what was due');
  const one: Med[] = [['BP tablet', '20:00'], ['Metformin', '07:00']]; assert.deepEqual(settled('Stop the tablet', '10:00', one, { dose: 'BP tablet' }), ['BP tablet', 'Metformin', 'Leave it'], 'the word tablet is the name of neither'); assert.equal(settled('Stop the BP tablet', '10:00', one, { dose: 'BP tablet' }), 'at once');
  assert.deepEqual(settled('Took the tablet', '10:00', PEOPLE, { ...took, dose: "Papa's BP tablet" }), ['BP tablet', "Papa's BP tablet", 'Leave it'], 'only Papa\'s is due, and nobody said Papa');
  assert.equal(settled('Stop the tablet', '10:00', TWO, { dose: 'Metformin', picked: true }), 'at once', 'the person tapped its name');
});
test('the place in front of it asks by itself as well: with two that are due, the first is not ticked', () => {
  const all = ['Metformin', 'Thyronorm'].map((name, i): Medicine => ({ id: `m${i}`, name, daily: true, waits: true, due: true, at: '08:00', doses: [{ id: `m${i}@${DAY}`, at: `${DAY}T08:00` }] })), x = which({ do: 'log', what: 'tablet' }, 'I took my tablet', all, { it: false, today: true });
  assert.deepEqual(x && typeof x === 'object' && 'ask' in x ? x.ask.map((m) => m.name) : x, ['Metformin', 'Thyronorm']);
});
test('no act there is touches a medicine that nobody named, whoever wrote its name', async () => {
  // Every kind of act, so that a new one cannot come in without this test.
  for (const kind of WRITES) for (const [words, meds] of [['Do that with the tablet', TWO], ['Change the vitamin to 9 pm', VITAMINS], ['Something about Thyronorm', STRENGTHS]] as [string, Med[]][]) for (const [name] of meds) for (const more of [{}, { time: '21:00' }, { day: 'today' }]) {
    const l = await life('06:00', meds), t = await l.say(words, act(kind, name, more)); assert.equal(t.changed, false, `${words}, read as ${kind} ${name} ${JSON.stringify(more)}: ${t.line}`); l.e.stop();
  }
});
test('a word that two names share, a dose left out and another hour: "Which one?", and only the one that is tapped changes', async () => {
  for (const [words, meds, by, name, other] of [
    ['Stop the vitamin', VITAMINS, act('drop', 'Vitamin D'), 'Vitamin D', 'Vitamin B12'], ['Skip the vitamin today', VITAMINS, act('drop', 'Vitamin B12', { day: 'today' }), 'Vitamin B12', 'Vitamin D'],
    ['Skip the tablet today', TWO, act('log', 'Metformin'), 'Metformin', 'Thyronorm'], ['Skip Thyronorm today', STRENGTHS, act('log', 'Thyronorm 50'), 'Thyronorm 50', 'Thyronorm 25'],
    ['Move the tablet to 9 pm', TWO, act('move', 'Metformin', { time: '21:00' }), 'Metformin', 'Thyronorm'], ['Take the tablet at 9 pm instead', TWO, act('move', 'Metformin', { time: '21:00' }), 'Metformin', 'Thyronorm'],
  ] as [string, Med[], Act, string, string][]) {
    const l = await life('10:00', meds), was = l.doses(), t = await l.say(words, by); assert.equal(t.changed, false, words); assert.match(t.question?.text ?? '', /(?:^|\. )Which one\?$/, words);   // the hour that was heard may stand before it
    assert.deepEqual(t.question?.options.map((o) => o.label).sort(), [...meds.map(([n]) => n), 'Leave it'].sort(), words);
    const rest = l.doses(other); await l.tap(t.id, name); assert.notDeepEqual(l.doses(), was, `${words}, ${name}`); assert.deepEqual(l.doses(other), rest, `${words}: ${other} stays`); l.e.stop();
    const no = await life('10:00', meds), q = await no.say(words, by); await no.tap(q.id, 'Leave it'); assert.deepEqual(no.doses(), was, words); no.e.stop();
  }
});
test('a mark goes at once only to the one tablet of one\'s own that is due, and "my" is never somebody else\'s', async () => {
  for (const words of ['I took my tablet', 'Took the tablet', 'goli le li', 'I did not take my tablet', 'I skipped it']) {
    const kind = act('log', 'Thyronorm'), one = await life('10:00', TWO), t = await one.say(words, kind); assert.deepEqual([t.changed, t.question], [true, undefined], `${words}: one is due`); assert.ok(one.doses('Metformin').every((x) => x.endsWith('planned')), words); one.e.stop();
    for (const name of ['Metformin', 'Thyronorm']) { const both = await life('20:05', TWO), q = await both.say(words, act('log', name)); assert.deepEqual([q.changed, !!q.question], [false, true], `${words}: two are due, read as ${name}`); both.e.stop(); }
    // Only Papa's is due, and then his and one's own.
    for (const at of ['10:00', '20:05']) { const l = await life(at, PEOPLE), papa = l.doses("Papa's"); await l.say(words, act('log', "Papa's BP tablet")); assert.deepEqual(l.doses("Papa's"), papa, `${words} at ${at}`); l.e.stop(); }
  }
  const l = await life('20:05', PEOPLE), papa = l.doses("Papa's"), t = await l.say('I took my tablet', act('log', 'BP tablet')); assert.deepEqual([t.changed, t.question, l.doses("Papa's")], [true, undefined, papa]); l.e.stop();
});
test('what stands beside it in the sentence waits for no answer', async () => {
  const l = await life('10:00', VITAMINS), t = await l.say('Stop the vitamin and remind me to call Kiran tomorrow at 5 pm', act('drop', 'Vitamin D'), act('task', 'Call Kiran', { day: 'tomorrow', time: '17:00' })); assert.equal(t.question?.text, 'Which one?'); assert.ok([...l.e.store.things()].some((x) => x.name === 'Call Kiran')); assert.ok(l.doses('Vitamin D').some((x) => x.endsWith('planned'))); l.e.stop();
});
test('with only Papa\'s on record, "my" is still not his: it is asked, whoever read it (037)', async () => {
  const PAPA: Med[] = [["Papa's BP tablet", '08:00']];
  for (const [words, by] of [['Stop my tablet', act('drop', 'tablet')], ['Stop my tablet', act('drop', "Papa's BP tablet")], ['Stop my BP tablet', act('drop', "Papa's BP tablet")], ['I took my tablet', act('log', "Papa's BP tablet")], ['I took my BP tablet', act('log', "Papa's BP tablet")], ['Skip my tablet today', act('drop', "Papa's BP tablet", { day: 'today' })], ['Skip my tablet today', act('log', "Papa's BP tablet")], ['Move my tablet to 9 pm', act('move', "Papa's BP tablet", { time: '21:00' })], ['Move my BP tablet to 9 pm', act('move', "Papa's BP tablet", { time: '21:00' })], ['meri goli band karo', act('drop', "Papa's BP tablet")], ['Stop my Metformin', act('drop', "Papa's Metformin")], ['I took my Metformin', act('log', "Papa's Metformin")], ['Move my Metformin to 9 pm', act('move', "Papa's Metformin", { time: '21:00' })]] as [string, Act][]) {
    for (const read of [[], [by]]) { const l = await life('10:00', words.includes('Metformin') ? [["Papa's Metformin", '08:00']] : PAPA), was = l.doses(), t = await l.say(words, ...read), how = `${words}, ${read.length ? `read as ${by.do} ${by.what}` : 'the phone alone'}: ${t.line} ${t.question?.text}`; assert.deepEqual(l.doses(), was, how); l.e.stop(); }
  }
  // The one place by itself: the same words are in his name, and nothing in front of it asks.
  for (const said of ['Stop my Metformin', 'I took my Metformin']) assert.deepEqual(settled(said, '10:00', [["Papa's Metformin", '08:00']], { do: said.startsWith('I') ? 'log' : 'drop', dose: "Papa's Metformin" }), ["Papa's Metformin", 'Leave it'], said);
  assert.deepEqual(settled('Took the tablet', '10:00', PAPA, { do: 'log', dose: "Papa's BP tablet" }), ["Papa's BP tablet", 'Leave it'], 'nobody said whose');
  // Said to be his, or "the tablet" to stop or to move: at once, as before. And one's own only one stays as quick.
  for (const [words, by, meds] of [["Move Papa's BP tablet to 9 pm", act('move', "Papa's BP tablet", { time: '21:00' }), PAPA], ['Move the tablet to 9 pm', act('move', "Papa's BP tablet", { time: '21:00' }), PAPA], ["Stop Papa's BP tablet", act('drop', "Papa's BP tablet"), PAPA], ['Stop my tablet', act('drop', 'BP tablet'), [['BP tablet', '08:00']]], ['Move my tablet to 9 pm', act('move', 'BP tablet', { time: '21:00' }), [['BP tablet', '08:00']]], ['I took my tablet', act('log', 'BP tablet'), [['BP tablet', '08:00']]]] as [string, Act, Med[]][]) {
    const l = await life('10:00', meds), t = await l.say(words, by); assert.deepEqual([t.changed, t.question], [true, undefined], `${words}: ${t.line}`); l.e.stop();
  }
});
test('"a vitamin" is not Vitamin A: a letter that is a little word counts only behind the word it belongs to', () => {
  const AD: Med[] = [['Vitamin A', '09:00'], ['Vitamin D', '20:00']], both = ['Vitamin A', 'Vitamin D', 'Leave it'];
  for (const said of ['Stop a vitamin', 'Skip a vitamin today']) for (const dose of ['Vitamin A', 'Vitamin D']) assert.deepEqual(settled(said, '10:00', AD, { dose }), both, `${said}, read as ${dose}`);
  assert.deepEqual(settled('I took a vitamin', '20:05', AD, { do: 'log', dose: 'Vitamin A' }), both, 'two are due');
  for (const said of ['Stop vitamin A', 'Stop the vitamin a', 'Vitamin A band karo']) assert.equal(settled(said, '10:00', AD, { dose: 'Vitamin A' }), 'at once', said);
  assert.equal(settled('Stop vitamin D', '10:00', AD, { dose: 'Vitamin D' }), 'at once'); assert.deepEqual(settled('Stop vitamin A', '10:00', AD, { dose: 'Vitamin D' }), both, 'the reader wrote the other');
});
test('one medicine never rings twice at one hour: moved to where it rings already, it is asked (#86)', async () => {
  const TWICE: Med[] = [['Metformin', '08:00'], ['Metformin', '20:00']], count = (l: string[]) => l.filter((x) => x === 'Metformin 12-24T20:00 planned').length;
  for (const [words, more] of [['Move the morning Metformin to 8 pm', {}], ['Move Metformin to 8 pm', {}], ["Move this morning's Metformin to 8 pm", { day: 'today' }]] as [string, Partial<Act>][]) for (const read of [[], [act('move', 'Metformin', { time: '20:00', ...more })]]) {
    const l = await life('10:00', TWICE), was = l.doses(), t = await l.say(words, ...read); assert.deepEqual(l.doses(), was, words); if (!read.length && !t.question) { l.e.stop(); continue; }   // the phone alone may leave it to a reader
    assert.match(t.question?.text ?? '', /^Metformin rings at 20:00 already\. Shall .*08:00/, words); await l.tap(t.id, 'day' in more ? 'Yes' : 'End it');
    assert.equal(count(l.doses()), 1, words); assert.equal(l.doses().includes('Metformin 12-24T08:00 planned'), 'day' in more, words); assert.ok(l.doses().includes('Metformin 12-23T20:00 planned'), words); assert.ok(!l.doses().includes('Metformin 12-23T08:00 planned'), words); l.e.stop();
    const no = await life('10:00', TWICE), q = await no.say(words, ...read); await no.tap(q.id, 'Leave it'); assert.deepEqual(no.doses(), was, words); no.e.stop();
  }
});
test('what was marked as taken never becomes left out by "Forget it": the mark stays, and it is asked (#86)', async () => {
  for (const words of ['Forget it', 'Cancel that', 'Cancel it', 'Stop it', 'Skip it']) {
    const l = await life('10:00', TWO); await l.say('Took Thyronorm', act('log', 'Thyronorm')); const was = l.doses(); assert.ok(was.includes('Thyronorm 12-23T10:00 done'));
    const t = await l.say(words, act('drop', 'Thyronorm')); assert.deepEqual([l.doses(), !!t.question], [was, true], `${words}: ${t.line}`); l.e.stop();
  }
});
test('"I will take it after all", and it is left out: it is not said to ring, and the yes makes it ring (#86)', async () => {
  const ONE: Med[] = [['Metformin', '20:00']], tonight = 'Metformin 12-23T20:00 planned';
  for (const [words, by] of [['I will take Metformin after all', 'log'], ['Remind me of Metformin tonight', 'log'], ['Ich nehme Metformin doch', 'log'], ['Cancel that', 'drop']] as [string, Act['do']][]) {
    const l = await life('10:00', ONE); await l.say('Skip Metformin tonight', act('drop', 'Metformin', { day: 'today' })); assert.ok(!l.doses().includes(tonight));
    const t = await l.say(words, act(by, 'Metformin')); assert.doesNotMatch(t.line ?? '', /as before|noted/i, words); assert.ok(t.question, words); await l.tap(t.id, words.startsWith('Ich') ? 'Ja' : 'Yes'); assert.ok(l.doses().includes(tonight), words); l.e.stop();
  }
  const l = await life('10:00', ONE), t = await l.say('I will take Metformin after all', act('log', 'Metformin')); assert.deepEqual([t.line, t.question], ['Kept, and nothing is marked. It rings as before.', undefined], 'nothing is left out, so nothing is asked'); l.e.stop();
});
test('two hours of one medicine moved in one sentence: both move, and neither is ended for the other (#86)', async () => {
  const l = await life('06:00', [['Metformin', '08:00'], ['Metformin', '20:00']]), t = await l.say('Move my Metformin to 9 am and 8 pm', act('move', 'Metformin', { time: '09:00' }), act('move', 'Metformin', { time: '20:00' }));
  assert.equal(t.question, undefined); assert.deepEqual(l.doses().filter((x) => x.includes('12-24')), ['Metformin 12-24T09:00 planned', 'Metformin 12-24T20:00 planned']); l.e.stop();
});
test('the one that rings at that hour is left out: the other is not ended for it, so that something rings (#86)', async () => {
  const l = await life('06:00', [['Metformin', '08:00'], ['Metformin', '20:00']]), off = await l.say('Stop the evening Metformin for five days', act('drop', 'Metformin')); await l.tap(off.id, 'Yes');
  const t = await l.say('Move the morning Metformin to 8 pm', act('move', 'Metformin', { time: '20:00' })); assert.match(t.question?.text ?? '', /^Metformin at 20:00 is off until .*Shall it start again\?$/); await l.tap(t.id, 'Yes');
  assert.deepEqual(l.doses().filter((x) => x.includes('12-24')), ['Metformin 12-24T08:00 planned', 'Metformin 12-24T20:00 planned']); l.e.stop();
});
test('a doubt, a no or another day starts nothing again, and the line says that it is off (#86)', async () => {
  for (const words of ['I think I took Metformin', 'I will not take Metformin', 'I will take Metformin tomorrow']) {
    const l = await life('10:00', [['Metformin', '20:00']]); await l.say('Skip Metformin tonight', act('drop', 'Metformin', { day: 'today' })); const t = await l.say(words, act('log', 'Metformin'));
    assert.equal(t.question, undefined, words); assert.match(t.line ?? '', /^Metformin is off now\. It rings again on Thu 24 Dec/, words); l.e.stop();
  }
  const l = await life('10:00', [['Metformin', '20:00']]); await l.say('Stop Metformin', act('drop', 'Metformin')); const t = await l.say('I will take Metformin tonight', act('log', 'Metformin')); assert.equal(t.line, 'Kept. Nothing rings for this.', 'stopped for good'); l.e.stop();
});
test('after a mark: "I did not take it" takes it back, and "Skip it" leaves the next one alone until it is answered (#86)', async () => {
  for (const words of ['Actually I skipped it', 'No, I did not take it', 'Skip it']) {
    const l = await life('08:05', [['Metformin', '08:00'], ['Metformin', '20:00']]); await l.say('Took Metformin', act('log', 'Metformin')); const t = await l.say(words, act('drop', 'Metformin')), had = l.doses().some((x) => x.startsWith('Metformin 12-23T08:05 done'));
    assert.equal(had, words === 'Skip it', words); assert.equal(!!t.question, words === 'Skip it', words); assert.ok(l.doses().includes('Metformin 12-23T20:00 planned'), words); l.e.stop();
  }
});
const HIS: Med[] = [['Metformin', '20:00'], ["Papa's Metformin", '08:00']], took = (name: string) => act('log', name);
test('"my" and "I took" are one\'s own, also when Papa is spoken to or named beside it: his is not touched (#86, row 4)', async () => {
  for (const [words, by] of [['Papa, I took my tablet', took("Papa's Metformin")], ["I took my tablet, not Papa's", took("Papa's Metformin")], ['Papa, move my Metformin to 9 pm', act('move', "Papa's Metformin", { time: '21:00' })], ['Papa, maine Metformin le li', took("Papa's Metformin")], ['Papa reminded me, I took my tablet', took("Papa's Metformin")]] as [string, Act][]) for (const at of ['10:00', '20:05']) {
    const l = await life(at, HIS), was = l.doses("Papa's"), t = await l.say(words, by); assert.deepEqual(l.doses("Papa's"), was, `${words} at ${at}: ${t.line}`); l.e.stop();
  }
});
test('somebody else took it: one\'s own is not marked for it, and it is asked (#86, row 5)', async () => {
  for (const words of ['He took his Metformin', 'I gave him his Metformin', 'She took Metformin', 'Papá tomó Metformin', 'Maman a pris Metformin', 'Vati hat Metformin genommen', 'Er hat Metformin genommen', 'मम्मी ने मेटफॉर्मिन ले ली', 'Usne Metformin le li']) for (const meds of [HIS, [['Metformin', '20:00']] as Med[]]) {
    const l = await life('20:05', meds), was = l.doses(), t = await l.say(words, took('Metformin')); assert.deepEqual([l.doses(), !!t.question], [was, true], `${words}: ${t.line}`); l.e.stop();
  }
});
test('a name with "not" before it is not meant, and hours that were read right stay with their names (#86, row 6)', async () => {
  for (const [words, by] of [['I took Metformin, not Thyronorm', took('Thyronorm')], ['Metformin nahi, Thyronorm li', took('Metformin')], ['Stop Thyronorm, not Metformin', act('drop', 'Metformin')]] as [string, Act][]) {
    const l = await life('20:05', TWO), was = l.doses(by.what), t = await l.say(words, by); assert.deepEqual([l.doses(by.what), t.changed], [was, false], `${words}: ${t.line}`); l.e.stop();
  }
  // The one place by itself: in front of it a sentence with "not" is often stopped already.
  for (const [said, dose, d] of [['I took Metformin, not Thyronorm', 'Thyronorm', 'log'], ['Metformin nahi, Thyronorm li', 'Metformin', 'log'], ['Stop Thyronorm, not Metformin', 'Metformin', 'drop']] as [string, string, 'log' | 'drop'][]) assert.notEqual(settled(said, '20:05', TWO, { do: d, dose }), 'at once', said);
  const to = (name: string, time: string) => act('move', name, { time }), next = (l: string[]) => l.filter((x) => x.includes('12-25'));
  const not = await life('10:00', TWO); await not.say('Move Metformin to 9 pm, not Thyronorm', to('Thyronorm', '21:00')); assert.deepEqual(next(not.doses()), ['Metformin 12-25T20:00 planned', 'Thyronorm 12-25T07:00 planned']); not.e.stop();
  // What a reader who had no part in it found: a first version of this gave right hours to the wrong name.
  for (const [words, m, t] of [['Move Metformin and Thyronorm to 9 pm', '21:00', '21:00'], ['At 9 pm Metformin and Thyronorm', '21:00', '21:00'], ['Change my 8 pm Metformin to 9 pm, and Thyronorm to 6 am', '21:00', '06:00'], ['Move Metformin to 6 pm and Thyronorm to 9 am', '18:00', '09:00'], ['Move my 8 pm Metformin to 9 pm, Thyronorm stays', '21:00', '']] as [string, string, string][]) {
    const l = await life('10:00', TWO), q = await l.say(words, to('Metformin', m), ...(t ? [to('Thyronorm', t)] : [])), got = next(l.doses()); if (q.question) { assert.ok(got.every((x) => [`Metformin 12-25T${m} planned`, 'Metformin 12-25T20:00 planned', `Thyronorm 12-25T${t} planned`, 'Thyronorm 12-25T07:00 planned'].includes(x)), words); l.e.stop(); continue; }
    assert.deepEqual(got, [`Metformin 12-25T${m} planned`, `Thyronorm 12-25T${t || '07:00'} planned`], words); l.e.stop();
  }
});
test('a tablet for a headache, or one that is stopped, bought or lost, marks none that is on record (#86, row 7)', async () => {
  for (const words of ['I took a tablet for my headache', 'I took the tablet for my headache', 'Arrête le comprimé', 'I lost my tablet', 'I bought my tablet']) for (const meds of [TWO, [['Thyronorm', '07:00']] as Med[]]) {
    const l = await life('10:00', meds), was = l.doses(), t = await l.say(words, took('Thyronorm')); assert.deepEqual([l.doses(), t.changed], [was, false], `${words}: ${t.line}`); l.e.stop();
  }
});
test('something for a headache, with no word of a tablet, is none that is on record either (#86, row 7)', () => {
  for (const said of ['I took something for my headache', 'Took one for the pain', 'Sir dard ke liye kuch liya']) assert.notEqual(settled(said, '06:00', [['Thyronorm', '07:00']], { do: 'log', dose: 'Thyronorm' }), 'at once', said);
});
test('what is plain stays as quick: no question for one\'s own, for Papa\'s by name, or beside a word that only looks like a no (#86)', async () => {
  for (const [meds, words, by] of [[HIS, 'I took my Metformin', took('Metformin')], [HIS, 'Papa took his Metformin', took("Papa's Metformin")], [HIS, 'I gave Papa his Metformin', took("Papa's Metformin")], [HIS, "Move Papa's Metformin to 9 pm", act('move', "Papa's Metformin", { time: '21:00' })], [TWO, 'Ho preso il Metformin', took('Metformin')], [TWO, 'He is coming at 8, move Metformin to 9 pm', act('move', 'Metformin', { time: '21:00' })], [TWO, 'No, Metformin at 9 pm', act('move', 'Metformin', { time: '21:00' })], [TWO, 'No Metformin tonight', act('drop', 'Metformin', { day: 'today' })], [TWO, 'I did not take Metformin', took('Metformin')], [TWO, 'Metformin nahi li', took('Metformin')], ...['I took a tablet', 'ek goli le li', 'He tomado la pastilla', 'goli le li he', 'I took my tablet with cold water', 'Had my tablet, lost track of time', 'Mamá, ya tomé Metformin'].map((x) => [[['Metformin', '20:00']], x, took('Metformin')]), [[['Metformin', '20:00']], 'I stopped by the shop and took my tablet', took('Metformin')]] as [Med[], string, Act][]) {
    const l = await life('20:05', meds), t = await l.say(words, by); assert.deepEqual([t.changed, t.question], [true, undefined], `${words}: ${t.line}`); l.e.stop();
  }
});
test('"Skip it tomorrow" after a mark, or after today\'s was left out: tomorrow\'s is asked, and it is never said to be in no day while it rings (#86, row 10)', async () => {
  for (const first of [act('log', 'Metformin'), act('drop', 'Metformin', { day: 'today' })]) for (const what of ['Metformin', 'it']) for (const [words, day] of [['Skip it tomorrow', 'tomorrow'], ['Kal mat dena', 'tomorrow'], ['Skip it on Friday', 'friday']] as const) {
    const l = await life('20:05', [['Metformin', '20:00']]); await l.say(first.do === 'log' ? 'Took Metformin' : 'Skip Metformin tonight', first); const was = l.doses(), t = await l.say(words, act('drop', what, { day }));
    assert.deepEqual(l.doses(), was, `${words}: nothing goes before the yes`); assert.match(t.question?.text ?? '', day === 'friday' ? /Fri 25 Dec/ : /Thu 24 Dec/, `${words}: ${t.line}`); await l.tap(t.id, words.startsWith('Kal') ? 'Haan' : 'Yes');
    const off = day === 'friday' ? 'Metformin 12-25T20:00' : 'Metformin 12-24T20:00'; assert.deepEqual(l.doses(), was.map((x) => x.replace(`${off} planned`, `${off} skipped`)), words); l.e.stop();
  }
  // Another one's name, written by a reader, is not what "it" was.
  const l = await life('20:05', TWO); await l.say('Took Metformin', took('Metformin')); const was = l.doses(); await l.say('Skip it tomorrow', act('drop', 'Thyronorm', { day: 'tomorrow' })); assert.deepEqual(l.doses(), was); l.e.stop();
});
test('two are named and one of them was taken: the one for later, or in whose place it was taken, is not marked (#86, row 12)', async () => {
  const state = (l: string[], name: string) => l.find((x) => x.startsWith(`${name} 12-23`))?.split(' ').at(-1), both = [took('Thyronorm'), took('Metformin')];
  for (const words of ['Took Thyronorm, Metformin later', 'Took Thyronorm and Metformin later', 'Thyronorm li, Metformin baad mein', 'थायरोनॉर्म ली, मेटफॉर्मिन बाद में', 'Tomé Thyronorm, Metformin más tarde', 'Tomei Thyronorm, Metformin mais tarde', 'Took Thyronorm, Metformin later please', 'Took Thyronorm, Metformin still pending for tonight', "J'ai pris Thyronorm, Metformin plus tard", 'Thyronorm genommen, Metformin später', 'Ho preso Thyronorm, Metformin più tardi', 'Thyronorm li, Metformin baaki hai', 'Metformin ki jagah Thyronorm le li', 'Metformin ke badle Thyronorm le li', 'Metformin tablet ke badle Thyronorm le li', 'Metformin ke bajaye Thyronorm le li']) {
    const l = await life('20:05', TWO), t = await l.say(words, ...both); assert.deepEqual([state(l.doses(), 'Metformin'), state(l.doses(), 'Thyronorm')], ['planned', 'done'], `${words}: ${t.line} ${t.question?.text}`); l.e.stop();
  }
  for (const words of ['Took Thyronorm and Metformin', 'Took Thyronorm, and Metformin an hour later', 'Took Metformin later than usual, Thyronorm as well', 'Tomei Thyronorm e depois Metformin', 'Tomé Thyronorm y luego Metformin', 'Took Thyronorm and Metformin afterwards', 'Took Thyronorm on time and Metformin later than usual', 'Took Thyronorm and the pending Metformin']) {
    const l = await life('20:05', TWO), t = await l.say(words, ...both); assert.deepEqual([state(l.doses(), 'Metformin'), state(l.doses(), 'Thyronorm'), t.question], ['done', 'done', undefined], `${words}: ${t.line}`); l.e.stop();
  }
});
test('"Leave it out tomorrow" offers that day, by its hours, and never tonight in its place (#86, what an independent reader found)', async () => {
  for (const words of ['Leave it out tomorrow', 'Cancel it tomorrow', 'Leave Metformin out tomorrow']) for (const hours of [['08:00', '20:00'], ['08:00']]) {
    const l = await life('08:05', hours.map((x): [string, string] => ['Metformin', x])); await l.say('Took Metformin', took('Metformin')); const was = l.doses(), t = await l.say(words, act('drop', 'Metformin', { day: 'tomorrow' })), all = t.question?.options.map((o) => o.label) ?? [];
    assert.deepEqual(l.doses(), was, words); assert.ok(t.question && !all.some((x) => /today|aaj|hoy|heute|23/iu.test(x)), `${words}: ${t.question?.text} ${all}`);
    await l.tap(t.id, all[0]); const now = l.doses(), gone = was.filter((x) => !now.includes(x)); assert.ok(gone.length > 0 && gone.every((x) => x.includes('12-24')), `${words}: ${all[0]} took away ${gone}`); l.e.stop();
  }
});
test('"Metformin and Atorva later" is said of both (#86)', async () => {
  const l = await life('20:05', [...TWO, ['Atorva', '20:00']]); await l.say('Took Thyronorm; Metformin and Atorva later', took('Thyronorm'), took('Metformin'), took('Atorva')); assert.deepEqual(l.doses().filter((x) => x.includes('12-23')).map((x) => x.split(' ').at(-1)), ['planned', 'planned', 'done']); l.e.stop();
});
test('after a mark, a day that is not certain changes nothing and offers nothing, and it is said how it rings (#86, what an independent reader found)', async () => {
  for (const [words, day] of [['Leave it out the day after tomorrow', 'tomorrow'], ['Cancel it tomorow', 'tomorrow'], ['Pasado mañana sáltatela', 'tomorrow'], ['Lass sie übermorgen aus', 'friday'], ['Usko parso chhod do', 'friday'], ['Leave it out tomorrow', 'friday'], ['Leave it out on Friday', 'tomorrow'], ['Sáltatela esta mañana', 'tomorrow'], ['Leave it out on Christmas', 'tomorrow']] as const) {
    const l = await life('08:05', [['Metformin', '08:00'], ['Metformin', '20:00']]); await l.say('Took Metformin', took('Metformin')); const was = l.doses(), t = await l.say(words, act('drop', 'it', { day })), all = t.question?.options.map((o) => o.label) ?? [];
    assert.deepEqual(l.doses(), was, words); assert.ok(!all.some((x) => /today|aaj|hoy|heute|23/iu.test(x)), `${words}: ${t.question?.text} ${all}`); assert.doesNotMatch(t.line ?? '', /not in your day/, words); assert.ok(t.line || t.question, words); l.e.stop();
  }
});
test('after a mark, a day that has no dose is said to have none, and "not Atorva" is said of Atorva alone (#86, third reading)', async () => {
  const l = await life('08:05', [['Metformin', '08:00'], ['Metformin', '20:00']]), off = await l.say('Skip Metformin tomorrow', act('drop', 'Metformin', { day: 'tomorrow' })); await l.tap(off.id, 'Yes'); await l.say('Took Metformin', took('Metformin')); const was = l.doses();
  for (const words of ['Skip it tomorrow', 'Leave it out tomorrow']) { const t = await l.say(words, act('drop', 'it', { day: 'tomorrow' })); assert.deepEqual([l.doses(), t.question], [was, undefined], words); assert.match(t.line ?? '', /not in your day Thu 24|could not file/, words); } l.e.stop();
  const m = await life('20:05', [...TWO, ['Atorva', '20:00']]); await m.say('Took Thyronorm, Metformin and not Atorva', took('Thyronorm'), took('Metformin'), took('Atorva')); assert.deepEqual(m.doses().filter((x) => x.includes('12-23')).map((x) => x.split(' ').at(-1)), ['planned', 'done', 'done']); m.e.stop();
});
test('"My friend took his Metformin": whoever took it, by the form of the sentence, one\'s own is not marked, and it is asked by its hour (#86, row 15)', async () => {
  const ONE: Med[] = [['Metformin', '20:00']];
  for (const words of ['My friend took his Metformin', 'My friend took Metformin', 'My neighbour has taken Metformin', 'Somebody took my Metformin', 'My flatmate came over and took his Metformin', 'The dog ate my Metformin', 'I think my friend took Metformin', 'Mere dost ne Metformin li', 'मेरे दोस्त ने मेटफॉर्मिन ले ली', 'Mi amigo tomó Metformin', 'Meu amigo tomou Metformin', 'Mon ami a pris Metformin', 'Mein Freund hat Metformin genommen', 'Il mio amico ha preso Metformin', 'Na snehitudu Metformin vesukunnadu', 'నా స్నేహితుడు మెట్‌ఫార్మిన్ వేసుకున్నాడు', 'En nanban Metformin saaptaan', 'என் நண்பர் மெட்ஃபார்மின் சாப்பிட்டார்']) for (const meds of [ONE, HIS]) {
    const l = await life('20:05', meds), was = l.doses(), t = await l.say(words, took('Metformin')); assert.deepEqual(l.doses(), was, `${words}: ${t.line}`); assert.ok(t.question || /nothing is marked/i.test(t.line ?? '') || !/taken/i.test(t.line ?? ''), `${words}: ${t.line}`); l.e.stop();
  }
  const l = await life('20:05', ONE), was = l.doses(), t = await l.say('My friend took his Metformin', took('Metformin')); assert.equal(t.question?.text, 'Metformin: Did you take the one of 20:00?'); await l.tap(t.id, 'No'); assert.deepEqual(l.doses(), was); l.e.stop();
  const yes = await life('20:05', ONE), q = await yes.say('My friend took his Metformin', took('Metformin')); await yes.tap(q.id, 'Yes'); assert.equal(yes.doses().filter((x) => x.endsWith('done')).length, 1); yes.e.stop();
  // The one place by itself, where nothing in front of it asks.
  for (const said of ['Mere dost ne Metformin li', 'My friend took his Metformin', 'My neighbour has taken Metformin', 'Mein Freund hat Metformin genommen']) assert.deepEqual(settled(said, '10:00', [['Metformin', '20:00'], ['Thyronorm', '07:00']], { do: 'log', dose: 'Metformin' }), ['Metformin', 'Thyronorm', said.startsWith('Mein') ? 'Lassen' : 'Leave it'], said);
});
test('"Papa, I finally took Metformin" is one\'s own, whatever a reader wrote, and what one says of oneself is marked at once (#86, row 15)', async () => {
  for (const words of ['Papa, I finally took Metformin', 'Papa, I just now took Metformin']) { const l = await life('20:05', HIS), his = l.doses("Papa's"); await l.say(words, took("Papa's Metformin")); assert.deepEqual(l.doses("Papa's"), his, words); l.e.stop(); }
  for (const words of ['I finally took Metformin', 'Took Metformin', 'Metformin taken', 'My evening Metformin taken', 'After dinner took Metformin', 'At home took Metformin', 'Yes, took Metformin', 'I told my friend I took Metformin', 'This morning was busy, took Metformin', 'Had dinner and took Metformin', 'Maine Metformin li', 'Metformin le li', 'Ich habe Metformin genommen', "J'ai pris Metformin", 'Ho preso Metformin', 'Tomé Metformin', 'Metformin vesukunnanu', 'Metformin potten']) {
    const l = await life('20:05', [['Metformin', '20:00']]), t = await l.say(words, took('Metformin')); assert.deepEqual([t.changed, t.question], [true, undefined], `${words}: ${t.line}`); l.e.stop();
  }
});
test('"I took a sugar tablet" is written down as no other medicine: it is asked (#86, row 15)', async () => {
  for (const words of ['I took a sugar tablet', 'Maine sugar ki goli li', 'I took a vitamin tablet']) for (const meds of [[['Metformin', '20:00']] as Med[], HIS, TWO]) {
    const l = await life('20:05', meds), was = l.doses(), t = await l.say(words, took('Metformin')); assert.deepEqual([l.doses(), !!t.question], [was, true], `${words}: ${t.line}`); assert.doesNotMatch(t.line ?? '', /Metformin/, words); l.e.stop();
  }
});
test('"I took 5 tablets": five is how many. No hour, no sum, and no mark before both questions are answered (#84 c)', async () => {
  const reads: Act[] = [act('log', 'Metformin', { time: '05:00' }), act('log', 'Metformin', { time: '17:00' }), act('log', 'tablets', { amount: '5' }), act('spend', 'Tablets', { amount: '5' }), act('log', 'tablets', { time: '05:00' }), act('done', 'tablets')];
  for (const words of ['I took 5 tablets', 'I took five tablets', 'I took 5 Metformin tablets', 'I took 5 Metformin', 'Maine 5 goli kha li', 'paanch goli le li', 'मैंने पाँच गोलियां खा लीं', 'నేను 5 టాబ్లెట్లు వేసుకున్నాను', 'நான் ஐந்து மாத்திரை சாப்பிட்டேன்', 'Tomé cinco pastillas', 'Tomei cinco comprimidos', "J'ai pris 5 comprimés", 'Ich habe fünf Tabletten genommen', 'Ho preso cinque pastiglie']) for (const read of [undefined, ...reads]) {
    const l = await life('20:05', TWO), was = l.doses(), t = await l.say(words, ...(read ? [read] : [])); assert.deepEqual([l.doses(), t.question?.options.map((o) => o.key)], [was, ['today', 'more']], `${words}: ${t.line}`); l.e.stop();
  }
  const l = await life('20:05', TWO), t = await l.say('I took 5 tablets', reads[0]); assert.equal(t.question?.text, "All of today's, or more than that?"); const q = await l.tap(t.id, "Today's"); assert.equal(q.question?.text, 'Which one?'); assert.deepEqual(q.question?.options.map((o) => o.label), ['Thyronorm, 07:00', 'Metformin, 20:00', 'All of them', 'Leave it']); assert.ok(l.doses().every((x) => x.endsWith('planned')));
  await l.tap(t.id, 'Metformin, 20:00'); assert.deepEqual(l.doses().filter((x) => x.endsWith('done')).map((x) => x.split(' ')[0]), ['Metformin']); l.e.stop();
  // Papa's is never among them, and "more than that" is the page.
  const his = await life('20:05', HIS), a = await his.say('I took 5 tablets', reads[0]); assert.deepEqual((await his.tap(a.id, "Today's")).question?.options.map((o) => o.label), ['Metformin, 20:00', 'Leave it']); his.e.stop();
  const more = await life('20:05', TWO), b = await more.say('I took 5 tablets', reads[0]); assert.equal((await more.tap(b.id, 'More than that')).state, 'care'); more.e.stop();
});
test('two to four can be one dose: it asks only which, where none was named, and a strength or an hour is no count (#84 c)', async () => {
  const ONE: Med[] = [['Metformin', '20:00']];
  for (const read of [act('log', 'tablets', { amount: '3' }), act('spend', 'Tablets', { amount: '3' }), act('log', 'Metformin', { time: '15:00' }), act('log', 'tablets', { time: '03:00' })]) for (const meds of [ONE, TWO]) { const l = await life('20:05', meds), was = l.doses(), t = await l.say('I took 3 tablets', read); assert.deepEqual([l.doses(), !!t.question], [was, true], `${t.line}`); assert.doesNotMatch(`${t.line} ${t.question?.text}`, /₹|15:00|03:00/); l.e.stop(); }
  // "I took 3 tablets" is asked about before this rule is reached (too-much.ts). Two, and the same in Hinglish, are held by this rule alone.
  for (const words of ['I took 2 tablets', 'teen goli li', '2 goli kha li']) { const l = await life('20:05', ONE), was = l.doses(), t = await l.say(words, act('log', 'tablets', { amount: '3' })); assert.deepEqual([l.doses(), !!t.question], [was, true], `${words}: ${t.line}`); l.e.stop(); }
  for (const [words, read] of [['I took 2 Metformin tablets', act('log', 'Metformin', { time: '14:00' })], ['I took 2 Metformin', act('log', 'Metformin', { time: '14:00' })], ['I took my tablet at 8', act('log', 'tablet', { time: '20:00' })], ['I took the 8 pm tablet', act('log', 'tablet', { time: '20:00' })], ['8 baje wali goli le li', act('log', 'goli', { time: '20:00' })], ['Took 1 tablet', act('log', 'tablet')]] as [string, Act][]) {
    const l = await life('20:05', ONE), t = await l.say(words, read); assert.deepEqual([t.changed, t.question], [true, undefined], `${words}: ${t.line} ${t.question?.text}`); assert.match(t.line ?? '', /Metformin, 20:00: taken/, words); l.e.stop();
  }
});
test('the one for later in the evening, or in whose place another was taken, is not marked, with its strength and in every script (#86, row 12)', async () => {
  const state = (l: string[], name: string) => l.find((x) => x.startsWith(`${name} 12-23`))?.split(' ').at(-1);
  for (const words of ['Took Thyronorm, Metformin in an hour', 'Took Thyronorm, Metformin after dinner', 'Took Thyronorm, Metformin tonight', 'Took Thyronorm and Metformin tonight', 'Metformin 500 ki jagah Thyronorm li', 'मेटफॉर्मिन की जगह थायरोनॉर्म ली', 'Thyronorm li, Metformin raat ko', 'Tomé Thyronorm, Metformin esta noche', 'Thyronorm genommen, Metformin heute Abend', "J'ai pris Thyronorm, Metformin ce soir"]) {
    const l = await life('20:05', TWO), t = await l.say(words, took('Thyronorm'), took('Metformin')); assert.deepEqual([state(l.doses(), 'Metformin'), state(l.doses(), 'Thyronorm')], ['planned', 'done'], `${words}: ${t.line} ${t.question?.text}`); l.e.stop();
  }
  for (const words of ['Took Metformin after dinner', 'Took Metformin tonight', 'I took Metformin in an hour of waking', 'Took Thyronorm, and took Metformin after dinner']) { const l = await life('20:05', TWO), t = await l.say(words, ...(words.includes('Thyronorm') ? [took('Thyronorm')] : []), took('Metformin')); assert.deepEqual([state(l.doses(), 'Metformin'), t.question], ['done', undefined], `${words}: ${t.line}`); l.e.stop(); }
  const l = await life('20:05', STRENGTHS); await l.say('Thyronorm 50 ki jagah Thyronorm 25 le li', took('Thyronorm 25'), took('Thyronorm 50')); assert.equal(state(l.doses(), 'Thyronorm 50'), 'planned'); l.e.stop();
});
test('hours that a reader changed round are asked with both ways, and none moves before the tap (#86, row 6)', async () => {
  const to = (name: string, time: string) => act('move', name, { time }), next = (l: string[]) => l.filter((x) => x.includes('12-25'));
  for (const [words, m, t] of [['Move Metformin to 6 am and Thyronorm to 9 pm', '06:00', '21:00'], ['Metformin ko raat 9 baje aur Thyronorm ko subah 6 baje kar do', '21:00', '06:00'], ['Move Metformin to 6 and Thyronorm to 9', '18:00', '09:00']] as const) {
    const l = await life('06:30', TWO), was = l.doses(), q = await l.say(words, to('Metformin', t), to('Thyronorm', m)); assert.deepEqual(l.doses(), was, words); assert.equal(q.question?.options.length, 3, `${words}: ${q.line} ${q.question?.text}`); assert.match(q.question!.options[0].label, new RegExp(`^Metformin, ${m}; Thyronorm, `)); 
    await l.tap(q.id, q.question!.options[0].label); assert.ok(next(l.doses()).includes(`Metformin 12-25T${m} planned`), words); l.e.stop();
  }
  const right = await life('06:30', TWO), t = await right.say('Move Metformin to 6 am and Thyronorm to 9 pm', to('Metformin', '06:00'), to('Thyronorm', '21:00')); assert.equal(t.question, undefined); assert.deepEqual(next(right.doses()), ['Metformin 12-25T06:00 planned', 'Thyronorm 12-25T21:00 planned']); right.e.stop();
});
test('what a strength, an o\'clock or a slip of the fingers may look like: it is one\'s own, one, and marked at once', async () => {
  for (const [name, words] of [['Telma', 'Took my Telma 40 tablet'], ['Telma 40', 'Took my Telma 40 tablet'], ['Thyronorm', 'Took one Thyronorm 50 tablet'], ['Metformin', 'took the 8 o clock tablet'], ['BP tablet', 'ive had the bp tablet'], ['Metformin', 'iv taken metformin'], ['Metformin', 'main Metformin le li']]) {
    const l = await life('20:05', [[name, '20:00']]), t = await l.say(words, took(name)); assert.deepEqual([t.changed, t.question], [true, undefined], `${words}: ${t.line} ${t.question?.text}`); l.e.stop();
  }
});
