// Asking somebody in a group from a plan that is looked at, with three whole engines, real keys and the server in memory: nothing goes out before Keep, and Undo takes it back from everybody's phone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Out } from '../src/api.ts';
import { family, groups, type Person, type Town } from './shelf-town.ts';
import { SAID, WEDDING, week } from './wedding.ts';

const MON = '2027-02-08', THU = '2027-02-11', FRI = '2027-02-12', on = (n: number) => new Date(Date.parse(MON) + n * 864e5).toISOString().slice(0, 10);
const see = (d: Person, id: string): Promise<Out<'ahead'>> => d.e.once('ahead', { turn: id }) as Promise<Out<'ahead'>>, tap = (d: Person, id: string, key: string) => d.e.run({ do: 'choose', turn: id, key }), home = (v: Out<'ahead'>) => v.lines?.find((x) => x.area === 'home' && x.name === 'School pickup');
/** Her week of the wedding, on the Monday, and the sentence. `but`: what of her records is another. */
async function looks(d: Person, t: Town, but: (r: { id: string }) => object = (r) => r): Promise<string> {
  t.time = Date.parse(`${MON}T08:40:00+05:30`); d.e.store.commit('me', (week() as { id: string }[]).map(but) as never); t.acts[SAID.replace('Asha', 'P1')] = WEDDING.map(({ in: from, to, ...a }) => ({ ...JSON.parse(JSON.stringify(a).replaceAll('Asha', 'P1')), day: on(from ?? 0), ...(to ? { until: on(to) } : {}) }) as never); t.acts.undo = [{ do: 'undo' }];
  const x = await t.say(d, SAID); assert.deepEqual(x.shows, { view: 'ahead', in: { turn: x.id } }, x.line); return x.id;
}
const list = async (d: Person, name?: string) => ((await d.e.shelves())!.all().find((g) => !name || g.name === name)?.items ?? []).map((i) => `${i.name} ${i.day}${i.holder ? `, ${i.holder.me ? 'me' : i.holder.name}` : i.asked ? `, ${i.asked.me ? 'I am' : i.asked.name} asked` : ''}`).sort();
const ASKED = (who: string) => [`School pickup ${THU}, ${who} asked`, `School pickup ${FRI}, ${who} asked`], day = async (d: Person, on: string) => (await d.e.once('day', { day: on as never })).below.find((r) => r.name === 'School pickup');
const keep = async (d: Person, id: string, who = 'Arjun') => { const b = home(await see(d, id))!.ways!.find((w) => w.label.startsWith(`Ask ${who}`))!; assert.ok((await tap(d, id, b.key)).ok); const v = await see(d, id), k = await tap(d, id, v.keep!.key); assert.ok(k.ok && k.change, JSON.stringify(k)); return k; };

test('chosen, nothing goes out; kept, both days stand on Arjun\'s name with their hour and nothing of why; they stay hers until he takes them, and Undo takes them off his phone', async () => {
  const { t, meera, arjun, kiran, all } = await family(), id = await looks(meera, t); let v = await see(meera, id), x = home(v)!; assert.deepEqual(x.ways!.map((w) => [w.label, w.on]), [['Ask Arjun', false], ['Ask Kiran', false]]); assert.equal(v.keep!.label, 'Keep this plan'); assert.match(x.more!, /^Thursday 11 and Friday 12, 15:30\. It goes into The family when you keep the plan/);
  await tap(meera, id, x.ways![0].key); v = await see(meera, id); assert.equal(home(v)!.ways![0].on, true); assert.equal(v.keep!.label, 'Keep this plan and ask Arjun'); await t.round(...all); for (const d of all) assert.deepEqual(await list(d), [], 'nobody hears of it before Keep');
  const k = await tap(meera, id, v.keep!.key); assert.ok(k.ok && k.change); await t.round(...all); assert.deepEqual(await list(arjun), ASKED('I am')); assert.deepEqual(await list(kiran), ASKED('Arjun')); v = await see(meera, id); assert.equal(home(v)!.to, 'Arjun is asked'); assert.equal(home(v)!.ways, undefined); assert.match(home(v)!.more!, /15:30\. It stands in The family, and is yours/); assert.equal((await day(meera, THU))!.note, 'Arjun is asked');
  // All that his phone holds, without the long strings made by dice, in which any short word may stand by chance.
  const his = arjun.sql.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '%words_%' AND name NOT LIKE 'sqlite_%'").map((x) => JSON.stringify(arjun.sql.all(`SELECT * FROM ${x.name}`), (_k, v: unknown) => (v instanceof Uint8Array ? '' : v))).join(' ').replace(/[\w+/:~-]{16,}/g, ' '); assert.match(his, /School pickup/); assert.match(his, /15:30/); assert.doesNotMatch(his, /\b(?:away|plan|off|Jaipur|wedding|Goa|Asha|Divya|40,?000|4000000)\b/i, 'not why, and not the plan'); assert.ok([...meera.e.store.between(THU as never, THU as never)].some((h) => h.thing === 'pickup' && h.state === 'planned'), 'it is hers still');
  // He takes one, and then she sees that; the other is still asked for.
  const u = await meera.e.run({ do: 'undo', change: k.change! }); assert.equal(u.ok, true); assert.doesNotMatch(u.line ?? '', /Arjun/); await t.round(...all); for (const d of all) assert.deepEqual(await list(d), []); assert.equal((await day(meera, THU))!.note, undefined);
  // And it can be kept again, with what was chosen still chosen.
  v = await see(meera, id); assert.equal(v.saved, false); assert.equal(v.keep!.label, 'Keep this plan and ask Arjun'); assert.ok((await tap(meera, id, v.keep!.key)).ok); await t.round(...all); assert.deepEqual(await list(arjun), ASKED('I am'));
});
test('he has taken one day when she takes the plan back: that one stays with him and she is told, the other one goes', async () => {
  const { t, meera, arjun, all } = await family(), id = await looks(meera, t), k = await keep(meera, id); await t.round(...all); const s = (await arjun.e.shelves())!, g = s.all()[0]; s.mark(g.id, g.items.find((i) => i.day === THU)!.id, 'take'); await t.round(...all);
  assert.equal(home(await see(meera, id))!.to, 'Thu 11: Arjun has it, Fri 12: Arjun is asked'); assert.equal((await day(meera, THU))!.note, 'Arjun has it');
  const u = await meera.e.run({ do: 'undo', change: k.change! }); assert.ok(u.ok); assert.match(u.line!, /Arjun has already taken “School pickup, Thursday”, so it stays in The family\. Telling Arjun is up to you\.$/); await t.round(...all); assert.deepEqual(await list(arjun), [`School pickup ${THU}, me`]); assert.deepEqual(await list(meera), [`School pickup ${THU}, Arjun`]);
  assert.match((await see(meera, id)).notes![0], /^Arjun has already taken “School pickup, Thu 11”, so it stays in The family/, 'and it stands on the page');
  // Kept again, he is not asked a second time for what he has.
  await tap(meera, id, (await see(meera, id)).keep!.key); await t.round(...all); assert.deepEqual(await list(arjun), [`School pickup ${THU}, me`, `School pickup ${FRI}, I am asked`]);
});
// The acts are those that the real AI gave for this sentence on 2 January 2027: one for each day.
test('said without a plan, "Ask Arjun to do the school pickup on Thursday and Friday" asks him for both days, leaves nothing on her own list, and one Undo takes both back', async () => {
  const { t, meera, arjun, all } = await family(); t.time = Date.parse(`${MON}T08:40:00+05:30`); const said = 'Ask Arjun to do the school pickup on Thursday and Friday.', act = (day: string) => ({ do: 'task', medicine: 'no', what: 'Ask P1 to do the school pickup', who: 'P1', day, shared: { how: 'ask', asks: 'P1', things: ['School pickup'] } });
  for (const x of [said, ...['P1', 'P2'].map((p) => said.replace('Arjun', p))]) t.acts[x] = [act(THU), act(FRI)].map((a) => JSON.parse(JSON.stringify(a).replaceAll('P1', /P\d/.exec(x)?.[0] ?? 'Arjun'))) as never;
  const x = await t.say(meera, said); assert.equal(x.state, 'done'); assert.match(x.line ?? '', /School pickup, Thu 11 and Fri 12/); await t.round(...all); assert.deepEqual(await list(arjun), ASKED('I am')); assert.equal([...meera.e.store.things('task')].length, 0, 'nothing on her own list');
  assert.ok((await meera.e.run({ do: 'undo', change: x.change! })).ok); await t.round(...all); assert.deepEqual(await list(arjun), []);
});
test('"undo" as a word takes it back too', async () => {
  const { t, meera, arjun, all } = await family(), id = await looks(meera, t); await keep(meera, id); await t.round(...all); assert.equal((await list(arjun)).length, 2); const a = await t.say(meera, 'undo'); assert.equal(a.state, 'done', a.line); await t.round(...all); assert.deepEqual(await list(arjun), []);
});
test('he says no: it is still hers, and her day says so', async () => {
  const { t, meera, arjun, all } = await family(), id = await looks(meera, t); await keep(meera, id); await t.round(...all); const s = (await arjun.e.shelves())!, g = s.all()[0]; for (const i of g.items) s.mark(g.id, i.id, 'give'); await t.round(...all); assert.equal(home(await see(meera, id))!.to, 'still yours'); assert.equal((await day(meera, THU))!.note, 'still yours');
});
test('kept without asking: nobody hears of it, and it is still hers', async () => {
  const { t, meera, arjun, all } = await family(), id = await looks(meera, t), v = await see(meera, id); await tap(meera, id, v.keep!.key); await t.round(...all); assert.deepEqual(await list(arjun), []); assert.equal(home(await see(meera, id))!.to, 'still yours');
});
test('one person in two groups: she chooses in which, and the other group hears nothing; whoever is in none is offered to nobody', async () => {
  const { t, meera, arjun, papa, all } = await groups(), id = await looks(meera, t), ways = home(await see(meera, id))!.ways!.map((w) => w.label); assert.deepEqual(ways, ['Ask Arjun in Flat 402', 'Ask Papa', 'Ask Arjun in Arjun and me']);
  const key = home(await see(meera, id))!.ways![2].key; await tap(meera, id, key); await tap(meera, id, (await see(meera, id)).keep!.key); await t.round(...all); assert.equal((await list(arjun, 'Arjun and me')).length, 2); assert.deepEqual(await list(arjun, 'Flat 402'), []); assert.deepEqual(await list(papa), []);
});
test('without a group there is no such button, and the plan is kept as ever', async () => {
  const { Town } = await import('./shelf-town.ts'), t = new Town(), d = await t.person(), id = await looks(d, t), v = await see(d, id); assert.equal(JSON.stringify(v).includes('Ask '), false); assert.equal(v.keep!.label, 'Keep this plan'); assert.ok((await tap(d, id, v.keep!.key)).ok);
});
test('a pickup that may move by our records, because it was said as something to do, can be asked for too, and she can say that she does it from there; the run is no line for somebody else', async () => {
  const { t, meera, arjun, all } = await family(), id = await looks(meera, t, (r) => (r.id === 'pickup' ? { ...r, give: 'move', tagWords: undefined } : r)), v = await see(meera, id);
  assert.deepEqual(v.lines!.filter((l) => l.name === 'School pickup').map((l) => [l.area, l.ways!.map((w) => w.label)]), [['home', ['Ask Arjun', 'Ask Kiran', 'I can do it there']]], 'one line and no second one'); for (const l of v.lines!.filter((x) => x.name !== 'School pickup')) assert.ok(!l.ways?.some((w) => /^Ask/.test(w.label)), l.name);
  await keep(meera, id); await t.round(...all); assert.deepEqual(await list(arjun), ASKED('I am'));
});
