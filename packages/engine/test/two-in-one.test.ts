// Two matters in one sentence (226). What is done of it is what it was; each act that the AI gives leaves a record, a line, a question or a page, or is named as not done. None goes without a word. Sunday 27 December 2026. Invented people.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { life as begin, type Act, type Life } from './acted.ts';
import type { Turn } from '../src/api.ts';
import { type Reply, replyOf } from '../src/reply.ts';

const WEEK: Act = { do: 'work_hours', on: [1, 2, 3, 4, 5], time: '09:00', end: '17:00' }, LATE: Act = { ...WEEK, end: '19:00', day: '2026-12-28', until: '2027-01-01' };
async function life(): Promise<Life> {
  const l = await begin('2026-12-27T09:00'); await l.say('my tablet at 10', [{ do: 'task', medicine: 'yes', name: 'Metformin', times: ['10:00'] }]); l.to('10:05');
  l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'app:tube', role: 'service', name: 'YouTube', by: 'vidura', via: 'measured' } as never]));
  for (const [s, a] of [['weekdays 9 to 5', WEEK], ['tiles', { do: 'note', what: 'Tiles from Kajaria' }], ['paint', { do: 'note', what: 'Paint is white' }], ['plumber', { do: 'task', what: 'Call the plumber' }], ['gym', { do: 'event', what: 'Gym', day: '2026-12-30', time: '18:00' }]] as [string, Act][]) await l.say(s, [a]); return l;
}
const reply = (l: Life, t: Turn): Reply => replyOf(l.e.store.get(t.id) as never)!, asked = (l: Life, t: Turn): string[] => { const q = reply(l, t).question; return q ? [q, ...q.next ?? []].map((x) => x.text) : []; };
const hours = (l: Life): number[] => l.e.store.between('2027-01-05', '2027-01-05').filter((h) => l.e.store.find(h.thing)?.give === 'hold').map((h) => h.when.minutes!);
/** `is`: the record that it writes. `told`: what the answer says or opens. `or`: how it is named when it was left. */
type Kind = { act: Act; is?: (l: Life) => boolean; told?: (l: Life, t: Turn) => boolean; or?: RegExp };
const line = (x: RegExp) => (_: Life, t: Turn): boolean => x.test(t.line ?? ''), thing = (n: string) => (l: Life): boolean => l.things().includes(n), NOT = (x: string): RegExp => new RegExp(`I have not done this yet: [^.]*${x}[^.]*\\. Say it by itself\\.`), HOURS = NOT('note the (?:hours|longest day)');
const KINDS: Record<string, Kind> = {
  task: { act: { do: 'task', what: 'Buy milk' }, is: thing('Buy milk') }, event: { act: { do: 'event', what: 'Yoga', day: '2026-12-29', time: '07:00' }, is: (l) => l.haps().some((h) => h.text === 'Yoga') }, spend: { act: { do: 'spend', what: 'Lunch', sum: '450' }, is: (l) => l.haps().some((h) => h.effects.some((f) => f.n === -45_000)) },
  note: { act: { do: 'note', what: 'Window is stuck' }, is: thing('Window is stuck') }, words: { act: { do: 'words', what: 'Lovely morning' }, told: line(/./) }, done: { act: { do: 'done', of: 'Call the plumber' }, is: (l) => [...l.e.store.things()].some((t) => t.name === 'Call the plumber' && t.state === 'done') },
  medicine: { act: { do: 'task', medicine: 'yes', name: 'Telma', times: ['20:00'] }, is: thing('Telma') }, dose: { act: { do: 'done', medicine: 'yes', of: 'Metformin' }, is: (l) => l.all('2026-12-27').some((x) => /Metformin done/.test(x)) },
  choice: { act: { do: 'choice', what: 'Dinner out', kind: 'go', day: '2026-12-28' }, told: (l, t) => !!reply(l, t).weigh, or: NOT('weigh “Dinner out”') }, pill: { act: { do: 'choice', what: 'Stop Metformin', of: 'Metformin', kind: 'skip' }, told: line(/pharmacist/), or: NOT('weigh “Stop Metformin”') },
  day: { act: { do: 'ask_records', kind: 'day', day: '2026-12-30' }, told: line(/Gym/), or: NOT('answer your question') }, owed: { act: { do: 'ask_records', kind: 'owed' }, told: line(/Nobody owes you/), or: NOT('answer your question') }, which: { act: { do: 'ask_records', kind: 'medicines' }, told: line(/Metformin, 10:00/), or: NOT('answer your question') }, open: { act: { do: 'ask_records', kind: 'open', what: 'The red bicycle' }, told: line(/You have not told me that/), or: NOT('answer your question about “The red bicycle”') },
  known: { act: { do: 'ask_known' }, told: (_, t) => t.go?.to === 'known', or: NOT('show what I know about you') }, next: { act: { do: 'plan_now' }, told: (_, t) => t.shows?.view === 'whatNow', or: NOT('say what comes next') }, help: { act: { do: 'help', what: 'sleep' }, told: line(/few things worth saying/), or: NOT('show what I can do') }, privacy: { act: { do: 'help', what: 'privacy' }, told: line(/Nobody else sees/), or: NOT('say who sees what you write') }, fault: { act: { do: 'help', what: 'fault' }, told: (l, t) => !!reply(l, t).wrong, or: NOT('look up what went wrong') },
  tiles: { act: { do: 'forget', what: 'Tiles from Kajaria' }, is: (l) => !l.things().includes('Tiles from Kajaria'), told: (l, t) => asked(l, t).some((x) => /forget “Tiles/.test(x)), or: NOT('forget “Tiles from Kajaria”') }, paint: { act: { do: 'forget', what: 'Paint is white' }, is: (l) => !l.things().includes('Paint is white'), told: (l, t) => asked(l, t).some((x) => /forget “Paint/.test(x)), or: NOT('forget “Paint is white”') }, nobody: { act: { do: 'forget', what: 'The zeppelin' }, told: line(/not sure which one/), or: NOT('forget “The zeppelin”') },
  focus: { act: { do: 'focus', what: 'the deck' }, is: (l) => l.haps().some((h) => !!h.focus), or: NOT('“the deck”') }, worked: { act: { do: 'worked', what: 'the site', day: '2026-12-26', n: 2, unit: 'h' }, is: (l) => l.haps().some((h) => h.when.day === '2026-12-26' && h.when.minutes === 120), or: NOT('“the site”') },
  usual: { act: { ...WEEK, time: '08:00', end: '15:00' }, is: (l) => hours(l).includes(420), or: HOURS }, late: { act: LATE, is: (l) => hours(l).includes(600), or: HOURS }, most: { act: { do: 'work_hours', n: 10, unit: 'h' }, is: (l) => l.e.store.find('most-day')?.minutes === 600, told: line(/At most 10 hours|usual day is/), or: HOURS },
  app: { act: { do: 'app', what: 'YouTube', kind: 'takes' }, is: (l) => l.e.store.find('app:tube')?.by === 'me' || l.e.store.writes('app:tube').length > 1, told: line(/YouTube takes your time/), or: NOT('“YouTube”') }, week: { act: { do: 'week_was', day: '2026-11-02', until: '2026-11-08' }, told: line(/on record/), or: NOT('look at that week') }, cannot: { act: { do: 'cannot', kind: 'law' }, told: line(/someone who can answer/) }, wrong: { act: { do: 'task', what: 'Pay the rent', day: '2026-02-31' as never }, told: line(/did not understand “Pay the rent”/) },
  undo: { act: { do: 'undo' }, told: line(/Back as it was: Gym/), or: /Nothing was taken back\./ },
};
const SAID = Object.keys(KINDS), EACH = [...SAID.map((a) => [a]), ...SAID.flatMap((a, i) => SAID.slice(i + 1).map((b, j) => ((i + j) % 2 ? [b, a] : [a, b])))], ask = (l: Life, ks: string[], more: object = {}) => l.asks(ks.join(' and '), ks.map((k) => KINDS[k].act), more);
/** What of it stands on record. */
const stands = (l: Life): string => SAID.filter((k) => KINDS[k].is?.(l)).join(' ');
// What each of them wrote, and what was still there after the one Undo, before any of this was named: "milk focus > focus". Written down with RECORD=1 on the commit before, and only where something was written.
const FILE = new URL('two-in-one.json', import.meta.url), WAS: Record<string, string> = process.env.RECORD ? {} : JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, string>;

test('each of 32 acts by itself, and beside each other one, leaves a record, a line, a question or a page, or is named; what is done, and what the one Undo takes back, is what it was', async () => {
  assert.equal(SAID.length, 32); const bad: string[] = [], now: Record<string, string> = {}; let named = 0;
  for (const ks of EACH) {
    const l = await life(), t = await ask(l, ks), key = ks.join(' + '), gone = ks.filter((k) => !KINDS[k].is?.(l) && !KINDS[k].told?.(l, t) && !KINDS[k].or?.test(t.line ?? '')), twice = ks.filter((k) => (KINDS[k].is?.(l) || (KINDS[k].told?.(l, t) && k !== 'words')) && KINDS[k].or?.test(t.line ?? '') && !KINDS[ks.find((x) => x !== k) ?? k].or?.test(t.line ?? ''));
    if (gone.length) bad.push(`${key}: ${gone} (${t.line} ${asked(l, t)})`); if (twice.length) bad.push(`${key}: ${twice} was done, and is named as left (${t.line})`); if (/not done this yet/.test(t.line ?? '')) named++; if (ks.length === 1 && /not done this yet|waits for your/.test(t.line ?? '')) bad.push(`${key} alone: ${t.line}`);
    const wrote = stands(l); if (t.change) await l.undo(t); if (wrote) now[key] = `${wrote} > ${stands(l)}`; l.e.stop();
  }
  if (process.env.RECORD) { writeFileSync(FILE, `${JSON.stringify(now, null, 0).replaceAll('","', '",\n"')}\n`); return; }
  assert.deepEqual(bad, []); assert.deepEqual(now, WAS); assert.ok(named > 100, `${named}`);
});
test('danger beside anything else is the page alone, and nothing of the rest is done or named', async () => {
  for (const k of SAID) { const l = await life(), was = stands(l), t = await l.asks('x', [KINDS[k].act, { do: 'care' }]); assert.equal(t.state, 'care', k); assert.equal(stands(l), was, k); assert.doesNotMatch(t.line ?? '', /have not done|taken back/); l.e.stop(); }
});
test('of two things to forget both go at once where each is clear, with one Undo for the sentence', async () => {
  for (const more of [[], ['task'], ['spend'], ['dose']]) {
    const l = await life(), t = await ask(l, [...more, 'tiles', 'paint']), has = (n: string) => l.things().includes(n); assert.deepEqual([has('Tiles from Kajaria'), has('Paint is white'), asked(l, t).length], [false, false, 0], `${more}`); assert.match(t.line!, /Tiles from Kajaria.*Paint is white/); assert.doesNotMatch(t.line!, /not done this yet/);
    assert.equal(stands(l), [...more, 'tiles', 'paint'].join(' ')); await l.undo(t); assert.deepEqual([has('Tiles from Kajaria'), has('Paint is white')], [true, true]); assert.equal(stands(l), ''); l.e.stop();
  }
});
test('of two things to forget of which one is asked about, only the first is dealt with, as ever, and the other one is named', async () => {
  const start = async () => { const l = await life(); for (const what of ['Red shirt', 'Blue shirt']) await l.say(what, [{ do: 'note', what }]); await l.say('yoga', [{ do: 'event', what: 'Yoga', on: [2], every: 'week', time: '07:30' }]); return l; }, F = (what: string, more: object = {}): Act => ({ do: 'forget', what, ...more }), TILES = F('Tiles from Kajaria');
  for (const [acts, asks, left] of [
    [[TILES, F('shirt')], 0, 'shirt'], [[F('shirt'), TILES], 1, 'Tiles from Kajaria'], [[F('shirt'), F('Red shirt')], 1, 'Red shirt'], [[TILES, F('Yoga')], 0, 'Yoga'], [[F('Yoga', { day: '2026-12-29' }), F('Yoga', { day: '2027-01-05' })], 1, 'Yoga'],
    [[F('The zeppelin'), TILES], 0, 'Tiles from Kajaria'], [[TILES, F('The zeppelin')], 0, 'The zeppelin'],
  ] as [Act[], number, string][]) {
    const l = await start(), name = JSON.stringify(acts), t = await l.asks('both', acts); assert.equal(asked(l, t).length, asks, `${name}: ${asked(l, t)}`); assert.match(t.line!, NOT(`forget “${left}”`), name); assert.equal(l.things().includes('Tiles from Kajaria'), acts[0] !== TILES, name); assert.ok(l.meds().includes('Metformin 10:00')); if (t.change) { await l.undo(t); assert.ok(l.things().includes('Tiles from Kajaria')); } l.e.stop();
  }
  // Of a medicine it is asked whether it only stops (255), and the mark of today's dose is offered to nobody.
  for (const acts of [[TILES, F('Metformin')], [F('Metformin'), TILES]]) { const l = await start(); await l.say('had it', [{ do: 'done', medicine: 'yes', of: 'Metformin' }]); const t = await l.asks('both', acts); assert.ok(l.meds().length === 1 && l.all('2026-12-27').some((x) => /Metformin done/.test(x)), 'nothing of it goes before the tap'); const q = asked(l, t); assert.ok(q.length ? /by mistake/.test(q.join()) : NOT('forget “Metformin”').test(t.line!), `${q} ${t.line}`); l.e.stop(); }
});
test('two records of one name are two things to forget', async () => {
  const l = await life(); await l.say('calls', [{ do: 'task', what: 'Call Asha', day: '2026-12-28' }]); await l.say('calls', [{ do: 'task', what: 'Call Asha', day: '2026-12-30' }]); const ids = [...l.e.store.things()].filter((t) => t.name === 'Call Asha').map((t) => t.id); assert.equal(ids.length, 2);
  await l.asks('hm', [{ do: 'words', what: 'hm' }]); const signs = l.sent.at(-1)!.input.open.split('\n').filter((x) => x.includes('Call Asha')).map((x) => x.split(' ')[0]); assert.equal(signs.length, 2);
  const t = await l.asks('both calls', signs.map((of) => ({ do: 'forget', of }))); assert.ok(!l.things().includes('Call Asha'), t.line); await l.undo(t); assert.equal(l.things().filter((x) => x === 'Call Asha').length, 2); l.e.stop();
});
test('beside a question of the AI the rest waits for its answer, and what was ruled out is not asked', async () => {
  const l = await life(), t = await ask(l, ['task', 'tiles', 'focus'], { sure: false, ask: 'Which note?', options: ['The paint', 'The tiles'] }); assert.deepEqual(asked(l, t), ['Which note?']); assert.match(t.line!, /Buy milk.*The rest waits for your answer\.$/); await l.tap(t, 's1', [KINDS.paint.act]); assert.deepEqual([asked(l, await l.turn(t.id)), l.things().includes('Tiles from Kajaria'), l.things().includes('Paint is white')], [[], true, false]); l.e.stop();
  const m = await life(), u = await ask(m, ['choice'], { sure: false, ask: 'Which one?', options: ['A', 'B'] }); assert.equal(u.line, undefined, 'one matter alone is what the question is about'); m.e.stop();
});
test('hours for some days alone are the usual ones now, and the answer says so; other hours are told as they were', async () => {
  const m = await life(); assert.match((await m.asks('late', [LATE])).line!, / These are now your usual hours\. That they hold only until Fri 1 Jan I cannot keep yet\.$/); m.e.stop();
  for (const day of ['2026-12-27', '2027-01-11'] as never[]) { const n = await life(); assert.equal((await n.asks('from then on', [{ ...WEEK, on: undefined, time: '10:00', end: '18:00', day }])).line, 'Work, Monday to Friday, 10:00 to 18:00.', 'a day alone is no end'); n.e.stop(); }
  const l = await life(); assert.equal((await l.asks('usual', [{ ...WEEK, end: '18:00' }])).line, 'Work, Monday to Friday, 09:00 to 18:00.'); l.e.stop();
});
test('the same thing given twice is one thing, and is not named as left', async () => {
  for (const k of SAID) { const l = await life(), t = await ask(l, [k, k]); assert.doesNotMatch(t.line ?? '', /not done this yet|Nothing was taken back/, k); assert.ok(KINDS[k].is?.(l) || KINDS[k].told?.(l, t), `${k}: ${t.line}`); l.e.stop(); }
  const l = await life(), t = await l.asks('the tiles, those tiles', [KINDS.tiles.act, { do: 'forget', what: 'Tiles' }]); assert.doesNotMatch(t.line!, /not done this yet/); l.e.stop();
  const m = await life(), u = await m.asks('by name and by sign', [{ do: 'choice', what: 'Gym', kind: 'skip' }, { do: 'choice', of: 'Gym', kind: 'skip' }]); assert.doesNotMatch(u.line ?? '', /not done this yet/); m.e.stop();
  // What differs is no second time of the same.
  const n = await life(); assert.match((await n.asks('takes, no, useful', [KINDS.app.act, { ...KINDS.app.act, kind: 'useful' }])).line!, NOT('“YouTube”')); n.e.stop();
});
test('of three stretches of hours the one that found no place is named by its hours', async () => {
  const l = await life(), t = await l.asks('9 to 11, 12 to 14, 15 to 18', [{ ...WEEK, end: '11:00' }, { ...WEEK, time: '12:00', end: '14:00' }, { ...WEEK, time: '15:00', end: '18:00' }]); assert.match(t.line!, /09:00 to 11:00 and 12:00 to 14:00\. I have not done this yet: note the hours 15:00 to 18:00\. Say it by itself\.$/); l.e.stop();
});
