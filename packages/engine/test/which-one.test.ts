// "Which one do you mean?": a tap on an answer does all that was said, for every act there is, and the AI is not asked again. And the same when the answer is said. Invented people only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Store } from '@vidura/core';
import { meera, NOW } from '@vidura/core/demo';
import { DOES, type Done } from '../../assistant/src/acting.ts';
import type { Go, Turn } from '../src/api.ts';
import { agreed, demoEngine } from '../src/demo.ts';
import type { Host } from '../src/host.ts';
import { family, items, puts } from './shelf-town.ts';

type Sign = (words: string) => string;
type Play = (sign: Sign) => { acts: Partial<Done>[]; ask?: string; options?: string[]; answers?: true };
const TASKS: Go = { to: 'tasks' };
/** Meera's Thursday. The AI is made up: it finds a line of a list by its words. */
function life() {
  const asked: Record<string, string>[] = []; let next: Play = () => ({ acts: [] });
  const relay = (async (job: string, i: Record<string, string>) => {
    if (job !== 'act') return { ok: false, why: 'late' }; asked.push(i); const rows = [i.screen, i.medicines, i.open, i.goals, i.people?.replaceAll('; ', '\n')].flatMap((t) => (t ?? '').split('\n')).filter((l) => /^[A-Z]\d/.test(l) && !/^Q\d+ asks/.test(l));
    const sign: Sign = (w) => { const r = rows.find((l) => l.includes(w)); assert.ok(r, `"${w}" stands nowhere: ${rows.join(' | ')}`); return r.split(/[ ,]/)[0]; }, { acts, ...more } = next(sign);
    return { ok: true, out: { acts: acts.map((a) => ({ medicine: 'no', ...a })), sure: !more.ask, ...more } };
  }) as never, records = new Store('now', () => NOW * 60_000 + n++); let n = 0; records.join(agreed(meera()).snapshot()); const e = demoEngine({ names: true, relay, records }), me = e.ctx().w.me;
  e.change(() => e.store.commit(me, ([['rao', 'my sister'], ['sen', 'neighbour']] as const).map(([id, text]) => ({ id, role: 'person' as const, name: 'Divya', text, by: me, via: 'said' as const }))));
  const say = async (text: string, play: Play, here: Go = TASKS): Promise<Turn> => { next = play; const t = await e.say(text, here); await e.idle(); return e.once('turn', { id: t.id }) as Promise<Turn>; };
  const tap = async (t: Turn, label: RegExp, play?: Play): Promise<Turn> => { if (play) next = play; const o = t.question?.options.find((x) => label.test(x.label)); assert.ok(o, `no button ${label} among ${t.question?.options.map((x) => x.label).join(', ')}`); await e.run({ do: 'choose', turn: t.id, key: o.key }); await e.idle(); return e.once('turn', { id: t.id }) as Promise<Turn>; };
  return { e, asked, say, tap };
}
const plans = (e: Host, id: string) => [...e.store.haps()].filter((h) => h.thing === id && h.state === 'planned' && !h.gone).map((h) => h.when.start ?? h.when.day), tags = (e: Host, id: string) => e.store.find(id)?.tagWords ?? [];
const haps = (e: Host, words: RegExp) => [...e.store.haps()].filter((h) => h.act === 'do' && !h.gone && words.test(h.text ?? e.store.find(h.thing)?.name ?? '')), things = (e: Host, words: RegExp) => [...e.store.things()].filter((t) => words.test(t.name) && t.state !== 'dropped');

/** For each act: what was said, with two things that fit, which one is tapped, and how one sees that all of it was done. A word says why it is never open which thing is meant. */
type Case = { acts: (s: Sign) => Partial<Done>; also?: (s: Sign) => Partial<Done>[]; tap: RegExp; line?: RegExp; did: (e: Host, t: Turn) => unknown; before?: (l: ReturnType<typeof life>) => Promise<unknown> };
const two = (s: Sign) => [s('Present to the team'), s('Q4 plan')], people = (s: Sign) => [s('my sister'), s('neighbour')];
const moneyTo = (e: Host, n: number) => [...e.store.haps()].some((h) => !h.gone && h.effects.some((f) => Math.abs(f.n ?? 0) === n)), about = (e: Host, words: RegExp) => e.store.find([...e.store.things(), ...e.store.haps()].find((r) => words.test(('name' in r ? r.name : r.text) ?? ''))?.about)?.text;
let medicine = ''; const pills = (s: Sign) => { const all = [s('Zorvex'), s('Calmera')]; medicine = all.join(); return all; };
const withPills = async (l: ReturnType<typeof life>) => { await l.say('Zorvex at 8 and Calmera at 21', () => ({ acts: [{ do: 'task', medicine: 'yes', name: 'Zorvex', times: ['08:00'] }, { do: 'task', medicine: 'yes', name: 'Calmera', times: ['21:00'] }] as Partial<Done>[] })); };
const CASES: Record<Done['do'], Case | string> = {
  move: { acts: (s) => ({ do: 'move', ids: two(s), day: '2026-12-24', time: '15:00' }), tap: /Present/, did: (e) => assert.deepEqual(plans(e, 'present'), ['2026-12-24T15:00']) },
  tag: { acts: (s) => ({ do: 'tag', ids: two(s), what: 'garden' }), tap: /Present/, line: /^Garden is a new tag, and Present to the team is under it now\./, did: (e) => assert.ok(tags(e, 'present').includes('Garden')) },
  done: { acts: (s) => ({ do: 'done', ids: two(s) }), tap: /Present/, did: (e) => assert.equal(e.store.find('present')!.state, 'done') },
  drop: { acts: (s) => ({ do: 'drop', ids: two(s) }), tap: /Present/, did: (e) => assert.equal(e.store.find('present')!.state, 'dropped') },
  forget: { acts: (s) => ({ do: 'forget', ids: two(s) }), tap: /Present/, did: (e) => assert.ok(!e.store.find('present') || e.store.find('present')!.state === 'dropped') },
  correct: { acts: (s) => ({ do: 'correct', ids: two(s), what: 'Present to the board' }), tap: /Present/, did: (e) => assert.equal(e.store.find('present')!.name, 'Present to the board') },
  spend: { acts: (s) => ({ do: 'spend', sum: '431', what: 'Lent back', kind: 'back', ids: people(s) }), tap: /^Divya, my sister$/, did: (e) => assert.ok(moneyTo(e, 43_100)) },
  receive: { acts: (s) => ({ do: 'receive', sum: '432', what: 'Gift', kind: 'apart', ids: people(s) }), tap: /^Divya, my sister$/, did: (e) => assert.ok(moneyTo(e, 43_200)) },
  lend: { acts: (s) => ({ do: 'lend', sum: '433', ids: people(s) }), tap: /^Divya, my sister$/, line: /₹433/, did: (e) => assert.ok(moneyTo(e, 43_300)) },
  borrow: { acts: (s) => ({ do: 'borrow', sum: '434', ids: people(s) }), tap: /^Divya, my sister$/, line: /₹434/, did: (e) => assert.ok(moneyTo(e, 43_400)) },
  task: { acts: (s) => ({ do: 'task', what: 'Buy the blue lamp', day: '2026-12-20', ids: people(s) }), tap: /^Divya, my sister$/, did: (e) => assert.ok(about(e, /blue lamp/)) },
  event: { acts: (s) => ({ do: 'event', what: 'Tea at the lake', day: '2026-12-20', time: '17:00', ids: people(s) }), tap: /^Divya, my sister$/, did: (e) => assert.equal(haps(e, /lake/)[0].when.start, '2026-12-20T17:00') },
  log: { acts: (s) => ({ do: 'log', what: 'Walk by the river', n: 2, unit: 'km', ids: people(s) }), tap: /^Divya, my sister$/, did: (e) => assert.ok(haps(e, /river/).length) },
  track: { acts: (s) => ({ do: 'track', what: 'Chess games', ids: people(s) }), tap: /^Divya, my sister$/, did: (e) => assert.ok(things(e, /chess/i).length) },
  goal: { acts: (s) => ({ do: 'goal', ids: [s('Goa trip'), s('Q4 plan')], sum: '90000', until: '2027-05-01' }), tap: /Goa/, did: (e) => assert.ok([...e.store.things('line')].some((t) => t.target?.value === 9_000_000)) },
  put_in: { acts: (s) => ({ do: 'put_in', ids: [s('Goa trip'), s('Q4 plan')], sum: '435' }), tap: /Goa/, did: (e) => assert.ok(moneyTo(e, 43_500)) },
  take_out: { acts: (s) => ({ do: 'take_out', ids: [s('Goa trip'), s('Q4 plan')], sum: '436' }), tap: /Goa/, did: (e) => assert.ok(moneyTo(e, 43_600)) },
  remember: { acts: (s) => ({ do: 'remember', what: 'Likes violet ink', ids: people(s) }), tap: /^Divya, my sister$/, did: (e) => assert.ok(things(e, /violet ink/).length) },
  avoid: { acts: (s) => ({ do: 'avoid', what: 'walnuts', ids: people(s) }), tap: /^Divya, my sister$/, did: (e) => assert.ok(things(e, /walnuts/).length) },
  note: { acts: (s) => ({ do: 'note', what: 'A violet door', ids: people(s) }), tap: /^Divya, my sister$/, did: (e) => assert.ok(things(e, /violet door/i).length) },
  choice: { acts: (s) => ({ do: 'choice', what: 'Skip it', kind: 'skip', weight: 'everyday', ids: two(s) }), tap: /Present/, did: (_, t) => assert.ok(t.futures?.length || t.line) },
  ask_records: { acts: (s) => ({ do: 'ask_records', kind: 'when', ids: two(s) }), tap: /Present/, line: /Tue 22|Tuesday|11:00/, did: () => 0 },
  ask_words: { acts: (s) => ({ do: 'ask_words', what: 'The trip', ids: people(s) }), tap: /^Divya, my sister$/, did: (_, t) => assert.ok(t.line) },
  ask_known: { acts: (s) => ({ do: 'ask_known', ids: people(s) }), tap: /^Divya, my sister$/, did: (_, t) => assert.ok(t.line || t.go) },
  focus: { acts: (s) => ({ do: 'focus', ids: two(s) }), tap: /Present/, line: /Present/, did: (_, t) => assert.ok(t.change) },
  focus_end: { before: (l) => l.say('Focus on the slides', (s) => ({ acts: [{ do: 'focus', id: s('Present to the team') }] })), acts: (s) => ({ do: 'focus_end', ids: two(s) }), tap: /Present/, did: (_, t) => assert.ok(t.line) },
  focus_more: { before: (l) => l.say('Focus on the slides for 20 minutes', (s) => ({ acts: [{ do: 'focus', id: s('Present to the team'), n: 20, unit: 'min' }] })), acts: (s) => ({ do: 'focus_more', n: 15, unit: 'min', ids: two(s) }), tap: /Present/, did: (_, t) => assert.ok(t.line) },
  worked: { acts: (s) => ({ do: 'worked', n: 2, unit: 'hours', day: '2026-12-16', ids: two(s) }), tap: /Present/, did: (_, t) => assert.ok(t.change) },
  help: { acts: (s) => ({ do: 'help', what: 'fault', ids: two(s) }), tap: /Present/, did: (_, t) => assert.ok(t.line) },
  cannot: 'it names nothing on record', care: 'it opens its page, whatever else was said', foreign: 'nothing of it was read', undo: 'the last thing, and what lies further back is asked by its own button', words: 'a remark is about nothing', answer: 'its sign is a button',
  plan_now: 'about no thing', plan_day: 'about a day', plan_week: 'about a week', week_was: 'about a week', work_hours: 'about hours', app: 'an app goes by its name',
};
const KEPT = /words are kept|kept your words|not sure which|could not change|Which one/i;
for (const act of DOES) {
  const x = CASES[act]; if (typeof x === 'string') continue;
  test(`"${act}", and two fit: the tap does all of it, and nobody is asked again`, async () => {
    const l = life(); await x.before?.(l); const t = await l.say('That one, please', (s) => ({ acts: [x.acts(s)], ask: 'Which one is it?' })), n = l.asked.length; assert.equal(t.state, 'asking', `${t.line}`); assert.equal(t.question!.options.length, 2); assert.ok(!t.change, 'nothing is written before the tap');
    const d = await l.tap(t, x.tap); assert.notEqual(d.state, 'asking', d.question?.text); assert.doesNotMatch(d.line ?? '', KEPT); if (x.line) assert.match(d.line ?? '', x.line); x.did(l.e, d); assert.equal(l.asked.length, n, 'the AI was asked once');
  });
}
for (const [what, acts, line] of [
  ['another hour', (s: Sign) => ({ do: 'move', medicine: 'yes', ids: pills(s), times: ['09:30'] }), /Zorvex.*9:30/], ['a stop', (s: Sign) => ({ do: 'drop', medicine: 'yes', ids: pills(s) }), /Zorvex/], ['taken', (s: Sign) => ({ do: 'done', medicine: 'yes', ids: pills(s), time: '08:05' }), /Zorvex/],
] as [string, (s: Sign) => Partial<Done>, RegExp][]) test(`a medicine, ${what}: nothing changes before the tap, and then it is exactly that one`, async () => {
  const l = life(); await withPills(l); const t = await l.say('the tablet', (s) => ({ acts: [acts(s)], ask: 'Which tablet?' })); assert.equal(t.state, 'asking'); assert.ok(!t.change && medicine); const n = l.asked.length, d = await l.tap(t, /Zorvex/); assert.match(d.line!, line); assert.doesNotMatch(d.line!, KEPT); assert.equal(l.asked.length, n);
});

test('the owner, 2 January 2027: "move this to work", Vidura asks which task, and a tap on the right one. Work stands on it, also where the AI writes as the version before', async () => {
  for (const now of [true, false]) {
    const l = life(); await l.say('Ask about the allowance', () => ({ acts: [{ do: 'task', what: 'Ask about the allowance' }] })); const id = things(l.e, /allowance/)[0].id, text = 'Which task do you mean?', here: Go = { to: 'task', id };
    const t = await l.say('move this to work', (s) => (now ? { acts: [{ do: 'tag', ids: [s('allowance'), s('Present to the team')], what: 'work' }], ask: text } : { acts: [], ask: text, options: ['Ask about the allowance', 'Present to the team'] }), here); assert.equal(t.question!.text, text);
    const d = await l.tap(t, /allowance/, (s) => ({ acts: [{ do: 'move', id: s('allowance'), what: 'Work' }] })); assert.equal(d.line, 'Ask about the allowance is under Work now.'); assert.deepEqual(tags(l.e, id), ['Work']); assert.match(l.asked.at(-1)!.screen, /open now/, 'the page goes along also the second time');
    await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(tags(l.e, id), []);
  }
});
test('"this" on the page of a task is known at once, and the thing that is named too. Nothing is asked', async () => {
  const l = life(), said = async (text: string, play: Play, here: Go) => (await l.say(text, play, here)).line, on: Go = { to: 'task', id: 'present' };
  assert.equal(await said('take Work off this', (s) => ({ acts: [{ do: 'tag', id: s('open now'), what: 'Work', kind: 'none' }] }), on), 'Present to the team is no longer under Work.');
  assert.equal(await said('this is for work', (s) => ({ acts: [{ do: 'tag', id: s('open now'), what: 'work' }] }), on), 'Present to the team is under Work now, and still under Q4 plan.');
  assert.equal(await said('tag this WORK', (s) => ({ acts: [{ do: 'tag', id: s('open now'), what: 'WORK' }] }), on), 'Present to the team is under Work already.');
  assert.equal(await said('move this to the Goa trip', (s) => ({ acts: [{ do: 'tag', id: s('open now'), what: 'goa trip' }] }), on), 'Present to the team is under Goa trip now, and still under Q4 plan and Work.'); assert.deepEqual(l.e.store.find('present')!.linkWords, ['goa'], 'a goal is a tag, and holds which one it is');
  assert.equal(await said('put the blood test under garden', (s) => ({ acts: [{ do: 'tag', id: s('Blood test'), what: 'garden' }] }), { to: 'day', day: '2026-12-17' }), 'Garden is a new tag, and Blood test is under it now.');
  const both = await l.say('move this to Friday, and put it under Garden', (s) => ({ acts: [{ do: 'move', id: s('open now'), day: '2026-12-25' }, { do: 'tag', id: s('open now'), what: 'Garden' }] }), on); assert.ok(tags(l.e, 'present').includes('Garden')); assert.ok(plans(l.e, 'present')[0].startsWith('2026-12-25')); await l.e.run({ do: 'undo', change: both.change! }); assert.ok(!tags(l.e, 'present').includes('Garden')); assert.deepEqual(plans(l.e, 'present'), ['2026-12-22T11:00'], 'one Undo for both');
  await said('move this to Friday', (s) => ({ acts: [{ do: 'move', id: s('open now'), day: '2026-12-18' }] }), on); assert.ok(plans(l.e, 'present')[0].startsWith('2026-12-18')); assert.ok(!tags(l.e, 'present').some((w) => /friday/i.test(w)));
});
test('what has no tags says so and what one can do. Two of one name are asked about, and the tap puts that one on', async () => {
  const l = life(); await l.say('Tea at the lake on Sunday at 5', () => ({ acts: [{ do: 'event', what: 'Tea at the lake', day: '2026-12-20', time: '17:00' }] })); const no = await l.say('put the tea under Garden', (s) => ({ acts: [{ do: 'tag', id: s('Tea at the lake'), what: 'Garden' }] })); assert.match(no.line!, /^Tea at the lake cannot go under Garden: .* Tell me a task for it/); assert.ok(!no.change);
  const t = await l.say('put the presentation under Divya', (s) => ({ acts: [{ do: 'tag', id: s('Present to the team'), what: 'Divya' }] })); assert.deepEqual(t.question!.options.map((o) => o.label), ['Divya', 'Divya, my sister', 'Divya, neighbour']); const d = await l.tap(t, /neighbour/); assert.match(d.line!, /^Present to the team is under Divya now/); assert.deepEqual(l.e.store.find('present')!.linkWords, ['sen']);
});
test('what else was said is done as well: what is certain at once, the rest with the tap, and two open things one after the other', async () => {
  const l = life(), t = await l.say('the lamp for 600, the talk to Thursday at 3, and what now?', (s) => ({ acts: [{ do: 'spend', sum: '600', what: 'Lamp' }, { do: 'move', ids: two(s), day: '2026-12-24', time: '15:00' }, { do: 'plan_now' }] })); assert.match(t.line!, /600.*The rest waits for your answer\./); const d = await l.tap(t, /Present/); assert.deepEqual(plans(l.e, 'present'), ['2026-12-24T15:00']); assert.match(d.line!, /Thu 24/);
  const u = await l.say('this one done and that one off', (s) => ({ acts: [{ do: 'done', ids: two(s) }, { do: 'tag', ids: [s('Blood test'), s('Goa trip')], what: 'Garden' }] })), v = await l.tap(u, /Present/); assert.equal(l.e.store.find('present')!.state, 'done'); assert.equal(v.state, 'asking'); await l.tap(v, /Blood/); assert.deepEqual(tags(l.e, 'bloodtest'), ['Garden']);
});
test('the answer said and not tapped: "the first one" by its place, and the words of the button by themselves. What does not come back needs the tap', async () => {
  const open = async () => { const l = life(); await l.say('move that to work', (s) => ({ acts: [{ do: 'tag', ids: [s('Blood test'), s('Goa trip')], what: 'Work' }], ask: 'Which one?' })); return l; };
  const a = await open(), t = await a.say('the first one', (s) => ({ acts: [{ do: 'answer', id: s('Blood test').startsWith('Q0') ? s('Blood test') : 'Q0a' }], answers: true })); assert.match(a.asked.at(-1)!.screen, /Q0 asks, just now: Which one\?\nQ0a Blood test/); assert.equal(t.line, 'Blood test is under Work now.'); assert.ok(t.change); await a.e.run({ do: 'undo', change: t.change }); assert.deepEqual(tags(a.e, 'bloodtest'), []);
  const b = await open(), n = b.asked.length, u = await b.say('Blood test', () => ({ acts: [] })); assert.equal(u.line, 'Blood test is under Work now.'); assert.equal(b.asked.length, n, 'nothing was sent for it');
  const c = await open(), w = await c.say('the first one, and 600 for a lamp', () => ({ acts: [{ do: 'answer', id: 'Q0a' }, { do: 'spend', sum: '600', what: 'Lamp' }], answers: true })); assert.ok(w.change); assert.deepEqual(tags(c.e, 'bloodtest'), ['Work']); assert.ok(moneyTo(c.e, 60_000));
});
test('what the AI found on no list is looked for here, and offered', async () => {
  const l = life(), t = await l.say('push the presentation to the 24th', () => ({ acts: [{ do: 'move', what: 'Present to the team', day: '2026-12-24' }] })); assert.equal(t.question!.text, 'Do you mean “Present to the team”?'); await l.tap(t, /Present/); assert.ok(plans(l.e, 'present')[0].startsWith('2026-12-24'));
  const none = await l.say('push the xylophone to the 24th', () => ({ acts: [{ do: 'move', what: 'Xylophone', day: '2026-12-24' }] })); assert.match(none.line!, /so nothing has changed\. Tell me its name, or open it/);
});
test('a group called Work and the tag Work: it is asked once, and nothing is shared before the tap', async () => {
  for (const key of ['tag', 'group']) {
    const { t, meera, arjun, all, sid, hers } = await family(); hers.call(sid, 'Work'); t.acts['Draw the plan'] = [{ do: 'task', what: 'Draw the plan' }]; await t.say(meera, 'Draw the plan'); t.acts['move this to work'] = [{ do: 'tag', id: 'T1', what: 'Work' }];
    const a = await t.say(meera, 'move this to work'); assert.deepEqual([a.question?.text, a.question?.options.map((o) => o.label)], ['Is Work your own tag, or the group you share with others?', ['My own tag', 'The group']]); await t.round(...all); assert.deepEqual(await items(arjun), []);
    const d = await meera.e.run({ do: 'choose', turn: a.id, key }); assert.ok(d.ok && d.change, JSON.stringify(d)); await t.round(...all); const own = [...meera.e.store.things('task')].find((x) => x.name === 'Draw the plan')!; assert.deepEqual([own.tagWords ?? [], await items(arjun)], key === 'tag' ? [['Work'], []] : [[], ['Draw the plan']]);
  }
});
test('two things of one name in a group: each is a button, and the tap takes that one', async () => {
  const { t, meera, arjun, all, sid } = await family(); for (const name of ['Gas bill', 'Gas bill']) await puts(meera, sid, name); await t.round(...all);
  t.acts["I'll take the gas bill, then"] = [{ do: 'task', what: 'Gas bill', shared: { how: 'take', things: ['Gas bill'] } }]; const a = await t.say(arjun, "I'll take the gas bill, then"); assert.equal(a.state, 'asking', a.line); assert.equal(new Set(a.question!.options.map((o) => o.label)).size, 2);
  const d = await arjun.e.run({ do: 'choose', turn: a.id, key: a.question!.options[1].key }); assert.ok(d.ok && d.change, JSON.stringify(d)); await t.round(...all); assert.deepEqual(await items(meera), ['Gas bill', 'Gas bill (Arjun)']);
});
