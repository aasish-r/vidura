// What is told on the page of a look (#148): the records and the picture under them say the same, whatever is told, put right and taken back. Every life here begins with an empty app.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Out } from '../src/api.ts';
import { begun } from './begun.ts';
import { hands, type Told } from './hands.ts';

const OPEN = 'Should I take on the Lotus Cafe menu redesign, 14 hours, due 8 January?', task = (what: string, n: number | undefined, more: Partial<Told>): Told => ({ do: 'task', what, ...(n ? { n, unit: 'h' } : {}), ...more });
const open = async (more: Partial<Told> = {}) => { const h = hands(), l = await begun(h), id = (await l.say(OPEN, [{ do: 'choice', what: 'Lotus Cafe menu redesign', n: 14, unit: 'h', kind: 'go', until: '2027-01-08', ...more }])).id, see = () => l.see(id); return { ...l, id, see, tell: (w: string, ...a: Told[]) => l.say(w, a, id), free: async () => { const r = (await see()).changes.rows.find((x) => x.id === 'free')!; return [+r.from!, +r.to]; }, fresh: async () => (await see()).hours!.value }; };
const events = (l: { e: { store: { haps(): Iterable<unknown> } } }) => ([...l.e.store.haps()] as { act: string; state?: string; text?: string; when: { start?: string; minutes?: number } }[]).filter((h) => h.act === 'do' && h.state === 'planned' && h.text).map((h) => [h.text, h.when.start, h.when.minutes]);
/** Money that was said and still stands. */
const lunches = (l: { e: { store: { haps(): Iterable<unknown> } } }) => ([...l.e.store.haps()] as { act: string; text?: string; state?: string }[]).filter((h) => h.act === 'do' && h.state !== 'planned' && /lunch/i.test(h.text ?? '')).length;
const FITS = /It fits/, LOGO = task('Logo for Divya', 10, { to: 2 }), POSTER = task('Poster for Kiran', 4, { to: 2 }), WORKSHOP: Told = { do: 'event', what: 'Client workshop', in: 4, time: '10:00', end: '13:00' };

test('"undo" right after something was told takes that back and nothing older, and the picture follows', async () => {
  for (const [a, left] of [[LOGO, 'tasks'], [{ do: 'work_hours', on: [1, 2, 3, 4], time: '10:00', end: '16:00' }, 'hours']] as [Told, 'tasks' | 'hours'][]) { const l = await open(), was = await l.see(), t = await l.tell('that as well', a); assert.equal(l[left]().length, 1); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: l.id } }); assert.notDeepEqual((await l.see()).days, was.days); await l.tell('undo'); assert.deepEqual(l[left](), []); assert.deepEqual(await l.see(), was); }
  const l = await open(); await l.tell('a logo for Divya', LOGO); await l.tell('a poster for Kiran', POSTER); await l.tell('undo'); assert.deepEqual(l.tasks().map((t) => t[0]), ['Logo for Divya']); await l.tell('undo'); assert.deepEqual(l.tasks(), []);
});
test('what is told is in the picture with its hours, two in one sentence as well, and an event with its own', async () => {
  for (const [a, tasks, free] of [[[task('Two case reports', 6, { to: 4 })], [['Two case reports', 360, '2027-01-01']], [73, 59]], [[task('Kitchen cupboards for the Fernandes family', 50, { to: 8 })], [['Kitchen cupboards for the Fernandes family', 3000, '2027-01-05']], undefined], [[task('Brief', 12, { to: 3 }), task('Review', 5, { to: 4 })], [['Brief', 720, '2026-12-31'], ['Review', 300, '2027-01-01']], [62, 48]], [[{ ...task('Call sheet for Divya', undefined, { to: 3 }), n: 90, unit: 'min' }], [['Call sheet for Divya', 90, '2026-12-31']], undefined]] as [Told[], unknown[], number[] | undefined][]) {
    const l = await open(), t = await l.tell('and this', ...a); assert.deepEqual(l.tasks(), tasks); assert.ok(t.change, 'with an Undo'); if (free) assert.deepEqual(await l.free(), free, JSON.stringify(a));
  }
  const l = await open(); await l.tell('And a client workshop on Friday from 10 to 1', WORKSHOP); assert.deepEqual(events(l), [['Client workshop', '2027-01-01T10:00', 180]]); assert.deepEqual(await l.free(), [76, 62]);
});
test('what nobody could read is named in the headline, and "It fits" is never said while it stands there, also once the plan is kept', async () => {
  const h = hands(), l = await begun(h), id = (await l.say(OPEN, [{ do: 'choice', what: 'Lotus Cafe menu redesign', n: 14, unit: 'h', kind: 'go', until: '2027-01-08' }])).id, said = 'I am away on Tuesday'; await l.e.run({ do: 'connect', source: 'model', on: false }); const t = await l.say(said, [], id); assert.equal(t.state, 'kept'); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: id } });
  let v = await l.see(id); assert.ok(v.line.includes(`I did not count “${said}”`), v.line); assert.equal(v.asks!.yes, undefined, 'one question at a time'); await l.tap(id, 'sure'); v = await l.see(id); assert.doesNotMatch(v.line, FITS); assert.ok(v.line.endsWith(`I did not count “${said}”.`), v.line);
  assert.equal((await l.tap(id, v.keep!.key)).ok, true); v = await l.see(id); assert.doesNotMatch(v.line, /did not count/, 'once it is kept, the headline says what is so'); assert.match(v.notes!.join(' '), /I did not count “I am away on Tuesday”\./);
});
test('a thing without its length is named and its length asked for, and with it the thing is counted', async () => {
  const l = await open(); await l.tell('The yearly accounts by Thursday', task('Yearly accounts', undefined, { to: 3 })); assert.match((await l.see()).line, /I did not count “Yearly accounts”\. How long does it take\?$/); await l.tap(l.id, 'sure'); const v = await l.see(); assert.doesNotMatch(v.line, FITS); assert.match(v.line, /I did not count “Yearly accounts”\.$/); assert.equal(v.notes, undefined, 'said once');
  const m = await open(); await m.tell('I have to paint the shed on Tuesday', task('Paint the shed', undefined, { in: 1 })); await m.tap(m.id, 'sure'); assert.match((await m.see()).line, /I did not count “Paint the shed”\.$/); assert.doesNotMatch((await m.see()).line, FITS);
});
test('it takes 10 hours, said of something that was told, is about that, and the new thing keeps its own', async () => {
  const l = await open(); await l.tell('The yearly accounts by Thursday', task('Yearly accounts', undefined, { to: 3 })); await l.tell('It takes 10 hours', { do: 'correct', of: 'Yearly accounts', n: 10, unit: 'h' }); assert.deepEqual(l.tasks(), [['Yearly accounts', 600, '2026-12-31']]); assert.equal(await l.fresh(), '14'); assert.deepEqual(await l.free(), [69, 55]);
  await l.tell('undo'); assert.match((await l.see()).line, /How long does it take\?$/); assert.equal(await l.fresh(), '14');
});
test('a length after an event is the one of the event, and never the new thing’s', async () => { const l = await open(); await l.tell('Dentist on Tuesday at 3 pm', { do: 'event', what: 'Dentist', in: 1, time: '15:00' }); await l.tell('it takes 2 hours', { do: 'correct', of: 'Dentist', n: 2, unit: 'h' }); assert.deepEqual(events(l), [['Dentist', '2026-12-29T15:00', 120]]); assert.equal(await l.fresh(), '14'); });
test('a corrected day or hour moves what it names and nothing else, the picture follows, and Undo puts it back', async () => {
  const l = await open(); await l.tell('A client workshop on Friday from 10 to 1', WORKSHOP); await l.tell('the workshop is on Thursday, not Friday', { do: 'move', of: 'Client workshop', in: 3 }); assert.deepEqual(events(l), [['Client workshop', '2026-12-31T10:00', 180]]); assert.deepEqual(await l.free(), [76, 62]); assert.deepEqual((await l.see()).chips.filter((x) => x.on), [], 'and no day is kept free by it'); await l.tell('undo'); assert.deepEqual(events(l), [['Client workshop', '2027-01-01T10:00', 180]]);
  const m = await open(); await m.tell('A flyer for Asha, 3 hours, by Thursday', task('Flyer for Asha', 3, { to: 3 })); await m.tell('actually the flyer is due Friday', { do: 'move', of: 'Flyer for Asha', to: 4 }); assert.deepEqual(m.tasks(), [['Flyer for Asha', 180, '2027-01-01']]); assert.equal((await m.see()).ways.value, 'asked'); await m.tell('undo'); assert.deepEqual(m.tasks(), [['Flyer for Asha', 180, '2026-12-31']]);
});
test('work for somebody by name is in the picture, also in a kitchen; what is for home has its room outside work, and the page says so', async () => {
  const l = await open(); await l.tell('The garden plan for Kiran, 12 hours, by Thursday', task('Garden plan for Kiran', 12, { to: 3 })); assert.deepEqual(await l.free(), [67, 53]);
  const m = await open(); await m.tell('Paint the kitchen, 5 hours, by Tuesday', task('Paint the kitchen', 5, { to: 1 })); assert.deepEqual(await m.free(), [79, 65]); assert.match((await m.see()).notes!.join(' '), /Room is kept for Paint the kitchen outside your hours of work, so it takes none of them\./);
});
test('a remark is no promise: the picture stays as it was, and it is on record', async () => { const l = await open(), was = await l.see(), t = await l.tell('I am tired', { do: 'words', what: 'I am tired' }); assert.deepEqual(await l.see(), was); assert.ok(l.e.store.get(t.id)); });
test('a promise that is due after the new thing is counted as well, and one that is due months later is named', async () => {
  const l = await open({ what: 'Oak table for Asha', n: 24, until: '2027-01-04' }); await l.tell('the cupboards', task('Kitchen cupboards for the Fernandes family', 50, { to: 8 })); await l.tap(l.id, 'sure'); const v = await l.see(); assert.doesNotMatch(v.line, FITS); assert.match(v.line, /late|after/); assert.ok(v.days.rows.some((d) => d.spoken.includes('Kitchen cupboards')));
  const m = await open(); await m.tell('The accounts for Meera, 40 hours, by 31 March', task('Accounts for Meera', 40, { until: '2027-03-31' })); const w = await m.see(); assert.match(w.notes!.join(' '), /Due long after these days, so not counted: Accounts for Meera\./); assert.doesNotMatch(w.line, FITS);
});
test('what is told of an evening is named, since no bar shows it', async () => { const l = await open(); await l.tell('Client dinner on Tuesday at 7 pm', { do: 'event', what: 'Client dinner', in: 1, time: '19:00' }); assert.match((await l.see()).notes!.join(' '), /Client dinner is outside your hours of work, so it takes none of them\./); });
test('by dice: whatever was told, records and picture agree, and "undo" leads back to the first picture', async () => {
  const PICK: [string, string, Told?][] = [['tell', 'I promised Kiran a poster by Wednesday, 4 hours', POSTER], ['tell', 'Flyer for Asha, 3 hours, by Thursday', task('Flyer for Asha', 3, { to: 3 })], ['tell', 'Drawings for Arjun, 90 minutes, by Friday', { ...task('Drawings for Arjun', undefined, { to: 4 }), n: 90, unit: 'min' }], ['other', 'Lunch 400', { do: 'spend', what: 'Lunch', sum: '400' }], ['other', 'What a day', { do: 'words', what: 'What a day' }], ['undo', 'undo']];
  let seed = 7, undone = 0; const next = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (let life = 0; life < 30; life++) {
    const l = await open(), first = await l.see(), pic = (v: Out<'ahead'>) => JSON.stringify([v.line, v.days.rows, v.notes, v.chips, v.ways.value, v.hours!.value]), log: string[] = []; for (let i = 0; i < 8; i++) {
      const [kind, said, a] = PICK[next(PICK.length)]; if ((kind === 'tell' && log.includes(said)) || (kind === 'undo' && !l.tasks().length && !lunches(l))) continue; const had = l.tasks().length, last = log.filter((x) => x !== 'What a day').at(-1); log.push(said); const r = await l.tell(said, ...(a ? [a] : [])); if (kind === 'undo') { undone++; if (r.state === 'asking') await l.e.run({ do: 'choose', turn: r.id, key: 'undo' }); if (last === 'Lunch 400') assert.equal(l.tasks().length, had, `${log.join(' / ')}: the lunch was last`); }
      const v = await l.see(), held = new Set(v.days.rows.flatMap((d) => [...d.spoken.matchAll(/Room for (.+?) (?:one|\d)/g)].map((m) => m[1]))); assert.deepEqual([...held].sort(), l.tasks().map((t) => t[0]).sort(), log.join(' / '));
    }
    for (let i = 0; i < 24 && (l.tasks().length || lunches(l)); i++) { const u = await l.tell('undo'); if (u.state === 'asking') await l.e.run({ do: 'choose', turn: u.id, key: 'undo' }); } assert.equal(lunches(l), 0, log.join(' / ')); assert.deepEqual(l.tasks(), [], log.join(' / ')); assert.equal(pic(await l.see()), pic(first), log.join(' / '));
  } assert.ok(undone > 10);
});
test('"It takes 10 hours", said on the page before anything else was told there, is the length of what is looked at, and a remark of our own button ends the question', async () => {
  const l = await open(); await l.tell('Buy milk', { do: 'task', what: 'Buy milk' }); const m = await open(), was = await m.see(), t = await m.tell('It takes 10 hours', { do: 'correct', n: 10, unit: 'h' }); assert.equal(t.line, 'That is in the picture now.'); assert.equal((await m.see()).hours!.value, '10'); assert.equal(was.hours!.value, '14'); assert.deepEqual(m.tasks(), [], 'nothing is on record for it'); l.e.stop();
  assert.ok((await m.see()).chips.some((x) => x.key === 'sure' && x.label === 'Nothing else')); const n = await m.tell('Nothing else', { do: 'cannot', kind: 'other' }); assert.equal(n.shows?.view, 'ahead'); assert.equal(n.line, undefined); const v = await m.see(); assert.match(v.line, FITS); assert.ok(!v.chips.some((x) => x.key === 'sure')); assert.doesNotMatch(v.line, /What else/); m.e.stop();
});
test('"undo", said beside the picture of something that was told there, takes it back and leaves the picture standing', async () => {
  const l = await open(), t = await l.tell('a logo for Divya', LOGO); assert.equal(t.shows?.view, 'ahead'); const u = await l.tell('undo', { do: 'undo' }); assert.match(u.line ?? '', /Logo for Divya/); assert.equal(u.shows?.view, 'ahead'); assert.deepEqual(l.tasks(), []); l.e.stop();
  // What was done before it is no part of the picture: then the answer is only said.
  const m = await open(), v = await m.tell('undo', { do: 'undo' }); assert.equal(v.shows, undefined); m.e.stop();
});
test('"no work on Tuesday": the day is taken out of the hours of work, and the picture stays in view and has changed by it', async () => {
  const l = await open(); await l.tell('I work Monday to Friday, 9 to 5', { do: 'work_hours', on: [1, 2, 3, 4, 5], time: '09:00', end: '17:00' }); const was = await l.see(), t = await l.tell('No work on Tuesday', { do: 'drop', of: 'Work', in: 1 }); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: l.id } }); assert.notDeepEqual((await l.see()).days, was.days); assert.match((await l.see()).line, /ready on Wednesday 30/);
});
test('"keep this plan", said there, keeps it like the button, and Undo takes all of it back; a yes that names another thing keeps nothing', async () => {
  const yes: Told = { do: 'choice', what: 'this plan', kind: 'go', answers: true }, l = await open(), t = await l.tell('Keep this plan', yes); assert.equal(t.line, 'Kept. Your plan has changed.'); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: l.id } }); assert.deepEqual(l.tasks(), [['Lotus Cafe menu redesign', 840, '2027-01-08']]); assert.equal((await l.see()).saved, true); assert.ok(t.change); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(l.tasks(), []); assert.equal((await l.see()).saved, false);
  const s = await open(); await s.tell('Keep this plan', yes); await s.tell('undo', { do: 'undo' }); assert.deepEqual(s.tasks(), []);
  const no = await open(); assert.equal((await no.tell('Not now', { ...yes, kind: 'skip' })).line, 'Nothing was added.'); assert.deepEqual(no.tasks(), []); assert.deepEqual(await no.bell(), []);
  // With something told there before it, it is still the plan that is kept, and both stand.
  const b = await open(); await b.tell('a logo for Divya', LOGO); await b.tell('Yes, do it', yes); assert.deepEqual(b.tasks().map((x) => x[0]).sort(), ['Logo for Divya', 'Lotus Cafe menu redesign']);
  for (const a of [{ ...yes, what: 'The gig' }, { do: 'choice', kind: 'go' }, { ...yes, kind: 'move' }] as Told[]) { const o = await open(); await o.tell('Yes to that', a); assert.deepEqual(o.tasks(), [], JSON.stringify(a)); }
  // While something is missing nothing is kept, and what it needs is said.
  const h = hands(), n = await begun(h), id = (await n.say('Should I take on the Lotus Cafe menu, due 8 January?', [{ do: 'choice', what: 'Lotus Cafe menu', kind: 'go', until: '2027-01-08' }])).id, v = await n.say('Keep this plan', [yes], id); assert.deepEqual(n.tasks(), []); assert.match(v.line ?? '', /how long will it take/i);
});
test('"2 more hours a day this week", said there, is in the picture until that day, said twice it stays, and the usual hours are what they were', async () => {
  const more: Told = { do: 'plan_week', n: 2, unit: 'hours', in: 0, to: 4 }, l = await open({ n: 90 }), was = await l.see(), t = await l.tell('I can do 2 more hours a day this week', more); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: l.id } }); assert.match((await l.see()).line, /That is 2 more hours a day until Friday 1\./); assert.deepEqual(l.hours(), []); assert.deepEqual(l.tasks(), []);
  // The AI also gives it as hours of work with an end, and the thing itself beside them. A week of long days is no new usual day.
  for (const [on, until, end] of [[[1, 2, 3, 4, 5], 4, '19:00'], [[1, 2, 3], 2, '18:30']] as [number[], number, '19:00'][]) { const w = await open({ n: 90 }), week: Told = { do: 'work_hours', in: 0, to: until, time: '09:00', end, on }; await w.tell('longer this week', week, { do: 'choice', what: 'Take on the Lotus Cafe menu redesign', kind: 'go', n: 90, unit: 'h', until: '2027-01-08' }); assert.match((await w.see()).line, end === '19:00' ? /That is 2 more hours a day until Friday 1\./ : /That is 1\.5 more hours a day until Wednesday 30\./); assert.deepEqual(w.hours(), []); }
  // Told without an end they are the usual ones.
  const u = await open(); await u.tell('I work 9 to 7', { do: 'work_hours', time: '09:00', end: '19:00', on: [1, 2, 3, 4, 5] }); assert.deepEqual(u.hours(), [['12345', '09:00', 600]]);
  await l.tell('2 more hours a day this week', more); assert.match((await l.see()).line, /2 more hours a day/); await l.tap(l.id, 'asked'); assert.deepEqual((await l.see()).days, was.days, 'and as asked it is as before');
  // Forty minutes is no length of the page's own, so it is not rounded to one.
  await l.tell('40 more minutes a day this week', { ...more, n: 40, unit: 'min' }); assert.deepEqual((await l.see()).days, was.days);
});
test('the same thing said with another length is the length of what is looked at, and there is still one plan', async () => {
  const l = await open(), t = await l.tell('It takes 20 hours', { do: 'choice', what: 'Take on the Lotus Cafe menu redesign', kind: 'go', n: 20, unit: 'h', until: '2027-01-08' }); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: l.id } }); assert.equal(await l.fresh(), '20'); await l.tap(l.id, (await l.see()).keep!.key); assert.deepEqual(l.tasks(), [['Lotus Cafe menu redesign', 1200, '2027-01-08']]);
});
test('what the AI hears of the page: that a plan is on the screen, and not that a task on the list is written nowhere', async () => {
  const h = hands(), l = await begun(h), id = (await l.say(OPEN, [{ do: 'choice', what: 'Lotus Cafe menu redesign', n: 14, unit: 'h', kind: 'go', until: '2027-01-08' }])).id; await l.say('Hm', [{ do: 'words', what: 'Hm' }], id); assert.match(h.sent.at(-1)!.input.before, /^They are looking at a plan, .* Nothing of it is written down yet\. They said: Should I take on the Lotus Cafe/);
});
