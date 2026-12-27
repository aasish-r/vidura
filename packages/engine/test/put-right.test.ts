// What a sentence puts right, how often it says something comes, and what it asks to forget (#160). Each sentence as it was said.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const A = (d: string, m: object = {}) => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
async function life(...plans: string[]) {
  let now = Date.parse('2026-12-22T10:00:00+05:30'), acts: object[] = [];
  const e = createEngine({ rules: true, clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job: string) => (job === 'understand' && acts.length ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  await e.run({ do: 'connect', source: 'model', on: true }); if (plans.length) e.change(() => e.store.commit(e.ctx().w.me, plans.map((name, i) => ({ id: `p${i}`, role: 'project', name, by: e.ctx().w.me, via: 'said' })) as never));
  const say = async (words: string, ...a: object[]) => { acts = a; const t = await e.say(words); await e.idle(); return (await e.once('turn', { id: t.id }))!; };
  const things = (role: string) => [...e.store.things()].filter((t) => t.role === role && t.state !== 'dropped'), effects = () => [...e.store.haps()].filter((h) => h.act === 'do').flatMap((h) => h.effects);
  return { e, say, things, effects };
}
const G = (what: string, m: object = {}) => A('task', { what, ...m }), HOME = 'write the text for the homepage';

test('"move it to the website project": the task hangs on that plan and keeps its words, whatever the reader made of it', async () => {
  for (const act of ['correct', 'move']) {
    const l = await life('Website'); await l.say(HOME, G(HOME)); const t = await l.say('move it to the website project', A(act, { what: 'website project' }));
    assert.deepEqual(l.things('task').map((x) => [x.name, x.parent]), [['Write the text for the homepage', 'p0']], act); assert.match(t.line!, /belongs to Website/); assert.doesNotMatch(t.line!, /money/i);
  }
  const l = await life('Bike'); await l.say('Take Metformin every day at 8 pm', G('take Metformin', { time: '20:00', repeat: 'daily' })); const had = JSON.stringify(l.things('rhythm')); await l.say('move it to the bike project', A('correct', { what: 'bike project' })); assert.equal(JSON.stringify(l.things('rhythm')), had, 'a medicine hangs on no plan');
});
test('"that was not a note, it is a task": it is a task "Buy milk", the other way round it is a note, and nothing is called after either', async () => {
  const l = await life(); await l.say('Note: buy milk', A('note', { what: 'buy milk' })); const t = await l.say('that was not a note, it is a task', A('correct', { what: 'task' }));
  assert.deepEqual([l.things('note').length, l.things('task').map((x) => x.name)], [0, ['Buy milk']]); assert.match(t.line!, /It is a task now/);
  const back = await life(); await back.say('Buy milk', G('buy milk')); const n = await back.say('no, that is a note', A('correct', { what: 'a note' })); assert.deepEqual([back.things('task').length, back.things('note').map((x) => x.text)], [0, ['Buy milk']]); assert.match(n.line!, /It is a note now/);
});
test('"no, for Asha", where Asha is a plan and the reader wrote her down as a person: the money goes over', async () => {
  const l = await life('Website', 'Asha'); await l.say('spent 300 on the website', A('spend', { what: 'website', amount: '300' })); const t = await l.say('no, for Asha', A('correct', { who: 'Asha' }));
  assert.deepEqual(l.effects().filter((x) => x.kind === 'serves').map((x) => x.thing), ['p1']); assert.match(t.line!, /money is for Asha/);
});
test('how often is taken as it was said: once a month, monthly, 5,000 a month, once a day', async () => {
  for (const [words, act, freq, every] of [
    ['Call Amma once a month', G('call Amma', { repeat: 'monthly' }), 'month', 1], ['Call Amma once a week', G('call Amma', { repeat: 'weekly' }), 'week', 1], ['Call Amma once a year', G('call Amma', { repeat: 'monthly' }), 'month', 12], ['Call Amma monthly', G('call Amma', { repeat: 'monthly' }), 'month', 1],
    ['Save 5,000 a month', G('save', { amount: '5000', repeat: 'monthly' }), 'month', 1], ['Netflix 500 a month', G('Netflix', { amount: '500', repeat: 'monthly' }), 'month', 1], ['Yoga once a day', G('yoga', { repeat: 'daily' }), 'day', 1], ['Rent is 22,000 every month on the 1st', G('rent', { amount: '22000', day: '2027-01-01', repeat: 'monthly' }), 'month', 1]] as const) {
    const l = await life(), t = await l.say(words, act), [r] = l.things('rhythm'); assert.deepEqual([t.state, r?.rule?.freq, r?.rule?.every ?? 1], ['done', freq, every], words); assert.doesNotMatch(t.line!, /did not understand/, words);
  }
});
test('"twice a week" is understood: only the days are asked, and they are taken as they are said', async () => {
  for (const [days, on] of [['Tuesday and Friday', [2, 5]], ['on Tuesdays and Fridays', [2, 5]], ['Mon, Wed, Fri', [1, 3, 5]], ['Friday', [5]]] as const) for (const often of ['twice', 'three times']) {
    const l = await life(), t = await l.say(`Yoga ${often} a week`, G('yoga', { repeat: 'weekly' })); assert.match(t.question!.text, /^Which day, for yoga\?$/i); assert.equal(l.things('rhythm').length, 0);
    await l.say(days); assert.deepEqual(l.things('rhythm').map((x) => [x.name, x.rule!.freq, x.rule!.on]), [['Yoga', 'week', on]], days);
  }
  const pill = await life(), q = await pill.say('Take Metformin twice a week at 9 am', G('take Metformin', { repeat: 'weekly', time: '09:00' })); assert.match(q.question!.text, /How often\? It does not ring yet/, 'a medicine is asked about as before'); assert.equal(pill.things('rhythm').length, 0);
});
test('"Forget my weight", "my ferritin", "my rent", "Forget Ravi owes": each finds what was meant, asks once, and it is gone', async () => {
  const dinner = ['Paid 600 for dinner', A('spend', { what: 'dinner', amount: '600' })] as const;
  for (const [told, act, forget, what, asked] of [
    ['Weight 64.1 kg', A('log', { what: 'weight', amount: '64.1 kg' }), 'Forget my weight', 'weight', /Weight/], ['Ferritin was 18', A('log', { what: 'ferritin', amount: '18' }), 'Forget my ferritin', 'ferritin', /Ferritin/],
    ['Rent is 22,000 every month on the 1st', G('rent', { amount: '22000', day: '2027-01-01', repeat: 'monthly' }), 'Forget my rent', 'rent', /Rent/], ['Ravi owes me 500', A('lend', { who: 'Ravi', amount: '500' }), 'Forget Ravi owes', 'Ravi owes', /Ravi/]] as const) {
    const l = await life(); await l.say(told, act); await l.say(...dinner); const t = await l.say(forget, A('forget', { what })); assert.match(t.question!.text, /Forget this for good\?/, forget); assert.match(t.question!.text, asked, forget);
    await l.e.run({ do: 'choose', turn: t.id, key: 'forget' }); assert.doesNotMatch(JSON.stringify([...l.e.store.haps()].filter((h) => h.act !== 'said').map((h) => h.text).concat(l.things('rhythm').map((r) => r.name))), asked, `${forget}: gone`); assert.ok([...l.e.store.haps()].some((h) => /Dinner/.test(h.text ?? '')), 'and nothing else is');
  }
  const pill = await life(); await pill.say('Take Metformin every day at 8 pm', G('take Metformin', { time: '20:00', repeat: 'daily' })); await pill.say('Forget Metformin', A('forget', { what: 'Metformin' })); assert.equal(pill.things('rhythm').length, 1, 'a tablet is not forgotten by a loose word');
});
test('"put 5,000 into the bike fund" is put away and not spent, and "I want to spend 5,000 on the bike" is asked first', async () => {
  const l = await life(); await l.say('Save 60,000 for a bike by March', A('goal', { what: 'bike', amount: '60000', until: '2027-03-31' })); await l.say('put 5,000 into the bike fund', A('spend', { what: 'bike fund', amount: '5000' }));
  const fund = l.things('line').find((x) => x.line?.kind === 'fund')!; assert.deepEqual(l.effects().filter((x) => x.thing === fund.id).map((x) => x.n), [500000]); assert.equal(l.effects().some((x) => x.kind === 'serves'), false);
  const w = await life('Bike'), t = await w.say('I want to spend 5,000 on the bike', A('spend', { what: 'bike', amount: '5000' })); assert.match(t.question!.text, /is it paid already\?/); assert.deepEqual(w.effects(), []);
  await w.e.run({ do: 'choose', turn: t.id, key: 'paid' }); assert.equal(w.effects().find((x) => x.kind === 'serves')?.n, 500000);
  const s = await life('Bike'); await s.say('spent 5,000 on the bike', A('spend', { what: 'bike', amount: '5000' })); assert.equal(s.effects().find((x) => x.kind === 'serves')?.n, 500000, 'what was spent is not asked about');
});
test('"paid 500 for cab and 300 for tea", then "no, 550 for the cab": the cab is changed, and the tea stays', async () => {
  const l = await life(); await l.say('paid 500 for cab and 300 for tea', A('spend', { what: 'cab', amount: '500' }), A('spend', { what: 'tea', amount: '300' })); await l.say('no, 550 for the cab', A('correct', { what: 'cab', amount: '550' }));
  assert.deepEqual([...l.e.store.haps()].filter((h) => h.act === 'do').map((h) => [h.text, Math.max(...h.effects.map((x) => x.n ?? 0))]).sort(), [['Cab', 55000], ['Tea', 30000]]);
});
