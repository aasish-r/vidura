// No promise to ring where nothing can ring (#65). Somebody waited three mornings for "I will ask about the tablet at 08:00" in a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINES } from '@vidura/assistant/lines';
import { type Act, clockOf, life as begin, type Life, ms } from './acted.ts';

/** "I will ring", "I will remind you". */
const PROMISE = /\b(I will|I'll|shall I) (ask|remind|call|ring|tell|wake)\b/i, PAGE = LINES.cannotRing.en, OFF = LINES.ringsOff.en;
type Ring = 'yes' | 'no' | 'ask' | undefined;
/** `ring`: what the phone allows. `web`: a page in a browser. */
const life = async (ring: Ring | 'web' = 'yes', o: Parameters<typeof begin>[1] = {}): Promise<Life> => { const l = await begin('2026-12-23T10:00', { ...(ring === 'web' ? { place: () => ({ kind: 'web' as const }) } : {}), ...o }); if (ring && ring !== 'web') await l.e.run({ do: 'ringing', ring }); return l; };
const TABLET: Act = { do: 'med_set', name: 'Thyroid tablet', times: ['08:00'] }, DENTIST: Act = { do: 'event', what: 'Dentist', day: '2026-12-25', time: '17:00' };
const rung = async (l: Life) => (await l.agenda()).entries.filter((x) => !x.after && !x.id.startsWith('open/')), at = async (l: Life) => (await rung(l)).map((x) => clockOf(x.at).slice(5).replace('T', ' ')), kept = (l: Life) => l.haps().map((h) => [h.when.start, h.ahead]);

test('where nothing can ring, every answer with an hour says so itself, and none promises it', async () => {
  for (const [ring, all] of [['web', PAGE], ['no', OFF]] as const) {
    const l = await life(ring); let n = 0; for (const act of [TABLET, { do: 'task', what: 'Water the tulsi', time: '09:00', every: 'day' }, { do: 'task', what: 'Call Asha', day: '2026-12-24', time: '19:00' }, { ...TABLET, name: 'Telma', times: ['18:00'] }, { do: 'task', what: 'Oil the door', time: '11:00' }, { ...TABLET, name: 'Metformin', day: '2026-12-24', until: '2026-12-24' }] as Act[]) {
      const asked = await l.asks('remind me', [act]); assert.doesNotMatch(`${asked.line ?? ''} ${asked.question?.text ?? ''}`, PROMISE); if (asked.medicines) assert.ok((await l.right(asked)).ok); const t = await l.turn(asked.id); n++; assert.ok(t.line?.endsWith(` ${all}`), `${n}: ${t.line}`); assert.equal(t.ringsOff, ring === 'no' || undefined); assert.doesNotMatch(t.line!, PROMISE); assert.equal(t.mayRing, undefined);
    }
    assert.equal(n, 6);
  }
});
test('the grey line stays only where the sentence does not say it', async () => {
  const foot = async (act: Act) => (await (await life('web')).say('first', [act])).first?.foot ?? ''; assert.doesNotMatch(await foot({ do: 'task', what: 'Call Asha', time: '19:00' }), /cannot ring/); assert.match(await foot({ do: 'event', what: 'Dentist', day: '2026-12-25', time: '16:00' }), /cannot ring/, 'an appointment has its row in the day, and no phone rings for it either'); assert.doesNotMatch(await foot({ do: 'task', what: 'Buy milk' }), /ring/);
});
test('a phone promises only once it has said yes, and the same answer follows what the phone allows', async () => {
  const l = await life('ask'), { e } = l, t = await l.say('at eight', [{ do: 'task', what: 'Water the tulsi', time: '08:00', every: 'day' }]), line = async () => (await l.turn(t.id)).line ?? '', quiet = await line(); assert.ok(quiet); assert.doesNotMatch(quiet, PROMISE, 'nobody knows yet');
  const drawn: (string | undefined)[] = [], stop = e.watch('turn', { id: t.id }, (x) => { drawn.push(x.line); }); await e.run({ do: 'ringing', ring: 'no' }); await new Promise((r) => setTimeout(r, 20)); stop(); assert.equal(drawn.at(-1), `${quiet} ${OFF}`, 'an open page changes by itself'); await e.run({ do: 'ringing', ring: 'yes' }); assert.ok(!(await line()).includes(OFF));
});
test('a browser beside their phone promises nothing and complains of nothing: the phone does the ringing', async () => {
  const l = await life(undefined, { place: () => ({ kind: 'web' as const, devices: [{ id: 'a', name: 'Vidura on Android', note: '', thisOne: false, phone: true }] }) }), t = await l.say('at eight', [TABLET]); assert.ok(t.line); assert.doesNotMatch(t.line, PROMISE); assert.doesNotMatch(t.line, /cannot ring|are off/);
});
test('it is said while there is still something to ring for: not of what has no hour, is done, taken back or over', async () => {
  const l = await life('web'); for (const act of [{ do: 'task', what: 'Buy milk' }, { do: 'spend', what: 'Lunch', sum: '400' }, { do: 'event', what: 'Dentist', day: '2026-12-25', time: '16:00' }] as Act[]) assert.doesNotMatch((await l.say('x', [act])).line ?? '', /ring/, act.what);
  const call = (what: string): Act => ({ do: 'task', what, day: '2026-12-24', time: '19:00' }), one = await l.say('call Asha', [call('Call Asha')]), again = async (id: string) => (await l.turn(id)).line ?? ''; assert.match(await again(one.id), /cannot ring/); assert.ok((await l.undo(one)).ok); assert.doesNotMatch(await again(one.id), /cannot ring/);
  const two = await l.say('call Kiran', [call('Call Kiran')]); l.to('2026-12-24T19:30'); l.e.tick(); assert.doesNotMatch(await again(two.id), /cannot ring/);
});
test('no fixed line of ours promises to ring but those that the phone\'s yes stands behind', () => {
  const mine = /\bI will (ask|remind|call|ring)\b/, ok = new Set(['guessBack', 'remindsAt']); assert.deepEqual(Object.entries(LINES).filter(([k, l]) => mine.test(l.en) && !ok.has(k)).map(([k]) => k), []);
});

// ---- proposal 023: whoever is offered a ring gets one, and "remind me an hour before" rings
test('what the offer names is on the agenda, at that very hour, and what is not there is not offered', async () => {
  for (const [act, when] of [[{ ...DENTIST, time: '16:00' }, undefined], [{ do: 'event', what: 'Gym', time: '07:00', every: 'week', on: [1] }, undefined], [{ do: 'task', what: 'Call the bank', day: '2026-12-25', time: '17:00' }, '12-25 17:00'], [TABLET, '12-24 08:00'], [{ ...DENTIST, remind: 60 }, '12-25 16:00'], [{ do: 'task', what: 'Buy milk' }, undefined], [{ do: 'spend', what: 'Lunch', sum: '400' }, undefined]] as [Act, string | undefined][]) {
    const l = await life('ask'), t = await l.say('x', [act]), offer = (await l.e.once('offer', { turn: t.id, device: { ring: 'ask' } })).offer, [first] = await at(l); if (!when) { assert.notEqual(offer?.key, 'ring', act.what); assert.equal(first, undefined, act.what); continue; }
    assert.equal(offer?.line, `To ring you at ${when.slice(6)}, I need your phone's leave.`, act.what ?? act.name); assert.equal(first, when, act.what ?? act.name);
  }
});
test('"remind me an hour before" rings then, says when, and only where it can', async () => {
  for (const [act, when, line] of [[{ ...DENTIST, remind: 60 }, '12-25 16:00', /I will remind you at 16:00\.$/], [{ do: 'event', what: 'Call the bank', day: '2026-12-25', time: '17:00', remind: 10 }, '12-25 16:50', /I will remind you at 16:50\.$/], [{ do: 'event', what: 'Exam', day: '2026-12-25', time: '09:00', remind: 1440 }, '12-24 09:00', /I will remind you on Thu 24 at 09:00\.$/], [{ do: 'event', what: 'Dentist', day: '2026-12-25', remind: 1440 }, '12-24 10:00', /I will remind you on Thu 24 at 10:00\.$/]] as [Act, string, RegExp][]) {
    const l = await life(), t = await l.say('and an hour before', [act]); assert.match(t.line!, line); const all = await rung(l); assert.deepEqual(await at(l), [when]); assert.doesNotMatch(all[0].locked, /dentist|bank|exam/i, 'a locked phone names nothing');
    await l.e.run({ do: 'ringing', ring: 'ask' }); assert.match((await l.turn(t.id)).line!, /The reminder is for /); await l.e.run({ do: 'ringing', ring: 'no' }); assert.match((await l.turn(t.id)).line!, /Notifications are off, so I cannot call you then\.$/);
    const w = await (await life('web')).say('and an hour before', [act]); assert.match(w.line!, /This page cannot ring, so I cannot call you then\.$/); assert.doesNotMatch(w.line!, PROMISE);
  }
});
test('the reminder goes with the thing: moved, taken back, said afterwards, and never late', async () => {
  const l = await life(); await l.say('dentist', [DENTIST]); assert.deepEqual(await at(l), []); const t = await l.say('remind me an hour before', [{ do: 'move', of: 'Dentist', remind: 60 }]); assert.equal(t.line, 'Noted. I will remind you at 16:00.'); assert.deepEqual(await at(l), ['12-25 16:00']); assert.equal(l.haps().length, 1, 'no second dentist');
  await l.say('to saturday at 11', [{ do: 'move', of: 'Dentist', day: '2026-12-26', time: '11:00' }]); assert.deepEqual(await at(l), ['12-26 10:00'], 'it moves along'); await l.undo(t); assert.deepEqual(await at(l), [], 'and goes with an Undo');
  const late = await life(); assert.match((await late.say('dentist at 10:30', [{ ...DENTIST, day: '2026-12-23', time: '10:30', remind: 60 }])).line!, /too soon for a reminder before it\.$/); assert.deepEqual(await at(late), []);
});
test('a length of every size rings at that very minute, over midnight and over the day before', async () => {
  for (const min of [1, 7, 25, 15, 90, 150, 1020, 1021, 2160, 2880]) { const l = await life(), t = await l.say('dentist on Sunday', [{ ...DENTIST, day: '2026-12-27', remind: min }]); assert.equal(t.state, 'done'); assert.deepEqual(await at(l), [clockOf(ms('2026-12-27T17:00') - min * 60_000).slice(5).replace('T', ' ')], `${min}`); }
});
test('a medicine rings at its own hour, whatever stands beside it about a reminder before', async () => {
  for (const act of [{ ...TABLET, remind: 60 }, { do: 'task', what: 'Thyroid tablet', medicine: 'yes', time: '08:00', every: 'day', remind: 10 }] as Act[]) { const l = await life(); await l.say('an hour before', [act]); assert.ok(![...l.haps(), ...l.e.store.things()].some((x) => x.ahead)); assert.deepEqual([...new Set(await at(l))].slice(0, 1), ['12-24 08:00']); assert.ok((await at(l)).every((x) => /08:[03]0$/.test(x)), (await at(l)).join()); }
  const l = await life(); await l.say('telma', [TABLET]); const doses = async () => (await rung(l)).filter((x) => x.about?.startsWith('dose@')).map((x) => clockOf(x.at)), was = await doses(), t = await l.asks('remind me before', [{ do: 'move', of: 'Thyroid tablet', remind: 60 }]); assert.deepEqual(await doses(), was); assert.ok(t.medicines, 'its card opens'); assert.ok(![...l.haps(), ...l.e.store.things()].some((x) => x.ahead));
});
test('a reminder before is about what can ring before its hour: money and what has no day get none', async () => {
  for (const act of [{ do: 'spend', what: 'Lunch', sum: '400', remind: 60 }, { do: 'task', what: 'Buy milk', remind: 60 }] as Act[]) { const l = await life(); const t = await l.say('x', [act]); assert.deepEqual(await rung(l), [], act.what); assert.doesNotMatch(t.line!, /remind you|The reminder is/, act.what); }
});
test('a reminder before something is promised only when the phone holds it already, and otherwise the answer says when it is for', async () => {
  for (const [day, line] of [['2027-01-12', /I will remind you at 16:00\.$/], ['2027-01-14', /The reminder is for 16:00\.$/], ['2027-03-25', /The reminder is for 16:00\.$/]] as const) { const l = await life(), t = await l.say('dentist', [{ ...DENTIST, day, remind: 60 }]), all = await rung(l); assert.match(t.line!, line, day); assert.equal(all.length, /I will remind/.test(t.line!) ? 1 : 0, `${day}: what is promised is on the agenda`); }
});
test('a move with a reminder in it does both, to the thing that is there, and makes nothing up where there is none', async () => {
  const l = await life(); await l.say('dentist', [DENTIST]); await l.say('to saturday at 11, an hour before', [{ do: 'move', of: 'Dentist', day: '2026-12-26', time: '11:00', remind: 60 }]); assert.deepEqual(kept(l), [['2026-12-26T11:00', 60]]); assert.deepEqual(await at(l), ['12-26 10:00']);
  const m = await life(), t = await m.say('to saturday at 11', [{ do: 'move', what: 'Dentist', day: '2026-12-26', time: '11:00', remind: 60 }]); assert.deepEqual([kept(m), await rung(m)], [[], []]); assert.ok(!t.change); assert.ok(t.line);
});
test('a question about the hour promises to ring only where something can', async () => {
  for (const [ring, promises] of [['yes', true], ['no', false]] as const) { const l = await life(ring), t = await l.asks('Call Kiran', [], { sure: false, ask: 'This does not ring yet. When shall I remind you?', options: ['17:00', '18:00'] }); assert.equal(/remind you/.test(t.question!.text), promises, t.question!.text); if (!promises) assert.match(t.question!.text, /nothing rings/); }
});
