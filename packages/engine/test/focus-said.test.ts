// A focus from the first word to its hours on the project (#191, #144): said, on the day, ended, forgotten, on two devices. No model is asked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

/** Tuesday 22 December, ten in the morning, on an empty app. */
async function life(o: { at?: string; told?: string[] } = {}) {
  let t = Date.parse(`${o.at ?? '2026-12-22T10:00'}:00+05:30`), asked = 0; const e = createEngine({ clock: () => t, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async () => { asked++; return { ok: false, why: 'late' }; }) as never });
  await e.run({ do: 'connect', source: 'model', on: false }); for (const s of o.told ?? []) { assert.equal((await e.say(s)).state, 'done', s); t += 1000; }
  const later = async (min: number) => { t += min * 60_000; e.tick(); await e.idle(); await new Promise((r) => { setTimeout(r, 20); }); }, day = async () => e.once('day', { day: e.ctx().today }), all = () => [...e.ctx().s.haps()].filter((h) => h.focus);
  return { e, later, day, all, asked: () => asked, [Symbol.dispose]: () => e.stop() };
}
const DECK = ['Finish the Meridian deck by Friday'];

test('from an empty app: said, on top of the day with its minutes, and over at the end that was said', async () => {
  using l = await life(); const a = await l.e.say('Focus on the Meridian deck till 11:30'); assert.equal(a.state, 'done'); assert.equal(a.line, 'You are on the Meridian deck until 11:30.');
  let v = await l.day(); assert.equal(v.line, 'You are on the Meridian deck until 11:30.'); assert.equal(v.focus?.name, 'Meridian deck'); assert.equal(v.focus?.text, 'Since 10:00. 90 minutes to go.'); assert.ok(![...v.above, ...v.today, ...v.below].some((r) => /Meridian/.test(r.name)), 'and it stands there once');
  await l.later(38); v = await l.day(); assert.equal(v.focus?.text, 'Since 10:00. 52 minutes to go.'); assert.ok(Math.abs(v.focus!.share! - 38 / 90) < 0.01);
  await l.later(200); v = await l.day(); assert.equal(v.focus, undefined); assert.deepEqual(l.all().map((h) => [h.state, h.when.minutes]), [['done', 90]], 'it counts to its end and not until somebody looked'); assert.ok(v.above.some((r) => r.name === 'Meridian deck')); assert.equal(l.asked(), 0);
});
test('the buttons: done now, and fifteen minutes more, each with one Undo', async () => {
  using l = await life(); await l.e.say('Focus on the Meridian deck for 90 minutes'); await l.later(30); const id = l.all()[0].id;
  const m = await l.e.run({ do: 'focus', id, how: 'more' }); assert.ok(m.ok); assert.match((await l.day()).line!, /until 11:45/); await l.e.run({ do: 'undo', change: m.change! }); assert.match((await l.day()).line!, /until 11:30/);
  const d = await l.e.run({ do: 'focus', id, how: 'done' }); assert.ok(d.ok); assert.deepEqual([l.all()[0].state, l.all()[0].when.minutes], ['done', 30]); await l.e.run({ do: 'undo', change: d.change! }); assert.ok((await l.day()).focus, 'and it runs again');
  const s = await l.e.say('Focus on the budget'); assert.equal((await l.e.run({ do: 'undo', change: s.change! })).ok, true); assert.equal((await l.day()).focus?.name, 'Meridian deck', 'the one before is taken up again');
});
test('without an end it runs until they stop, is asked about after three hours, and counts nothing before that', async () => {
  using l = await life(); assert.equal((await l.e.say('Focus on the Meridian deck')).line, 'You are on the Meridian deck since 10:00.'); let v = await l.day(); assert.equal(v.focus?.share, undefined); assert.equal(v.focus?.text, 'Since 10:00.');
  await l.later(500); v = await l.day(); assert.equal(v.focus?.asks?.text, 'Still on it, or did you stop around 13:00?'); assert.equal(l.all()[0].state, 'planned'); const id = l.all()[0].id;
  assert.ok((await l.e.run({ do: 'focus', id, how: 'still' })).ok); assert.equal((await l.day()).focus?.asks, undefined); await l.later(181); assert.ok((await l.day()).focus?.asks);
  const a = await l.e.say('Stopped at 1'); assert.equal(a.state, 'done'); assert.match(a.line!, /^3h.* on the Meridian deck, 10:00 to 13:00\.$/); assert.equal(l.all()[0].when.minutes, 180); assert.equal((await l.day()).focus, undefined);
});
test('over midnight it is one stretch, on the evening it began', async () => {
  using l = await life({ at: '2026-12-22T23:00' }); await l.e.say('Focus on the Meridian deck'); await l.later(120); assert.equal((await l.e.say('Stopped')).state, 'done'); assert.deepEqual([l.all()[0].when.day, l.all()[0].when.minutes], ['2026-12-22', 120]);
});
test('the next one ends the one before, and says so', async () => {
  using l = await life(); await l.e.say('Focus on the Meridian deck till 12'); await l.later(20); const a = await l.e.say('Focus on the budget for 40 minutes'); assert.equal(a.line, 'You are on the budget until 11:00. The Meridian deck ended there, after 20m.'); assert.deepEqual(l.all().map((h) => [h.text, h.state, h.when.minutes]).sort(), [['Meridian deck', 'done', 20], ['budget', 'planned', 40]]);
});
test('hours on a task or a project that is on record: begun, or told afterwards', async () => {
  using l = await life({ told: DECK }); assert.match((await l.e.say('Started on the Meridian deck')).line!, /^You are on /); await l.later(60); await l.e.say('Stopped 10 minutes ago'); assert.equal(l.all()[0].when.minutes, 50); assert.ok(l.all()[0].thing);
  const a = await l.e.say('Worked 3 hours on the Meridian deck yesterday'); assert.equal(a.state, 'done'); const h = [...l.e.ctx().s.haps()].find((x) => x.when.day === '2026-12-21' && x.act === 'do')!; assert.deepEqual([h.when.minutes, h.state, h.thing], [180, 'done', l.all()[0].thing]);
});
test('what is no focus stays what it was: a medicine, a day that is still to come, a way of life, and what nobody put on record', async () => {
  for (const s of ['Started on metformin today', 'Stopped the metformin', 'Started the antibiotics', 'Focus on my health', 'Focus on the metformin till 11', 'Focus on the deck tomorrow at 10', 'Should I focus on the deck?', 'Started on something new', 'Spent 2 hours on Instagram', 'Focus more on family this year', 'Stopped at 6', 'Done', 'Working on the Harbour deck']) { using l = await life(); await l.e.say(s); assert.deepEqual(l.all(), [], s); assert.equal((await l.day()).focus, undefined, s); }
  // While one runs, a word about a medicine never ends it.
  using m = await life(); await m.e.say('Focus on the deck till 12'); await m.later(10); for (const s of ['Stopped the metformin', 'Took my metformin', 'Done with the metformin']) { await m.e.say(s); assert.equal(m.all()[0].state, 'planned', s); }
});
test('danger comes first, also inside such a sentence', async () => {
  using l = await life(); const a = await l.e.say('Focus on ending my life till 11:30'); assert.equal(a.state, 'care'); assert.deepEqual(l.all(), []);
});
test('nothing of it rings', async () => {
  using l = await life(); await l.e.say('Focus on the deck till 11:30'); const { agendaOf } = await import('../src/agenda.ts'); assert.deepEqual(agendaOf(l.e.ctx()).entries.filter((x) => /deck/i.test(JSON.stringify(x))), []);
});
test('a tablet that has just rung is meant by "Done" as well as a clock is, so the clock goes on', async () => {
  using l = await life({ told: ['Thyronorm at 10:30 am every day'] }); await l.e.say('Focus on the deck till 12'); await l.later(31); await l.e.say('Done'); assert.equal(l.all()[0].state, 'planned'); await l.e.say('Stopped the deck'); assert.equal(l.all()[0].state, 'done', 'by its name it ends');
});
test('its hours reach the project it is for, and "Deep work" where somebody tracks that, and an Undo takes both back', async () => {
  using l = await life(); const c = l.e.ctx(), base = { by: c.w.me, via: 'said' as const, made: c.now }; c.s.commit(c.w.me, [{ ...base, id: 'web', role: 'project', name: 'Meridian website' }, { ...base, id: 'pitch', role: 'task', name: 'Write the pitch', parent: 'web' }, { ...base, id: 'dw', role: 'line', name: 'Deep work', page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' } }]);
  const of = (id: string, n: number) => ({ id, n }), sums = () => ['web', 'dw'].map((id) => of(id, [...l.e.ctx().s.haps()].filter((h) => h.state === 'done').flatMap((h) => h.effects).filter((e) => e.thing === id).reduce((a, e) => a + e.n!, 0)));
  await l.e.say('Focus on the pitch for 40 minutes'); assert.deepEqual(sums(), [of('web', 0), of('dw', 0)], 'nothing before it is over'); await l.later(41); assert.deepEqual(sums(), [of('web', 40), of('dw', 40)]);
  const a = await l.e.say('Worked 2 hours on the Meridian website yesterday'); assert.deepEqual(sums(), [of('web', 160), of('dw', 160)]); await l.e.run({ do: 'undo', change: a.change! }); assert.deepEqual(sums(), [of('web', 40), of('dw', 40)]);
});
test('it stands in the place of its block in the day, and two of one name are asked about once', async () => {
  using l = await life(); const c = l.e.ctx(), base = { by: c.w.me, via: 'said' as const, made: c.now }; c.s.commit(c.w.me, [{ ...base, id: 'w1', role: 'project', name: 'Meridian website' }, { ...base, id: 'w2', role: 'project', name: 'Meridian brochure' }, { ...base, id: 'k', role: 'task', name: 'Write the pitch' }, { id: 'b', act: 'do', by: c.w.me, via: 'said', thing: 'k', state: 'planned', when: { day: c.today, start: `${c.today}T10:00`, minutes: 90 }, effects: [] }]);
  const rows = async () => { const v = await l.day(); return [...v.above, ...v.today, ...v.below].filter((r) => /pitch/i.test(r.name)).length; }; assert.equal(await rows(), 1); await l.e.say('Focus on the pitch till 11'); assert.equal(await rows(), 0); await l.later(90); assert.equal(await rows(), 1, 'and once afterwards');
  const q = await l.e.say('Started on the Meridian'); assert.equal(q.state, 'asking'); assert.deepEqual(q.question!.options.map((o) => o.label), ['Meridian website', 'Meridian brochure']); await l.e.run({ do: 'choose', turn: q.id, key: 'f2' }); assert.equal(l.all().find((h) => h.state === 'planned')!.thing, 'w2');
});
test('how long it has been so far, of what was told and nothing else, and "No, 2 hours" puts the last one right', async () => {
  using l = await life(); const c = l.e.ctx(), base = { by: c.w.me, via: 'said' as const, made: c.now }; c.s.commit(c.w.me, [{ ...base, id: 'w1', role: 'project', name: 'Meridian website' }, { ...base, id: 'k', role: 'task', name: 'Write the pitch' }]);
  assert.match((await l.e.say('How long have I spent on the Meridian website?')).line!, /^Nothing yet for .*Meridian website/); await l.e.say('Worked 3 hours on the Meridian website yesterday');
  const a = await l.e.say('No, 2 hours'); assert.match(a.line!, /^2h on .*Meridian website, instead of 3h\.$/); assert.match((await l.e.say('How much time have I spent on the Meridian website?')).line!, /: 2h\. I count only what you told me\.$/);
  await l.e.run({ do: 'undo', change: a.change! }); assert.match((await l.e.say('How long have I worked on the Meridian website so far?')).line!, /: 3h\./);
  await l.e.say('Worked 40 minutes on the pitch'); await l.e.say('Worked 50 minutes on the pitch'); assert.match((await l.e.say('How long have I spent on the pitch?')).line!, /90m|1h 30m/);
  // Said of anything else, a "No" with a length is nothing of the kind.
  using m = await life(); await m.e.say('Rent is 22000 on the 1st'); const n = [...m.e.ctx().s.haps()].filter((h) => h.state === 'done' && h.act === 'do').length; await m.e.say('No, 2 hours'); assert.equal([...m.e.ctx().s.haps()].filter((h) => h.state === 'done' && h.act === 'do').length, n);
});
