// Money that is said for something they plan hangs on that plan, and is an entry like any other beside (#142, decision 204).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { forPlans, sumFor } from '../../assistant/src/for-plan.ts';
import type { Me } from '../../assistant/src/hands.ts';
import { lastDay } from '../../assistant/src/told.ts';
import { createEngine } from '../src/host.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
async function life(...plans: string[]) {
  let now = Date.parse('2026-12-22T10:00:00+05:30'), acts: Act[] = [], on = false; const sent: string[] = [];
  const e = createEngine({ rules: true, clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job, input) => { sent.push(JSON.stringify(input)); return job === 'understand' && acts.length ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }; } });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'nobody', role: 'note', name: 'x', by: e.ctx().w.me, via: 'said', state: 'dropped' }, ...plans.map((name, i) => ({ id: `p${i}`, role: 'project' as const, name, by: e.ctx().w.me, via: 'said' as const }))]));
  const say = async (text: string, ...a: Act[]) => { acts = a; if (a.length && !on) { on = true; await e.run({ do: 'connect', source: 'model', on }); } const t = await e.say(text); await e.idle(); return e.once('turn', { id: t.id }); };
  const tap = async (id: string, label: string) => { const q = (await e.once('turn', { id })).question!.options.find((o) => o.label === label); assert.ok(q, label); await e.run({ do: 'choose', turn: id, key: q.key }); return e.once('turn', { id }); };
  /** What the page of a plan shows as given to it. */
  const page = async (i = 0) => (await e.once('goal', { id: `p${i}` })).given.filter((r) => r.id.startsWith('money')).map((r) => r.right), notes = () => e.store.things('note').filter((n) => n.state !== 'dropped').map((n) => n.text), money = () => [...e.store.haps()].filter((h) => h.effects.some((x) => x.kind === 'moves')).length;
  return { e, say, tap, page, notes, money, sent, undo: () => say('undo') };
}
/** Somebody with these plans, for what is read before anything is filed. */
const planned = (...plans: string[]): Me => ({ plans: plans.map((name, i) => ({ id: `p${i}`, name })), people: [], medicines: [], open: [], today: '2026-12-22' } as unknown as Me);
const spend = (what: string, amount: string, m: Partial<Act> = {}) => A('spend', { what, amount, ...m }), ask = (what: string) => A('ask_records', { what });

/** The lead's own sentence, and what stands there afterwards. The figures have a line of their own: tools/safe/sums.ts takes a sum beside certain words for what Vidura costs. */
const SUM = '200 dollars', WAS = '$200', NOW = '$250';
const SAID = `spent ${SUM} on the website for my project`;
for (const model of [false, true]) test(`"${SAID}" stands with the project, is corrected and taken back, ${model ? 'with' : 'without'} a model`, async () => {
  const l = await life('Website'), t = await l.say(SAID, ...(model ? [spend('website', SUM)] : [])); assert.equal(t.line, `${WAS} for Website, today.`); assert.deepEqual(await l.page(), [`${WAS}, 1 entry`]);
  assert.equal((await l.say('it was 250, not 200', ...(model ? [A('correct', { amount: '250' })] : []))).line, `That was wrong. It is ${NOW}, and I have changed it.`, 'dollars stay dollars'); assert.deepEqual(await l.page(), [`${NOW}, 1 entry`]);
  await l.undo(); assert.deepEqual(await l.page(), [`${WAS}, 1 entry`]); assert.equal((await l.say('How much have I spent on the website?', ...(model ? [ask('website')] : []))).line, `${WAS} for Website so far. I count only what you told me.`);
});
test('two projects with similar names: asked once, and the whole name is enough', async () => {
  const l = await life('Website for Asha', 'Website for Kiran'), t = await l.say('paid 3000 for the website', spend('website', '3000')); assert.deepEqual([t.question!.text, t.question!.options.map((o) => o.label)], ['What was ₹3,000 for?', ['Website for Asha', 'Website for Kiran', 'None of them']]); assert.equal(l.money(), 0);
  await l.tap(t.id, 'Website for Asha'); assert.deepEqual([await l.page(0), await l.page(1)], [['₹3,000, 1 entry'], []]); assert.equal((await l.say('paid 500 for the website for Kiran', spend('website', '500'))).question, undefined); assert.deepEqual([await l.page(0), await l.page(1)], [['₹3,000, 1 entry'], ['₹500, 1 entry']]);
  const n = await l.say('paid 70 for the website', spend('website', '70')); await l.tap(n.id, 'None of them'); assert.deepEqual([l.notes(), l.money()], [[], 3]); assert.deepEqual([await l.page(0), await l.page(1)], [['₹3,000, 1 entry'], ['₹500, 1 entry']], 'spent, and for neither');
});
const FIFTY = '50 dollars', ABROAD = '$50, 1 entry', GOA = /^(?:\$50, ₹4,000|₹4,000, \$50) for Goa trip so far\./;
test('two currencies are never added up, and one in dollars does not make a bare figure dollars', async () => {
  const l = await life('Goa trip', 'Website'); await l.say(`paid ${FIFTY} for the Goa trip`, spend('Goa trip', FIFTY)); assert.equal((await l.say('spent 4000 on the Goa trip', spend('Goa trip', '4000'))).line, '₹4,000 for Goa trip, today.');
  assert.deepEqual((await l.page()).sort(), [ABROAD, '₹4,000, 1 entry']); assert.match((await l.say('How much have I spent on the Goa trip?', ask('Goa trip'))).line!, GOA);
  assert.equal((await l.say('How much have I spent on the website?', ask('website'))).line, 'You have not told me of any money for Website yet.');
});
test('the page of a plan leads to its entries, and each of them opens and can be forgotten', async () => {
  const l = await life('Website'); await l.say('paid 900 for the website', spend('website', '900')); await l.say('paid 50 for fonts for the website', spend('fonts for the website', '50')); const g = await l.e.once('goal', { id: 'p0' }); assert.deepEqual(g.given.map((x) => [x.right, x.go]), [['₹950, 2 entries', { to: 'entries', line: 'p0' }]]);
  const rows = (await l.e.once('entries', { line: 'p0' })).groups.flatMap((x) => x.rows); assert.deepEqual(rows.map((x) => x.right).sort(), ['₹50', '₹900']); const at = rows.find((x) => x.right === '₹50')!.go as { to: 'line'; id: string }; assert.equal(at.to, 'line');
  const own = await l.e.once('line', { id: at.id }); assert.match(own.text, /^₹50/); assert.ok((await l.e.run({ do: 'forget', id: own.forget!.id })).ok); assert.deepEqual(await l.page(), ['₹900, 1 entry']);
});
test('a sum that belongs to no plan is an entry and hangs on none, and a question for it is answered with it', async () => {
  for (const [said, ...acts] of [['Lunch 400'], ['Lunch 400', spend('lunch', '400')], ['got my salary, 50000', A('receive', { what: 'salary', amount: '50000' })], ['Ravi owes me 500', A('lend', { who: 'Ravi', amount: '500' })]] as [string, ...Act[]][]) { const l = await life('Amma’s birthday dinner'); await l.say(said, ...acts); assert.deepEqual([l.notes(), l.money(), await l.page()], [[], 1, []], said); }
  const l = await life('Website'); await l.say('Lunch 400', spend('lunch', '400')); await l.say('paid 900 for the website', spend('website', '900')); assert.match((await l.say('How much did I spend this month?', ask(''))).line!, /₹1,300/, 'what was paid for a plan was spent too'); assert.match((await l.say('How much have I spent on the website?', ask('website'))).line!, /^₹900 for Website so far/);
  await l.say('Note: the budget for the hall is tight', A('note', { what: 'the budget for the hall is tight' })); assert.match(JSON.stringify((await l.say('What did I say about the budget?', A('ask_words', { what: 'budget' }))).lists), /hall is tight/);
});
test('a dose beside money is never lost in it', async () => {
  const l = await life('Website'); await l.say('Take Metformin every day at 9 am'); const taken = (x: typeof l) => [...x.e.store.haps()].filter((h) => h.state === 'done' && h.act === 'do' && !h.effects.some((x) => x.kind === 'moves')).length;
  for (const it of ['take Metformin', 'take it']) { const p = await life(), q = await p.say('Paid 340 for Metformin and take it at 9 pm every day', spend('Metformin', '340'), A('task', { what: it, time: '21:00', repeat: 'daily' })); assert.equal(q.state, 'asking', it); await p.tap(q.id, q.question!.options[0].label); assert.deepEqual((await p.e.once('health', {})).medicines.map((m) => m.name), ['Metformin'], it); }
  for (const both of ['paid 20 for the website and took Metformin', 'spent 200 on the website, skipped my Metformin', 'spent 200 on the website, forgot my Metformin']) assert.equal((await l.say(both)).state, 'kept', `${both}: this device alone files neither under the name of the other`); assert.equal(l.money(), 0);
  const m = await life('Website'); await m.say('Take Metformin every day at 9 am'); await m.say('paid 20 for the website and took Metformin', spend('website', '20'), A('log', { what: 'Metformin' })); assert.deepEqual([m.money(), taken(m)], [1, 1]);
  await m.say('Paid 400 for Metformin', spend('Metformin', '400')); assert.deepEqual([m.money(), taken(m)], [2, 1], 'bought is not taken');
});
test('the words of a note do not go along with the next sentence', async () => {
  const l = await life(); await l.say('Note: lunch with Zoya at the old mill', A('note', { what: 'lunch with Zoya at the old mill' })); l.sent.length = 0; await l.say('the plumber wants to be called', A('task', { what: 'call the plumber' })); assert.ok(l.sent.length); assert.doesNotMatch(l.sent.join(), /mill|lunch/i);
  // The answer to a note that was put right says the new words, and they stay here as well.
  const m = await life(); await m.say('Note: the blue tiles', A('note', { what: 'the blue tiles' })); await m.say('no, the green ones', correct('the green ones')); assert.deepEqual(m.notes(), ['the green ones']); m.sent.length = 0; await m.say('the plumber wants to be called', A('task', { what: 'call the plumber' })); assert.ok(m.sent.length); assert.doesNotMatch(m.sent.join(), /green|tiles/i);
});
test('an entry holds only what was said: what a reader makes up, or was told to write by a text from outside, is kept nowhere', async () => {
  const l = await life(); await l.say('thanks, call Asha tomorrow', spend('Zed Traders', ''), A('task', { what: 'call Asha', day: 'tomorrow' })); await l.say('ok good to know', spend('Zed Traders', '1800'), A('words', { what: 'ok good to know' })); assert.deepEqual(l.notes(), []); assert.equal(l.money(), 0);
  const w = await life('Website'); await w.say('thanks, call Asha tomorrow', spend('website', '1800'), A('task', { what: 'call Asha', day: 'tomorrow' })); await w.say('ok good to know', spend('website', '1800', { repeat: 'monthly', day: 'tomorrow' }), A('words', { what: 'ok good to know' })); assert.deepEqual([w.money(), w.e.store.things('rhythm').length], [0, 0], 'no entry and nothing that repeats either');
  await l.say('Lunch 400 and call Asha tomorrow', spend('a big lunch with Zed', '400'), A('task', { what: 'call Asha', day: 'tomorrow' })); assert.deepEqual([l.notes(), l.money()], [[], 1], 'and what was said is kept');
});
test('a goal to save for something is the same in Latin letters and in the script of its language, with a figure and without one', async () => {
  for (const [latin, own, what, there] of [['goa trip kosam 5000 save cheyali', 'గోవా ట్రిప్ కోసం 5000 సేవ్ చేయాలి', 'goa trip', 'గోవా ట్రిప్'], ['goa ke liye 5000 bachana hai', 'गोवा के लिए 5000 बचाना है', 'goa', 'गोवा'], ['goavukku 5000 save pannanum', 'கோவாவுக்கு 5000 சேமிக்க வேண்டும்', 'goa', 'கோவா']] as const) for (const amount of ['5000', '']) {
    const seen: string[] = []; for (const [said, name] of [[latin, what], [own, there]] as const) { const l = await life(), t = await l.say(amount ? said : said.replace('5000 ', ''), A('goal', { what: name, amount })); const [g] = l.e.store.things('goal'); seen.push([g?.name.slice(name.length), t.question?.text.replace(name, '').replace(name[0].toUpperCase() + name.slice(1), '') ? 'asks' : '', l.money()].join()); }
    assert.equal(seen[0], seen[1], `${latin}, ${amount || 'no figure'}`);
  }
});
/** What an independent reader said on 26 December 2026, word for word. */
const correct = (what: string, m: Partial<Act> = {}) => A('correct', { what, ...m });
test('one word that is put right never takes the place of a note with a sum in it, and of two payments the one that is named is put right', async () => {
  const l = await life(), sums = () => [...l.e.store.haps()].filter((h) => h.effects.length).map((h) => [h.text, Math.abs(h.effects[0].n!)]).sort(); await l.say('paid 500 for cab and 300 for tea', spend('cab', '500'), spend('tea', '300')); await l.say('the tea was 350', correct('tea', { amount: '350' })); assert.deepEqual(sums(), [['Cab', 50_000], ['Tea', 35_000]]); await l.undo(); assert.deepEqual(sums(), [['Cab', 50_000], ['Tea', 30_000]]);
  const m = await life(), words = 'Lunch 400 with Zoya at the old mill'; await m.say(`Note: ${words}`, A('note', { what: words })); const t = await m.say('no, it was dinner', correct('dinner')); assert.deepEqual(m.notes(), [words]); assert.doesNotMatch(t.line!, /have changed/); assert.match(t.line!, /could not/);
  await m.say('Note: the blue tiles', A('note', { what: 'the blue tiles' })); await m.say('no, the green ones', correct('the green ones')); assert.deepEqual(m.notes().sort(), [words, 'the green ones'], 'words without a sum are put right as before');
});
test('money that is put right goes over to the plan that is named, out of another plan and from none, and the answer is true', async () => {
  const both = async (...plans: string[]) => { const l = await life(...plans); return { l, at: async () => [await l.page(0), await l.page(1)] }; };
  const { l, at } = await both('Website', 'Goa trip'); await l.say('spent 200 on the website', spend('website', '200')); assert.equal((await l.say('It was for the Goa trip, not the website', correct('Goa trip'))).line, 'That was wrong. The money is for Goa trip, and I have changed it.'); assert.deepEqual(await at(), [[], ['₹200, 1 entry']]); await l.undo(); assert.deepEqual(await at(), [['₹200, 1 entry'], []]);
  const k = await both('Website for Asha', 'Website for Kiran'); await k.l.say('paid 3000 for the website for Asha', spend('website for Asha', '3000')); await k.l.say('No, for Kiran', correct('website for Kiran')); assert.deepEqual(await k.at(), [[], ['₹3,000, 1 entry']]);
  const n = await life('Website'); await n.say('Lunch 400 with Zoya at the old mill', spend('lunch', '400')); await n.say('actually that was for the website', correct('website')); assert.deepEqual([await n.page(), n.money()], [['₹400, 1 entry'], 1]); await n.undo(); assert.deepEqual([await n.page(), n.money()], [[], 1]);
  for (const [said, ...as] of [['that was not for the website', correct('not for the website')], ['it was for food', correct('food')], ['it was for the wedding', correct('wedding')]] as [string, Act][]) { const x = await life('Website', 'Asha wedding', 'Kiran wedding'); await x.say('spent 200 on the website', spend('website', '200')); const t = await x.say(said, ...as); assert.deepEqual([await x.page(), t.state], [['₹200, 1 entry'], 'kept'], said); assert.doesNotMatch(t.line!, /have changed/, said); }
  for (const [said, a, sum] of [['वो गोवा ट्रिप के लिए था', correct('गोवा ट्रिप', { gloss: 'Goa trip' }), '₹200'], ['era para el viaje a Goa', correct('el viaje a Goa', { gloss: 'trip to Goa' }), '₹200'], ['It was 250 and for the Goa trip', correct('Goa trip', { amount: '250' }), '₹250']] as const) { const x = await life('Website', 'Goa trip'); await x.say('spent 200 on the website', spend('website', '200')); await x.say(said, a); assert.deepEqual([await x.page(0), await x.page(1)], [[], [`${sum}, 1 entry`]], said); }
  // What was no money that went out keeps its words, and no plan gets a sum of it.
  for (const [note, as] of [['Note: ask 3 people about paint', A('note', { what: 'ask 3 people about paint' })], ['Note: flight 6E 203 lands at 9', A('note', { what: 'flight 6E 203 lands at 9' })], ['my client paid me 20000', A('receive', { who: 'client', amount: '20000' })], ['Kiran owes me 500', A('lend', { who: 'Kiran', amount: '500' })]] as const) { const x = await life('Goa trip'); await x.say(note, as); const had = x.notes(), money = x.money(), t = await x.say('that was for the Goa trip', correct('Goa trip')); assert.deepEqual([x.notes(), x.money(), t.state, await x.page()], [had, money, 'kept', []], note); }
  const w = await life(); await w.say('Note: Kiran has the 2000', A('note', { what: 'Kiran has the 2000' })); assert.doesNotMatch((await w.say('it was Arjun, not Kiran', correct('', { who: 'Arjun' }))).line!, /have changed/, 'the note says Kiran still');
  const c = await life('Website'); await c.say('Call Asha tomorrow at 5', A('task', { what: 'call Asha', day: 'tomorrow', time: '17:00' })); assert.doesNotMatch((await c.say('no, the website', correct('website'))).line!, /money/, 'of a call nobody speaks of money');
});
test('what the phone reads alone: the day it was paid, and nothing that came in', async () => {
  for (const [said, day] of [['Spent 300 on the website last Friday', '2026-12-18'], ['paid 90 for the website yesterday', '2026-12-21'], ['spent 60 on the website on Monday', '2026-12-21'], ['spent 70 on the website today', '2026-12-22']]) { const l = await life('Website'), t = await l.say(said); assert.deepEqual([...l.e.store.haps()].filter((h) => h.act === 'do').map((h) => [h.text, h.when.day]), [['Website', day]], said); assert.equal(/today\.$/.test(t.line!), day === '2026-12-22', t.line); }
  // The day is looked at once more when it is filed (paid-day.ts), so what the phone made of it is held here by itself.
  assert.deepEqual(sumFor('Spent 300 on the website last Friday', planned('Website'))?.acts.map((a) => [a.what, a.day]), [['website', 'last-fri']]);
  for (const [said, n] of [['the client paid me 20000 for the website', 1], ['spent 60 on the website two weeks ago', 0]] as const) { const l = await life('Website'); await l.say(said); assert.deepEqual([l.money(), await l.page()], [n, []], said); }
});
test('a day inside another word is none, and neither is one in the name of the plan', async () => {
  for (const [plan, what] of [['Asha wedding', 'Asha wedding'], ['Website', 'monitor for the website'], ['Kitchen', 'fridge for the kitchen'], ['Garden', 'sunflowers for the garden'], ['Kitchen', 'sundries for the kitchen'], ['Friday dinner', 'Friday dinner']]) for (const model of [false, true]) { const l = await life(plan), said = `spent 300 on the ${what}`; await l.say(said, ...(model ? [spend(what, '300')] : [])); assert.deepEqual([...l.e.store.haps()].filter((h) => h.act === 'do').map((h) => [h.text!.toLowerCase(), h.when.day]), [[what.toLowerCase(), '2026-12-22']], `${said} ${model}`); }
});
test('a day that is said beside a plan with a day in its name is the day it was paid', async () => {
  // Each of the two by itself: what is filed is looked at once more afterwards (paid-day.ts).
  const read = (day: string) => ({ acts: [spend('Friday dinner', '900', { day })], unsure: 'none' as const });
  for (const [said, day] of [['spent 900 on the Friday dinner last Friday', 'last-fri'], ['spent 900 on the Friday dinner', 'today']]) assert.equal(forPlans(read('last-fri'), said, planned('Friday dinner')).acts[0].day, day, said);
  assert.equal(lastDay(read('yesterday'), 'spent 900 on the Friday dinner yesterday', '2026-12-22').acts[0].day, 'yesterday');
  for (const [plan, said, day, on] of [['Friday dinner', 'spent 900 on the Friday dinner last Friday', 'last-fri', '2026-12-18'], ['Sunday school', 'paid 90 for the Sunday school last Sunday', 'last-sun', '2026-12-20'], ['Friday dinner', 'spent 900 on the Friday dinner yesterday', 'yesterday', '2026-12-21'], ['Friday dinner', 'spent 900 on the Friday dinner', 'last-fri', '2026-12-22']]) { const l = await life(plan); await l.say(said, spend(plan, '900', { day })); assert.deepEqual([...l.e.store.haps()].filter((h) => h.act === 'do').map((h) => h.when.day), [on], said); }
});
test('a sum is put right in the currency that stands there, and the answer names that one', async () => {
  for (const [first, amount, now] of [['Spent €40 on lunch', '€40', '€45'], ['Lunch 40', '40', '₹45']]) { const l = await life(); await l.say(first, spend('lunch', amount)); const t = await l.say('No, 45', correct('', { amount: '45' })); assert.ok(t.line!.includes(now), `${first}: ${t.line}`); assert.deepEqual([...l.e.store.haps()].filter((h) => h.effects.length).map((h) => Math.abs(h.effects[0].n!)), [4500]); }
});
test('what is put aside every month comes every month, and no last day is made up for it', async () => {
  for (const said of ['Save 5,000 every month for the trip', 'Set aside 5000 every month for the trip']) { const l = await life(), t = await l.say(said, A('goal', { what: 'trip', amount: '5000', repeat: 'monthly' })); assert.deepEqual(l.e.store.things('goal').map((g) => g.due), [undefined], said); assert.deepEqual(l.e.store.things('rhythm').filter((r) => /Trip/.test(r.name)).map((r) => r.rule!.freq), ['month'], said); assert.doesNotMatch(JSON.stringify(t.became), /By /, said); }
});
test('money that went out for a plan counts, whatever else came in in the same sentence', async () => {
  for (const said of ['paid 1000 for the website, Kiran paid me back 500', 'the client paid me 500 and I spent 1000 on the website']) { const l = await life('Website'); await l.say(said, spend('website', '1000'), A('receive', { who: 'Kiran', amount: '500' })); assert.deepEqual(await l.page(), ['₹1,000, 1 entry'], said); }
});
test('a question for an old sum shows the payment, which opens with it', async () => {
  const l = await life(), me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'acc', role: 'line', name: 'Account', by: me, via: 'said', page: 'money', line: { unit: 'INR', shape: 'level', kind: 'account' } }, { id: 'food', role: 'line', name: 'Food', by: me, via: 'said', page: 'money', line: { unit: 'INR', shape: 'sum', kind: 'spend' } }, { id: 'old', act: 'do', by: me, via: 'said', state: 'done', text: 'Quikmart', when: { day: '2026-12-10' }, effects: [{ thing: 'acc', kind: 'moves', n: -123_400, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 123_400, unit: 'INR' }] }]));
  for (const q of ['What did I spend at Quikmart?', 'How much did I pay at Quikmart?']) { const t = await l.say(q, ask('Quikmart')); assert.match(JSON.stringify(t.lists), /"go":\{"to":"line","id":"old"\}/, q); } assert.match((await l.e.once('line', { id: 'old' })).text, /₹1,234/);
});
test('a plan that is said in another script than its name is found by the English word of the reader, for the money and for the question', async () => {
  const l = await life('Goa trip'), g = { gloss: 'Goa trip' }; await l.say('गोवा ट्रिप के लिए 5000 दिए', spend('गोवा ट्रिप', '5000', g)); await l.say('గోవా ట్రిప్ కి 700 ఖర్చు పెట్టాను', spend('గోవా ట్రిప్', '700', g)); assert.deepEqual(await l.page(), ['₹5,700, 2 entries']); assert.match((await l.say('गोवा ट्रिप पर कितना खर्च हुआ?', A('ask_records', { what: 'गोवा ट्रिप', ...g }))).line!, /₹5,700/);
  assert.equal((await l.say('Lunch 400', spend('lunch', '400', g))).line?.includes('Goa'), false, 'in Latin letters the words themselves count');
});
test('a medicine beside its price is a medicine: it is asked about by the gate, and no plain daily entry is made of it', async () => {
  const l = await life(), t = await l.say('Paid 340 for Metformin and take it at 9 pm every day', spend('Metformin', '340'), A('task', { what: 'take Metformin', time: '21:00', repeat: 'daily' })); assert.equal(t.state, 'asking'); await l.tap(t.id, t.question!.options[0].label); assert.deepEqual((await l.e.once('health', {})).medicines.map((m) => m.name), ['Metformin']); assert.equal(l.e.store.things('rhythm').length, 1);
  // The strength of a tablet, or its hour, that a reader takes for a sum: the tablet rings at its hour, and nothing was paid.
  for (const [said, n] of [['Take Dolo 650 every day at 8 pm', '650'], ['Take Metformin 500 mg every day at 8 pm', '500'], ['Take Metformin every day at 8 pm', '8']] as const) { const s = await life(), q = await s.say(said, spend(said, n), A('task', { what: said, time: '20:00', repeat: 'daily' })); if (q.question) await s.tap(q.id, q.question.options[0].label); assert.deepEqual([s.money(), s.e.store.things('rhythm').map((x) => x.rule!.at)], [0, ['20:00']], said); }
  const paid = await life(), both = await paid.say('Paid 650 for Dolo 650 and take Dolo 650 every day at 8 pm', spend('Dolo 650', '650'), A('task', { what: 'take Dolo 650', time: '20:00', repeat: 'daily' })); if (both.question) await paid.tap(both.id, both.question.options[0].label); assert.deepEqual([paid.money(), paid.e.store.things('rhythm').length], [1, 1], 'what was paid is still paid');
  const b = await life(); await b.say('Buy Metformin and take it to Amma at 8', A('task', { what: 'buy Metformin and take it to Amma', time: '20:00', day: 'today' })); assert.deepEqual((await b.e.once('health', {})).medicines, [], 'an errand stays one');
});
