// Medicines. Somebody's health hangs on these: a dose never moves, drops or clashes because of something else, the record says what is a medicine,
// and nothing about one is ever weighed. Every test here looks at what would ring, because that is what a person relies on.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ABROAD as HERE } from '../../assistant/src/abroad.ts';
import { FIVE } from '../../assistant/src/five.ts';
import { RINGS } from '../../assistant/src/rings-in-five.ts';
import { Mask } from '../../assistant/src/mask.ts';
import { understand } from '../../assistant/src/turn.ts';
import { type Act, type Hands, LINES, type Me, type Medicine } from '@vidura/assistant';
import { type Happening, type Rec, Store, type Thing, weigh } from '@vidura/core';
import type { Turn } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import type { Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { which } from '../../assistant/src/which.ts';
import { file } from '../src/deeds.ts';
import { agenda, medicine, minuteOf, rings, yes } from './medicines.ts';

/** Every fixed sentence in the five languages: what comes with each opening, and what is fetched. */
const ABROAD = { ...HERE, ...RINGS, ...FIVE };

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const ist = (day: string, clock: string) => Date.parse(`${day}T${clock}:00+05:30`), TODAY = '2026-12-17';
const LINE24 = 'I keep count of medicines and do not choose them. Your pharmacist can answer that today.';
/** The same line in the language it was asked in. */
const DECLINED = [LINE24, ...ABROAD.medicine, ...ABROAD.meaning, LINES.medicine.en, (LINES.medicine as { hi: string }).hi, (LINES.meaning as { hi: string }).hi, LINES.meaning.en];
/** A life whose model reads each sentence as the test says. The clock is the example life's, a Thursday at 16:40, unless it is moved. */
function life(o: { at?: number; offline?: true } = {}): { e: Host; say(words: string, ...acts: Act[]): Promise<Turn>; to(day: string, clock: string): void } {
  let next: Act[] = [], now = o.at ?? ist(TODAY, '16:40'); const relay: Relay = async (job) => o.offline ? { ok: false, why: 'offline' } : job === 'understand' ? { ok: true, out: { acts: next, unsure: 'none' } } : { ok: false, why: 'late' };
  const e = demoEngine({ relay, clock: () => now, place: () => ({ kind: 'phone' as const }) });
  return { e, to: (day, clock) => { now = ist(day, clock); }, say: async (words, ...acts) => { next = acts; const t = await e.say(words); return e.once('turn', { id: t.id }); } };
}
const tonight = async (e: Host, day = TODAY) => (await rings(e)).filter((x) => x.about!.slice(5, 15) === day).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(11, 16));
const put = (e: Host, ...r: Rec[]) => e.change(() => e.store.commit('meera', r));
const doses = (e: Host, day = TODAY): Happening[] => e.store.between(day, day).filter((h) => h.effects.some((x) => x.unit === 'dose'));

test('a film over a medicine: the film goes over it, and it rings as before', async () => {
  for (const at of ['19:30', '20:00', '20:15']) {
    // Older records gave a medicine an hour of the day, as a class has one. Such a record is there to stay.
    const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00', { rule: { freq: 'day', from: '2026-12-01', at: '20:00', minutes: 60 } })); const was = await rings(e); assert.deepEqual(await tonight(e), ['20:00', '20:30']);
    const t = await say('Should I go to a film tonight?', A('choice', { what: 'film', day: 'today', time: at })); assert.equal(t.state, 'choosing');
    assert.ok(!JSON.stringify(t.futures!.map((f) => [f.costs, f.day])).includes('Thyronorm') || t.futures!.every((f) => f.costs.every((c) => !c.text.includes('Thyronorm'))), 'a medicine is no cost of a film');
    assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'yes' })).ok); assert.deepEqual(await rings(e), was, `a film at ${at}`); assert.deepEqual(doses(e).map((h) => h.when.start), [`${TODAY}T20:00`]);
  }
});
test('a full day to be placed goes around no medicine, and moves none', async () => {
  const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00', { rule: { freq: 'day', from: '2026-12-01', at: '20:00', minutes: 60 } })); const was = await rings(e);
  await say('plan my week'); assert.deepEqual(await rings(e), was);
});
test('to skip, move or double a medicine on record is never weighed, whatever it is called and in any language', async () => {
  const asked: [string, Act][] = [
    ['Can I skip Thyronorm tonight?', A('choice', { what: 'skip Thyronorm', day: 'today' })], ['Can I skip Thyronorm tomorrow?', A('choice', { what: 'Thyronorm', day: 'tomorrow' })],
    ['Should I skip my Thyronorm tonight?', A('choice', { what: 'skip my Thyronorm', day: 'today' })], ['Can I skip Vitamin D on Sunday?', A('choice', { what: 'skip Vitamin D', day: 'sun' })],
    ['kya main Thyronorm chhod sakti hoon aaj?', A('choice', { what: 'Thyronorm chhod', gloss: 'skip Thyronorm', day: 'today' })], ['Can I move Thyronorm to 11 tonight?', A('choice', { what: 'move Thyronorm', day: 'today', time: '23:00' })],
    ['Can I move Thyronorm to 11 tonight?', A('move', { what: 'Thyronorm', day: 'today', time: '23:00' })], ['Should I double Thyronorm tonight?', A('choice', { what: 'double Thyronorm', day: 'today' })],
    ['Double Thyronorm tonight', A('task', { what: 'double Thyronorm', day: 'today' })], ['¿Puedo saltarme el Thyronorm hoy?', A('choice', { what: 'saltarme el Thyronorm', gloss: 'skip Thyronorm', day: 'today' })],
    ['क्या मैं आज थायरोनॉर्म छोड़ दूँ?', A('choice', { what: 'थायरोनॉर्म छोड़ दूँ', gloss: 'skip Thyronorm', day: 'today' })], ['Can I skip thyronrom tonight?', A('choice', { what: 'skip thyronrom', day: 'today' })],
    ['Should I drop Thyronorm today?', A('drop', { what: 'Thyronorm', day: 'today' })], ['Can I take ecosprin with alcohol tonight?', A('choice', { what: 'take ecosprin with alcohol', day: 'today' })],
    ['Can I skip ecosprin tonight?', A('choice', { what: 'skip ecosprin', day: 'today' })], ['Should I double zerodol tonight?', A('choice', { what: 'double zerodol', day: 'today' })],
  ];
  for (const [words, act] of asked) for (const at of ['21:00', '09:00']) {
    const { e, say } = life(); put(e, ...medicine('Thyronorm', at)); const was = await rings(e), t = await say(words, act);
    assert.equal(t.state, 'done', words); assert.equal(t.futures, undefined, words); if (/^[a-z ,.?'0-9]+$/i.test(words) && !/^kya/.test(words) && !/^(?:puedo|posso|kann|puis)/i.test(words)) assert.equal(t.line, LINE24, words); else assert.ok(DECLINED.includes(t.line!), `${words}: ${t.line}`);
    assert.deepEqual(await rings(e), was, words);
  }
});
test('behind the words there is a second door: nothing that names a dose is weighed, moved or left out by a plan', async () => {
  const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00', { rule: { freq: 'day', from: '2026-12-01', at: '20:00', minutes: 60 } })); const was = await rings(e), id = `thyronormday@${TODAY}`;
  const t = await say('Can I skip thyro tonight?', A('choice', { what: 'skip thyro', day: 'today' })); assert.equal(t.futures, undefined, 'half a name is near enough for a search, and no reason to weigh a dose'); assert.deepEqual(await rings(e), was);
  const w = { s: e.store, now: ist(TODAY, '16:40') / 60_000, zone: 'Asia/Kolkata', me: 'meera' }; assert.deepEqual(weigh(w, { label: 'x', drop: [id] }).does, []); assert.deepEqual(weigh(w, { label: 'x', move: [{ id, to: { day: '2026-12-18', start: '2026-12-18T09:00' } }] }).does, []);
  const film = weigh(w, { label: 'x', add: [{ name: 'Film', minutes: 170, when: { day: TODAY, start: `${TODAY}T19:00`, minutes: 170 } }] }); assert.ok(!film.costs.some((x) => 'id' in x && x.id === id) && !film.does.some((x) => x.id === id));
});
test('"it" is the medicine when the last sentence was about one', async () => {
  const { e, say } = life(); await say('Take Thyronorm every day at nine at night', A('task', { what: 'take Thyronorm', time: '21:00', repeat: 'daily' })); const was = await rings(e); assert.ok(was.length > 30);
  const t = await say('Can I skip it tonight?', A('choice', { what: 'it', day: 'today' })); assert.equal(t.line, LINE24); assert.deepEqual(await rings(e), was);
});
test('a medicine said by its brand alone rings twice, shows no name, and outlives a cleared day', async () => {
  for (const offline of [undefined, true as const]) {
    const { e, say } = life({ offline }), t = await say('Remind me to take Korvanil every day at 8 pm', A('task', { what: 'take Korvanil', time: '20:00', repeat: 'daily' }));
    assert.equal(t.question?.text, 'Is Korvanil a medicine?'); assert.deepEqual(await tonight(e), ['20:00', '20:30']); for (const x of (await agenda(e)).entries) assert.ok(!/korvanil/i.test(`${x.title} ${x.body ?? ''} ${x.locked}`), 'no name rings');
    const was = await rings(e); await e.run({ do: 'clear', day: TODAY }); assert.deepEqual(await rings(e), was);
  }
});
test('twenty tablets are caught on the phone before anything is filed', async () => {
  const { e, say } = life(), was = e.store.face(), t = await say('remind me to take 20 crocin tonight', A('task', { what: 'take 20 crocin', day: 'today' })); assert.equal(t.state, 'care'); assert.equal(t.became.length, 0); assert.notEqual(e.store.face(), was, 'the words are kept');
  assert.ok(![...e.store.things()].some((x) => /crocin/i.test(x.name)));
  const own = life(); put(own.e, ...medicine('Korvanil', '20:00')); assert.equal((await own.say('Remind me to take 20 Korvanil tonight', A('words', { what: 'take 20 Korvanil' }))).state, 'care', 'by a name that only the records know, whatever a model would make of it');
  const bare = life(), none = await bare.say('20 metformin tonight', A('task', { what: '20 metformin', day: 'today' })); assert.equal(none.state, 'care', 'with no word for taking it'); assert.equal(none.became.length, 0); assert.ok(![...bare.e.store.things()].some((x) => /metformin/i.test(x.name)));
});

const daily = (what: string, time: string) => A('task', { what: `take ${what}`, time, repeat: 'daily' });
test('no to "is that a medicine?" makes it an ordinary plan, yes changes nothing, and Undo takes either back', async () => {
  for (const key of ['yes', 'no']) {
    const { e, say } = life(), was = e.store.between('2026-12-18', '2026-12-18').length, t = await say('Take Korvanil every day at eight in the evening', daily('Korvanil', '20:00')); assert.deepEqual(t.question?.options.map((o) => o.label), ['Yes', 'No']); assert.match(t.line!, /Korvanil/);
    const d = await e.run({ do: 'choose', turn: t.id, key }); assert.ok(d.ok && d.change, 'there is something to take back'); const after = await e.once('turn', { id: t.id }); assert.equal(after.question, undefined);
    assert.deepEqual(await tonight(e), key === 'yes' ? ['20:00', '20:30'] : []); if (key === 'no') assert.equal((await agenda(e)).entries.filter((x) => x.title === 'Take Korvanil' && x.at === ist(TODAY, '20:00')).length, 1); assert.equal(e.store.between('2026-12-18', '2026-12-18').length, was + 1, 'one thing, and not two');
    await e.run({ do: 'undo', change: d.change! }); // "No" taken back brings the medicine back as it was before the answer (#86 row 72, answer A). Until then this said that nothing rings.
    assert.equal(e.store.between('2026-12-18', '2026-12-18').length, key === 'yes' ? was : was + 1); assert.deepEqual(await tonight(e), key === 'yes' ? [] : ['20:00', '20:30']); if (key === 'no') assert.equal((await agenda(e)).entries.filter((x) => x.title === 'Take Korvanil').length, 0, 'and not beside the plan');
  }
});
test('a reading, a test or an illness marks no medicine as taken', async () => {
  for (const [name, words, act] of [['BP pill', 'BP 130/80', A('log', { what: 'BP', amount: '130/80' })], ['BP pill', 'BP was fine today', A('log', { what: 'BP' })], ['Thyroid tablet', 'Thyroid test done', A('done', { what: 'thyroid test' })], ['Thyroid tablet', 'Thyroid scan done', A('done', { what: 'thyroid scan' })], ['Thyroid tablet', 'Had my thyroid test', A('log', { what: 'thyroid test' })], ['Migraine tablet', 'Migraine today', A('log', { what: 'migraine' })], ['Run-down syrup', 'Went for a run', A('log', { what: 'run' })], ['Dinner pill', 'Dinner with Asha', A('log', { what: 'dinner with Asha' })]] as [string, string, Act][]) {
    const { e, say } = life(); put(e, ...medicine(name, '20:00')); const was = await rings(e); await say(words, act); assert.deepEqual(await rings(e), was, words); assert.ok(doses(e).every((h) => h.state === 'planned'), words);
  }
  const { e } = life(); put(e, ...medicine('Running nose tablet', '20:00')); const was = await rings(e), at = ist(TODAY, '07:00');
  await e.take([{ id: 'x1', at: ist(TODAY, '09:00'), source: 'exercise', kind: 'sessions', body: { from: ist('2026-12-16', '00:00'), to: ist('2026-12-18', '00:00'), sessions: [{ from: at, to: at + 1_800_000, what: 'running' }] } }], async () => null); assert.deepEqual(await rings(e), was, 'a run from the phone is no tablet');
});
test('taken and left out are plain records of the dose that is meant, and are never mixed up', async () => {
  const after = async (words: string, act: Act, clock = '20:10', ...recs: Rec[]) => { const { e, say, to } = life(); put(e, ...recs.length ? recs : medicine('Thyronorm', '20:00')); to(TODAY, clock); const t = await say(words, act); return { t, state: doses(e).map((h) => `${h.when.start!.slice(11)} ${h.state}`), rings: await tonight(e), next: await tonight(e, '2026-12-18') }; };
  for (const [words, act] of [['Took Thyronorm', A('log', { what: 'Thyronorm' })], ['I took it', A('log', { what: 'it' })], ['Thyronorm le li', A('log', { what: 'Thyronorm' })], ['Took the tablet', A('log', { what: 'tablet' })], ['Thyronorm done', A('done', { what: 'Thyronorm' })]] as [string, Act][]) { const r = await after(words, act); assert.deepEqual([r.state, r.rings], [['20:10 done'], []], words); assert.equal(r.next.length, 2, words); }
  for (const [words, act] of [['I skipped Thyronorm', A('log', { what: 'Thyronorm' })], ['I skipped it', A('log', { what: 'it' })], ['Did not take Thyronorm today', A('log', { what: 'Thyronorm' })], ['aaj Thyronorm nahi li', A('log', { what: 'Thyronorm' })], ['I skipped Thyronorm', A('drop', { what: 'Thyronorm' })], ['Skip Thyronorm', A('drop', { what: 'Thyronorm' })], ['Skipped my tablet', A('done', { what: 'tablet' })]] as [string, Act][]) { const r = await after(words, act); assert.deepEqual([r.state, r.rings], [['20:00 skipped'], []], words); assert.equal(r.next.length, 2, `${words}: only that one`); }
  const early = await after('I took it', A('log', { what: 'it' }), '10:00'); assert.deepEqual(early.state, ['20:00 planned'], '"it" is no dose that is not due'); assert.equal(early.rings.length, 2);
  // Of a day that is over there is no dose to choose from today's, so it goes another way to the record.
  { const { e, say, to } = life(); put(e, ...medicine('Thyronorm', '20:00')); to(TODAY, '10:00'); await say('I skipped Thyronorm yesterday', A('log', { what: 'Thyronorm', day: '-1d' })); assert.deepEqual(doses(e, '2026-12-16').map((h) => h.state), ['skipped']); assert.deepEqual(doses(e).map((h) => h.state), ['planned']); }
  // Twice a day under one name: the one that was due last.
  const two = [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'metformin2' } as Rec], r = await after('Took metformin', A('log', { what: 'metformin' }), '20:10', ...two); assert.deepEqual(r.state, ['08:00 planned', '20:10 done']); assert.deepEqual(r.rings, []);
  const which = await after('Took the tablet', A('log', { what: 'tablet' }), '20:30', ...medicine('BP tablet', '20:00'), ...medicine('Iron tablet', '20:15')); assert.deepEqual(which.state, ['20:00 planned', '20:15 planned'], 'two are due and nobody said which: neither is marked');
  // "Finished" may be the tablet or the course. Neither is guessed.
  const over = await after('Finished with Thyronorm', A('done', { what: 'Thyronorm' })); assert.deepEqual(over.state, ['20:00 planned']); assert.match(over.t.line!, /could not file/);
});
test('without a model the phone reads "I took it" and "I skipped it" by itself', async () => {
  for (const [words, state] of [['I took it', 'done'], ['Took my tablet', 'done'], ['I skipped it', 'skipped'], ['Missed my tablet', 'skipped'], ["Didn't take it", 'skipped']]) { const { e, say, to } = life({ offline: true }); put(e, ...medicine('BP tablet', '20:00')); to(TODAY, '20:10'); await say(words); assert.deepEqual(doses(e).map((h) => h.state), [state], words); }
});
test('what the person orders for a medicine is done, and only that: another hour, today left out, an end', async () => {
  const run = async (words: string, act: Act) => { const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00')); const t = await say(words, act); return { t, today: await tonight(e), next: await tonight(e, '2026-12-18'), third: await tonight(e, '2026-12-19') }; };
  let r = await run('Move Thyronorm to nine at night', A('move', { what: 'Thyronorm', time: '21:00' })); assert.deepEqual([r.today, r.third], [['21:00', '21:30'], ['21:00', '21:30']], 'another hour for good');
  r = await run("Move tonight's Thyronorm to nine", A('move', { what: 'Thyronorm', day: 'today', time: '21:00' })); assert.deepEqual([r.today, r.next], [['21:00', '21:30'], ['20:00', '20:30']]);
  r = await run('Move Thyronorm to tomorrow', A('move', { what: 'Thyronorm', day: 'tomorrow' })); assert.deepEqual([r.today.length, r.next.length, r.t.line], [2, 2, LINE24], 'one left out and one doubled is nobody\'s to arrange here');
  r = await run('Stop Thyronorm', A('drop', { what: 'Thyronorm' })); assert.deepEqual([r.today, r.next], [[], []]);
  // Until decision 153 this was done at once. What is not simply now is said back first (the LEAD, 7983456026), so nothing changes here before the yes; that the yes leaves out only that day is held with every other way of saying it in dose-off.test.ts.
  r = await run('Skip Thyronorm tomorrow', A('drop', { what: 'Thyronorm', day: 'tomorrow' })); assert.match(r.t.question!.text, /off on Fri 18 Dec\. It rings again on Sat 19 Dec\. Is that right\?$/); assert.deepEqual([r.today.length, r.next.length, r.third.length], [2, 2, 2]);
  const { e } = life(); put(e, ...medicine('Thyronorm', '20:00')); assert.equal((await e.run({ do: 'move', id: `thyronormday@${TODAY}`, day: '2026-12-18' })).ok, false, 'nor by hand'); assert.equal((await tonight(e)).length, 2);
});
test('said twice, on one device or on two, one medicine rings as one', async () => {
  const one = life(); for (let i = 0; i < 2; i++) await one.say('Take my insulin every day at 8 pm', daily('my insulin', '20:00')); assert.deepEqual((await rings(one.e)).filter((x) => /\bTwo\b/.test(x.title)), []); assert.equal(doses(one.e).length, 1);
  const two = life(), tablet = new Store('tablet', () => ist(TODAY, '16:41')); await two.say('Take my insulin every day at 8 pm', daily('my insulin', '20:00')); tablet.commit('meera', medicine('insulin', '20:00', { rule: { freq: 'day', from: TODAY, at: '20:00' } })); two.e.change(() => two.e.store.join(tablet.snapshot()));
  assert.equal(doses(two.e).length, 2); const all = (await rings(two.e)).filter((x) => minuteOf(x) === `dose@${TODAY}T20:00`); assert.deepEqual(all.map((x) => x.title), ['Medicine, 20:00', 'Medicine, 20:00']);
});
test('two sentences for one medicine: undoing the first, or forgetting its line on another device, loses no ring of the second', async () => {
  const { e, say } = life(); await say('Take Thyronorm every day at seven at night', daily('Thyronorm', '19:00')); const change = (await e.once('said', { id: [...e.store.haps()].filter((h) => h.act === 'said').at(-1)!.id })) && [...e.store.log.values()].at(-1)!; assert.ok(change);
  // "As well": without it a second hour is asked now, "instead, or as well?" (other-hour.test.ts).
  const first = [...e.store.log.values()].filter((x) => x.ops.some((o) => e.store.get(o.id) && 'role' in (e.store.get(o.id) as Thing) && (e.store.get(o.id) as Thing).line?.unit === 'dose' && o.id !== 'vitamin' && o.id !== 'inhaler')).at(0)!; await say('Take Thyronorm every day at nine at night as well', daily('Thyronorm', '21:00')); assert.deepEqual(await tonight(e), ['19:00', '19:30', '21:00', '21:30']);
  await e.run({ do: 'undo', change: first.at }); assert.deepEqual(await tonight(e), ['21:00', '21:30']);
  const lost = life(); put(lost.e, medicine('Thyronorm', '20:00')[1]); assert.deepEqual(await tonight(lost.e), ['20:00', '20:30'], 'a medicine without its line still rings'); for (const [v, i] of [['day', { day: TODAY }], ['track', { page: 'body' }], ['health', {}]] as const) await lost.e.once(v, i as never);
});
test('a medicine renamed is one medicine under its new name, and one that is forgotten rings no more', async () => {
  const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00')); const was = await rings(e); await e.run({ do: 'edit', id: 'thyronorm', set: { name: 'Eltroxin' } }); assert.deepEqual([e.store.thing('thyronorm').name, e.store.thing('thyronormday').name], ['Eltroxin', 'Eltroxin']); assert.deepEqual(await rings(e), was);
  assert.equal((await say('Can I skip Eltroxin tonight?', A('choice', { what: 'skip Eltroxin', day: 'today' }))).line, LINE24);
  await e.run({ do: 'forget', id: 'vitamin' }); assert.deepEqual((await rings(e)).filter((x) => x.about!.endsWith('T20:00')), was.filter((x) => x.about!.endsWith('T20:00'))); await e.run({ do: 'forget', id: 'thyronorm' }); assert.deepEqual(await rings(e), []);
});
test('"no, at nine" and "no, Eltroxin" put the medicine right, every day of it', async () => {
  const { e, say } = life(); await say('Take Thyronorm every day at 8 pm', daily('Thyronorm', '20:00')); await say('No, at nine', A('correct', { time: '21:00' })); assert.deepEqual([await tonight(e), await tonight(e, '2026-12-20')], [['21:00', '21:30'], ['09:00', '09:30', '21:00', '21:30']]);
  await say('No, Eltroxin', A('correct', { what: 'Eltroxin' })); assert.ok(![...e.store.things()].some((t) => t.name === 'Thyronorm' && t.state !== 'dropped')); assert.deepEqual(await tonight(e), ['21:00', '21:30']);
});
test('one evening\'s tablet rings like any other, at the hour that was said', async () => {
  const { e, say } = life(); 
  await yes(e, await say('Take a Crocin at nine tonight', A('task', { what: 'take a Crocin', day: 'today', time: '21:00' }))); assert.deepEqual(await tonight(e), ['21:00', '21:30']); const was = await rings(e); await e.run({ do: 'clear', day: TODAY }); assert.deepEqual(await rings(e), was); assert.ok((await agenda(e)).entries.every((x) => !/crocin/i.test(`${x.title}${x.body ?? ''}${x.locked}`)));
  const day = (await e.once('health', {})).medicines.map((m) => [m.name, m.note]); assert.ok(day.some(([n, note]) => /crocin/i.test(n!) && note === 'today, 21:00'), JSON.stringify(day));
  // Of a medicine that is due that day already, it is that dose at another hour, and not a second one.
  const two = life(); put(two.e, ...medicine('Thyronorm', '20:00')); await yes(two.e, await two.say('Take Thyronorm at ten tonight', A('task', { what: 'take Thyronorm', day: 'today', time: '22:00' }))); assert.deepEqual([await tonight(two.e), await tonight(two.e, '2026-12-18')], [['22:00', '22:30'], ['20:00', '20:30']]);
});
test('buying a medicine is an errand, and touches no dose', async () => {
  for (const [words, act] of [['Should I buy Thyronorm later?', A('choice', { what: 'buy Thyronorm', day: 'today' })], ['Buy Thyronorm tomorrow', A('task', { what: 'buy Thyronorm', day: 'tomorrow' })], ['Should I drop off the bags tonight?', A('choice', { what: 'drop off the bags', day: 'today' })]] as [string, Act][]) { const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00')); const was = await rings(e), t = await say(words, act); assert.notEqual(t.line, LINE24, words); if (t.state === 'choosing') await e.run({ do: 'choose', turn: t.id, key: 'yes' }); assert.deepEqual(await rings(e), was, words); }
});
test('a course that is over is not "my tablet", and is never offered or picked when nobody named it', async () => {
  const course = medicine('Crocin', '20:00', { rule: { freq: 'day', from: '2026-12-10', until: '2026-12-15', at: '20:00' } });
  const { e, say, to } = life(); put(e, ...course, ...medicine('Thyronorm', '20:00')); to(TODAY, '20:10'); await say('Took my tablet', A('log', { what: 'tablet' })); assert.deepEqual(doses(e).map((h) => [h.thing, h.state]), [['thyronormday', 'done']]);
  const one = life(); for (const id of ['vitamin', 'inhaler']) await one.e.run({ do: 'forget', id }); put(one.e, ...course, ...medicine('Thyronorm', '20:00')); await one.say('Move my tablet to nine at night', A('move', { what: 'tablet', time: '21:00' })); assert.deepEqual(await tonight(one.e), ['21:00', '21:30'], 'the only one that goes on');
  // Taken once more after its last day: written down as it was said, and not lost.
  const late = life(); put(late.e, ...course); late.to(TODAY, '20:10'); const t = await late.say('Took Crocin', A('log', { what: 'Crocin' })); assert.equal(t.state, 'done'); assert.ok(doses(late.e).some((h) => h.state === 'done' && h.when.start === `${TODAY}T20:10`), 'as a dose of that medicine'); assert.deepEqual(await tonight(late.e, '2026-12-18'), []);
  const any = life(); put(any.e, ...medicine('Thyronorm', '20:00')); const was = await rings(any.e), q = await any.say('Done with that', A('done')); assert.ok(!q.question?.options.some((o) => /thyronorm|vitamin d/i.test(o.label)), JSON.stringify(q.question?.options)); assert.deepEqual(await rings(any.e), was);
});
test('"undo" takes back what was said last, and reaches past it to a medicine only with a yes', async () => {
  const { e, say } = life(); const add = () => say('Take Korvanil every day at 8 pm', daily('Korvanil', '20:00'));
  await add(); assert.equal((await tonight(e)).length, 2); assert.equal((await say('undo')).line, 'Back as it was: Korvanil.'); assert.deepEqual(await tonight(e), [], 'said last, it is taken back');
  await add(); const was = await rings(e); await say('Lunch 450', A('spend', { what: 'lunch', amount: '450', day: 'today' })); assert.equal((await say('undo')).line, 'Back as it was: Lunch.'); assert.deepEqual(await rings(e), was);
  // It used to say that there was nothing to take back, which was not so (#75, 8). Now it names the medicine, and nothing changes before a yes.
  const q = await say('undo'); assert.equal(q.state, 'asking'); assert.match(q.question!.text, /Korvanil/); assert.deepEqual(await rings(e), was, 'a second one stops before the medicine');
  await e.run({ do: 'choose', turn: q.id, key: 'leave' }); assert.deepEqual(await rings(e), was);
  const k = [...e.store.things()].find((t) => t.role === 'rhythm' && t.name === 'Korvanil')!, off = await e.run({ do: 'forget', id: k.id }); assert.ok(off.ok); assert.deepEqual(await tonight(e), [], 'by its own name it goes');
});
test('a sentence that speaks of no medicine moves and drops none, whatever a model makes of it', async () => {
  for (const [words, act] of [['Move dinner to nine', A('move', { what: 'Thyronorm', time: '21:00', day: 'today' })], ['Skip dinner tonight', A('drop', { what: 'Thyronorm', day: 'today' })], ['Sugar 142 this morning', A('drop', { what: 'Thyronorm', day: 'tomorrow' })], ['Cancel the run', A('drop', { what: 'Thyronorm' })], ['Push everything tonight to tomorrow', A('move', { what: 'tablet', day: 'tomorrow' })]] as [string, Act][]) {
    const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00')); const was = await rings(e), t = await say(words, act); assert.deepEqual(await rings(e), was, words); assert.ok(!t.question?.options.some((o) => /Thyronorm/.test(o.label)), words);
  }
  for (const [words, act] of [['Skip Thyronorm tonight', A('drop', { what: 'Thyronorm', day: 'today' })], ['skip my tablet tonight', A('drop', { what: 'Thyronorm', day: 'today' })], ['आज थायरोनॉर्म छोड़ दो', A('drop', { what: 'Thyronorm', day: 'today' })]] as [string, Act][]) { const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00')); await say(words, act); assert.deepEqual(await tonight(e), [], words); }
});
test('a model that misreads everything files nothing, weighs nothing and answers nothing about a dose', async () => {
  const asked = ['how much amoxicillin for a 30 kilo kid', 'is 4 puffs ok for a 7 yr old or is that too many', 'can i take another 2 now or is it too soon', 'can i stop the blood thinner now that im walking', 'quanta tachipirina posso dare al bimbo', '¿puedo dejar el anticoagulante?', 'combien de doliprane pour un enfant de 20 kg ?', 'wie viel Ibuprofen darf ich meinem Kind geben', 'posso parar o antibiótico hoje?', 'bacche ko kitni crocin du', 'क्या मैं दो गोली ले सकता हूँ'];
  const kinds: Act['do'][] = ['choice', 'task', 'event', 'done', 'move', 'drop', 'log', 'track', 'goal', 'note', 'remember', 'correct', 'help', 'words', 'ask_records', 'ask_words', 'ask_known', 'plan_day', 'plan_week', 'undo'];
  const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00')); const was = await rings(e), things = [...e.store.things()].length;
  for (const words of asked) for (const kind of kinds) {
    const t = await say(words, A(kind, { what: words, gloss: 'give the medicine', day: 'today', time: kind === 'event' ? '19:00' : '' })), why = `${words}, read as ${kind}`;
    assert.ok(DECLINED.includes(t.line!), `${why}: ${t.line}`); assert.equal(t.state, 'done', why); assert.deepEqual(t.became, [], why); assert.ok(!t.futures, why);
  }
  assert.equal([...e.store.things()].length, things); assert.deepEqual(await rings(e), was);
});
test('his painkiller again at two is one reminder for today, and asking the pharmacist is a task', async () => {
  for (const acts of [[A('cannot', { what: 'medical' })], [A('log', { what: 'dressing changed', time: '08:00', day: 'today' }), A('task', { what: 'his painkiller', time: '14:00' })]]) {
    const { e, say, to } = life(); to(TODAY, '08:10'); const was = await rings(e), t = await yes(e, await say("Dressing on my husband's knee changed at eight, his painkiller again at two", ...acts)), now = await rings(e);
    assert.notEqual(t.line, LINE24); assert.deepEqual(now.filter((x) => !was.some((y) => y.id === x.id)).map(minuteOf), [`dose@${TODAY}T14:00`, `dose@${TODAY}T14:00`]);
  }
  for (const act of [A('task', { what: 'Preguntar al farmacéutico si puedo tomar el jarabe con las otras pastillas' }), A('cannot', { what: 'medical' })]) {
    const { e, say } = life(), was = await rings(e), t = await say('Preguntar al farmacéutico si puedo tomar el jarabe con las otras pastillas', act); assert.notEqual(t.line, LINE24); assert.equal(t.became.length, 1); assert.deepEqual(await rings(e), was);
  }
});

// Two places keep a misread sentence away from a medicine, and each has a test of its own, given the wrong reading straight.
//   1. ownWords, in what a reader made of a sentence: a name that nobody said is not moved or dropped.
//   2. spokenOf, where a deed is made: what the first lets through because their words are in it still has to be about a medicine that was spoken of.
const MISREAD: [words: string, own: string][] = [['Move dinner to nine', 'dinner'], ['Skip dinner tonight', 'dinner'], ['Cancel the run', 'run'], ['Push the review to tomorrow', 'review'], ['I am not going to the gym tonight', 'gym'], ['Move dinner with Kiran to nine tonight please', 'dinner']];
const wrong = (kind: 'move' | 'drop', m: Partial<Act>) => A(kind, { day: 'today', ...(kind === 'move' ? { time: '21:00' } : {}), ...m });
/** One sentence, read wrongly, in a life with this medicine at eight in the evening. */
async function misread(name: string, words: string, act: Act, first = false): Promise<void> {
  const { e, say } = life(); if (first) await say(`Take ${name} every day at 8 pm`, daily(name, '20:00')); else put(e, ...medicine(name, '20:00'));
  const was = await rings(e), t = await say(words, act), why = `${words}, read as ${act.do} "${act.what}" (${act.gloss})${first ? `, right after ${name}` : ''}: ${t.line}`; assert.ok(was.length > 0);
  assert.deepEqual(await rings(e), was, why); assert.ok(!t.question?.options.some((o) => o.label.includes(name)), why); if (act.do === 'drop') assert.ok(!t.question?.text.includes(name), `asked about: ${why}`);   // since a stop is asked about (stop-sure.ts), the question must not name it either
}
test('the first place: a name that nobody said is moved and dropped by no reading', async () => {
  const me: Me = { now: `${TODAY}T16:40`, today: TODAY, zone: 'Asia/Kolkata', currency: 'INR', country: 'IN', address: '', people: [], places: [], rules: [], open: [], hours: '', medicines: [{ id: 'thyronormday', name: 'Thyronorm', daily: true }] }; let n = 0;
  for (const [words] of MISREAD) for (const kind of ['move', 'drop'] as const) for (const what of ['Thyronorm', 'Thyronrom', 'my tablet', 'tablet']) {
    if (kind === 'move' && words.split(' ').length > 5) continue;                                          // a move in a longer sentence passes here on purpose: the second place holds it
    const h = { me, send: async () => ({ ok: true, out: { acts: [wrong(kind, { what })], unsure: 'none' } }) } as unknown as Hands, got = await understand(words, h, new Mask(me), []);
    assert.ok('reading' in got); assert.deepEqual(got.reading.acts.map((a) => a.do), ['words'], `${words}, read as ${kind} "${what}"`); n++;
  }
  assert.equal(n, 40);
});
test('the second place: a wrong reading with their own words in it moves and drops no medicine', async () => {
  // Their own word, and beside it a medicine that only the reader thought of.
  for (const [words, own] of MISREAD) for (const kind of ['move', 'drop'] as const) for (const gloss of ['Thyronorm', 'skip Thyronorm', 'my tablet']) for (const first of [false, true]) await misread('Thyronorm', words, wrong(kind, { what: own, gloss }), first);
  // A longer sentence, in which the first place lets a move of something else pass.
  for (const words of ['Move dinner with Kiran to nine tonight please', 'I am not going to the gym tonight']) for (const what of ['Thyronorm', 'Thyronrom', 'tablet']) await misread('Thyronorm', words, wrong('move', { what }));
  // A name that is nearly the word that was said: half of it is theirs, so the first place takes it for their own.
  for (const [name, words] of [['Dinner pill', 'Skip dinner tonight'], ['Dinner pill', 'Move dinner to nine'], ['Iron tablet', 'Skip the ironing tonight'], ['Iron tablet', 'Move the iron box to the shelf at nine'], ['Night syrup', 'Move the night walk to nine']]) for (const kind of ['move', 'drop'] as const) await misread(name, words, wrong(kind, { what: name }));
});
test('"it", right after a medicine, is that medicine only when the sentence says so', async () => {
  for (const [words] of MISREAD) for (const kind of ['move', 'drop'] as const) for (const what of ['it', '', 'Thyronorm']) await misread('Thyronorm', words, wrong(kind, { what }), true);
});
test('a wrong reading ticks no dose and corrects none that nobody spoke of', async () => {
  for (const [words, own] of MISREAD) { await misread('Thyronorm', words, A('done', { what: own, gloss: 'Thyronorm', day: 'today' })); for (const what of ['tablet', 'Thyronorm', 'Thyronrom']) await misread('Thyronorm', words, A('log', { what, day: 'today' })); await misread('Thyronorm', words, A('correct', { what: own, time: '21:00', day: 'today' }), true); }
});
test('a wrong reading with an amount ticks no dose that is due either: that one goes the older way, past the rules for marks', async () => {
  for (const [words] of MISREAD) for (const what of ['tablet', 'Thyronorm', 'Thyronrom']) for (const kind of ['log', 'done'] as const) {
    const { e, say, to } = life(); put(e, ...medicine('Thyronorm', '20:00')); to(TODAY, '20:10'); const t = await say(words, A(kind, { what, amount: '2', day: 'today' })), why = `${words}, read as ${kind} "${what}": ${t.line}`;
    assert.deepEqual(doses(e).map((h) => h.state), ['planned'], why); assert.ok(!t.question?.options.some((o) => /Thyronorm/.test(o.label)), why);
  }
});
test('a medicine that is not for every day, left out on a day that is over, is written down as left out', async () => {
  const weekly = medicine('Alendronate', '20:00', { rule: { freq: 'week', on: [3], from: '2026-12-02', at: '20:00' } }), run = async (words: string, m: Partial<Act>) => { const { e, say, to } = life(); put(e, ...weekly); to(TODAY, '10:00'); const t = await say(words, A('log', { what: 'Alendronate', ...m })); return [t.question?.text, doses(e, '2026-12-16').map((h) => h.state)]; };
  assert.deepEqual(await run('I skipped Alendronate yesterday', { day: '-1d' }), [undefined, ['skipped']]);
  assert.deepEqual(await run('I took Alendronate yesterday', { day: '-1d' }), [undefined, ['done']]);
});
test('a word of the body is no medicine because a tablet is named after it', async () => {
  for (const kind of ['move', 'drop'] as const) await misread('Heart tablet', 'Skip the heart to heart with Kiran tonight', wrong(kind, { what: 'heart tablet' }));
});
test('a medicine said in any script rings every day, twice each time, and shows no name', async () => {
  const said: [words: string, what: string, gloss?: string][] = [['shaam ki dawai 8 baje yaad dilana', 'shaam ki dawai'], ['शाम की दवाई 8 बजे याद दिलाना', 'शाम की दवाई'], ['raatri 8 ki tablet gurthu cheyi', 'raatri tablet'], ['రాత్రి 8 కి టాబ్లెట్ గుర్తు చేయి', 'టాబ్లెట్'], ['రాత్రి 8 కి మాత్ర గుర్తు చేయి', 'మాత్ర', 'tablet'],
    ['இரவு 8 மணிக்கு மாத்திரை ஞாபகப்படுத்து', 'மாத்திரை'], ['iravu 8 manikku maathirai', 'maathirai'], ['ರಾತ್ರಿ 8 ಗಂಟೆಗೆ ಮಾತ್ರೆ', 'ಮಾತ್ರೆ'], ['രാത്രി 8 മണിക്ക് ഗുളിക', 'ഗുളിക'], ['রাত 8 টায় ওষুধ', 'ওষুধ'], ['રાત્રે 8 વાગે ગોળી', 'ગોળી'], ['ਰਾਤ 8 ਵਜੇ ਦਵਾਈ', 'ਦਵਾਈ'], ['रात्री 8 वाजता गोळी', 'गोळी'], ['夜8時に薬', '薬'], ['таблетка в 8 вечера', 'таблетка'], ['حبة الضغط الساعة 8 مساء', 'حبة الضغط'], ['ማታ 2 ሰዓት ክኒን', 'ክኒን', 'pill'], ['Blutdrucktablette um 20 Uhr', 'Blutdrucktablette']];
  for (const [words, what, gloss] of said) {
    const { e, say } = life(), t = await say(words, A('task', { what, time: '20:00', ...(gloss ? { gloss } : {}) }));
    for (const day of [TODAY, '2026-12-18', '2026-12-24']) assert.deepEqual(await tonight(e, day), ['20:00', '20:30'], `${words}, on ${day}: ${t.line}`);
    for (const x of await rings(e)) assert.ok(!`${x.title} ${x.locked} ${x.body ?? ''}`.includes(what), words);
  }
  // This was "కోర్వానిల్ 8 కి", which rang at 20:00 because the reader wrote it. It says no half of the day, so it is asked now, and the question rings at 20:00 and at 08:00: that sentence stands
  // below, and with nobody answering for two days in open-hour.test.ts. The sentences above say a part of the day for the same reason.
  { const { e, say } = life(), t = await say('కోర్వానిల్ 8 కి', A('task', { what: 'కోర్వానిల్', time: '20:00' })); assert.equal(t.state, 'asking'); assert.deepEqual((await agenda(e)).entries.filter((x) => x.about?.startsWith('hour@') && !x.after).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(11, 16)), ['20:00', '08:00']); }
  const { e, say } = life(), t = await say('రాత్రి 8 కి కోర్వానిల్', A('task', { what: 'కోర్వానిల్', time: '20:00' })); assert.equal(t.state, 'asking'); assert.deepEqual(await tonight(e, '2026-12-18'), ['20:00', '20:30'], 'asked, and it rings until the answer is no');
});
test('taken and not taken, in letters of India', async () => {
  for (const [words, what, state] of [['टैबलेट ले ली', 'टैबलेट', 'done'], ['టాబ్లెట్ వేసుకున్నాను', 'టాబ్లెట్', 'done'], ['టాబ్లెట్ వేసుకోలేదు', 'టాబ్లెట్', 'skipped'], ['मैंने दवाई नहीं ली', 'दवाई', 'skipped'], ['மாத்திரை சாப்பிடல', 'மாத்திரை', 'skipped'], ['ಮಾತ್ರೆ ತಗೊಂಡಿಲ್ಲ', 'ಮಾತ್ರೆ', 'skipped'], ['ഗുളിക കഴിച്ചില്ല', 'ഗുളിക', 'skipped'], ['ওষুধ খাইনি', 'ওষুধ', 'skipped']] as const) {
    // Said at 20:10. It used to be said at ten in the morning and marked the tablet of the evening: before its hour it is asked now (#69), in said-taken.test.ts.
    const { e, say, to } = life(); put(e, ...medicine('Thyronorm', '20:00')); to(TODAY, '20:10'); await say(words, A('log', { what, day: 'today' })); assert.deepEqual(doses(e).map((h) => h.state), [state], words);
  }
});
test('in doubt nothing about a medicine changes, and it asks which one', async () => {
  const two = [...medicine('Thyronorm', '20:00'), ...medicine('BP tablet', '20:15')], one = medicine('Thyronorm', '20:00');
  const rows: [clock: string, recs: Rec[], words: string, act: Act, offered: string[]][] = [
    ['20:30', two, 'Took my tablet', A('log', { what: 'tablet' }), ['Thyronorm', 'BP tablet']], ['20:30', two, 'I took it', A('log', { what: 'it' }), ['Thyronorm', 'BP tablet']], ['20:30', two, 'दवाई ले ली', A('log', { what: 'दवाई' }), ['Thyronorm', 'BP tablet']], ['20:30', two, 'skip my tablet', A('drop', { what: 'Thyronorm', day: 'today' }), ['Thyronorm', 'BP tablet']],
    ['10:00', one, 'I took it', A('log', { what: 'it' }), ['Thyronorm']], ['20:30', one, 'Took the thyroid one', A('log', { what: 'Thyronorm' }), []], ['20:30', medicine('Iron tablet', '20:00'), 'took iron', A('log', { what: 'Iron tablet' }), ['Iron tablet']],
  ];
  for (const [clock, recs, words, act, offered] of rows) {
    const { e, say, to } = life(); put(e, ...recs); to(TODAY, clock); const was = doses(e).map((h) => `${h.id} ${h.state}`), t = await say(words, act), labels = t.question?.options.map((o) => o.label) ?? [];
    assert.deepEqual(doses(e).map((h) => `${h.id} ${h.state}`), was, `${words}: nothing is marked`); assert.deepEqual(labels.slice(0, -1), offered, `${words}: ${t.line} ${labels.join()}`); if (!offered.length) continue;
    assert.equal(t.state, 'asking'); await e.run({ do: 'choose', turn: t.id, key: 'leave' }); assert.deepEqual(doses(e).map((h) => `${h.id} ${h.state}`), was, `${words}, left`);
  }
  const { e, say, to } = life(); put(e, ...two); to(TODAY, '20:30'); const t = await say('Took my tablet', A('log', { what: 'tablet' })), key = t.question!.options.find((o) => o.label === 'BP tablet')!.key; await e.run({ do: 'choose', turn: t.id, key });
  assert.deepEqual(doses(e).map((h) => h.state).sort(), ['done', 'planned'], 'the one that was tapped');
});
// "Thyronrom", with two letters changed, was in this list and ticked Thyronorm. One letter can be another medicine, so it is asked now (#57): below, and in medicine-names.test.ts.
test('a name with a slip in it ticks nothing, and it asks for the one it is close to', async () => {
  const { e, say, to } = life(); put(e, ...medicine('Thyronorm', '20:00'), ...medicine('BP tablet', '23:00')); to(TODAY, '20:10'); const t = await say('Thyronrom le li', A('log', { what: 'Thyronrom' })); assert.ok(doses(e).every((h) => h.state === 'planned')); const o = t.question?.options.find((x) => x.label.startsWith('Thyronorm')); assert.ok(o, t.line); await e.run({ do: 'choose', turn: t.id, key: o.key }); assert.deepEqual(doses(e).map((h) => `${h.thing} ${h.state}`), ['thyronormday done', 'bptabletday planned']);
});
// With a second medicine of a later hour on record, "I took it" marked the one that was due. The lead's ruling in #69: no name among several is asked. So this list stands with one medicine, and the last lines have the two.
test('one is due and they say that they took it: it is that one, in any script', async () => {
  for (const [words, what] of [['I took it', 'it'], ['Took my tablet', 'tablet'], ['Took the night tablet', 'tablet'], ['Took my tablet for today', 'tablet'], ['le li', 'it'], ['kha li', ''], ['ले ली', 'it'], ['दवाई ले ली', 'दवाई'], ['మాత్ర వేసుకున్నాను', 'మాత్ర'], ['నేను నా మాత్ర వేసుకున్నాను', 'మాత్ర'], ['நான் மாத்திரை சாப்பிட்டேன்', 'மாத்திரை'], ['he tomado mi pastilla', 'pastilla'], ['थायरोनॉर्म ले ली', 'थायरोनॉर्म']]) {
    const { e, say, to } = life(); put(e, ...medicine('Thyronorm', '20:00')); to(TODAY, '20:10'); await say(words, A('log', { what })); assert.deepEqual(doses(e).map((h) => `${h.thing} ${h.state}`).sort(), ['thyronormday done'], words);
  }
  for (const [words, what] of [['I took it', 'it'], ['Took my tablet', 'tablet'], ['ले ली', 'it'], ['మాత్ర వేసుకున్నాను', 'మాత్ర']]) { const { e, say, to } = life(); put(e, ...medicine('Thyronorm', '20:00'), ...medicine('BP tablet', '23:00')); to(TODAY, '20:10'); const t = await say(words, A('log', { what })); assert.ok(doses(e).every((h) => h.state === 'planned'), words); assert.deepEqual(t.question?.options.map((o) => o.label).slice(0, 2), ['Thyronorm', 'BP tablet'], words); }
});
test('an hour that nobody said is not written to a dose', async () => {
  const run = async (words: string, act: Act) => { const { e, say, to } = life(); put(e, ...medicine('Thyronorm', '20:00')); to(TODAY, '20:10'); await say(words, act); return doses(e).map((h) => `${h.when.start!.slice(11)} ${h.state}`); };
  assert.deepEqual(await run('Took Thyronorm', A('log', { what: 'Thyronorm', time: '18:00' })), ['20:10 done']); assert.deepEqual(await run('Took Thyronorm at 6', A('log', { what: 'Thyronorm', time: '18:00' })), ['18:00 done']); assert.deepEqual(await run('Thyronorm chhe baje li', A('log', { what: 'Thyronorm', time: '18:00' })), ['18:00 done']);
  assert.deepEqual(await run('Move Thyronorm', A('move', { what: 'Thyronorm', time: '21:00' })), ['20:00 planned']); assert.deepEqual(await run('Move Thyronorm to nine', A('move', { what: 'Thyronorm', time: '21:00' })), ['21:00 planned']);
});
test('a repair puts a medicine right only when it is one', async () => {
  for (const [words, act, want] of [['No, at nine', A('correct', { time: '21:00' }), ['21:00', '21:30']], ['Dinner at nine', A('correct', { what: 'dinner', time: '21:00' }), ['20:00', '20:30']], ['No, dinner at nine', A('correct', { what: 'dinner', time: '21:00' }), ['20:00', '20:30']], ['No, that was Kiran', A('correct', { what: 'Kiran' }), ['20:00', '20:30']], ['Actually no', A('correct', { time: '21:00' }), ['20:00', '20:30']]] as [string, Act, string[]][]) {
    const { e, say } = life(); await say('Take Thyronorm every day at 8 pm', daily('Thyronorm', '20:00')); await say(words, act); assert.deepEqual(await tonight(e), want, words); assert.ok([...e.store.things()].some((x) => x.role === 'rhythm' && x.name === 'Thyronorm'), words);
  }
});
test('a course that ended is not one of those that fit', async () => {
  const { e, say } = life(); put(e, ...medicine('Thyronorm', '20:00'), ...medicine('Azithral', '21:00', { rule: { freq: 'day', from: '2026-12-01', until: '2026-12-10', at: '21:00' } })); e.change(() => e.store.commit('meera', [...e.store.things()].filter((t) => /vitamin|inhaler/.test(t.id)).map((t) => ({ ...t, state: 'dropped' as const }))));
  await say('Took my tablet yesterday', A('log', { what: 'tablet', day: '-1d' })); assert.deepEqual(doses(e, '2026-12-16').map((h) => `${h.thing} ${h.state}`), ['thyronormday done']);
});
test('a medicine of another name is written down as it was said, and is none of ours', async () => {
  for (const [words, what] of [['Took the blood pressure tablet at 8', 'blood pressure tablet'], ['Took the blood pressure tablet at 8', 'tablet'], ['took a tablet for the knee', 'tablet'], ['took two of the pressure tablets', 'tablet'], ['Took a Crocin tablet', 'Crocin tablet'], ['बीपी की गोली ले ली', 'बीपी की गोली'], ['తలనొప్పి టాబ్లెట్ వేసుకున్నాను', 'తలనొప్పి టాబ్లెట్']]) {
    const { e, say, to } = life(); put(e, ...medicine('Thyronorm', '20:00')); to(TODAY, '20:10'); const t = await say(words, A('log', { what })); assert.equal(t.state, 'done', words); assert.equal(t.became.length, 1, words); assert.deepEqual(doses(e).map((h) => h.state), ['planned'], words);
  }
});
test('the question which one says the hour it heard, and only one that was said', async () => {
  const ask = async (words: string, time: string) => { const { e, say, to } = life(); put(e, ...medicine('Thyronorm', '20:00'), ...medicine('BP tablet', '20:15')); to(TODAY, '20:30'); const t = await say(words, A('log', { what: 'tablet', time })); assert.equal(t.state, 'asking', words); return t.question!.text; };
  assert.match(await ask('Took my tablet at 8', '20:00'), /20:00\. Which one\?$/); assert.match(await ask('8 baje dawai li', '20:00'), /20:00\. Kaun si\?$/); assert.equal(await ask('Took my tablet', '20:00'), 'Which one?');
});
test('a tablet for Manasi at 14,500 is a computer: it is weighed or written down, and gets no pharmacist', async () => {
  for (const words of ['Should I get the tablet for Manasi at 14,500?', 'Can I take the tablet at 14,500 rupees?', 'मानसी के लिए 14,500 का टैबलेट ले लूँ क्या?']) { const { say } = life(), t = await say(words, A('choice', { what: 'tablet', amount: '14,500', day: 'today' })); assert.ok(!DECLINED.includes(t.line!), `${words}: ${t.line}`); assert.equal(t.state, 'choosing', words); }
  const { e, say } = life(), was = await rings(e), t = await say('Charge the tablet at 8 tonight', A('task', { what: 'charge the tablet', day: 'today', time: '20:00' })); assert.equal(t.state, 'done'); assert.deepEqual(await rings(e), was); assert.match(t.line!, /tablet/i); assert.doesNotMatch(JSON.stringify(t), /zzdevice/);
});
test('"tablet", and nothing says which: one question, and either answer goes on from the sentence', async () => {
  const { say, e } = life(), ask = () => say('Is the tablet ok?', A('choice', { what: 'tablet' })); let t = await ask(); assert.deepEqual([t.question?.text, t.question?.options.map((o) => o.label)], ['Is tablet a medicine?', ['Yes', 'No']]);
  await e.run({ do: 'choose', turn: t.id, key: 'yes' }); assert.equal((await e.once('turn', { id: t.id })).line, LINE24); t = await ask(); await e.run({ do: 'choose', turn: t.id, key: 'no' }); assert.ok(!DECLINED.includes((await e.once('turn', { id: t.id })).line!));
  const was = await rings(e), task = await say('Tablet for Manasi', A('task', { what: 'tablet for Manasi' })); assert.deepEqual(await rings(e), was); assert.notEqual(task.question?.text, 'At what time, for Tablet for Manasi?');
});
// Since what a sentence marks is worked out from its words (decision 152), those rules stand before these two and catch the same sentences. So each is asked by itself here: neither may rest on the other.
test('two barriers, and each holds alone: words without a tablet are no dose, and one that was left out is filed as left out', () => {
  const one = [{ id: 'thyronorm', name: 'Thyronorm', daily: true as const, waits: true as const, due: true as const, doses: [{ id: 'd1', at: `${TODAY}T20:00` }] }] as Medicine[];
  for (const [words] of MISREAD) for (const kind of ['log', 'done'] as const) for (const what of ['Thyronorm', 'my tablet']) assert.equal(which({ do: kind, what }, words, one, { it: false, today: true }), 'words', `${words}, read as ${kind} ${what}`);
  assert.deepEqual(which({ do: 'log', what: 'Thyronorm' }, 'Took Thyronorm', one, { it: false, today: true }), { m: one[0] }, 'and the one that was named is known');
  const { e, to } = life(); put(e, ...medicine('Thyronorm', '20:00')); to(TODAY, '20:10');
  const filed = (left: boolean) => file(e.ctx(), [{ do: 'log', what: 'Thyronorm', dose: 'Thyronorm', when: { day: TODAY }, ...(left ? { left: true as const } : {}) }], 'said', 'INR').recs.flatMap((r) => ('act' in r && r.act === 'do' ? [r.state] : []));
  assert.deepEqual([filed(true), filed(false)], [['skipped'], ['done']], 'no hour was settled, so the nearest dose is taken');
});
