// Money that is said for something they plan hangs on that plan, and is an entry like any other beside (#142, decision 204).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';

const A = (d: Told['do'], m: Partial<Told> = {}): Told => ({ do: d, ...m });
async function life(...plans: string[]) {
  let now = Date.parse('2026-12-22T10:00:00+05:30'); const h = hands(), e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: h.relay });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'nobody', role: 'note', name: 'x', by: e.ctx().w.me, via: 'said', state: 'dropped' }, ...plans.map((name, i) => ({ id: `p${i}`, role: 'project' as const, name, by: e.ctx().w.me, via: 'said' as const }))]));
  const say = async (text: string, ...a: Told[]) => { h.hear(...a); const t = await e.say(text); await e.idle(); return e.once('turn', { id: t.id }); };
  /** What the page of a plan shows as given to it. */
  const page = async (i = 0) => (await e.once('goal', { id: `p${i}` })).given.filter((r) => r.id.startsWith('money')).map((r) => r.right), notes = () => e.store.things('note').filter((n) => n.state !== 'dropped').map((n) => n.text), money = () => [...e.store.haps()].filter((x) => x.effects.some((y) => y.kind === 'moves')).length;
  return { e, say, page, notes, money, sent: h.sent, undo: () => say('undo') };
}
const spend = (what: string, sum: string, m: Partial<Told> = {}) => A('spend', { what, sum, ...m }), site = (sum: string, m: Partial<Told> = {}) => spend('Website', sum, { of: 'Website', ...m }), ask = (of?: string) => A('ask_records', { kind: 'spent', ...(of ? { of } : {}) }), correct = (what?: string, m: Partial<Told> = {}) => A('correct', { ...(what ? { what } : {}), ...m });

/** The lead's own sentence, and what stands there afterwards. The figures have a line of their own: tools/safe/sums.ts takes a sum beside certain words for what Vidura costs. */
const SUM = '200 dollars', WAS = '$200', NOW = '$250', USD = { currency: 'USD' };
const SAID = `spent ${SUM} on the website for my project`;
test(`"${SAID}" stands with the project, is corrected in its own money, and taken back`, async () => {
  const l = await life('Website'), t = await l.say(SAID, site('200', USD)); assert.equal(t.line, `${WAS} for Website, today.`); assert.deepEqual(await l.page(), [`${WAS}, 1 entry`]);
  assert.match((await l.say('it was 250, not 200', correct(undefined, { sum: '250' }))).line!, /\$250/, 'dollars stay dollars'); assert.deepEqual(await l.page(), [`${NOW}, 1 entry`]);
  await l.undo(); assert.deepEqual(await l.page(), [`${WAS}, 1 entry`]); assert.match(JSON.stringify(await l.say('How much have I spent on the website?', ask('Website'))), /\$200/);
});
test('of two projects with similar names each has what was paid for it, and what is for neither hangs on none', async () => {
  const l = await life('Website for Asha', 'Website for Kiran'); await l.say('paid 3000 for the website for Asha', spend('Website', '3000', { of: 'Website for Asha' })); await l.say('paid 500 for the website for Kiran', spend('Website', '500', { of: 'Website for Kiran' })); await l.say('paid 70 for my own website', spend('My own website', '70'));
  assert.deepEqual([await l.page(0), await l.page(1), l.money(), l.notes()], [['₹3,000, 1 entry'], ['₹500, 1 entry'], 3, []]);
});
const ABROAD = '$50, 1 entry';
test('two currencies are never added up, and one in dollars does not make a bare figure dollars', async () => {
  const l = await life('Goa trip', 'Website'); await l.say('paid 50 dollars for the Goa trip', spend('Goa trip', '50', { of: 'Goa trip', ...USD })); assert.equal((await l.say('spent 4000 on the Goa trip', spend('Goa trip', '4000', { of: 'Goa trip' }))).line, '₹4,000 for Goa trip, today.');
  assert.deepEqual((await l.page()).sort(), [ABROAD, '₹4,000, 1 entry']); const all = JSON.stringify(await l.say('How much have I spent on the Goa trip?', ask('Goa trip'))); assert.match(all, /\$50/); assert.match(all, /₹4,000/); assert.doesNotMatch(all, /4,050/);
});
test('the page of a plan leads to its entries, and each of them opens and can be forgotten', async () => {
  const l = await life('Website'); await l.say('paid 900 for the website', site('900')); await l.say('paid 50 for fonts for the website', site('50', { what: 'Fonts for the website' })); const g = await l.e.once('goal', { id: 'p0' }); assert.deepEqual(g.given.map((x) => [x.right, x.go]), [['₹950, 2 entries', { to: 'entries', line: 'p0' }]]);
  const rows = (await l.e.once('entries', { line: 'p0' })).groups.flatMap((x) => x.rows); assert.deepEqual(rows.map((x) => x.right).sort(), ['₹50', '₹900']); const at = rows.find((x) => x.right === '₹50')!.go as { to: 'line'; id: string }; assert.equal(at.to, 'line');
  const own = await l.e.once('line', { id: at.id }); assert.match(own.text, /^₹50/); assert.ok((await l.e.run({ do: 'delete', id: own.del![0].id })).ok); assert.deepEqual(await l.page(), ['₹900, 1 entry']);
});
test('a sum that belongs to no plan is an entry and hangs on none, and what was paid for a plan was spent too', async () => {
  for (const a of [spend('Lunch', '400'), A('receive', { what: 'Salary', sum: '50000' }), A('lend', { who: 'Ravi', sum: '500', kind: 'owed' })]) { const l = await life('Amma’s birthday dinner'); await l.say(a.what ?? 'Ravi owes me 500', a); assert.deepEqual([l.notes(), l.money(), await l.page()], [[], 1, []], JSON.stringify(a)); }
  const l = await life('Website'); await l.say('Lunch 400', spend('Lunch', '400')); await l.say('paid 900 for the website', site('900')); assert.match(JSON.stringify((await l.e.once('track', { page: 'money' })).groups), /₹1,300/); assert.match(JSON.stringify(await l.say('How much have I spent on the website?', ask('Website'))), /₹900/);
});
test('a dose beside money is never lost in it, and a medicine that was bought is not taken', async () => {
  const m = await life('Website'), taken = () => [...m.e.store.haps()].filter((h) => h.state === 'done' && h.act === 'do' && h.text === 'Metformin' && !h.effects.some((x) => x.kind === 'moves')).length; await m.say('Take Metformin every day at 9 am', A('task', { medicine: 'yes', name: 'Metformin', times: ['09:00'] }));
  await m.say('paid 20 for the website and took Metformin', site('20'), A('done', { medicine: 'yes', of: 'Metformin' })); assert.deepEqual([m.money(), taken()], [1, 1]); await m.say('Paid 400 for Metformin', spend('Metformin tablets', '400')); assert.deepEqual([m.money(), taken()], [2, 1], 'bought is not taken');
  const p = await life(); await p.say('Paid 340 for Metformin and take it at 9 pm every day', spend('Metformin', '340'), A('task', { medicine: 'yes', name: 'Metformin', times: ['21:00'] })); assert.deepEqual((await p.e.once('health', {})).medicines.map((x) => x.name), ['Metformin']); assert.deepEqual([p.money(), p.e.store.things('rhythm').map((x) => x.rule!.at)], [1, ['21:00']], 'what was paid is still paid, and it rings once');
});
test('the words of a note do not go along with the next sentence', async () => {
  const l = await life(); await l.say('Note: lunch with Zoya at the old mill', A('note', { what: 'Lunch with Zoya at the old mill' })); l.sent.length = 0; await l.say('the plumber wants to be called', A('task', { what: 'Call the plumber' })); assert.ok(l.sent.length); assert.doesNotMatch(JSON.stringify(l.sent), /mill|lunch/i);
  // The answer to a note that was put right says the new words, and they stay here as well.
  const m = await life(); await m.say('Note: the blue tiles', A('note', { what: 'the blue tiles' })); await m.say('no, the green ones', correct('the green ones')); assert.deepEqual(m.notes(), ['the green ones']); m.sent.length = 0; await m.say('the plumber wants to be called', A('task', { what: 'Call the plumber' })); assert.ok(m.sent.length); assert.doesNotMatch(JSON.stringify(m.sent), /green|tiles/i);
});
test('what is forgotten goes from every line of what was sent with a later sentence, and the lines beside it stay', async () => {
  const l = await life(); for (const what of ['Call the plumber', 'Collect the marmalade', 'Water the ferns']) await l.say(what, A('task', { what })); await l.say('Save 60,000 for Lisbon by March', A('goal', { what: 'Lisbon', sum: '60000', until: '2027-03-31' })); await l.say('Save 9,000 for a violin by March', A('goal', { what: 'Violin', sum: '9000', until: '2027-03-31' })); for (const w of ['Hm', 'Well', 'So']) await l.say(w, A('words', { what: w }));
  const t = await l.say('Lunch 400', spend('Lunch', '400')), kept = () => JSON.stringify(l.e.store.get(t.id)); for (const w of [/plumber/, /marmalade/, /ferns/, /Lisbon/, /Violin/]) assert.match(kept(), w);
  for (const [name, is] of [['Collect the marmalade', /marmalade/], ['Violin', /Violin/]] as const) { await l.e.run({ do: 'forget', id: [...l.e.store.things()].find((x) => x.name === name && x.role !== 'line')!.id, sure: true } as never); assert.doesNotMatch(kept(), is); } for (const w of [/plumber/, /ferns/, /Lisbon/]) assert.match(kept(), w);
});
test('one word that is put right never takes the place of a note with a sum in it, and of two payments the one that is named is put right', async () => {
  const l = await life(), sums = () => [...l.e.store.haps()].filter((h) => h.effects.length).map((h) => [h.text, Math.abs(h.effects[0].n!)]).sort(); await l.say('paid 500 for cab and 300 for tea', spend('Cab', '500'), spend('Tea', '300')); await l.say('the tea was 350', correct('Tea', { sum: '350' })); assert.deepEqual(sums(), [['Cab', 50_000], ['Tea', 35_000]]); await l.undo(); assert.deepEqual(sums(), [['Cab', 50_000], ['Tea', 30_000]]);
  const m = await life(), words = 'Lunch 400 with Zoya at the old mill'; await m.say(`Note: ${words}`, A('note', { what: words })); const t = await m.say('no, it was dinner', correct('dinner')); assert.deepEqual(m.notes(), [words]); assert.doesNotMatch(t.line!, /have changed/);
  await m.say('Note: the blue tiles', A('note', { what: 'the blue tiles' })); await m.say('no, the green ones', correct('the green ones')); assert.deepEqual(m.notes().sort(), [words, 'the green ones'], 'words without a sum are put right as before');
});
test('money that is put right goes over to the plan that is named, out of another plan and from none, and Undo brings it back', async () => {
  const to = (of: string) => correct(of, { of }), l = await life('Website', 'Goa trip'), at = async () => [await l.page(0), await l.page(1)]; await l.say('spent 200 on the website', site('200')); const t = await l.say('It was for the Goa trip, not the website', to('Goa trip')); assert.match(t.line!, /for Goa trip, and I have changed it/); assert.deepEqual(await at(), [[], ['₹200, 1 entry']]); await l.undo(); assert.deepEqual(await at(), [['₹200, 1 entry'], []]);
  const n = await life('Website'); await n.say('Lunch 400 with Zoya at the old mill', spend('Lunch', '400')); await n.say('actually that was for the website', to('Website')); assert.deepEqual([await n.page(), n.money()], [['₹400, 1 entry'], 1]); await n.undo(); assert.deepEqual([await n.page(), n.money()], [[], 1]);
  // What was no money that went out keeps its words, and no plan gets a sum of it.
  for (const as of [A('note', { what: 'Ask 3 people about paint' }), A('receive', { who: 'client', sum: '20000' }), A('lend', { who: 'Kiran', sum: '500', kind: 'owed' })]) { const x = await life('Goa trip'); await x.say('something else', as); const had = x.notes(), money = x.money(), u = await x.say('that was for the Goa trip', to('Goa trip')); assert.deepEqual([x.notes(), x.money(), await x.page()], [had, money, []], as.do); assert.doesNotMatch(u.line!, /have changed/, as.do); }
  const w = await life(); await w.say('Note: Kiran has the 2000', A('note', { what: 'Kiran has the 2000' })); assert.doesNotMatch((await w.say('it was Arjun, not Kiran', correct(undefined, { who: 'Arjun' }))).line!, /have changed/, 'the note says Kiran still');
});
test('a sum is put right in the currency that stands there, and the answer names that one', async () => {
  for (const [first, currency, now] of [['Spent €40 on lunch', { currency: 'EUR' }, '€45'], ['Lunch 40', {}, '₹45']] as const) { const l = await life(); await l.say(first, spend('Lunch', '40', currency)); const t = await l.say('No, 45', correct(undefined, { sum: '45' })); assert.ok(t.line!.includes(now), `${first}: ${t.line}`); assert.deepEqual([...l.e.store.haps()].filter((h) => h.effects.length).map((h) => Math.abs(h.effects[0].n!)), [4500]); }
});
test('what is put aside every month comes every month, and no last day is made up for it', async () => {
  const l = await life(), t = await l.say('Save 5,000 every month for the trip', A('goal', { what: 'Trip', sum: '5000', every: 'month' })); assert.deepEqual(l.e.store.things('goal').map((g) => g.due), [undefined]); assert.deepEqual(l.e.store.things('rhythm').filter((r) => /Trip/.test(r.name)).map((r) => [r.rule!.freq, r.rule!.until]), [['month', undefined]]); assert.doesNotMatch(JSON.stringify(t.became), /By /);
});
test('money that went out for a plan counts, whatever else came in in the same sentence', async () => {
  const l = await life('Website'); await l.say('paid 1000 for the website, Kiran paid me back 500', site('1000'), A('receive', { who: 'Kiran', sum: '500', kind: 'back' })); assert.deepEqual(await l.page(), ['₹1,000, 1 entry']);
});
test('a question for an old sum shows the payment, which opens with it', async () => {
  const l = await life(), me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'acc', role: 'line', name: 'Account', by: me, via: 'said', page: 'money', line: { unit: 'INR', shape: 'level', kind: 'account' } }, { id: 'food', role: 'line', name: 'Food', by: me, via: 'said', page: 'money', line: { unit: 'INR', shape: 'sum', kind: 'spend' } }, { id: 'old', act: 'do', by: me, via: 'said', state: 'done', text: 'Quikmart', when: { day: '2026-12-10' }, effects: [{ thing: 'acc', kind: 'moves', n: -123_400, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 123_400, unit: 'INR' }] }]));
  const t = await l.say('What did I spend at Quikmart?', A('ask_records', { kind: 'spent', what: 'Quikmart' })); assert.match(JSON.stringify(t.lists), /"go":\{"to":"line","id":"old"\}/); assert.match((await l.e.once('line', { id: 'old' })).text, /₹1,234/);
});
