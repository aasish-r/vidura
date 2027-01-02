// What is on the screen goes along with the sentence, so that "this" and "the second one" mean something, and a payment that is there already can be told to be something else. From mails and sentences of invented people to the page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spending, type Thing } from '@vidura/core';
import { gmailReader, readBox } from '@vidura/money';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import type { Done } from '../../assistant/src/acting.ts';
import { SCREEN } from '../../assistant/src/jobs.ts';
import type { Go } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 10, 16, 11, 12);
/** The AI as these tests play it: it finds the line on the page by its words, and gives an act with the sign in front of it. */
interface Ear { asked: Record<string, string>[]; acts: (sign: (words: string) => string) => Partial<Done>[]; fails?: boolean }
const ear = (): Ear => ({ asked: [], acts: () => [{ do: 'words', what: 'x' }] });
const relayOf = (x: Ear) => (async (job: string, input: Record<string, string>) => {
  if (job !== 'act' || x.fails) return { ok: false, why: 'offline' }; x.asked.push(input); const rows = [input.screen, input.open, input.goals, input.medicines].flatMap((t) => (t ?? '').split('\n'));
  const sign = (words: string): string => { const r = rows.find((l) => /^[A-Z]\d/.test(l) && !/ asks/.test(l) && l.includes(words)); if (!r) throw new Error(`"${words}" stands nowhere: ${rows.join(' | ')}`); return r.split(' ')[0]; };
  return { ok: true, out: { acts: x.acts(sign).map((a) => ({ medicine: 'no', ...a })), sure: true } };
}) as never;
const says = async (e: Host, x: Ear, text: string, here: Go, acts: Ear['acts']) => { x.acts = acts; const t = await e.say(text, here); await e.idle(); return t; };
const bell: Go = { to: 'bell' }, pays = async (e: Host) => [...e.store.haps()].filter((h) => h.act === 'do' && !h.gone && h.effects.some((f) => f.kind === 'moves'));
const earned = (e: Host) => [...e.store.haps()].filter((h) => h.state === 'done' && !h.gone).flatMap((h) => h.effects).reduce((n, f) => n + (f.kind === 'moves' && f.thing === 'money-in' ? -f.n! : 0), 0) / 100, spent = (e: Host) => (spending(e.store, '2026-11-01', '2026-11-30').total ?? 0) / 100;
const owes = async (e: Host) => { const v = await e.once('haveOwe', {}); return { have: v.have.map((r) => `${r.name} ${r.right}`), owe: v.owe.map((r) => `${r.name} ${r.right}`) }; };
const came = (n: string, who: string, day = '14-11-26') => mail('hdfc', `Rs.${n} has been credited to your account ending 1111 from ${who} on ${day}.`);
let ref = 600_000_000_000; const went = (n: string, who: string, day = '15-11-26') => mail('hdfc', `Rs.${n} is debited from your account ending 1111 towards VPA *****44@oksample (${who}) on ${day}. UPI transaction reference no.: ${++ref}.`);
/** Meera, and what her bank wrote. */
async function meera(mails: ReturnType<typeof mail>[], o: Partial<Options> = {}): Promise<{ e: Host; x: Ear }> {
  const x = ear(), e = createEngine({ sql: nodeSql(), me: 'me00', clock: () => NOW, random: (k: number) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {}, names: true, relay: relayOf(x), ...o } as unknown as Options), me = e.ctx().w.me;
  e.store.commit(me, [{ ...(e.store.find(me) ?? { id: me, role: 'person', by: me, via: 'said' }), name: 'Meera' } as Thing]); await e.run({ do: 'connect', source: 'mail', on: true }); await e.run({ do: 'connect', source: 'model', on: true });
  const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails }); await e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from: NOW } }); return { e, x };
}

test('"I think this is a loan I took from Sample Finance", under a question about a payment: it is owed and no income, the question is over, and Undo brings all of it back', async () => {
  const { e, x } = await meera([{ ...came('80000.00', 'MEERA RAO'), id: 'mail:19a0c0de00001234' }]); assert.equal((await e.once('bell', {})).questions[0].asks!.mails![0]!.box, ME, 'the link has the address of the mailbox'); assert.equal(earned(e), 80_000); assert.equal((await e.once('bell', {})).questions[0].title, 'Is Meera Rao you?');
  const t = await says(e, x, 'I think this is a loan I took from Sample Finance', bell, (s) => [{ do: 'borrow', id: s('₹80,000'), who: 'Sample Finance' }]), { screen } = x.asked[0];
  assert.match(screen, /^page: bell\nQ1 asks, about S1: Is L\d you\?.*\nS1 L\d, ₹80,000 came in, Sat 14\nQ1a .*\nQ1b /); assert.doesNotMatch(JSON.stringify(x.asked), /Meera|Rao|1111|credited|mail\.example|19a0c0de/i, 'no name of hers, no number of an account, no word of the mail, and neither its id nor the address of the mailbox');
  assert.equal(t.line, 'You owe Sample Finance ₹80,000. The payment of Sat 14 is that loan, and no income.'); assert.equal((await pays(e)).length, 1, 'changed, and not written a second time');
  assert.equal(earned(e), 0); assert.deepEqual((await owes(e)).owe, ['You owe Sample Finance ₹80,000']); assert.deepEqual((await e.once('bell', {})).questions, []);
  await e.run({ do: 'undo', change: t.change! }); assert.equal(earned(e), 80_000); assert.deepEqual((await owes(e)).owe, []); assert.equal((await e.once('bell', {})).questions[0].title, 'Is Meera Rao you?');
});
test('the next mails leave alone what she said of a payment, and ask about the next one', async () => {
  const mails = [came('80000.00', 'MEERA RAO')], { e, x } = await meera(mails); await says(e, x, 'this is a loan from Kiran', bell, (s) => [{ do: 'borrow', id: s('₹80,000'), who: 'Kiran' }]);
  const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails: [...mails, came('500.00', 'MEERA RAO', '16-11-26')] }); await e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from: NOW + 1000 } });
  assert.deepEqual((await owes(e)).owe, ['You owe Kiran ₹80,000']); assert.equal(earned(e), 500); assert.deepEqual((await e.once('bell', {})).questions[0].asks!.shown, ['₹500 from Meera Rao, today']);
});
test('what else people say of a payment: a refund, a gift, a friend who paid back, a flat mate\'s rent, money lent, something sold, a debt paid', async () => {
  const entries: Go = { to: 'entries' }, one = async (m: ReturnType<typeof mail>, text: string, acts: Ear['acts'], before?: (e: Host, x: Ear) => Promise<unknown>) => { const { e, x } = await meera([m]); await before?.(e, x); const n = (await pays(e)).length, t = await says(e, x, text, entries, acts); assert.equal((await pays(e)).length, n, text); return { line: t.line, in: earned(e), out: spent(e), ...await owes(e) }; };
  assert.deepEqual(await one(came('900.00', 'Tea Sample'), 'that is a refund', (s) => [{ do: 'receive', kind: 'refund', id: s('₹900'), what: 'Shopping' }]), { line: '₹900 came back to you. I take it off your spending, and it is no income.', in: 0, out: -900, have: ['HDFC account ending 1111 balance not known'], owe: [] });
  const gift = await one(came('5000.00', 'Asha Sample'), 'a gift from Amma', (s) => [{ do: 'receive', kind: 'apart', id: s('₹5,000'), what: 'Gift from Amma' }]); assert.equal(gift.line, 'Gift from Amma, ₹5,000, Sat 14. I count it as money that came in.'); assert.equal(gift.in, 5000);
  const lent = (e: Host, x: Ear) => says(e, x, 'Lent Kiran 700', { to: 'day', day: '2026-11-16' }, () => [{ do: 'lend', sum: '700', who: 'Kiran' }]), back = await one(came('500.00', 'Kiran Sample'), 'Kiran gave me this back', (s) => [{ do: 'receive', kind: 'back', id: s('₹500'), who: 'Kiran' }], lent);
  assert.equal(back.line, 'Kiran paid back ₹500. I do not count it as income. Kiran still owes you ₹200.'); assert.equal(back.in, 0);
  const rent = await one(came('9000.00', 'Divya Sample'), 'this is Divya\'s half of the rent', (s) => [{ do: 'receive', kind: 'share', id: s('₹9,000'), what: 'Rent' }]); assert.deepEqual([rent.in, rent.out], [0, -9000]);
  const gave = await one(went('1200.00', 'Arjun Sample'), 'I lent this to Arjun', (s) => [{ do: 'lend', id: s('₹1,200'), who: 'Arjun' }]); assert.equal(gave.line, 'Arjun owes you ₹1,200. The payment of Sun 15 is that, and no spending.'); assert.equal(gave.out, 0);
  const sold = await one(came('3000.00', 'Asha Sample'), 'sold my old bike', (s) => [{ do: 'receive', kind: 'apart', id: s('₹3,000'), what: 'Old bike, sold' }]); assert.equal(sold.in, 3000);
  const paid = await one(went('400.00', 'Kiran Sample'), 'paid Kiran back with this', (s) => [{ do: 'spend', kind: 'back', id: s('₹400'), who: 'Kiran' }]); assert.equal(paid.out, 0); assert.match(paid.line!, /^You paid back ₹400 to Kiran\./);
});
test('a loan without a lender is no income, and nobody is invented. Money that went out was not borrowed, and then nothing is changed', async () => {
  const { e, x } = await meera([came('80000.00', 'Asha Sample'), went('50.00', 'Tea Sample')]), t = await says(e, x, 'this is a loan', { to: 'entries' }, (s) => [{ do: 'borrow', id: s('₹80,000') }]); assert.match(t.line!, /^The ₹80,000 of Sat 14 are borrowed, and no income\. Tell me from whom/); assert.equal(earned(e), 0); assert.deepEqual((await owes(e)).owe, []);
  await says(e, x, 'this is a loan', { to: 'entries' }, (s) => [{ do: 'borrow', id: s('₹50'), who: 'Kiran' }]); assert.equal(spent(e), 50);
});
test('an answer in other words is that button, with its Undo, and a sentence about something else leaves the question open', async () => {
  const { e, x } = await meera([came('80000.00', 'MEERA RAO')]); const other = await says(e, x, 'Paid 200 for tea', bell, () => [{ do: 'spend', sum: '200', what: 'Tea' }]); assert.match(other.line!, /200/); assert.equal((await e.once('bell', {})).questions.length, 1);
  const t = await says(e, x, 'that is my other account', bell, () => [{ do: 'answer', id: 'Q1a' }]); assert.equal(t.line, 'Then it is your own money that moved, and no spending.'); assert.equal(earned(e), 0); assert.deepEqual((await e.once('bell', {})).questions, []);
  await e.run({ do: 'undo', change: t.change! }); assert.equal((await e.once('bell', {})).questions.length, 1);
  await says(e, x, 'the money page too', { to: 'track', page: 'money' }, () => [{ do: 'answer', id: 'Q1c' }]); assert.deepEqual((await e.once('bell', {})).questions, []);
  const none = await says(e, x, 'the third', bell, () => [{ do: 'answer', id: 'Q7a' }]); assert.ok(!none.change);
});

/** The example life. */
const life = (o: Partial<Options> = {}): { e: Host; x: Ear } => { const x = ear(); return { x, e: demoEngine({ names: true, relay: relayOf(x), ...o }) }; };
const TODAY = '2026-12-17';
test('a sentence on each page finds what stands there: the day, the week, tasks, a task, a goal, money, its entries, body and a person', async () => {
  const { e, x } = life(), named = (id: string) => { const r = e.store.get(id) as { name?: string } | undefined; return r?.name; };
  const day = await says(e, x, 'move the last one to tomorrow', { to: 'day', day: TODAY }, (s) => [{ do: 'move', id: s('Call'), day: '2026-12-18' }]); assert.ok(day.change); assert.match(x.asked.at(-1)!.screen, /^page: day, Thursday 17 December\n/);
  const week = await says(e, x, 'the run on Saturday is off', { to: 'week', day: TODAY }, (s) => [{ do: 'drop', id: s('Run, 2026-12-19') }]); assert.ok(week.change, 'the week');
  const tasks = await says(e, x, 'the second one is done', { to: 'tasks' }, () => [{ do: 'done', id: x.asked.at(-1)!.screen.split('\n').filter((l) => /^T/.test(l))[1].split(' ')[0] }]); assert.ok(tasks.change, 'tasks');
  const task = await says(e, x, 'move it to Friday', { to: 'task', id: 'present' }, (s) => [{ do: 'move', id: s('open now'), day: '2026-12-25' }]); assert.ok(task.change); assert.equal(e.store.touching('present').find((h) => h.state === 'planned')!.when.day, '2026-12-25');
  await says(e, x, 'why is this so slow?', { to: 'goal', id: 'goa' }, () => [{ do: 'words', what: 'x' }]); assert.match(x.asked.at(-1)!.screen, /\nG\d+ open now\n/); assert.equal(named('goa'), 'Goa trip');
  await says(e, x, 'why is this so high?', { to: 'track', page: 'money' }, () => [{ do: 'words', what: 'x' }]); assert.match(x.asked.at(-1)!.screen, /^page: money\n- .*over the usual.*\nS1 Spending, ₹31,600 in Dec\n/);
  const n = (await pays(e)).length, gone = await says(e, x, 'delete the last one', { to: 'entries' }, (s) => [{ do: 'forget', id: s('Uber') }]); assert.ok(gone.change, gone.line); assert.equal((await pays(e)).length, n - 1); await e.run({ do: 'undo', change: gone.change }); assert.equal((await pays(e)).length, n);
  await says(e, x, 'is that good?', { to: 'track', page: 'body' }, () => [{ do: 'words', what: 'x' }]); assert.match(x.asked.at(-1)!.screen, /G\d+ 64\.1 kg/);
  await says(e, x, 'she likes tea', { to: 'person', id: 'arjun' }, () => [{ do: 'words', what: 'x' }]); assert.match(x.asked.at(-1)!.screen, /^page: person, P\d\nP\d open now/);
});
test('nothing goes by looking, and nothing of a page that is sealed, of keys, of groups, or of the card with how she is called. Apps are not named, and the calendar is not told', async () => {
  const { e, x } = life(); for (const view of ['bell', 'sealed', 'haveOwe', 'health'] as const) await e.once(view, {}); assert.equal(x.asked.length, 0);
  for (const here of [{ to: 'sealed' }, { to: 'devices' }, { to: 'groups' }, { to: 'group', id: 'x' }, { to: 'leaves' }, { to: 'you' }] as Go[]) { await says(e, x, 'what about this', here, () => [{ do: 'words', what: 'x' }]); assert.equal(x.asked.at(-1)!.screen, undefined, here.to); }
  await says(e, x, 'the third one is over', { to: 'card' }, () => [{ do: 'words', what: 'x' }]); assert.doesNotMatch(x.asked.at(-1)!.screen, /madam/);
  e.store.commit('meera', [{ id: 'app:one', role: 'service', name: 'Slack', by: 'meera', via: 'measured' } as Thing]); await says(e, x, 'less of that', { to: 'line', id: 'deep' }, () => [{ do: 'words', what: 'x' }]); assert.doesNotMatch(x.asked.at(-1)!.screen, /Slack/);
  e.store.commit('meera', [{ id: 'cal:1', act: 'do', by: 'meera', via: 'read', state: 'planned', text: 'Secret lunch with Divya', effects: [], from: [{ id: 'calendar', as: 'calendar' }], when: { day: TODAY, start: `${TODAY}T20:00`, minutes: 30 } } as never]);
  await says(e, x, 'move that one', { to: 'day', day: TODAY }, () => [{ do: 'words', what: 'x' }]); assert.doesNotMatch(JSON.stringify(x.asked.at(-1)), /Secret lunch/);
});
test('the page that goes has an end, however long it is, and what is forgotten goes from what was sent', async () => {
  const { e, x } = life(); e.store.commit('meera', Array.from({ length: 200 }, (_, i) => ({ id: `many${i}`, role: 'task', name: `Sort the old papers of box number ${i} in the cellar`, by: 'meera', via: 'said', made: `2026-12-16T10:00`, state: 'open' }) as Thing));
  const t = await says(e, x, 'the first is done', { to: 'tasks' }, () => [{ do: 'words', what: 'x' }]), { screen } = x.asked[0]; assert.ok(screen.length <= SCREEN && screen.length > SCREEN - 300, `${screen.length}`); assert.ok(t);
});
test('on Notes an order is carried out, a note stays word for word, in doubt and without the AI it is a note, and nothing is kept twice', async () => {
  const { e, x } = life(), notes = async () => (await e.once('notes', {})).items, at: Go = { to: 'notes' }, n = (await notes()).length, is = async (w: string) => (await notes()).filter((i) => i.title.toLowerCase().startsWith(w.toLowerCase())).length;
  const gone = await says(e, x, 'delete the last one', at, (s) => [{ do: 'forget', id: s('') }]); assert.ok(gone.change, gone.line); assert.equal((await notes()).length, n - 1); assert.equal(await is('delete'), 0);
  await says(e, x, 'the light on the lake, and nobody there', at, () => [{ do: 'note', what: 'Lake' }]); assert.equal(await is('the light on the lake, and nobody there'), 1);
  const moved = await says(e, x, 'move this to Work', { to: 'note', id: (await notes())[0].id }, (s) => [{ do: 'move', id: s('open now'), what: 'Work' }]); assert.equal(moved.line, 'That note is under Work now.'); assert.deepEqual((await e.once('note', { id: (await notes())[0].id })).tags?.filter((g) => g.on).map((g) => g.name), ['Work']); assert.equal(await is('the light on the lake, and nobody there'), 1, 'its words stay');
  // What the AI takes for nothing it can do, a sentence in another language, and an answer of no form.
  for (const [s, acts] of [['aaj bahut thand hai', [{ do: 'foreign' }]], ['blue, or was it green', []], ['a thing of no form', [{ do: 'dance' }]]] as [string, Partial<Done>[]][]) { await says(e, x, s, at, () => acts); assert.equal(await is(s), 1, s); }
  // Without an answer it is there at once, and is not read once more afterwards.
  x.fails = true; const t = await says(e, x, 'rain again', at, () => []); assert.equal(t.state, 'done'); assert.equal(await is('rain again'), 1); x.fails = false; const asked = x.asked.length; await e.wake(); await e.idle(); assert.equal(x.asked.length, asked); assert.equal(await is('rain again'), 1);
  // A secret stops on the device, and so does a long text, which is a note.
  await says(e, x, 'my card is 4111 1111 1111 1111', at, () => []); await says(e, x, `long ${'words and '.repeat(120)}`, at, () => []); assert.equal(x.asked.length, asked); assert.equal(await is('long words'), 1); assert.equal(await is('my card'), 0);
});
/** Somebody's own records, which are on `sql`, with the yes given and this in the place of the AI. */
const T = 'Rain on the roof all evening', kept = (e: Host) => e.store.things('note').filter((n) => !n.gone).map((n) => n.text);
const own = async (sql: ReturnType<typeof nodeSql>, relay: unknown, yes = true): Promise<Host> => { const e = createEngine({ sql, clock: () => NOW, random: (k: number) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', relay } as unknown as Options); await e.idle(); if (yes) { await e.run({ do: 'connect', source: 'model', on: true }); await e.idle(); } return e; };
const answers = (out: object) => async (job: string) => (job === 'act' ? { ok: true, out } : { ok: false, why: 'offline' }), none = async () => ({ ok: false, why: 'offline' }), heard = answers({ acts: [{ do: 'note', what: 'Rain', medicine: 'no' }], sure: true }), on: Go = { to: 'notes' };
test('a note is there, once and word for word, when the app ends while the AI still thinks, whoever sends it again and whatever the AI says then', async () => {
  for (const relay of [heard, none]) for (const again of [true, false]) {
    const sql = nodeSql(); let asked = false; const one = await own(sql, (job: string) => { asked ||= job === 'act'; return new Promise(() => {}); }); void one.say(T, on, undefined, 'n1'); while (!asked) await new Promise((r) => { setImmediate(r); });
    assert.deepEqual(kept(one), []); const two = await own(sql, relay, false); if (again) await two.say(T, on, undefined, 'n1'); await two.wake(); await two.idle(); assert.deepEqual(kept(two), [T]);
  }
});
test('with the AI there, a note is a note wherever the app was stopped while it was filed: once and whole', async () => {
  let n = 0; for (const relay of [heard, none]) for (let at = 0; ; at++) {
    const sql = nodeSql(), one = await own(sql, relay); let i = 0, dead = false; sql.step = () => { if (dead || i++ === at) { dead = true; throw new Error('power'); } }; await one.say(T, on, undefined, 'n1').catch(() => {}); sql.step = undefined; if (!dead) break;
    const two = await own(sql, relay, false); await two.say(T, on, undefined, 'n1'); await two.idle(); assert.deepEqual(kept(two), [T], `stopped at ${at}`); n++;
  } assert.ok(n > 10, `${n}`);
});
test('whatever goes wrong on Notes while it is read, it is a note, and a secret is none', async () => {
  const e = await own(nodeSql(), async () => { throw new Error('a mistake of ours'); }), t = await e.say(T, on); assert.equal(t.state, 'done'); assert.ok(t.change); assert.deepEqual(kept(e), [T]); await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(kept(e), []);
  await e.say('my card is 4111 1111 1111 1111', on); assert.deepEqual(kept(e), []);
});
test('the AI only asks about what was said on Notes: it stands there as a note until the answer, and what comes of the answer takes its place', async () => {
  const asks = { acts: [], sure: false, ask: 'Is that something to do?', options: ['Yes', 'No, a note'] }, ear = (): { e: Promise<Host>; say(out: object): void } => { let out: object = asks; return { e: own(nodeSql(), async (job: string) => (job === 'act' ? { ok: true, out } : { ok: false, why: 'offline' })), say: (x) => { out = x; } }; }, tasks = (e: Host) => e.store.things('task').filter((x) => !x.gone).map((x) => x.name), task = { acts: [{ do: 'task', what: 'Look at the roof', medicine: 'no' }], sure: true };
  // Nobody answers.
  { const a = ear(), e = await a.e, t = await e.say(T, on); assert.equal(t.question!.text, asks.ask); assert.deepEqual(t.question!.options.map((x) => x.label), asks.options); assert.ok((await e.once('notes', {})).items.some((i) => i.title === T)); }
  // A tap makes a task of it, or leaves it a note, or comes while there is no connection.
  { const a = ear(), e = await a.e, t = await e.say(T, on); a.say(task); await e.run({ do: 'choose', turn: t.id, key: 's1' }); await e.idle(); assert.deepEqual([tasks(e), kept(e)], [['Look at the roof'], []]); }
  { const a = ear(), e = await a.e, t = await e.say(T, on); a.say({ acts: [{ do: 'note', what: 'Rain', medicine: 'no' }], sure: true }); await e.run({ do: 'choose', turn: t.id, key: 's2' }); await e.idle(); assert.deepEqual([tasks(e), kept(e)], [[], [T]]); }
  { const a = ear(), e = await a.e, t = await e.say(T, on); a.say(asks); await e.run({ do: 'choose', turn: t.id, key: 's1' }); await e.idle(); assert.deepEqual([tasks(e), kept(e)], [[], [T]], 'asked once more'); }
  // They say it instead of tapping.
  { const a = ear(), e = await a.e, t = await e.say(T, on); a.say({ ...task, answers: true }); await e.say('yes, a task', { to: 'turn', id: t.id }); await e.idle(); assert.deepEqual([tasks(e), kept(e)], [['Look at the roof'], []]); }
});
test('the hour of a tablet, asked on top of today, is answered in other words, and the bell\'s own choice too', async () => {
  const { e, x } = life(), here: Go = { to: 'day', day: TODAY }; await says(e, x, 'Remind me to take Dolo', here, () => [{ do: 'task', name: 'Dolo', medicine: 'yes' }]);
  const q = await e.once('day', { day: TODAY }); assert.equal(q.asks?.length, 1); { const t = await says(e, x, 'the first one', here, () => [{ do: 'answer', id: 'Q1a' }]); assert.ok(t.line, 'it is said'); assert.ok(!(await e.once('day', { day: TODAY })).asks?.length, 'and over'); }
  const had = (await e.once('bell', {})).questions.filter((y) => y.futures.length).length; assert.ok(had); const t = await says(e, x, 'let it go', bell, () => [{ do: 'answer', id: 'Q1b' }]); assert.ok(t.change, t.line); assert.equal((await e.once('bell', {})).questions.filter((y) => y.futures.length).length, had - 1);
});
