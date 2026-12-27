// The last rows of #141, each with the sentences as they were said: what is asked of a tablet when the words leave it open, and what an old button does.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const A = (d: string, m: object = {}) => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), pill = (what: string, m: object = {}) => A('task', { what, time: '20:00', repeat: 'daily', ...m });
async function life(model = true) {
  let now = Date.parse('2026-12-22T10:00:00+05:30'), acts: object[] = []; const e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job: string) => (job === 'understand' && acts.length ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  if (model) await e.run({ do: 'connect', source: 'model', on: true }); const see = async (id: string) => (await e.once('turn', { id }))!;
  const say = async (words: string, ...a: object[]) => { acts = model ? a : []; const t = await e.say(words); await e.idle(); return see(t.id); }, tap = async (t: { id: string; question?: { options: { key: string; label: string }[] } }, label: RegExp) => { const o = t.question?.options.find((x) => label.test(x.label)); assert.ok(o, `no button ${label}: ${t.question?.options.map((x) => x.label)}`); await e.run({ do: 'choose', turn: t.id, key: o.key }); return see(t.id); };
  return { e, say, tap, to: (at: string) => { now = Date.parse(`${at}:00+05:30`); }, rings: (from: string, to: string) => [...e.store.between(from as '2026-12-22', to as '2026-12-22')].filter((h) => h.act === 'do' && h.state === 'planned').map((h) => h.when.start) };
}
test('"I have taken the BP tablet", without a model and with none on record: that is said, nothing is marked, and a reminder is offered', async () => {
  for (const [words, name] of [['I have taken the BP tablet', 'BP tablet'], ['I took my Metformin', 'Metformin'], ['maine BP ki goli le li', 'BP ki goli']]) { const l = await life(false), t = await l.say(words); assert.ok(t.question!.text.startsWith(`No ${name} is on record, so nothing is marked.`), t.question!.text); assert.deepEqual([...l.e.store.haps()].filter((h) => h.act === 'do'), [], words); assert.equal(l.e.store.things('rhythm').length, 0); }
  const both = await life(false), t = await both.say('I have taken the BP tablet, did I take the thyroid one?'); assert.match(t.line!, /I know of no thyroid tablet/); assert.match(t.question!.text, /No BP tablet is on record/);
  const l = await life(false); await l.say('I took my Metformin'); await l.say('8 pm'); assert.deepEqual(l.e.store.things('rhythm').map((r) => [r.name, r.rule!.at]), [['Metformin', '20:00']]);
  for (const words of ['Kiran took Metformin', "I took Amma's Metformin", 'I have not taken the BP tablet', 'I took half a Metformin', 'I took 5 Metformin']) { const x = await life(false), no = await x.say(words); assert.doesNotMatch(no.question?.text ?? '', /on record, so nothing/, words); }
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
