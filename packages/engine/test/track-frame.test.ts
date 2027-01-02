// Track as it is drawn, from the first day (#184): every page keeps its frame with no records, with one, with two and with months. Nothing in it is an example, and no figure and no point is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoEngine } from '../src/demo.ts';
import { createEngine } from './ai.ts';

/** Wednesday 16 December, in the morning. */
async function told(...all: string[]) {
  let t = Date.parse('2026-12-16T09:00:00+05:30'); const e = createEngine({ clock: () => (t += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) }); await e.run({ do: 'connect', source: 'model', on: false });
  for (const s of all) { t += 60_000; const x = await e.say(s); assert.equal(x.state, 'done', `${s}: ${x.line ?? x.question?.text}`); } return e;
}
type Page = 'goals' | 'money' | 'body' | 'time';
const PAGES: Page[] = ['goals', 'money', 'body', 'time'], cards = async (e: Awaited<ReturnType<typeof told>>, page: Page) => (await e.once('track', { page })).groups.flatMap((g) => g.cards), points = (k: { drawing?: { lived: unknown[][] } }) => k.drawing?.lived.flat().length;

test('with no records every page of Track has its frame: the four words, the months, now, and lanes with nothing on them', async () => {
  const e = await told(); for (const page of PAGES) {
    const v = await e.once('track', { page }); assert.deepEqual([v.page, v.pages], [page, PAGES]); assert.deepEqual(v.frame.months.map((m) => m.text), ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar']); assert.ok(v.frame.now > 0.3 && v.frame.now < 0.6); if (page === 'money' || page === 'body') assert.match(v.line!, page === 'money' ? /^Tell me what [^\d]+$/ : /^Your phone already knows your last thirty days\.$/); else assert.equal(v.line, undefined);
    for (const k of v.groups.flatMap((g) => g.cards)) { assert.equal(k.empty, true, k.name); if (page !== 'time') assert.deepEqual([k.value, points(k), k.drawing!.path], ['nothing yet', 0, undefined], k.name); }
  }
  const names = async (p: Page) => (await cards(e, p)).map((k) => k.name); assert.deepEqual([await names('goals'), await names('money'), await names('body')], [[], ['Spending', 'Put away'], ['Weight', 'Sleep', 'Steps']]);
  assert.deepEqual((await e.once('track', { page: 'money' })).rows.map((r) => r.name), ['Every entry', 'What you have and what you owe']); assert.deepEqual((await e.once('track', { page: 'body' })).rows.map((r) => [r.name, r.note]), [['Health record', 'Nothing yet']]);
  // Nobody has seen any of the last seven days. Deep work and screen time are for whoever asks for them.
  assert.deepEqual(await cards(e, 'time'), []); const { week } = await e.once('timeWeek', {}), { phone } = await e.once('time', {}); assert.deepEqual([week.days.length, week.kinds.map((k) => [k.label, k.text])], [7, [['Not known', '168h']]]); assert.equal(phone!.ask, true);
  const all = JSON.stringify(await Promise.all(PAGES.map(async (page) => ({ ...await e.once('track', { page }), past: undefined })))); assert.doesNotMatch(all, /[₹$]\s?0|"0|deep work|screen time|cycle|loan/i); e.stop();
});
test('one reading is a dot on Now, two are joined, and the lanes beside it wait', async () => {
  const e = await told('Weight 72 kg', 'Paid 340 for lunch'), of = async (p: Page, name: string) => (await cards(e, p)).find((k) => k.name === name)!;
  for (const [p, name] of [['body', 'Weight'], ['money', 'Spending']] as const) { const k = await of(p, name); assert.deepEqual([points(k), k.empty], [1, undefined], name); assert.equal(k.drawing!.lived[0][0].x, k.drawing!.now, name); } assert.deepEqual((await cards(e, 'body')).map((k) => [k.name, !!k.empty]), [['Weight', false], ['Sleep', true], ['Steps', true]]);
  const { id } = (await of('body', 'Weight')).go as { id: string }, page = await e.once('line', { id }); assert.equal(points(page), 1); assert.doesNotMatch(page.text, /so far|needs/); e.stop();
  const two = demoEngine(); two.change(() => two.store.commit('meera', [{ id: 'calm', role: 'line', name: 'Calm', by: 'meera', via: 'said', page: 'body', line: { unit: 'min', shape: 'mean', kind: 'body' } }, ...['14', '16'].map((d) => ({ id: `c${d}`, act: 'do', by: 'meera', via: 'said', state: 'done', when: { day: `2026-12-${d}` }, effects: [{ thing: 'calm', kind: 'reads', n: 20, unit: 'min' }] }))] as never)); const k = (await two.once('track', { page: 'body' })).groups.flatMap((g) => g.cards).find((x) => x.id === 'calm')!; assert.deepEqual([k.drawing!.lived.length, points(k)], [1, 2], 'one stroke through both');
});
test('with months of records nothing waits and nothing is added: the four words lead to what stands there', async () => {
  const e = demoEngine(); for (const page of PAGES) { const v = await e.once('track', { page }); assert.deepEqual(v.pages, PAGES); for (const k of v.groups.flatMap((g) => g.cards)) assert.equal(k.empty, undefined, k.name); } assert.deepEqual((await e.once('track', { page: 'money' })).groups[0].cards.map((k) => k.name), ['Spending', 'Put away', 'Car loan']);
});
test('Goals holds goals and nothing else: a line stands there when it serves a goal or has an aim of its own (the owner, 27 December)', async () => {
  const e = await told('Weight 72 kg', 'Paid 340 for lunch', 'Slept 11 to 6', 'Count my headaches'); assert.deepEqual((await e.once('track', { page: 'goals' })).groups, []); const me = e.ctx().w.me, w = e.store.things('line').find((t) => t.name === 'Weight')!;
  e.change(() => e.store.commit(me, [{ ...w, target: { value: 68_000, by: '2027-02-28', since: '2026-12-16' } }] as never)); assert.deepEqual((await cards(e, 'goals')).map((k) => [k.name, k.drawing!.target!.day, k.drawing!.path!.length]), [['Weight', '28 Feb', 2]]); assert.ok((await cards(e, 'body')).some((k) => k.name === 'Weight'), 'and on its own page as before'); e.stop();
});
test('money keeps its two lanes beside a fund that serves a goal', async () => {
  const e = await told('Paid 340 for lunch', 'Save 5000 for a trip'); assert.deepEqual((await cards(e, 'money')).map((k) => k.name), ['Spending', 'Put away']); assert.ok((await cards(e, 'goals')).length); e.stop();
});
test('a goal has its three parts from the first day, and an empty one says what will stand there', async () => {
  const e = await told(); e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'g', role: 'goal', name: 'Learn to swim', by: e.ctx().w.me, via: 'said' }] as never)); const v = await e.once('goal', { id: 'g' }); assert.deepEqual([v.cards, v.todo, v.given, v.line], [[], [], [], undefined]); for (const x of [v.yet?.cards, v.yet?.todo, v.yet?.given]) assert.ok(x && !/\d/.test(x)); e.stop();
  assert.equal((await demoEngine().once('goal', { id: 'goa' })).yet, undefined);
});
test('a line that nobody has filled has its frame, and its target if there is one, on its own page', async () => {
  const e = await told(), me = e.ctx().w.me; e.change(() => e.store.commit(me, [{ id: 'swim', role: 'line', name: 'Swimming', by: me, via: 'said', page: 'body', line: { unit: 'min', shape: 'mean' }, target: { value: 60, by: '2027-02-28', since: '2026-12-16' } }] as never));
  const v = await e.once('line', { id: 'swim' }); assert.deepEqual([v.drawing!.lived, v.drawing!.path, v.drawing!.target!.day], [[], undefined, '28 Feb']); assert.match(v.text, /Nothing on it yet\. The first figure you tell me is its first point\.$/); e.stop();
});
