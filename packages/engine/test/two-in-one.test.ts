// Two matters in one sentence (226): "What is certain is written, also when one part has to be asked." Every act that the AI gives leaves a record, a line, a question or a page, or is named as not done. None goes without a word. Sunday 27 December 2026. Invented people.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { life as begin, type Act, type Life } from './acted.ts';
import type { Turn } from '../src/api.ts';
import { type Reply, replyOf } from '../src/reply.ts';

const WEEK: Act = { do: 'work_hours', on: [1, 2, 3, 4, 5], time: '09:00', end: '17:00' }, LATE: Act = { ...WEEK, end: '19:00', day: '2026-12-28', until: '2027-01-01' };
async function life(): Promise<Life> {
  const l = await begin('2026-12-27T09:00'); await l.say('my tablet at 10', [{ do: 'med_set', name: 'Metformin', times: ['10:00'] }]); l.to('10:05');
  l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'app:tube', role: 'service', name: 'YouTube', by: 'vidura', via: 'measured' } as never]));
  for (const [s, a] of [['weekdays 9 to 5', WEEK], ['tiles', { do: 'note', what: 'Tiles from Kajaria' }], ['paint', { do: 'note', what: 'Paint is white' }], ['plumber', { do: 'task', what: 'Call the plumber' }], ['gym', { do: 'event', what: 'Gym', day: '2026-12-30', time: '18:00' }]] as [string, Act][]) await l.say(s, [a]); return l;
}
const reply = (l: Life, t: Turn): Reply => replyOf(l.e.store.get(t.id) as never)!, asked = (l: Life, t: Turn): string[] => { const q = reply(l, t).question; return q ? [q, ...q.next ?? []].map((x) => x.text) : []; };
const hours = (l: Life, day: string): string[] => l.e.store.between(day, day).filter((h) => l.e.store.find(h.thing)?.give === 'hold' && h.state === 'planned').map((h) => `${h.when.start!.slice(11)} ${h.when.minutes}`);
/** Everything on record but the sentences, and the day's hours as they are worked out. */
const stands = (l: Life): string => JSON.stringify([[...l.e.store.things()].map((t) => [t.id, t.name, t.state, t.rule, t.text]), l.haps().map((h) => [h.id, h.state, h.when, h.effects]), ['2026-12-28', '2026-12-31', '2027-01-05'].map((d) => hours(l, d))].map((x) => (x as unknown[]).map((y) => JSON.stringify(y)).sort()));
type Kind = { act: Act; /** What is there when it was done. */ did: (l: Life, t: Turn) => boolean; /** How it is named when it was not. */ or?: RegExp; /** It writes nothing that an Undo of this sentence brings back. */ apart?: true };
const line = (x: RegExp) => (_: Life, t: Turn): boolean => x.test(t.line ?? ''), thing = (n: string) => (l: Life): boolean => l.things().includes(n), NOT = (x: string): RegExp => new RegExp(`I have not done this yet: [^.]*${x}`);
const KINDS: Record<string, Kind> = {
  task: { act: { do: 'task', what: 'Buy milk' }, did: thing('Buy milk') }, event: { act: { do: 'event', what: 'Yoga', day: '2026-12-29', time: '07:00' }, did: (l) => l.haps().some((h) => h.text === 'Yoga') }, spend: { act: { do: 'spend', what: 'Lunch', sum: '450' }, did: (l) => l.haps().some((h) => h.effects.some((f) => f.n === -45_000)) },
  note: { act: { do: 'note', what: 'Window is stuck' }, did: thing('Window is stuck') }, words: { act: { do: 'words', what: 'Lovely morning' }, did: line(/./) }, done: { act: { do: 'done', of: 'Call the plumber' }, did: (l) => [...l.e.store.things()].some((t) => t.name === 'Call the plumber' && t.state === 'done') },
  medicine: { act: { do: 'med_set', name: 'Telma', times: ['20:00'] }, did: (l, t) => t.medicines?.rows[0].now.name === 'Telma' && !l.things().includes('Telma') }, dose: { act: { do: 'med_taken', of: 'Metformin' }, did: (l) => l.all('2026-12-27').some((x) => /Metformin done/.test(x)) },
  choice: { act: { do: 'choice', what: 'Dinner out', kind: 'go', day: '2026-12-28' }, did: (l, t) => !!reply(l, t).weigh, or: NOT('weigh “Dinner out”') }, pill: { act: { do: 'choice', what: 'Stop Metformin', of: 'Metformin', kind: 'skip' }, did: line(/pharmacist/) },
  day: { act: { do: 'ask_records', kind: 'day', day: '2026-12-30' }, did: line(/Gym/) }, owed: { act: { do: 'ask_records', kind: 'owed' }, did: line(/owes? you|nothing is open|No one|Nobody/i) }, which: { act: { do: 'ask_records', kind: 'medicines' }, did: line(/Metformin, 10:00/) }, open: { act: { do: 'ask_records', kind: 'open', what: 'The red bicycle' }, did: line(/You have not told me that/), or: NOT('answer your question about “The red bicycle”') },
  known: { act: { do: 'ask_known' }, did: (_, t) => t.go?.to === 'known', or: NOT('show what I know about you') }, next: { act: { do: 'plan_now' }, did: (_, t) => t.shows?.view === 'whatNow', or: NOT('say what comes next') }, help: { act: { do: 'help', what: 'sleep' }, did: line(/few things worth saying/), or: NOT('show what I can do') }, privacy: { act: { do: 'help', what: 'privacy' }, did: line(/Nobody else sees/) }, fault: { act: { do: 'help', what: 'fault' }, did: (l, t) => !!reply(l, t).wrong, or: NOT('look up what went wrong') },
  tiles: { act: { do: 'forget', what: 'Tiles from Kajaria' }, did: (l, t) => asked(l, t).some((x) => /forget “Tiles/.test(x)), or: NOT('forget “Tiles from Kajaria”') }, paint: { act: { do: 'forget', what: 'Paint is white' }, did: (l, t) => asked(l, t).some((x) => /forget “Paint/.test(x)), or: NOT('forget “Paint is white”') }, nobody: { act: { do: 'forget', what: 'The zeppelin' }, did: line(/I know of no The zeppelin/), or: NOT('forget “The zeppelin”') },
  focus: { act: { do: 'focus', what: 'the deck' }, did: (l) => l.haps().some((h) => !!h.focus) }, worked: { act: { do: 'worked', what: 'the site', day: '2026-12-26', n: 2, unit: 'h' }, did: (l) => l.haps().some((h) => h.when.day === '2026-12-26' && h.when.minutes === 120) },
  usual: { act: { ...WEEK, time: '08:00', end: '15:00' }, did: (l) => hours(l, '2027-01-05').join() === '08:00 420' }, late: { act: LATE, did: (l) => hours(l, '2026-12-31').join() === '09:00 600' }, most: { act: { do: 'work_hours', n: 10, unit: 'h' }, did: (l) => l.e.store.find('most-day')?.minutes === 600 },
  app: { act: { do: 'app', what: 'YouTube', kind: 'takes' }, did: line(/YouTube takes your time/) }, week: { act: { do: 'week_was', day: '2026-11-02', until: '2026-11-08' }, did: line(/on record/) }, cannot: { act: { do: 'cannot', kind: 'law' }, did: line(/./) }, wrong: { act: { do: 'task', what: 'Pay the rent', day: '2026-02-31' as never }, did: line(/did not understand “Pay the rent”/) },
  undo: { act: { do: 'undo' }, did: line(/Back as it was: Gym|Nothing was taken back/), apart: true },
};
const SAID = Object.keys(KINDS), ask = (l: Life, ks: string[], more: object = {}) => l.asks(ks.join(' and '), ks.map((k) => KINDS[k].act), more);
/** Whatever became of neither. */
const lost = (l: Life, t: Turn, ks: string[]): string[] => ks.filter((k) => !KINDS[k].did(l, t) && !KINDS[k].or?.test(t.line ?? ''));

test('of two matters in one sentence each leaves a record, a line, a question or a page, or is named, in whichever order; one Undo takes back all of it', async () => {
  const bad: string[] = []; let pairs = 0, named = 0, undone = 0;
  for (const [i, a] of SAID.entries()) for (const b of SAID.slice(i + 1)) {
    pairs++; const ks = pairs % 2 ? [a, b] : [b, a], l = await life(), was = stands(l), t = await ask(l, ks), gone = lost(l, t, ks); if (gone.length) bad.push(`${ks.join(' + ')}: ${gone} (${t.line} ${asked(l, t)})`); if (/have not done this yet/.test(t.line ?? '')) named++;
    if (!ks.includes('medicine') && l.e.store.things('rhythm').some((x) => x.name === 'Telma')) bad.push(`${ks}: a medicine nobody confirmed`);
    if (t.change && !ks.some((k) => KINDS[k].apart)) { undone++; await l.undo(t); if (stands(l) !== was) bad.push(`${ks.join(' + ')}: one Undo leaves something (${t.line})`); } l.e.stop();
  }
  assert.deepEqual(bad, []); assert.equal(pairs, SAID.length * (SAID.length - 1) / 2); assert.ok(named > 20 && undone > 150, `${named} ${undone}`);
});
test('danger beside anything else is the page alone, and nothing of the rest is done', async () => {
  for (const k of SAID) { const l = await life(), was = stands(l), t = await l.asks('x', [KINDS[k].act, { do: 'care' }]); assert.equal(t.state, 'care', k); assert.equal(stands(l), was, k); assert.doesNotMatch(t.line ?? '', /have not done/); l.e.stop(); }
});
test('two things to forget are asked one after the other: the first yes leaves the second standing, and a yes to both leaves neither, nor its name', async () => {
  const l = await life(), t = await ask(l, ['tiles', 'paint']); assert.deepEqual(asked(l, t), ['Shall I forget “Tiles from Kajaria”?', 'Shall I forget “Paint is white”?']); assert.ok(l.things().includes('Tiles from Kajaria'), 'nothing goes before the tap');
  await l.tap(t, 'f1'); let v = await l.turn(t.id); assert.ok(!l.things().includes('Tiles from Kajaria')); assert.ok(l.things().includes('Paint is white')); assert.equal(v.question?.text, 'Shall I forget “Paint is white”?'); assert.doesNotMatch(JSON.stringify(reply(l, v)), /Kajaria/);
  await l.tap(v, 'f1'); v = await l.turn(t.id); assert.ok(!l.things().includes('Paint is white')); assert.equal(v.question, undefined); assert.doesNotMatch(JSON.stringify(reply(l, v)), /Paint/); l.e.stop();
  const m = await life(), u = await ask(m, ['tiles', 'paint']); await m.tap(u, 'leave'); assert.equal((await m.turn(u.id)).question?.text, 'Shall I forget “Paint is white”?'); await m.tap(u, 'f1'); assert.ok(m.things().includes('Tiles from Kajaria') && !m.things().includes('Paint is white')); m.e.stop();
  // One that waits behind another is forgotten on its own page meanwhile: its name goes from the question too.
  const n = await life(), w = await ask(n, ['tiles', 'paint']); await n.e.run({ do: 'forget', id: n.e.store.things('note').find((x) => x.name === 'Paint is white')!.id }); assert.doesNotMatch(JSON.stringify(reply(n, w)), /Paint is white/); n.e.stop();
});
test('what one sentence made in several changes goes back together, by the button or by word, and comes back together', async () => {
  for (const by of ['tap', 'word'] as const) { const l = await life(), was = stands(l), t = await ask(l, ['task', 'late', 'focus']), is = stands(l); assert.notEqual(is, was); const counts = reply(l, t).counts!; assert.equal(counts.length, 3);
    if (by === 'word') { const u = await l.asks('undo', [{ do: 'undo' }]); assert.match(u.line!, /^Back as it was: .*more\.$/); assert.equal(stands(l), was); } else { const d = await l.undo(t); assert.equal(stands(l), was); await l.undo(d); assert.equal(stands(l), is, 'and the Undo is taken back whole'); } l.e.stop(); }
  // A question that was answered later is a change of its own, and goes back by itself.
  const l = await life(), t = await l.asks('lunch and a Kiran', [KINDS.task.act, KINDS.focus.act, { do: 'spend', what: 'Dinner', sum: '900' }, { do: 'lend', who: 'Zoya', sum: '300' }]), was = stands(l); await l.tap(t, 'part'); const v = await l.turn(t.id); await l.undo(v); assert.equal(stands(l).includes('Zoya'), was.includes('Zoya')); assert.ok(l.things().includes('Buy milk')); l.e.stop();
});
test('beside a question of the AI the rest is done, and when the answer is read the AI hears what was done, in its own words', async () => {
  const l = await life(), t = await ask(l, ['task', 'focus', 'paint'], { sure: false, ask: 'Which Kiran?', options: ['From school', 'From work'] }); assert.deepEqual(asked(l, t), ['Which Kiran?', 'Shall I forget “Paint is white”?']); assert.ok(KINDS.focus.did(l, t));
  await l.tap(t, 's1', [{ do: 'note', what: 'Kiran from school' }]); assert.match(l.sent.at(-1)!.input.before, /Of it this is written down already, so do not give it again: Buy milk; focus the deck; forget Paint is white\. Vidura asked: Which Kiran\?/); assert.equal(l.haps().filter((h) => h.focus).length, 1); assert.equal((await l.turn(t.id)).question?.text, 'Shall I forget “Paint is white”?'); l.e.stop();
});
test('each question has its own answer, and the first choice alone is weighed', async () => {
  const l = await life(), t = await ask(l, ['owed', 'day', 'which']); assert.match(t.line!, /Nobody owes.*Wednesday: .*Gym.*On record: Metformin/); const u = await l.asks('two', [KINDS.choice.act, { do: 'choice', what: 'The play', kind: 'go', day: '2026-12-29' }]); assert.match(u.line!, NOT('weigh “The play”')); assert.doesNotMatch(u.line!, /weigh “Dinner/); l.e.stop();
});
test('hours with an end hold on those days alone: the usual ones stay, one Undo takes them back, and the answer says until when', async () => {
  const l = await life(), on = (d: string) => hours(l, d).join(), t = await l.asks('this week until 7', [LATE]); assert.equal(t.line, 'Work, Monday to Friday, 09:00 to 19:00, from Mon 28 until Fri 1 Jan. Your usual hours stay as they are.'); assert.deepEqual(['2026-12-28', '2027-01-01', '2027-01-04'].map(on), ['09:00 600', '09:00 600', '09:00 480']); assert.equal(l.e.store.things('rhythm').filter((x) => x.give === 'hold').length, 1);
  await l.undo(t); assert.equal(on('2026-12-28'), '09:00 480'); await l.asks('tomorrow until 7', [{ do: 'work_hours', time: '09:00', end: '19:00', day: '2026-12-28' }]); assert.deepEqual(['2026-12-28', '2026-12-29'].map(on), ['09:00 600', '09:00 480'], 'one day alone');
  const s = await l.asks('Saturday 10 to 1', [{ do: 'work_hours', time: '10:00', end: '13:00', day: '2027-01-02', until: '2027-01-02' }]); assert.match(s.line!, /only Sat 2 Jan/); assert.deepEqual(['2027-01-02', '2027-01-09'].map(on), ['10:00 180', ''], 'a day on which they never work');
  const far = await l.asks('until June', [{ ...LATE, until: '2027-06-01' }]); assert.match(far.line!, /up to three months\. Nothing has changed/); assert.equal(on('2027-01-05'), '09:00 480'); l.e.stop();
});
test('usual hours that are said after that leave the days that were told by themselves, also where nothing was usual yet', async () => {
  const l = await life(), on = (d: string) => hours(l, d).join(); await l.asks('late', [LATE]); l.to('2026-12-29T09:00'); const t = await l.asks('from now on 8 to 4', [{ ...WEEK, time: '08:00', end: '16:00' }]); assert.deepEqual(['2026-12-28', '2026-12-29', '2027-01-01', '2027-01-04'].map(on), ['09:00 600', '09:00 600', '09:00 600', '08:00 480']); await l.undo(t); assert.deepEqual(['2026-12-29', '2027-01-04'].map(on), ['09:00 600', '09:00 480']);
  await l.asks('from 11 January 10 to 6', [{ ...WEEK, time: '10:00', end: '18:00', day: '2027-01-11' }]); assert.deepEqual(['2027-01-08', '2027-01-11'].map(on), ['09:00 480', '10:00 480']); await l.asks('at most 9', [{ do: 'work_hours', n: 9, unit: 'h' }]); assert.equal(l.e.store.find('most-day')?.minutes, 540, 'nobody works twice a day because other hours begin in January'); assert.match(l.sent.at(-1)!.input.hours, /09:00 to 17:00/);
  await l.asks('Friday short', [{ ...WEEK, on: [1, 2, 3, 4] }, { ...WEEK, on: [5], end: '13:00' }]); assert.deepEqual(['2027-01-07', '2027-01-08', '2027-01-01'].map(on), ['09:00 480', '09:00 240', '09:00 600']); l.e.stop();
  const n = await begin('2026-12-27T09:00'); assert.equal((await n.asks('late', [LATE])).line, 'Work, Monday to Friday, 09:00 to 19:00, from Mon 28 until Fri 1 Jan.'); assert.deepEqual([hours(n, '2026-12-30'), hours(n, '2027-01-05')], [['09:00 600'], []]); await n.asks('usually 9 to 5', [WEEK]); assert.deepEqual([hours(n, '2026-12-30'), hours(n, '2027-01-05')], [['09:00 600'], ['09:00 480']]); n.e.stop();
});
