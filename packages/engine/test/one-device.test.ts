// The last rows of #141, each with the sentences as they were said: what is asked of a tablet when the words leave it open, and what an old button does.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const A = (d: string, m: object = {}) => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), pill = (what: string, m: object = {}) => A('task', { what, time: '20:00', repeat: 'daily', ...m });
async function life(model = true) {
  let now = Date.parse('2026-12-22T10:00:00+05:30'), acts: object[] = []; const e = createEngine({ rules: true, clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job: string) => (job === 'understand' && acts.length ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  if (model) await e.run({ do: 'connect', source: 'model', on: true }); const see = async (id: string) => (await e.once('turn', { id }))!;
  const say = async (words: string, ...a: object[]) => { acts = model ? a : []; const t = await e.say(words); await e.idle(); return see(t.id); }, tap = async (t: { id: string; question?: { options: { key: string; label: string }[] } }, label: RegExp) => { const o = t.question?.options.find((x) => label.test(x.label)); assert.ok(o, `no button ${label}: ${t.question?.options.map((x) => x.label)}`); await e.run({ do: 'choose', turn: t.id, key: o.key }); return see(t.id); };
  return { e, say, tap, to: (at: string) => { now = Date.parse(`${at}:00+05:30`); }, rings: (from: string, to: string) => [...e.store.between(from as '2026-12-22', to as '2026-12-22')].filter((h) => h.act === 'do' && h.state === 'planned').map((h) => h.when.start) };
}
test('"I have taken the BP tablet", without a model and with none on record: that is said, nothing is marked, and nobody is called about it later', async () => {
  for (const [words, name] of [['I have taken the BP tablet', 'BP tablet'], ['I took my Metformin', 'Metformin'], ['maine BP ki goli le li', 'BP ki goli']]) { const l = await life(false), t = await l.say(words); assert.ok(t.line!.includes(name) && /is on record, so nothing is marked|mark nahi hua/.test(t.line!), t.line); assert.equal(t.question, undefined, words); assert.deepEqual([...l.e.store.haps()].filter((h) => h.act === 'do'), [], words); assert.equal(l.e.store.things('rhythm').length, 0); }
  const both = await life(false), t = await both.say('I have taken the BP tablet, did I take the thyroid one?'); assert.match(t.line!, /No BP tablet is on record.*I know of no thyroid tablet/);
  const l = await life(false), first = await l.say('I took my Metformin'); await l.say(/“(.+)”/.exec(first.line!)![1]); assert.deepEqual(l.e.store.things('rhythm').map((r) => [r.name, r.rule!.at]), [['Metformin', '20:00']], 'what the line says to say does it');
  for (const words of ['Kiran took Metformin', "I took Amma's Metformin", 'I have not taken the BP tablet', 'I took half a Metformin', 'I took 5 Metformin']) { const x = await life(false), no = await x.say(words); assert.doesNotMatch(no.line ?? '', /on record, so nothing/, words); }
});
test('"Take Metformin at 8 pm and pay the rent every month", without a model: every day is a button too, and nothing rings before the tap', async () => {
  for (const words of ['Take Metformin at 8 pm and pay the rent every month', 'Take Metformin at 8 pm and call Amma every Sunday']) {
    const l = await life(false), t = await l.say(words); assert.equal(l.e.store.things('rhythm').length, 0, words); await l.tap(t, /^20:00, every day$/); assert.deepEqual(l.rings('2026-12-22', '2026-12-24'), ['2026-12-22T20:00', '2026-12-23T20:00', '2026-12-24T20:00'], words);
  }
  const own = await life(false), t = await own.say('Take Metformin every month on the 5th at 8 pm and call Amma'); assert.ok(!t.question?.options.some((o) => /every day/.test(o.label)), 'its own days are its own');
});
test('"10 pm today", then "No, tomorrow 9 am", which cannot be, then "No, today 11 pm": it is at 23:00', async () => {
  const l = await life(); await l.say('Take Metformin every day at 8 pm', pill('Metformin')); await l.say('Move Metformin to 10 pm today', A('move', { what: 'Metformin', day: 'today', time: '22:00' }));
  await l.say('No, tomorrow 9 am', A('correct', { day: 'tomorrow', time: '09:00' })); assert.deepEqual(l.rings('2026-12-22', '2026-12-23'), ['2026-12-22T22:00', '2026-12-23T20:00']); await l.say('No, today 11 pm', A('correct', { day: 'today', time: '23:00' })); assert.deepEqual(l.rings('2026-12-22', '2026-12-23'), ['2026-12-22T23:00', '2026-12-23T20:00']);
});
test('a weekly tablet that is over or was stopped, and now an hour alone: its own days are asked, and it never becomes every day\'s unasked', async () => {
  for (const model of [true, false]) for (const stop of [true, false]) for (const [often, m, first] of [['every Sunday', { repeat: 'weekly', day: 'sun' }, '2027-01-03T21:00'], ['every other day', {}, '2026-12-29T21:00']] as const) {
    const l = await life(model), what = `${often}, ${stop ? 'stopped' : 'over'}, ${model}`; await l.tap(await l.say(`Take Methotrexate ${often} at 8 pm${stop ? '' : ' until 27 December'}`, pill('Methotrexate', { ...m, ...(stop ? {} : { until: '2026-12-27' }) })), /^Yes$/);
    if (stop) { l.to('2026-12-23T10:00'); await l.tap(await l.say('Stop Methotrexate for good', A('drop', { what: 'Methotrexate' })), /for good|End/); } l.to('2026-12-29T10:00');
    const t = await l.say('Take Methotrexate at 9 pm', pill('Methotrexate', { time: '21:00', repeat: '' })); assert.deepEqual(l.rings('2026-12-29', '2027-01-20'), [], what); assert.match(t.question!.text, new RegExp(`${often}, at 21:00`), what); assert.ok(t.question!.options.some((o) => o.label === '21:00, every day'), what);
    await l.tap(t, /^Yes$/); const on = l.rings('2026-12-29', '2027-01-20'); assert.equal(on[0], first, what); assert.ok(on.length < 13, `${what}: ${on.length}`);
  }
  const l = await life(); await l.tap(await l.say('Take Methotrexate every Sunday at 8 pm until 27 December', pill('Methotrexate', { repeat: 'weekly', day: 'sun', until: '2026-12-27' })), /^Yes$/); l.to('2026-12-29T10:00');
  const t = await l.say('Take Methotrexate at 9 pm', pill('Methotrexate', { time: '21:00', repeat: '' })); await l.tap(t, /every day/); assert.equal(l.rings('2026-12-29', '2027-01-04').length, 7, 'chosen, it is every day');
  const said = await life(); await said.tap(await said.say('Take Metformin every Sunday at 8 pm until 27 December', pill('Metformin', { repeat: 'weekly', day: 'sun', until: '2026-12-27' })), /^Yes$/); said.to('2026-12-29T10:00'); const every = await said.say('Take Metformin every day at 8 pm', pill('Metformin')); assert.equal(every.question, undefined); assert.doesNotMatch(every.line!, /last one/, 'no end stands there any more'); assert.equal(said.rings('2026-12-29', '2026-12-31').length, 3);
});
test('an old "As well" or "Instead", after the medicine was stopped or has other days: it is asked as it stands now, and nothing is set', async () => {
  for (const button of [/^As well$/, /^Instead/]) for (const then of ['stop', 'mondays', 'nothing']) {
    const l = await life(); await l.say('Take Metformin every day at 8 pm', pill('Metformin')); const old = await l.say('Take Metformin at 9 pm', pill('Metformin', { time: '21:00', repeat: '' })); l.to('2026-12-22T10:05');
    if (then === 'stop') await l.tap(await l.say('Stop Metformin for good', A('drop', { what: 'Metformin' })), /for good/); if (then === 'mondays') await l.tap(await l.say('Take Metformin only on Mondays at 8 pm', pill('Metformin', { repeat: 'weekly', day: 'mon' })), /^Yes$/); l.to('2026-12-22T10:10');
    const was = l.rings('2026-12-22', '2026-12-31'), t = await l.tap(old, button), now = l.rings('2026-12-22', '2026-12-31'); if (then === 'nothing') { assert.notDeepEqual(now, was); continue; }
    assert.deepEqual(now, was, `${button}, ${then}`); assert.match(t.question!.text, then === 'stop' ? /Is that right\?/ : /every Monday, 20:00/, `${button}, ${then}`);
  }
});
test('after a correction that could not be, every sentence that follows is heard and kept (the reader)', async () => {
  for (const [day, words] of [['tomorrow', 'No, tomorrow 9 am'], ['yesterday', 'No, yesterday 9 am']]) { const l = await life(); await l.say('Take Metformin every day at 8 pm', pill('Metformin')); await l.say(words, A('correct', { day, time: '09:00' })); const t = await l.say('Buy milk', A('task', { what: 'buy milk' })); assert.equal(t.state, 'done', words); assert.deepEqual(l.e.store.things('task').map((x) => x.name), ['Buy milk'], words); await l.say('Took Metformin', A('done', { what: 'Metformin' })); assert.ok([...l.e.store.haps()].some((h) => h.text === 'Took Metformin'), words); }
});
test('a tablet whose own days were said is never offered for every day beside another thing (the reader)', async () => {
  for (const words of ['Take Methotrexate at 8 pm, every Sunday, and call Amma', 'Take Methotrexate at 8 pm, only on Sundays, and call Amma', 'Take Methotrexate at 8 pm and only on Sundays', 'Take Methotrexate at 8 pm, every other day, and call Amma', 'Take Methotrexate at 8 pm, every 3 days, and call Amma', 'Take Methotrexate at 8 pm, not every day, only on Sundays, and pay the rent', 'Methotrexate raat 8 baje, har Sunday, aur Amma ko phone', 'Take Methotrexate at 8 pm, weekly, and pay the rent', 'Take Methotrexate at 8 pm and once a week', 'Take Methotrexate at 8 pm and always on Sundays with food']) {
    const l = await life(false), t = await l.say(words); assert.ok(!t.question?.options.some((o) => o.key === 'daily' && /every day$/.test(o.label) && t.question!.options[0] === o), `${words}: ${t.question?.options.map((o) => o.label)}`); assert.ok(!t.question?.options.some((o) => /^20:00, every day$/.test(o.label)), `${words}: ${t.question?.options.map((o) => o.label)}`); assert.equal(l.e.store.things('rhythm').length, 0, words);
  }
});
test('an old button of the second question, or one that names an hour that is gone, asks as well (the reader)', async () => {
  for (const button of [/^As well$/, /^Instead/]) {
    const l = await life(); await l.say('Take Metformin every day at 8 pm', pill('Metformin')); await l.say('Take Dolo every day at 8 pm', pill('Dolo')); const t = await l.say('Take Metformin at 9 pm and Dolo at 10 pm', pill('Metformin', { time: '21:00', repeat: '' }), pill('Dolo', { time: '22:00', repeat: '' })), second = await l.tap(t, /^As well$/); assert.match(second.question!.text, /Dolo/);
    l.to('2026-12-22T10:05'); await l.tap(await l.say('Stop Dolo for good', A('drop', { what: 'Dolo' })), /for good/); l.to('2026-12-22T10:10'); const was = l.rings('2026-12-22', '2026-12-25'); await l.tap(second, button); assert.deepEqual(l.rings('2026-12-22', '2026-12-25'), was, `${button}`);
  }
  const l = await life(); await l.say('Take Metformin every day at 8 pm', pill('Metformin')); const old = await l.say('Take Metformin at 9 pm', pill('Metformin', { time: '21:00', repeat: '' })); l.to('2026-12-22T10:05'); await l.tap(await l.say('Stop Metformin for good', A('drop', { what: 'Metformin' })), /for good/); await l.say('Take Metformin every day at 7 am', pill('Metformin', { time: '07:00' }));
  l.to('2026-12-22T10:10'); const was = l.rings('2026-12-22', '2026-12-25'); await l.tap(old, /^Instead/); assert.deepEqual(l.rings('2026-12-22', '2026-12-25'), was);
});
test('a weekly tablet that is begun again with a last day, a first day or its strength keeps its Sundays in the question, and "No, every day" is heard (the reader)', async () => {
  const again = async (model = true) => { const l = await life(model); await l.tap(await l.say('Take Methotrexate every Sunday at 8 pm until 27 December', pill('Methotrexate', { repeat: 'weekly', day: 'sun', until: '2026-12-27' })), /^Yes$/); l.to('2026-12-29T10:00'); return l; };
  for (const [words, m] of [['Take Methotrexate at 9 pm until 10 January', { until: '2027-01-10' }], ['Take Methotrexate at 9 pm from tomorrow', { day: 'tomorrow' }]] as const) { const l = await again(), t = await l.say(words, pill('Methotrexate', { time: '21:00', ...m })); assert.match(t.question!.text, /every Sunday/, `${words}: ${t.question!.text}`); assert.deepEqual(l.rings('2026-12-29', '2027-01-10'), [], words); }
  for (const words of ['Take Methotrexate at 9 pm until 10 January', 'Take Methotrexate at 9 pm for 2 weeks', 'Take Methotrexate at 9 pm from tomorrow', 'Remind me to take Methotrexate at 9 pm']) { const l = await again(false), t = await l.say(words); assert.match(t.question!.text, /every Sunday/, `alone, ${words}: ${t.question!.text}`); assert.deepEqual(l.rings('2026-12-29', '2027-01-10'), [], words); }
  const mg = await again(), first = await mg.say('Take Methotrexate 10 mg at 9 pm', pill('Methotrexate 10 mg', { time: '21:00', repeat: '' })); assert.deepEqual(mg.rings('2026-12-29', '2027-01-10'), []); assert.match(first.question!.text, /every Sunday/, 'with its strength'); assert.deepEqual(mg.rings('2026-12-29', '2027-01-10'), []);
  const two = await again(); await two.say('Take Metformin every day at 8 pm and Methotrexate at 9 pm', pill('Metformin'), pill('Methotrexate', { time: '21:00' })); assert.ok(!two.e.store.things('rhythm').some((r) => r.name === 'Methotrexate' && r.state !== 'dropped' && (r.rule!.until ?? '9') > '2026-12-29'), 'every day was said of the other one');
  for (const model of [true, false]) for (const words of ['No, every day at 9 pm', 'No, every day', 'every day']) { const l = await again(model); await l.say('Take Methotrexate at 9 pm', pill('Methotrexate', { time: '21:00', repeat: '' })); await l.say(words, pill('Methotrexate', { time: '21:00' })); assert.equal(l.rings('2026-12-29', '2026-12-31').length, 3, `${words}, ${model}`); }
});
test('"the wrong BP tablet" and "the graphics tablet" are no names, and nothing is said of them (the reader)', async () => {
  for (const words of ['I have taken the wrong BP tablet', 'I took the last BP tablet', 'I took my graphics tablet']) { const l = await life(false), t = await l.say(words); assert.doesNotMatch(t.line ?? '', /on record, so nothing/, words); }
});
test('a last day before the next own day: it is asked for every day until then, and a yes rings (the second look)', async () => {
  for (const model of [true, false]) for (const [words, until] of [['Take Metformin at 9 pm until 1 January', '2027-01-01'], ['Take Metformin at 9 pm for 3 days', '2026-12-31']] as const) {
    const l = await life(model); await l.tap(await l.say('Take Metformin every Sunday at 8 pm until 27 December', pill('Metformin', { repeat: 'weekly', day: 'sun', until: '2026-12-27' })), /^Yes$/); l.to('2026-12-29T10:00');
    const t = await l.say(words, pill('Metformin', { time: '21:00', until })); assert.match(t.question!.text, /every day, until/, words); await l.tap(t, /^Yes$/); assert.ok(l.rings('2026-12-29', '2027-01-10').length >= 3, words);
  }
});
test('"every morning" as the answer never sets the evening, "at 25:00" sets nothing, and after "Another time" the old hour is gone (the second look)', async () => {
  for (const words of ['every morning', 'No, every morning', 'every day in the morning', 'nahi, roz subah', 'cada mañana', 'every day at 25:00']) { const l = await life(false); await l.say('Take Methotrexate every Sunday at 8 pm'); await l.say(words); assert.deepEqual(l.rings('2026-12-22', '2027-01-10'), [], words); }
  const l = await life(false), t = await l.say('Take Methotrexate every Sunday at 8 pm'); await l.tap(t, /^Another time$/); await l.say('every day'); assert.deepEqual(l.rings('2026-12-22', '2027-01-10'), []);
  const end = await life(false); await end.say('Take Metformin every day at 8 pm until 24 December'); await end.say('No, every day'); assert.equal(end.rings('2026-12-22', '2026-12-28').length, 7, 'no end, then');
});
test('"every day" that was said of an ended weekly tablet is heard wherever it stands, and of another thing it is not (the second look)', async () => {
  const ended = async (model: boolean, what = 'Metformin') => { const l = await life(model); await l.tap(await l.say(`Take ${what} every Sunday at 8 pm until 27 December`, pill(what, { repeat: 'weekly', day: 'sun', until: '2026-12-27' })), /^Yes$/); l.to('2026-12-29T10:00'); return l; };
  for (const words of ['Metformin, every day at 9 pm', 'Take Metformin at 9 pm, daily', 'Take Metformin at 9 pm with food, every day', 'Metformin raat 9 baje, roz']) for (const model of [true, false]) { const l = await ended(model), t = await l.say(words, pill('Metformin', { time: '21:00' })); assert.doesNotMatch(t.question?.text ?? '', /every Sunday/, `${words}, ${model}: ${t.question?.text}`); }
  const both = await ended(true); await both.say('Take Metformin and Dolo every day at 9 pm', pill('Metformin', { time: '21:00' }), pill('Dolo', { time: '21:00' })); assert.equal(both.rings('2026-12-29', '2026-12-29').length, 2);
  const each = await ended(true, 'Methotrexate'); await each.say('Take Methotrexate and Dolo at 9 pm, Dolo every day', pill('Methotrexate', { time: '21:00', repeat: '' }), pill('Dolo', { time: '21:00' })); assert.ok(!each.e.store.things('rhythm').some((r) => r.name === 'Methotrexate' && r.state !== 'dropped' && !r.rule!.until), 'said of Dolo alone');
  for (const [words, other] of [['Take Metformin every day at 8 pm and Methotrexate at 9 pm', pill('Metformin')], ['Take Methotrexate at 9 pm and call Amma every day', A('task', { what: 'call Amma', repeat: 'daily' })]] as const) { const l = await ended(true, 'Methotrexate'); await l.say(words, other, pill('Methotrexate', { time: '21:00' })); assert.ok(!l.e.store.things('rhythm').some((r) => r.name === 'Methotrexate' && r.state !== 'dropped' && !r.rule!.until), words); }
});
