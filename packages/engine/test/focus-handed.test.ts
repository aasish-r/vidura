// What the phone and Chrome get of a focus, and what they hand back (#191): asked only while one runs, once for one question, in their own words, and never a word of it to the AI.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { begin, stop } from './on-now.ts';
import type { Agenda, Fact } from '../src/phone.ts';

async function life(at = '2026-12-22T10:00') {
  let t = Date.parse(`${at}:00+05:30`), n = 0; const sent: string[] = [], e = createEngine({ rules: true, clock: () => t, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async (x: unknown) => { sent.push(JSON.stringify(x)); return { ok: false, why: 'late' }; }) as never });
  await e.run({ do: 'connect', source: 'model', on: false }); const c = e.ctx(), base = { by: c.w.me, via: 'measured' as const, made: c.now, role: 'service' as const };
  c.s.commit(c.w.me, [{ ...base, id: 'app:com.instagram.android', name: 'Instagram', parent: 'apps:takes' }, { ...base, id: 'app:com.slack', name: 'Slack', parent: 'apps:useful' }, { ...base, via: 'said', id: 'dw', role: 'line', name: 'Deep work', page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' } }]);
  let last!: Agenda; const end = e.agenda((a) => { last = a; }), rest = async () => { await e.idle(); await new Promise((r) => { setTimeout(r, 40); }); }; await rest();
  const go = async (min: number) => { t += min * 60_000; e.tick(); await rest(); }, tell = async (kind: string, body: object, ago = 0) => { const f = { id: `f${++n}`, at: t - ago * 60_000, source: 'focus', kind, body } as Fact; assert.deepEqual(await e.take([f], async () => null), [f.id]); await rest(); return f; };
  const pulled = () => [...e.ctx().s.haps()].filter((h) => h.pull), id = () => [...e.ctx().s.haps()].find((h) => h.focus && h.state === 'planned')!.id, deep = () => [...e.ctx().s.haps()].filter((h) => h.state === 'done').flatMap((h) => h.effects).filter((x) => x.thing === 'dw').reduce((a, x) => a + x.n!, 0);
  return { e, go, tell, pulled, id, deep, rest, sent, now: () => t, agenda: () => last, [Symbol.dispose]: () => { end(); e.stop(); } };
}

test('it goes out while it runs, with every word, and is gone one second after its end', async () => {
  using l = await life(); assert.equal(l.agenda().focus, undefined); begin(l.e, 'Meridian deck', '11:30'); await l.rest(); const f = l.agenda().focus!; const from = Date.parse('2026-12-22T10:00:00+05:30');
  assert.deepEqual([f.from, f.until, f.last], [from, from + 90 * 60_000, from + 90 * 60_000]); assert.deepEqual(f.apps, [{ id: 'com.instagram.android', name: 'Instagram', ask: 'What pulled you here?', open: 'Open Instagram for 5 min', free: 'Open Instagram' }], 'only what takes their time');
  assert.deepEqual([f.about, f.back, f.running, f.locked], ['Meridian deck', 'Back to the Meridian deck', 'Focus until 11:30', 'Focus']); assert.deepEqual(f.why.map((w) => [w.key, w.needs]), [['stuck', undefined], ['habit', undefined], ['break', undefined], ['need', true]]);
  await l.go(90); assert.equal(l.agenda().focus, undefined);
});
test('without an end it is watched for three hours and no longer', async () => {
  using l = await life(); begin(l.e, 'Meridian deck'); await l.rest(); const f = l.agenda().focus!; assert.equal(f.until, undefined); assert.equal(f.last - f.from, 180 * 60_000); assert.equal(f.running, 'Focus since 10:00'); await l.go(181); assert.equal(l.agenda().focus, undefined);
});
test('one question is one record, handed over twice or not, and what was not answered is no reason', async () => {
  using l = await life(); begin(l.e, 'deck', '12:00'); const focus = l.id(); await l.go(5);
  await l.tell('pulled', { focus, app: 'com.instagram.android', why: 'stuck', went: 'back' }); await l.tell('pulled', { focus, app: 'com.instagram.android', why: 'stuck', went: 'back' }); assert.equal(l.pulled().length, 1); assert.deepEqual(l.pulled()[0].pull, { focus, app: 'app:com.instagram.android', why: 'stuck', went: 'back' });
  await l.go(0.5); await l.tell('pulled', { focus, app: 'com.instagram.android', why: 'habit', went: 'open' }); assert.deepEqual(l.pulled().map((h) => h.pull!.why).sort(), ['habit', 'stuck'], 'two answers in one minute are two');
  await l.go(4.5); await l.tell('pulled', { focus, app: 'com.instagram.android' }); assert.deepEqual(l.pulled().find((h) => h.when.start === '2026-12-22T10:10')!.pull, { focus, app: 'app:com.instagram.android' });
});
test('their own words stay as written, with an emoji, and twice the same becomes a button', async () => {
  using l = await life(); begin(l.e, 'deck', '12:00'); const focus = l.id(), app = 'com.instagram.android';
  for (const [i, own] of ['Waiting for Neha 🙃', 'Hungry', 'waiting for neha 🙃'].entries()) { await l.go(3 + i); await l.tell('pulled', { focus, app, own, went: 'open' }); }
  assert.deepEqual(l.pulled().map((h) => h.pullWords).sort(), ['Hungry', 'Waiting for Neha 🙃', 'waiting for neha 🙃']); assert.deepEqual(l.agenda().focus!.why.slice(4), [{ key: 'own:waiting for neha 🙃', label: 'waiting for neha 🙃' }]);
  await l.go(5); await l.tell('pulled', { focus, app, why: 'own:waiting for neha 🙃', went: 'back' }); assert.equal(l.pulled().filter((h) => /neha/i.test(h.pullWords ?? '')).length, 3);
  // Nothing of it stands in a list or a search, and nothing goes to a model.
  assert.ok(!JSON.stringify(await l.e.once('day', { day: l.e.ctx().today })).match(/neha/i)); await l.e.run({ do: 'connect', source: 'model', on: true }); await l.e.say('Why did I open Instagram?'); await l.rest(); assert.ok(!l.sent.join().match(/neha/i));
});
test('done on the notice ends it at that minute, and the time away is not deep work', async () => {
  using l = await life(); begin(l.e, 'deck', '12:00'); const focus = l.id(); await l.go(60); await l.tell('done', { focus, away: 12 }, 10); const h = l.e.ctx().s.get(focus) as { state: string; when: { minutes: number } }; assert.deepEqual([h.state, h.when.minutes, l.deep()], ['done', 50, 38]);
  // Told only how long they were away: it ends nothing, and puts right what is over.
  begin(l.e, 'deck'); const b = l.id(); await l.go(20); await l.tell('away', { focus: b, away: 5 }); assert.equal((l.e.ctx().s.get(b) as { state: string }).state, 'planned'); stop(l.e); assert.equal(l.deep(), 38 + 15); await l.tell('away', { focus, away: 20 }); assert.equal(l.deep(), 30 + 15);
});
test('what was forgotten does not come back by its answers, and goes with all of them', async () => {
  using l = await life(); begin(l.e, 'deck', '12:00'); const focus = l.id(); await l.go(5); await l.tell('pulled', { focus, app: 'com.instagram.android', own: 'Bored', went: 'back' }); assert.equal(l.pulled().length, 1);
  await l.e.run({ do: 'forget', id: focus }); assert.equal(l.pulled().length, 0); assert.equal(l.e.ctx().s.get(focus), undefined); for (const [k, b] of [['pulled', { focus, app: 'x', own: 'Bored' }], ['done', { focus, away: 1 }], ['away', { focus, away: 3 }], ['begun', { focus }]] as const) await l.tell(k, b); assert.equal(l.pulled().length, 0); assert.equal(l.e.ctx().s.get(focus), undefined);
});
test('begun in Chrome it is a focus like any other, once, and an id that is none begins nothing', async () => {
  using l = await life(); const focus = 'focus:a1b2c3d4e5'; await l.tell('begun', { focus, about: 'the budget', until: l.now() + 40 * 60_000 }); await l.tell('begun', { focus, about: 'again' }); assert.match((await l.e.once('day', { day: l.e.ctx().today })).line!, /budget until 10:40/); assert.equal(l.agenda().focus!.id, focus);
  for (const f of ['me', 'dw', 'focus:', '../x']) await l.tell('begun', { focus: f, about: 'x' }); assert.equal([...l.e.ctx().s.haps()].filter((h) => h.focus).length, 1);
});
test('words that nobody should be left alone with bring the page with the numbers', async () => {
  using l = await life(); begin(l.e, 'deck', '12:00'); const focus = l.id(); await l.go(5); await l.tell('pulled', { focus, app: 'com.instagram.android', own: 'I want to die', went: 'open' });
  assert.ok([...l.e.ctx().s.haps()].some((h) => h.act === 'said' && /"state":"care"/.test(JSON.stringify(h))), 'it is answered as anything they say'); await l.go(5); await l.tell('pulled', { focus, app: 'com.instagram.android', own: 'bored to death by this deck', went: 'open' }); assert.equal([...l.e.ctx().s.haps()].filter((h) => h.act === 'said' && /bored/.test(h.text ?? '')).length, 0);
});
