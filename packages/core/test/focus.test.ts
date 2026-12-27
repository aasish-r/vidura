import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deepOf, endFocus as ended, FOCUS_OPEN, focusOf, type Happening, instant, openFocus as open, pullId, pullOf, pulls, runningFocus as running, sound, Store } from '../src/index.ts';

const Z = 'Asia/Kolkata', at = (w: string) => instant(w, Z), D = '2026-12-16';
const focus = (id: string, start: string, minutes?: number, more: Partial<Happening> = {}): Happening => ({ id, act: 'do', by: 'me', via: 'said', text: 'Meridian deck', state: 'planned', when: { day: start.slice(0, 10), start, ...(minutes ? { minutes } : {}) }, focus: {}, effects: [], ...more });
const store = (...all: Happening[]) => { let t = 1000; const s = new Store('d', () => t++); s.commit('me', all); return s; };

test('it runs until the end that was said, and then it has ended there and not when somebody looks', () => {
  const s = store(focus('a', `${D}T10:00`, 90)); assert.deepEqual([running(s, at(`${D}T10:38`), Z)?.h.id, running(s, at(`${D}T10:38`), Z)?.until], ['a', at(`${D}T11:30`)]); assert.equal(running(s, at(`${D}T11:30`), Z), undefined, 'nothing is asked one minute after the end');
  const [x] = open(s, at(`${D}T19:00`), Z); assert.equal(x.is, 'ended'); const done = ended(x, x.until!, Z, (n) => [{ thing: 'p', kind: 'serves', n, unit: 'min' }]); assert.deepEqual([done.state, done.when.minutes, done.effects[0].n], ['done', 90, 90]);
});
test('without an end it runs three hours, then it is asked about, and it counts nothing until somebody says', () => {
  const s = store(focus('a', `${D}T10:00`)); const [x] = open(s, at(`${D}T12:59`), Z); assert.deepEqual([x.is, x.until, x.last], ['runs', undefined, at(`${D}T10:00`) + FOCUS_OPEN]); const [y] = open(s, at(`${D}T13:00`), Z); assert.equal(y.is, 'asks'); assert.deepEqual(y.h.effects, []); assert.equal(running(s, at(`${D}T13:00`), Z), undefined);
});
test('one at a time: the next one ends the one before, also when two devices began them apart, and no minute counts twice', () => {
  const s = store(focus('b', `${D}T10:40`), focus('a', `${D}T10:00`, 90)); const all = open(s, at(`${D}T11:00`), Z); assert.deepEqual(all.map((x) => [x.h.id, x.is, x.until && x.until - x.from]), [['a', 'ended', 40], ['b', 'runs', undefined]]);
  // One that is over still ends the one before it.
  const t = store(focus('a', `${D}T10:00`), focus('b', `${D}T10:40`, 20, { state: 'done' })); assert.deepEqual(open(t, at(`${D}T19:00`), Z).map((x) => [x.h.id, x.is, x.until! - x.from]), [['a', 'ended', 40]]);
});
test('over midnight it belongs to the day it began on, and a clock forgotten for days is no work of days', () => {
  const [x] = open(store(focus('a', `${D}T23:30`, 60)), at('2026-12-17T09:00'), Z), done = ended(x, x.until!, Z); assert.deepEqual([done.when.day, done.when.minutes], [D, 60]); const [y] = open(store(focus('b', `${D}T10:00`)), at('2026-12-20T10:00'), Z); assert.equal(ended(y, at('2026-12-20T10:00'), Z).when.minutes, 16 * 60);
  assert.equal(ended(y, y.from, Z).state, 'skipped', 'ended in the minute it began, there was none');
});
test('deep work is without the minutes that went to an app, where anybody knows them', () => { const h = focus('a', `${D}T10:00`, 90, { state: 'done' }); assert.equal(deepOf(h), 90); assert.equal(deepOf({ ...h, focus: { away: 12 } }), 78); assert.equal(deepOf({ ...h, focus: { away: 500 } }), 0); });
test('what pulled is one record for one question, and what cannot be read of it costs only that', () => {
  const pull = (hour: string, more: object): Happening => ({ id: pullId('a', `${D}T${hour}`), act: 'reading', by: 'me', via: 'read', state: 'done', when: { day: D, start: `${D}T${hour}` }, effects: [], pull: { focus: 'a', app: 'app:x' }, ...more } as Happening);
  const s = store(focus('a', `${D}T10:00`, 90), pull('10:20', { pull: { focus: 'a', app: 'app:x', why: 'stuck', went: 'back' } }), pull('10:20', { pull: { focus: 'a', app: 'app:x', why: 'stuck', went: 'back' } }), pull('10:05', { pullWords: 'waiting for Neha 🙃' }), pull('10:50', { pull: { focus: 'a', app: 'app:x', why: 'bored' } }));
  assert.deepEqual(pulls(s, 'a').map((h) => [h.when.start!.slice(11), pullOf(h)!.why, h.pullWords]), [['10:05', undefined, 'waiting for Neha 🙃'], ['10:20', 'stuck', undefined], ['10:50', undefined, undefined]]); assert.equal(pulls(s, 'b').length, 0); for (const h of s.haps()) assert.ok(sound(h));
});
test('nothing else is a focus: a plan, a day without an hour, one that was forgotten', () => { const plan = focus('p', `${D}T10:00`, 60); delete plan.focus; assert.equal(focusOf(plan), undefined); assert.equal(focusOf({ ...focus('q', `${D}T10:00`), when: { day: D } }), undefined); assert.equal(open(store(plan, focus('r', `${D}T10:00`, 60, { state: 'skipped' })), at(`${D}T10:30`), Z).length, 0); });
