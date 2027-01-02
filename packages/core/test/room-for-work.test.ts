// Days fall away in a full week: what is promised comes before them, what nobody waits for goes back, and what does not fit is said with its hours. The week is the one of the drawing "The wedding week", 8 February 2027.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Ahead, keepAhead, lookAhead, type Said, type Wanted } from '../src/look-ahead.ts';
import { IST } from '../src/meera.ts';
import type { Day, Rec, Wall } from '../src/schema.ts';
import { Store } from '../src/store.ts';
import { instant } from '../src/time.ts';

const by = 'me', made = '2027-02-07T09:00' as Wall, D = (n: number): Day => `2027-02-${String(n).padStart(2, '0')}`, NOW = instant('2027-02-08T08:40', IST), base = { by, via: 'said' as const, made };
const task = (id: string, name: string, minutes: number, due?: number): Rec => ({ ...base, id, role: 'task', name, tagWords: ['Work'], state: 'open', minutes, ...(due ? { due: { day: D(due) } } : {}) }) as Rec;
const plan = (id: string, n: number, at: string, minutes: number, k = 1): Rec => ({ by, via: 'said', id: `plan:${id}:${k}`, act: 'do', thing: id, state: 'planned', effects: [{ thing: id, kind: 'serves', n: minutes, unit: 'min' }], when: { day: D(n), start: `${D(n)}T${at}`, minutes } }) as Rec;
const fixed = (id: string, text: string, n: number, at: string, minutes: number): Rec => ({ by, via: 'said', id, act: 'do', text, state: 'planned', give: 'fixed', effects: [], when: { day: D(n), start: `${D(n)}T${at}`, minutes } }) as Rec;
const hours: Rec = { ...base, id: 'work', role: 'rhythm', name: 'Work', tagWords: ['Work'], give: 'hold', state: 'open', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: D(8), at: '09:00', minutes: 480 } } as Rec;
const WEEK: Rec[] = [hours, fixed('meet', 'Meetings', 8, '09:00', 480),
  task('launch', 'Launch page', 720, 12), plan('launch', 9, '09:00', 180, 1), plan('launch', 10, '09:00', 180, 2), plan('launch', 11, '12:00', 210, 3), plan('launch', 12, '09:00', 150, 4),
  task('invoices', 'Invoices', 180), plan('invoices', 9, '13:00', 180), task('pricing', 'Pricing notes', 180), plan('pricing', 10, '13:00', 180),
  ...[9, 10].flatMap((n) => [fixed(`lunch${n}`, 'Lunch', n, '12:00', 60), fixed(`late${n}`, 'Standup', n, '16:00', 60)]), fixed('call', 'Team call', 11, '11:00', 60)];
const week = (more: Rec[] = [], without: string[] = []): Store => { const s = new Store('test', () => NOW * 60_000); s.commit(by, [...WEEK.filter((r) => !without.includes(r.id) && !more.some((m) => m.id === r.id)), ...more]); return s; };
const AWAY: Wanted = { id: 'trip', name: 'Jaipur', off: true, at: [11, 12].map((n) => ({ start: `${D(n)}T09:00` as Wall, minutes: 480 })) };
const look = (s: Store, said?: Said): Ahead => lookAhead({ s, now: NOW, zone: IST, me: by }, [AWAY], said);
const says = (a: Ahead): string[] => a.moved.map((m) => `${m.name}: ${+m.from.day.slice(8)} > ${m.to ? `${+m.to.day.slice(8)} ${m.to.start?.slice(11)}` : 'out'}${m.late ? ` late ${m.late}` : ''}${m.short ? ` short ${m.short}` : ''}${m.forward ? ` [${m.forward.pieces.map((p) => `${+p.start.slice(8, 10)} ${p.start.slice(11)} ${p.minutes}`).join(', ')}]` : ''}`);
const stands = (s: Store, id: string): string[] => s.between(D(8), D(28)).filter((h) => h.thing === id && h.act === 'do' && h.state === 'planned').map((h) => `${+h.when.day.slice(8)} ${h.when.start!.slice(11)} ${h.when.minutes}`).sort((x, y) => +x.split(' ')[0] - +y.split(' ')[0] || (x < y ? -1 : 1));

test('two days off: the launch page is ready on Wednesday, and the two small tasks that nobody waits for stand on Monday 15', () => {
  const a = look(week()); assert.deepEqual(says(a), ['Launch page: 12 > 10 13:00 [9 13:00 180, 10 13:00 180]', 'Invoices: 9 > 15 09:00', 'Pricing notes: 10 > 15 12:00']);
  assert.equal(a.moved[0].forward!.minutes, 360); assert.equal(a.moved[0].promised, D(12)); assert.deepEqual(a.clash.map((x) => x.name), ['Team call']);
});
test('kept, the launch page still has its twelve hours and every record once, and one Undo brings the old week back', () => {
  const s = week(), was = ['launch', 'invoices', 'pricing'].map((x) => stands(s, x)), ch = keepAhead(s, by, look(s));
  assert.deepEqual(stands(s, 'launch'), ['9 09:00 180', '9 13:00 180', '10 09:00 180', '10 13:00 180']); assert.deepEqual([stands(s, 'invoices'), stands(s, 'pricing')], [['15 09:00 180'], ['15 12:00 180']]);
  for (const h of s.between(D(8), D(28)).filter((x) => x.thing === 'launch' && x.state === 'planned')) assert.equal((h.effects[0] as { n: number }).n, h.when.minutes);
  s.undo(ch.at, by); assert.deepEqual(['launch', 'invoices', 'pricing'].map((x) => stands(s, x)), was);
});
test('free hours are enough: nothing else moves', () => assert.deepEqual(says(look(week([], ['invoices', 'plan:invoices:1', 'pricing', 'plan:pricing:1']))), ['Launch page: 12 > 10 13:00 [9 13:00 180, 10 13:00 180]']));
test('it does not fit: as much as goes comes before the days off, it says how many hours are missing and how late it is, and another promise never moves by itself', () => {
  const a = look(week([task('pricing', 'Pricing notes', 180, 10)])); assert.match(says(a).join(' | '), /^Launch page: 12 > 15 \d\d:00 late 3 short 180 \[9 13:00 180, 15 09:00 180\]/); assert.ok(a.moved.every((m) => m.id !== 'plan:pricing:1'));
});
test('promised for the Monday after, and Monday is full: it comes before the days off', () => {
  const s = week([task('launch', 'Launch page', 720, 15), fixed('fair', 'Trade fair', 15, '09:00', 480)]), a = look(s); assert.equal(says(a)[0], 'Launch page: 12 > 10 13:00 [9 13:00 180, 10 13:00 180]');
});
test('promised for the Monday after, and Monday is free: it goes there, and nothing else has to move', () => assert.ok(look(week([task('launch', 'Launch page', 720, 15)])).moved.every((m) => m.name === 'Launch page' && !m.late && m.to!.day === D(15))));
test('work that is promised and has no hours yet gets its room before the days off as well', () => {
  const s = week([], ['plan:launch:1', 'plan:launch:2', 'plan:launch:3', 'plan:launch:4']), a = look(s); assert.deepEqual(a.moved.map((m) => m.name), ['Invoices', 'Pricing notes']); assert.equal(a.open, 0);
});

// Away, and not only off: whole days, and what is their own.
const GONE: Wanted = { id: 'trip', name: 'Jaipur', off: true, away: true, at: [11, 12, 13].map((n) => ({ start: `${D(n)}T00:00` as Wall, minutes: 1440 })) };
const habit = (id: string, name: string, on: number[], at: string, minutes: number, more: object = {}): Rec => ({ ...base, id, role: 'rhythm', name, state: 'open', rule: { freq: 'week', on, from: D(8), at, minutes }, ...more }) as Rec;
const OWN = [habit('run', 'Run', [1, 4], '07:00', 45), habit('amma', 'Call with Amma', [0], '11:00', 30), habit('sleep', 'Sleep', [0, 1, 2, 3, 4, 5, 6], '22:30', 480, { serves: 'sleep' }), habit('lunch', 'Lunch at home', [1, 2, 3, 4, 5], '12:30', 30, { sameDay: true, give: 'move' })];
const gone = (s: Store, said?: Said): Ahead => lookAhead({ s, now: NOW, zone: IST, me: by }, [GONE], said), own = (a: Ahead): string[] => a.own.map((o) => `${o.name} ${+o.from.day.slice(8)} > ${o.to ? `${+o.to.day.slice(8)} ${o.to.start?.slice(11) ?? ''}` : 'nowhere'}${o.can ? ' can' : ''}`), ownGone = (a: Ahead): string[] => says({ ...a, moved: a.moved.filter((m) => m.own) });

test('nobody knows whether the run goes along: it stays where it is, nothing of it is written, and the day it could go to is known', () => {
  const a = gone(week(OWN)); assert.deepEqual(own(a), ['Run 11 > 10 07:00']); assert.deepEqual(ownGone(a), []); assert.ok(!a.recs.some((r) => 'thing' in r && r.thing === 'run')); assert.deepEqual(a.clash.map((x) => x.name), ['Team call'], 'sleep and a meal are wherever they are');
  assert.equal(says(a)[0], 'Launch page: 12 > 10 13:00 [9 13:00 180, 10 13:00 180]');
});
test('the run cannot be done there: it finds the morning before, once kept it stands there once, and Undo brings it back', () => {
  for (const [s, said] of [[week(OWN), { here: ['run'] }], [week([...OWN, habit('run', 'Run', [1, 4], '07:00', 45, { afar: false })].filter((r, i, all) => all.findLastIndex((x) => x.id === r.id) === i)), {}]] as [Store, Said][]) {
    const a = gone(s, said), was = stands(s, 'run'); assert.deepEqual([own(a), ownGone(a)], [[], ['Run: 11 > 10 07:00']]); const ch = keepAhead(s, by, a); assert.deepEqual(stands(s, 'run').slice(0, 2), ['8 07:00 45', '10 07:00 45'].filter((x) => was.includes('8 07:00 45') || !x.startsWith('8 '))); assert.ok(!stands(s, 'run').some((x) => x.startsWith('11 '))); s.undo(ch.at, by); assert.deepEqual(stands(s, 'run'), was);
  }
});
test('a day that has its turn already takes no second one, and one for which there is no day is left out', () => {
  const a = gone(week([habit('run', 'Run', [0, 1, 2, 3, 4, 5, 6], '07:00', 45, { afar: false })])); assert.deepEqual(ownGone(a), ['Run: 11 > out', 'Run: 12 > out', 'Run: 13 > out']);
});
test('they said that it goes there too: it stays, and is no question', () => {
  const s = week([habit('run', 'Run', [1, 4], '07:00', 45, { afar: false })]), a = gone(s, { keep: ['run'] }); assert.deepEqual([own(a), ownGone(a)], [['Run 11 > 10 07:00 can'], []]);
});
test('a call that they join on the way stays and is in nobody\'s way, and one that is left out goes', () => {
  const a = gone(week(), { join: ['call'] }); assert.deepEqual([a.clash, a.joined.map((x) => `${x.name} ${x.at.start}`)], [[], [`Team call ${D(11)}T11:00`]]); assert.ok(!a.recs.some((r) => r.id === 'call')); const b = gone(week(), { drop: ['call'] }); assert.deepEqual([b.clash, b.dropped.map((x) => x.name)], [[], ['Team call']]);
});
