// Promises of docs/design/first-week.md that no test held (issue 1, proposal 024). Each starts from an empty life that is only spoken to: the example life hides what never happens there.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { addDays, type Happening, type Rec, Store } from '@vidura/core';
import type { Device } from '../src/views/first.ts';
import { createOwn as createEngine } from './ai.ts';
import type { Options } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const WED = '2026-12-16T18:42', PHONE: Partial<Options> = { place: () => ({ kind: 'phone' }) }, ALL: Device = { ring: 'ask', home: true, tile: true };
/** `never`: a word of the sentence that no model gets to read. */
/** A new person, whose clock can be moved. `acts`: what a model would make of the next sentence. Without it there is none. */
function person(at = WED, o: Partial<Options> = {}, never = '\n') {
  const sent: string[] = []; let now = 0, acts: Act[] | undefined; const to = (t: string) => { now = Date.parse(`${t}:00+05:30`); }; to(at);
  const relay: Relay = async (job, i) => { sent.push(`${job} ${JSON.stringify(i)}`); return job === 'sort' ? { ok: true, out: { kind: 'everyday' } } : job === 'weigh' ? { ok: true, out: { quote: 'S1', line: '' } } : job === 'understand' && acts && !JSON.stringify(i).includes(never) ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: acts ? 'late' : 'offline' }; };
  const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay, ...o });
  return {
    e, sent, to: (t: string) => { to(t); e.tick(); }, yes: () => e.run({ do: 'connect', source: 'model', on: true }),
    /** Says it, as a model would read it. */
    says: (words: string, ...as: Act[]) => { acts = as.length ? as : undefined; return e.say(words); },
    offer: async (turn?: string, device: Device = {}) => (await e.once('offer', { ...(turn ? { turn } : {}), device })).offer?.key,
    line: async () => { const d = await e.once('day', { day: new Date(now + 19_800_000).toISOString().slice(0, 10) }); return d.line ?? d.empty; },
    write: (...recs: Rec[]) => { e.change(() => e.store.commit(e.ctx().w.me, recs)); },
  };
}

// ---- no offer on a bad day

const BAD = ['My father died this morning', 'I had a big fight with Arjun', 'I cried all night', 'Papa guzar gaye', 'mujhe bahut gussa aa raha hai', 'I got laid off today', 'Estoy muy triste', 'आज बहुत दुख हो रहा है'];
test('on a bad day nothing is offered, whichever sentence comes next, and an ordinary one is no bad day', async () => {
  for (const words of BAD) {
    const p = person(WED, PHONE); await p.says(words); const t = await p.says('Dentist on Tuesday at four'); assert.ok(p.e.store.witnessedBy(t.id).length, 'something was made');
    for (const d of [ALL, { ring: 'ask' }, { home: true }, { tile: true }, {}] as Device[]) assert.equal(await p.offer(t.id, d), undefined, `${words}: ${JSON.stringify(d)}`);
    // An appointment never asks for leave to ring, so only a task shows that it is not asked on such a day.
    const call = await p.says('Call the bank on Tuesday at five'); assert.equal(await p.offer(call.id, { ring: 'ask' }), undefined, `${words}: a task`);
  }
  { const p = person(WED, PHONE); assert.equal(await p.offer((await p.says('Call the bank on Tuesday at five')).id, { ring: 'ask' }), 'ring', 'on any other day it is'); }
  for (const words of ['Buy milk', 'Lunch 400', 'The film with Kiran was too long', 'Call the painter', 'I never regret an evening with Asha']) { const p = person(WED, PHONE); await p.says(words); assert.equal(await p.offer((await p.says('Dentist on Tuesday at four')).id), 'calendar', words); }
});
test('on a bad day a tablet that could not ring still asks for leave to ring, and nothing else is asked under it', async () => {
  const p = person(WED, PHONE); await p.says('My father died this morning'); const t = await p.says('Remind me to take my BP tablet at 8 every night');
  assert.equal(await p.offer(t.id, ALL), 'ring'); assert.equal(await p.offer(t.id, { ...ALL, ring: undefined }), undefined);
});
test('a death is not over the next day, and a quarrel is', async () => {
  for (const [words, days, key] of [['My father died this morning', 1, undefined], ['My father died this morning', 6, undefined], ['My father died this morning', 8, 'calendar'], ['I had a big fight with Arjun', 1, 'calendar']] as const) {
    const p = person(WED, PHONE); await p.says(words); p.to(`${addDays('2026-12-16', days)}T18:00`); assert.equal(await p.offer((await p.says('Dentist on Tuesday at four')).id), key, `${words}, ${days} days later`);
  }
});
test('a day that was cleared is a bad day, and on a bad Sunday nothing is offered on the day either', async () => {
  const p = person(WED, PHONE); await p.says('Buy milk'); p.write(...['a', 'b', 'c'].map((id): Rec => ({ id, act: 'do', by: 'x', via: 'said', text: id, state: 'skipped', effects: [], when: { day: '2026-12-16' } }))); assert.equal(await p.offer((await p.says('Dentist on Tuesday at four')).id), undefined);
  const s = async (words?: string) => { const q = person(); await q.says('Call the landlord'); q.to('2026-12-20T17:30'); if (words) await q.says(words); return q.offer(); }; assert.equal(await s(), 'place'); assert.equal(await s('I cried all night'), undefined);
});

test('what is offered on the day comes by itself when the rules are there, although nothing was said since the page was opened', { timeout: 10_000 }, async (t) => {
  const p = person(); await p.says('Call the landlord'); const records = p.e.store; let let_in = () => {}; const door = new Promise<void>((y) => { let_in = y; });
  const e = createEngine({ records, clock: () => Date.parse('2026-12-20T17:30:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', reading: async () => { await door; return import('../src/reading.ts'); } }), seen: (string | undefined)[] = []; t.after(() => e.stop());
  await new Promise<void>((y) => { e.watch('offer', { device: {} }, (o) => { seen.push(o.offer?.key); if (seen.length === 1) let_in(); if (o.offer) y(); }); }); assert.deepEqual([seen[0], seen.at(-1)], [undefined, 'place']);
});

// ---- the offers that no test asked for

test('three payments typed by hand in the first days: a statement could do that, said as one sentence', async () => {
  const p = person(); for (const w of ['Lunch 400', 'Paid 600 for dinner', 'Milk 60']) await p.says(w); p.to('2026-12-20T13:00'); const t = await p.says('Paid 250 for a cab');
  assert.equal((await p.e.once('offer', { turn: t.id, device: {} })).offer?.line, 'You have typed four payments. A statement from your bank could do that.');
});
test('from the third day on, sleep that was said brings the offer of the health hub, and before it does not', async () => {
  const night = A('log', { what: 'slept', day: 'today', time: '23:00', until: '06:00' }), p = person(WED, PHONE); await p.yes();
  assert.equal(await p.offer((await p.says('Slept 11 to 6', night)).id), undefined); p.to('2026-12-18T09:00'); assert.equal(await p.offer((await p.says('Slept 11 to 6', night)).id), 'health');
});
test('a first question whether a day can be taken off is answered with what a full week allows', async () => {
  const p = person(); await p.yes(); const could = async () => (await p.e.once('couldSay', {})).could; await p.says('Buy milk'); p.to('2026-12-17T08:00'); assert.ok(!(await could()).includes('Can I take Friday off?'), 'a week with nothing in it'); for (const [i, w] of ['Dentist', 'Haircut', 'Review', 'Class', 'Dinner', 'Call', 'Swim'].entries()) await p.says(w, A('event', { what: w, day: `2026-12-${18 + (i % 3)}`, time: `1${i}:00` }));
  assert.ok((await could()).includes('Can I take Friday off?'), String(await could())); p.to('2027-01-04T08:00'); assert.ok(!(await could()).includes('Can I take Friday off?'), 'after the first weeks');
});

// ---- one's own words come back, and never those of a bad day

const film = A('choice', { what: 'the film', who: 'Kiran', amount: '600', day: 'today', time: '20:30' }), ASK = 'Should I go to the film with Kiran tonight at 8:30? 600';
/** Said on a day in November, and then the question. */
const quoted = async (...said: [string, Act?][]) => {
  const p = person('2026-11-18T21:00'); await p.yes(); for (const [w, as] of said) { await p.says(w, as ?? A('words', { what: w })); } p.to(WED);
  const t = await p.says(ASK, film); assert.equal(t.state, 'choosing', t.line); const weighed = p.sent.findLast((x) => x.startsWith('weigh'))!; assert.ok(weighed);
  if (!t.quote) for (const [w] of said) assert.ok(!weighed.includes(w.replaceAll('Kiran', 'P1')), `${w}: not sent either`); return t.quote?.words;
};
test('what was said after the last choice like this one comes back at the next, also in a life that is only spoken to', async () => {
  for (const w of ['The film with Kiran was too long for a weekday', 'Glad I went to the film with Kiran']) assert.ok((await quoted([w]))?.includes(w), w);
});
test('words of anger, grief or pain never come back, nor any others from such a day', async () => {
  for (const w of ['I cried all night after the film with Kiran', 'I hate every film with Kiran', 'Fought with Kiran after the film', 'The film with Kiran, a week after the funeral', 'The film with Kiran gave me a headache', 'Kiran ke saath film, bahut gussa aaya', 'Nach dem Film mit Kiran habe ich geweint', 'Kiran के साथ film देखी']) assert.equal(await quoted([w]), undefined, w);
  assert.equal(await quoted(['My father died this morning'], ['The film with Kiran was too long for a weekday']), undefined, 'said on a bad day');
});
test('a payment, a question and a sentence nobody has read are no words about the last time', async () => {
  assert.equal(await quoted(['Film with Kiran 600', A('spend', { what: 'film with Kiran', amount: '600', day: 'today' })]), undefined);
  const p = person('2026-11-18T21:00', {}, 'whatever that was'); await p.yes(); await p.says('That film with Kiran, you know, whatever that was'); p.to(WED); const h = [...p.e.store.haps()].find((x) => x.act === 'said') as Happening; assert.ok(h);
  const t = await p.says(ASK, film); assert.equal(t.state, 'choosing'); assert.ok((p.e.store.get(h.id) as Happening).reply?.waits, 'it still waits'); assert.equal(t.quote, undefined);
});

// ---- the return

test('after weeks away one line says what has a date, and it is only said that the rest can wait when it can', async () => {
  const away = async (...said: [string, Act][]) => { const p = person(); await p.yes(); for (const [w, a] of said) await p.says(w, a); p.to('2027-01-05T09:00'); return p; }, food: [string, Act] = ['Submit the food card by 8 January', A('task', { what: 'the food card', day: '2027-01-08' })];
  assert.equal(await (await away(food)).line(), 'One thing matters this week, the food card, on Friday. The rest can wait.');
  assert.equal(await (await away(['Dentist on 6 January at 4', A('event', { what: 'Dentist', day: '2027-01-06', time: '16:00' })])).line(), 'One thing matters this week, the dentist, tomorrow. The rest can wait.');
  assert.equal(await (await away(food, ['Dentist on 7 January at 4', A('event', { what: 'Dentist', day: '2027-01-07', time: '16:00' })])).line(), 'Two things have a date this week. The first is the dentist, on Thursday.');
  assert.equal(await (await away(food, ['Return the books by 20 December', A('task', { what: 'return the books', day: '2026-12-20' })])).line(), 'One thing has a date this week, the food card, on Friday.', 'something is late');
  assert.match((await (await away(['Buy milk', A('task', { what: 'buy milk' })])).line())!, /^Nothing is fixed today/, 'nothing has a date');
  const p = await away(); p.write({ id: 'form', role: 'task', name: 'The passport form', by: 'me', via: 'said', made: '2026-12-16T18:42', state: 'open', parent: 'personal', due: { day: '2027-01-08' } } as Rec); assert.equal(await p.line(), 'One thing matters this week, the passport form, by Friday. The rest can wait.');
  assert.doesNotMatch((await (await away()).line())!, /this week, /, 'an empty life');
});
test('beside a medicine nobody is told that the rest can wait', async () => {
  const p = person(); await p.says('Remind me to take my BP tablet at 8 every night'); await p.yes(); await p.says('Submit the food card by 8 January', A('task', { what: 'the food card', day: '2027-01-08' })); p.to('2027-01-05T09:00');
  assert.equal(await p.line(), 'One thing has a date this week, the food card, on Friday.');
});
test('somebody who was here in the week, by a word or a tick, is not told that they are back', async () => {
  const p = person(); await p.yes(); await p.says('Submit the food card by 8 January', A('task', { what: 'the food card', day: '2027-01-08' })); await p.says('Buy milk', A('task', { what: 'buy milk' }));
  p.to('2027-01-02T09:00'); await p.says('Bought bread', A('words', { what: 'bought bread' })); p.to('2027-01-05T09:00'); assert.doesNotMatch((await p.line()) ?? '', /this week/);
});
