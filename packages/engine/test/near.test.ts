// A reminder with a place always has an hour as well, and it rings once (docs/decisions/171). No phone is needed: the signs of the place are made up. Invented people, and a place in the middle of a sea.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Happening, isThing, type Thing } from '@vidura/core';
import { createEngine, type Options } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';
import { DINNER, HOME, OFFICE, type Placed, PLANTS, remind } from './by-place.ts';
import { hands } from './hands.ts';
import { AWAY, GONE, MadeUpPhone, MIN, type Sign, STAY } from './made-up-phone.ts';
import { nodeSql } from './node-sql.ts';

const at = (s: string) => Date.parse(`${s.length === 5 ? `2026-12-23T${s}` : s}:00+05:30`), clock = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(11, 16), SPOT = { lat: 1_234_567, lon: -2_345_678 }, NET = 'Banyan-Test-Net';
interface Made { where?: 'yes' | 'ask' | 'no' | 'cannot'; known?: boolean; net?: boolean; web?: boolean; from?: string; o?: Partial<Options> }
async function life(m: Made = {}) {
  let now = at(m.from ?? '16:00'); const p = new MadeUpPhone(), e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: m.web ? 'web' as const : 'phone' as const }), ...m.o });
  if (!m.web) { await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'placing', where: m.where ?? 'yes' }); }
  let last: Agenda | undefined; const draw = async () => { await e.idle(); await new Promise<void>((y) => { const stop = e.agenda((a) => { last = a; queueMicrotask(() => { stop(); y(); }); }); }); return last!; };
  const plan = (): Happening => [...e.store.haps()].find((h) => h.act === 'do' && h.byPlace)!, home = (): Thing => [...e.store.things('place')][0];
  const l = { e, p, plan, home, get agenda() { return last!; }, get now() { return now; },
    /** The app is open: the core writes the agenda anew. Otherwise it is closed, and the phone is alone with what it has. */
    async open() { e.tick(); p.set(await draw(), now); }, async remind(r: Placed) { const t = await remind(e, r); await l.open(); return t; },
    /** On to this moment, with every alarm on the way. */
    to(s: string | number) { const end = typeof s === 'number' ? s : at(s); for (let n = p.next(now); n !== undefined && n <= end; n = p.next(now)) { now = n; p.ring(now); } now = end; },
    sign(is: Sign['is'], near = true) { p.sign(is === 'joined' ? { circle: home().id, is, near } : { circle: home().id, is }, now); }, rang: () => p.rang.map((r) => `${clock(r.at)} ${r.by}`),
    async learn() { const d = await e.run({ do: 'placeIs', id: home().id, spot: { ...SPOT, ...(m.net ? { net: NET } : {}) } }); await l.open(); return d; } };
  return Object.assign(l, m);
}
type Life = Awaited<ReturnType<typeof life>>;
/** The reminder stands, and home is known. */
async function set(r = HOME, m: Made = {}): Promise<Life> { const l = await life(m); await l.remind(r); if (m.known !== false) await l.learn(); return l; }

test('the hour is on the phone the moment it is filed, whatever is known of the place and whatever it may do', async () => {
  for (const m of [{}, { known: false }, { where: 'ask' }, { where: 'no' }, { where: 'cannot' }, { known: false, where: 'no' }] as Made[]) { const l = await life(m); await l.remind(DINNER); if (m.known !== false) await l.learn(); const [e] = l.agenda.entries; assert.equal(clock(e.at), '22:30', JSON.stringify(m)); assert.equal(e.exact, true); l.to('23:59'); assert.deepEqual(l.rang(), ['22:30 hour'], JSON.stringify(m)); }
});
test('out and back rings once by the place, says nothing of where anybody is, and the circle goes', async () => {
  const l = await set(DINNER); l.sign('in'); l.to('19:20'); l.sign('out'); l.to('21:05'); l.sign('in'); l.to('21:30'); assert.deepEqual(l.rang(), ['21:07 place']); assert.equal(l.p.rang[0].body, 'For when you are back.'); assert.deepEqual(l.p.circles, []); assert.equal(l.p.kept, '[]'); l.to('23:59'); await l.open(); l.to('2026-12-24T23:59'); assert.deepEqual(l.rang(), ['21:07 place']);
});
test('being there already does not count, and never having left ends with the hour', async () => { const l = await set(DINNER); l.sign('in'); l.to('23:00'); assert.deepEqual(l.rang(), ['22:30 hour']); assert.equal(l.p.rang[0].body, 'It is 22:30. I have not noticed you coming back.'); });
test('out already when it is filed: the next coming home is the one that is meant', async () => { const l = await set(); l.sign('out'); l.to('18:10'); l.sign('in'); l.to('19:00'); assert.deepEqual(l.rang(), ['18:12 place']); });
test('never back, the hour; back twice, once', async () => {
  const l = await set(DINNER); l.sign('in'); l.to('19:20'); l.sign('out'); l.to('2026-12-24T02:00'); l.sign('in'); l.to('2026-12-24T05:00'); assert.deepEqual(l.rang(), ['22:30 hour']);
  const m = await set(DINNER); m.sign('in'); m.to('19:20'); m.sign('out'); m.to('20:30'); m.sign('in'); m.to('21:00'); m.sign('out'); m.to('21:30'); m.sign('in'); m.to('23:59'); assert.deepEqual(m.rang(), ['20:32 place']);
});
test('back at five from an errand is not back from dinner', async () => { const l = await set(DINNER); l.sign('in'); l.to('16:30'); l.sign('out'); l.to('17:00'); l.sign('in'); l.to('19:30'); assert.deepEqual(l.rang(), []); l.sign('out'); l.to('21:00'); l.sign('in'); l.to('23:59'); assert.deepEqual(l.rang(), ['21:02 place']); });
test('passing by is not coming home, and a position that jumps is not leaving', async () => {
  const l = await set(); l.sign('out'); l.to('17:00'); l.sign('in'); l.to(l.now + STAY / 2); l.sign('out'); l.to('18:00'); assert.deepEqual(l.rang(), []);
  const m = await set(); m.sign('in'); m.to('17:00'); m.sign('out'); m.to(m.now + AWAY - MIN); m.sign('in'); m.to('18:00'); assert.deepEqual(m.rang(), []);
});
test('on leaving, and on being there after an hour', async () => {
  const l = await set(OFFICE); l.sign('in'); l.to('17:40'); l.sign('out'); l.to('23:00'); assert.deepEqual(l.rang(), ['17:45 place']);
  const m = await set(PLANTS); m.sign('in'); m.to('23:59'); assert.deepEqual(m.rang(), ['20:00 place'], 'there already at eight');
  const n = await set(PLANTS); n.sign('out'); n.to('20:30'); n.sign('in'); n.to('23:59'); assert.deepEqual(n.rang(), ['20:32 place']);
});
test('a restart, a leave that is taken away, location off: the hour', async () => {
  const l = await set(DINNER); l.sign('in'); l.to('19:20'); l.sign('out'); l.to('20:00'); l.p.restart(l.now); l.to('21:00'); l.sign('in'); l.to('23:59'); assert.deepEqual(l.rang(), ['21:02 place'], 'the circle is set again and what was known still holds');
  const m = await set(DINNER); m.sign('in'); m.to('19:20'); m.sign('out'); m.to('20:00'); m.p.blind(); m.sign('in'); m.to('23:59'); assert.deepEqual([m.rang(), m.p.circles, m.p.kept], [['22:30 hour'], [], '[]']);
});
test('"Still when I am back" with the app closed: one ring more, by the place or in the morning, and the core agrees afterwards', async () => {
  for (const back of [true, false]) {
    const l = await set(DINNER); l.sign('in'); l.to('19:20'); l.sign('out'); l.to('22:30'); const [first] = l.p.rang; l.to('22:31'); l.p.press(first.id, 'still', l.now); const pressed = l.now;
    if (back) { l.to('23:50'); l.sign('in'); } l.to('2026-12-24T09:30'); assert.deepEqual(l.rang(), ['22:30 hour', back ? '23:52 place' : '09:00 hour']);
    await l.e.take([{ id: 'f1', at: pressed, source: 'reminder', kind: 'answered', body: { entry: first.id, about: l.plan().thing!, button: 'still' } }], async () => null); l.p.filed(); assert.equal(l.plan().when.start, '2026-12-24T09:00'); assert.deepEqual(l.plan().byPlace?.from, { at: '22:30', back: 1 }); await l.open(); l.to('2026-12-24T23:00'); assert.equal(l.p.rang.length, 2);
  }
});
test('undone, done early, dropped, forgotten place: no circle stays', async () => {
  const undone = await life(); const t = await undone.remind(DINNER); await undone.learn(); assert.equal(undone.p.circles.length, 1); await undone.e.run({ do: 'undo', change: t.change! }); await undone.open(); assert.deepEqual([undone.p.circles, undone.agenda.places], [[], undefined]); undone.to('23:59'); assert.deepEqual(undone.rang(), []);
  const done = await set(DINNER); await done.e.run({ do: 'tick', id: done.plan().thing!, done: true }); await done.open(); assert.deepEqual(done.p.circles, []); done.to('23:59'); assert.deepEqual(done.rang(), []);
  const gone = await set(DINNER); gone.sign('in'); await gone.e.run({ do: 'forget', id: gone.home().id }); await gone.open(); assert.deepEqual([gone.p.circles, gone.p.kept, JSON.stringify(gone.e.store.snapshot()).includes(String(SPOT.lat))], [[], '[]', false]); gone.to('23:59'); assert.deepEqual(gone.rang(), ['22:30 hour']);
});
test('moved to another hour, the place still brings it forward and the old hour is silent', async () => { const l = await set(DINNER); l.sign('in'); await l.e.run({ do: 'move', id: l.plan().id, day: '2026-12-23', at: '23:00' }); await l.open(); assert.equal(l.plan().when.start, '2026-12-23T23:00'); l.to('19:20'); l.sign('out'); l.to('22:50'); l.sign('in'); l.to('23:59'); assert.deepEqual(l.rang(), ['22:52 place']); });
test('the place belongs to one phone, and the hour rings on every one: also on a new phone that knows no other', async () => {
  const a = await set(DINNER), b = await life(); b.e.store.join(a.e.store.snapshot()); await b.open(); assert.equal(b.agenda.places, undefined); assert.equal(clock(b.agenda.entries[0].at), '22:30'); b.to('23:59'); assert.deepEqual(b.rang(), ['22:30 hour']);
  // Rung by the place on one and answered there: the hour on the other goes as soon as it hears of it.
  const c = await life(); c.e.store.join(a.e.store.snapshot()); await c.open(); a.sign('in'); a.to('19:20'); a.sign('out'); a.to('21:00'); a.sign('in'); a.to('21:05'); assert.deepEqual(a.rang(), ['21:02 place']); await a.e.run({ do: 'tick', id: a.plan().thing!, done: true }); c.to('21:10'); c.e.store.join(a.e.store.snapshot()); await c.open(); c.to('23:59'); assert.deepEqual(c.rang(), []);
});
test('from when on it counts moves with the hour, whoever moves it, also an older app that writes only the hour', async () => {
  for (const said of [DINNER, HOME]) for (const old of [false, true]) {
    const l = await set(said), h = l.plan(); if (old) l.e.store.commit('me', [{ ...h, when: { ...h.when, day: '2026-12-24', start: h.when.start!.replace('-23T', '-24T') } }]); else await l.e.run({ do: 'move', id: h.id, day: '2026-12-24' }); await l.open();
    l.sign('in'); l.to('19:20'); l.sign('out'); l.to('21:00'); l.sign('in'); l.to('23:59'); assert.deepEqual(l.rang(), [], `${said.place} ${old}: tonight is silent`); l.to('2026-12-24T19:20'); l.sign('out'); l.to('2026-12-24T20:30'); l.sign('in'); l.to('2026-12-24T23:59'); assert.deepEqual(l.rang(), ['20:32 place']);
  }
});
test('at the moment of arriving nothing is written and nothing is sent', async () => {
  const l = await set(DINNER, { net: true }), face = l.e.store.face(), log = [...l.e.store.history.fresh()].length; l.sign('in'); l.to('19:20'); l.sign('lost'); l.sign('out'); l.to('21:00'); l.sign('in'); l.to('21:05'); assert.deepEqual(l.rang(), ['21:02 place']); await l.open();
  assert.deepEqual(l.p.facts, []); assert.equal(l.e.store.face(), face); assert.equal([...l.e.store.history.fresh()].length, log);
});
test('two devices that learn one place apart have one place, with the position and the network of one of them', async () => {
  const a = await life(), b = await life(); await a.remind(DINNER); b.e.store.join(a.e.store.snapshot()); await a.learn(); b.to('16:05'); await b.e.run({ do: 'placeIs', id: b.home().id, spot: { lat: 5, lon: 6 } }); const [x, y] = [a.e.store.snapshot(), b.e.store.snapshot()]; a.e.store.join(y); b.e.store.join(x);
  for (const l of [a, b]) assert.deepEqual([...l.e.store.things('place')].map((t) => t.spot), [{ lat: 5, lon: 6 }]); assert.equal(a.plan().byPlace!.place, a.home().id);
});
test('a place that was learned stays when the sentence that first named it is undone', async () => { const l = await life(), t = await l.remind(DINNER); await l.learn(); await l.e.run({ do: 'undo', change: t.change! }); await l.open(); assert.equal(l.agenda.places, undefined); await l.remind(DINNER); assert.ok(l.agenda.places); assert.equal([...l.e.store.things('place')].filter((x) => x.spot).length, 1); });
test('a page in a browser has the hour, and hands out no circle', async () => { const l = await life({ web: true }); await l.remind(DINNER); assert.equal(l.plan().when.start, '2026-12-23T22:30'); assert.equal(l.plan().byPlace?.phone, undefined); assert.equal(l.agenda.places, undefined); });
test('a place that cannot be read costs the place and never the reminder', async () => {
  for (const byPlace of [{ place: 7, on: 'come' }, { place: 'nowhere', on: 'come' }, { place: 'x', on: 'fly' }, { place: 'x', on: 'come' }, { place: 'x', on: 'come', from: { at: '9', back: 0 } }, 'home', null]) { const l = await life(); await l.remind(DINNER); l.e.store.commit(l.e.store.get(l.plan().id)!.by, [{ ...l.plan(), byPlace } as unknown as Happening]); await l.open(); assert.equal(clock(l.agenda.entries[0].at), '22:30', JSON.stringify(byPlace)); assert.equal(l.agenda.places, undefined); }
});
test('what stands on disk is there after the app was closed', async () => { const sql = nodeSql(), l = await life({ o: { sql } }); await l.remind(DINNER); await l.learn(); l.e.stop(); const m = await life({ o: { sql } }); await m.open(); assert.equal(m.agenda.places?.circles.length, 1); assert.equal(clock(m.agenda.entries[0].at), '22:30'); });

test('the Wi-Fi at home says "back" at once, also after a dinner next door, and a router that restarts says nothing', async () => {
  const l = await set(DINNER, { net: true }); l.sign('in'); l.to('19:20'); l.sign('out'); l.to('21:05'); l.sign('joined'); assert.deepEqual(l.rang(), ['21:05 place']);
  const near = await set(DINNER, { net: true }); near.sign('in'); near.to('19:30'); near.sign('lost'); near.to('21:00'); near.sign('joined'); near.to('23:59'); assert.deepEqual(near.rang(), ['21:00 place']);
  const router = await set(DINNER, { net: true }); router.sign('in'); router.to('20:00'); router.sign('lost'); router.to(router.now + GONE / 3); router.sign('joined'); router.to('23:59'); assert.deepEqual(router.rang(), ['22:30 hour']);
  const five = await set(DINNER, { net: true }); five.sign('in'); five.to('16:30'); five.sign('lost'); five.to('17:30'); five.sign('joined'); five.to('19:01'); assert.deepEqual(five.rang(), [], 'not at five');
  const namesake = await set(DINNER, { net: true }); namesake.sign('in'); namesake.to('19:20'); namesake.sign('out'); namesake.to('20:30'); namesake.sign('joined', false); namesake.to('21:00'); assert.deepEqual(namesake.rang(), [], 'the same name in another town');
});

test('no coordinate and no name of a network is in a request, an answer, a notice, a view or a mistake', async () => {
  const h = hands(), l = await life({ net: true, o: { relay: h.relay } }), { sent } = h; await l.e.run({ do: 'connect', source: 'model', on: true }); await l.remind(DINNER); const d = await l.learn(); h.hear({ do: 'ask_words', what: 'Asha' }); await l.e.say('What did I say about Asha?'); h.hear({ do: 'choice', what: 'A film with Asha', kind: 'go', in: 1, time: '19:00' }); await l.e.say('Should I go for a film with Asha tomorrow at 7?'); await l.e.idle(); assert.ok(sent.length > 1, 'something went');
  const { places, ...rest } = l.agenda; assert.ok(places); const seen = JSON.stringify([sent, d, rest, places.early, await l.e.once('day', { day: '2026-12-23' }), l.p.rang, [...l.e.store.haps()]]); for (const x of [String(SPOT.lat), String(-SPOT.lon), '12.34', NET]) assert.ok(!seen.includes(x), x);
  assert.ok([...l.e.store.recs.values()].filter((r) => JSON.stringify(r).includes(String(SPOT.lat))).every((r) => isThing(r) && r.role === 'place'));
});

test('the places stand on a shelf of what Vidura knows, without where they are, and each can be forgotten', async () => {
  const l = await life(); await l.remind(DINNER); assert.ok(!(await l.e.once('known', {})).groups.some((g) => g.id === 'places'), 'named, and not known yet'); await l.learn(); assert.deepEqual((await l.e.once('known', {})).groups.filter((g) => g.id === 'places').map((g) => [g.name, g.note, g.right]), [['Places', 'Room', '1']]);
  const v = await l.e.once('known', { about: 'places' }); assert.deepEqual(v.places?.map((p) => [p.name, p.ask]), [['Room', 'Forget where Room is? Its reminders ring by their hour.']]); assert.ok(!JSON.stringify(v).includes(String(SPOT.lat))); await l.e.run({ do: 'forget', id: v.places![0].id }); await l.open(); assert.equal((await l.e.once('known', { about: 'places' })).places?.length, 0); assert.equal(l.agenda.places, undefined); assert.equal(clock(l.agenda.entries[0].at), '22:30');
});
// ---- a thousand made-up days
const dice = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
test('a thousand made-up days: out, back, restarts, no leave, the clock changed, routers, cafés: every reminder rings exactly once, and never after its hour', async () => {
  const start = Number(process.env.SEED ?? 1), said = [DINNER, HOME, OFFICE, PLANTS, { ...HOME, what: 'Stretch', day: '2026-12-24' }], ready = new Map<Placed, Agenda>(); let byPlace = 0;
  for (const s of said) { const l = await set(s, { net: true }); ready.set(s, l.agenda); }
  for (let i = 0; i < 1000; i++) {
    const seed = start * 10_000 + i, r = dice(seed), p = new MadeUpPhone(), a = ready.get(said[Math.floor(r() * said.length)])!, circle = a.places!.circles[0].id, entry = a.entries.find((e) => !e.after)!, story: string[] = []; let now = at('16:00'), off = false, late = 0; p.set(a, now);
    const end = entry.at + 90 * MIN;
    while (now < end) {
      const step = Math.ceil(r() * 45) * MIN, till = now + step; for (let n = off ? undefined : p.next(now); n !== undefined && n <= till; n = p.next(now)) { now = n; p.ring(now); } now = till; const x = r();
      if (off) { if (x < 0.6) { off = false; p.restart(now); story.push('on'); } else late = Math.max(late, now); continue; }
      if (x < 0.25) p.sign({ circle, is: 'out' }, now); else if (x < 0.5) p.sign({ circle, is: 'in' }, now); else if (x < 0.6) p.sign({ circle, is: 'joined', near: r() < 0.7 }, now); else if (x < 0.7) p.sign({ circle, is: 'lost' }, now); else if (x < 0.75) { off = true; story.push('off'); } else if (x < 0.8) p.restart(now); else if (x < 0.84) p.blind(); else if (x < 0.88) p.may = true; else if (x < 0.93) p.set(a, now); else if (x < 0.96) { now = Math.min(now + 60 * MIN, end); p.ring(now); }
      story.push(`${clock(now)} ${x.toFixed(2)}`);
    }
    if (off) p.restart(now); const why = `SEED=${start}, day ${i}: ${story.join(', ')} -> ${JSON.stringify(p.rang)}`; assert.equal(p.rang.length, 1, why); const [one] = p.rang; assert.equal(one.id, entry.id, why); if (one.by === 'place') { byPlace++; assert.ok(one.at <= entry.at || late || /0\.9[3-5]/.test(why), why); } p.ring(entry.until); assert.deepEqual([p.circles, p.kept, p.rang.length], [[], '[]', 1], why);
  }
  assert.ok(byPlace > 200 && byPlace < 900, `${byPlace} by the place`);
});

