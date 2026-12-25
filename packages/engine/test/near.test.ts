// A reminder with a place always has an hour as well, and it rings once (docs/decisions/171). No phone is needed: the signs of the place are made up. Invented people, and a place in the middle of a sea.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Answer } from '@vidura/assistant';
import { type Happening, isThing, type Thing } from '@vidura/core';
import { createEngine, type Host, type Options } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';
import { AWAY, GONE, MadeUpPhone, MIN, type Sign, STAY } from './made-up-phone.ts';
import { nodeSql } from './node-sql.ts';

const at = (s: string) => Date.parse(`${s.length === 5 ? `2026-12-23T${s}` : s}:00+05:30`), clock = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(11, 16), SPOT = { lat: 1_234_567, lon: -2_345_678 }, NET = 'Banyan-Test-Net';
interface Made { where?: 'yes' | 'ask' | 'no' | 'cannot'; known?: boolean; net?: boolean; web?: boolean; from?: string; o?: Partial<Options> }
async function life(m: Made = {}) {
  let now = at(m.from ?? '16:00'); const p = new MadeUpPhone(), e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: m.web ? 'web' as const : 'phone' as const }), ...m.o });
  if (!m.web) { await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'placing', where: m.where ?? 'yes' }); } await e.run({ do: 'connect', source: 'model', on: false });
  let last: Agenda | undefined; const draw = async () => { await e.idle(); await new Promise<void>((y) => { const stop = e.agenda((a) => { last = a; queueMicrotask(() => { stop(); y(); }); }); }); return last!; };
  const plan = (): Happening => [...e.store.haps()].find((h) => h.act === 'do' && h.byPlace)!, home = (): Thing => [...e.store.things('place')][0];
  const l = { e, p, plan, home, get agenda() { return last!; }, get now() { return now; },
    /** The app is open: the core writes the agenda anew. Otherwise it is closed, and the phone is alone with what it has. */
    async open() { e.tick(); p.set(await draw(), now); }, async say(s: string) { const t = await e.say(s); await l.open(); return t; },
    /** On to this moment, with every alarm on the way. */
    to(s: string | number) { const end = typeof s === 'number' ? s : at(s); for (let n = p.next(now); n !== undefined && n <= end; n = p.next(now)) { now = n; p.ring(now); } now = end; },
    sign(is: Sign['is'], near = true) { p.sign(is === 'joined' ? { circle: home().id, is, near } : { circle: home().id, is }, now); }, rang: () => p.rang.map((r) => `${clock(r.at)} ${r.by}`),
    async learn() { const d = await e.run({ do: 'placeIs', id: home().id, spot: { ...SPOT, ...(m.net ? { net: NET } : {}) } }); await l.open(); return d; } };
  return Object.assign(l, m);
}
type Life = Awaited<ReturnType<typeof life>>;
/** The reminder stands, and home is known. */
async function set(said = 'Remind me to call Asha when I get home', m: Made = {}): Promise<Life> { const l = await life(m); await l.say(said); if (m.known !== false) await l.learn(); return l; }
const DINNER = 'Remind me to call Asha when I get back to my room after dinner';

test('the hour is on the phone the moment it is said, whatever is known of the place and whatever it may do', async () => {
  for (const m of [{}, { known: false }, { where: 'ask' }, { where: 'no' }, { where: 'cannot' }, { known: false, where: 'no' }] as Made[]) { const l = await life(m); await l.say(DINNER); if (m.known !== false) await l.learn(); const [e] = l.agenda.entries; assert.equal(clock(e.at), '22:30', JSON.stringify(m)); assert.equal(e.exact, true); l.to('23:59'); assert.deepEqual(l.rang(), ['22:30 hour'], JSON.stringify(m)); }
});
test('out and back rings once by the place, says nothing of where anybody is, and the circle goes', async () => {
  const l = await set(DINNER); l.sign('in'); l.to('19:20'); l.sign('out'); l.to('21:05'); l.sign('in'); l.to('21:30'); assert.deepEqual(l.rang(), ['21:07 place']); assert.equal(l.p.rang[0].body, 'For when you are back.'); assert.deepEqual(l.p.circles, []); assert.equal(l.p.kept, '[]'); l.to('23:59'); await l.open(); l.to('2026-12-24T23:59'); assert.deepEqual(l.rang(), ['21:07 place']);
});
test('being there already does not count, and never having left ends with the hour', async () => { const l = await set(DINNER); l.sign('in'); l.to('23:00'); assert.deepEqual(l.rang(), ['22:30 hour']); assert.equal(l.p.rang[0].body, 'It is 22:30. I have not noticed you coming back.'); });
test('out already when it is said: the next coming home is the one that is meant', async () => { const l = await set(); l.sign('out'); l.to('18:10'); l.sign('in'); l.to('19:00'); assert.deepEqual(l.rang(), ['18:12 place']); });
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
  const l = await set('When I leave the office, remind me to buy milk'); l.sign('in'); l.to('17:40'); l.sign('out'); l.to('23:00'); assert.deepEqual(l.rang(), ['17:45 place']);
  const m = await set('Remind me to water the plants when I am home after 8'); m.sign('in'); m.to('23:59'); assert.deepEqual(m.rang(), ['20:00 place'], 'there already at eight');
  const n = await set('Remind me to water the plants when I am home after 8'); n.sign('out'); n.to('20:30'); n.sign('in'); n.to('23:59'); assert.deepEqual(n.rang(), ['20:32 place']);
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
  const undone = await life(); const t = await undone.say(DINNER); await undone.learn(); assert.equal(undone.p.circles.length, 1); await undone.e.run({ do: 'undo', change: t.change! }); await undone.open(); assert.deepEqual([undone.p.circles, undone.agenda.places], [[], undefined]); undone.to('23:59'); assert.deepEqual(undone.rang(), []);
  const done = await set(DINNER); await done.e.run({ do: 'tick', id: done.plan().thing!, done: true }); await done.open(); assert.deepEqual(done.p.circles, []); done.to('23:59'); assert.deepEqual(done.rang(), []);
  const gone = await set(DINNER); gone.sign('in'); await gone.e.run({ do: 'forget', id: gone.home().id }); await gone.open(); assert.deepEqual([gone.p.circles, gone.p.kept, JSON.stringify(gone.e.store.snapshot()).includes(String(SPOT.lat))], [[], '[]', false]); gone.to('23:59'); assert.deepEqual(gone.rang(), ['22:30 hour']);
});
test('moved to another hour, the place still brings it forward and the old hour is silent', async () => { const l = await set(DINNER); l.sign('in'); const t = await l.say('11 pm'); assert.equal(l.plan().when.start, '2026-12-23T23:00', JSON.stringify(t)); l.to('19:20'); l.sign('out'); l.to('22:50'); l.sign('in'); l.to('23:59'); assert.deepEqual(l.rang(), ['22:52 place']); });
test('the place belongs to one phone, and the hour rings on every one: also on a new phone that knows no other', async () => {
  const a = await set(DINNER), b = await life(); b.e.store.join(a.e.store.snapshot()); await b.open(); assert.equal(b.agenda.places, undefined); assert.equal(clock(b.agenda.entries[0].at), '22:30'); b.to('23:59'); assert.deepEqual(b.rang(), ['22:30 hour']);
  // Rung by the place on one and answered there: the hour on the other goes as soon as it hears of it.
  const c = await life(); c.e.store.join(a.e.store.snapshot()); await c.open(); a.sign('in'); a.to('19:20'); a.sign('out'); a.to('21:00'); a.sign('in'); a.to('21:05'); assert.deepEqual(a.rang(), ['21:02 place']); await a.e.run({ do: 'tick', id: a.plan().thing!, done: true }); c.to('21:10'); c.e.store.join(a.e.store.snapshot()); await c.open(); c.to('23:59'); assert.deepEqual(c.rang(), []);
});
test('from when on it counts moves with the hour, whoever moves it, also an older app that writes only the hour', async () => {
  for (const said of [DINNER, 'Remind me to call Asha when I get home']) for (const old of [false, true]) {
    const l = await set(said), h = l.plan(); if (old) l.e.store.commit('me', [{ ...h, when: { ...h.when, day: '2026-12-24', start: h.when.start!.replace('-23T', '-24T') } }]); else await l.e.run({ do: 'move', id: h.id, day: '2026-12-24' }); await l.open();
    l.sign('in'); l.to('19:20'); l.sign('out'); l.to('21:00'); l.sign('in'); l.to('23:59'); assert.deepEqual(l.rang(), [], `${said} ${old}: tonight is silent`); l.to('2026-12-24T19:20'); l.sign('out'); l.to('2026-12-24T20:30'); l.sign('in'); l.to('2026-12-24T23:59'); assert.deepEqual(l.rang(), ['20:32 place']);
  }
});
test('at the moment of arriving nothing is written and nothing is sent', async () => {
  const l = await set(DINNER, { net: true }), face = l.e.store.face(), log = [...l.e.store.history.fresh()].length; l.sign('in'); l.to('19:20'); l.sign('lost'); l.sign('out'); l.to('21:00'); l.sign('in'); l.to('21:05'); assert.deepEqual(l.rang(), ['21:02 place']); await l.open();
  assert.deepEqual(l.p.facts, []); assert.equal(l.e.store.face(), face); assert.equal([...l.e.store.history.fresh()].length, log);
});
test('two devices that learn one place apart have one place, with the position and the network of one of them', async () => {
  const a = await life(), b = await life(); await a.say(DINNER); b.e.store.join(a.e.store.snapshot()); await a.learn(); b.to('16:05'); await b.e.run({ do: 'placeIs', id: b.home().id, spot: { lat: 5, lon: 6 } }); const [x, y] = [a.e.store.snapshot(), b.e.store.snapshot()]; a.e.store.join(y); b.e.store.join(x);
  for (const l of [a, b]) assert.deepEqual([...l.e.store.things('place')].map((t) => t.spot), [{ lat: 5, lon: 6 }]); assert.equal(a.plan().byPlace!.place, a.home().id);
});
test('"Give me everything" says that the places are in it', async () => { const l = await life(); await l.say(DINNER); assert.doesNotMatch((await l.say('Give me everything')).line ?? '', /places/); await l.learn(); assert.match((await l.say('Give me everything')).line ?? '', /Where your places are stands in them too/); });
test('a place that was learned stays when the sentence that first named it is undone', async () => { const l = await life(), t = await l.say(DINNER); await l.learn(); await l.e.run({ do: 'undo', change: t.change! }); await l.open(); assert.equal(l.agenda.places, undefined); const u = await l.say(DINNER); assert.match(u.question!.text, /^When you are back in your room/); assert.equal([...l.e.store.things('place')].filter((x) => x.spot).length, 1); });
test('a page in a browser files the hour, says so, and hands out no circle', async () => { const l = await life({ web: true }), t = await l.say(DINNER); assert.match(t.line ?? '', /22:30\. I cannot tell from here where you are, so the hour counts\./); assert.equal(l.plan().when.start, '2026-12-23T22:30'); assert.equal(l.plan().byPlace?.phone, undefined); assert.equal(l.agenda.places, undefined); });
test('a place that cannot be read costs the place and never the reminder', async () => {
  for (const byPlace of [{ place: 7, on: 'come' }, { place: 'nowhere', on: 'come' }, { place: 'x', on: 'fly' }, { place: 'x', on: 'come' }, { place: 'x', on: 'come', from: { at: '9', back: 0 } }, 'home', null]) { const l = await life(); await l.say(DINNER); l.e.store.commit(l.e.store.get(l.plan().id)!.by, [{ ...l.plan(), byPlace } as unknown as Happening]); await l.open(); assert.equal(clock(l.agenda.entries[0].at), '22:30', JSON.stringify(byPlace)); assert.equal(l.agenda.places, undefined); }
});
test('what stands on disk is there after the app was closed', async () => { const sql = nodeSql(), l = await life({ o: { sql } }); await l.say(DINNER); await l.learn(); l.e.stop(); const m = await life({ o: { sql } }); await m.open(); assert.equal(m.agenda.places?.circles.length, 1); assert.equal(clock(m.agenda.entries[0].at), '22:30'); });

test('the Wi-Fi at home says "back" at once, also after a dinner next door, and a router that restarts says nothing', async () => {
  const l = await set(DINNER, { net: true }); l.sign('in'); l.to('19:20'); l.sign('out'); l.to('21:05'); l.sign('joined'); assert.deepEqual(l.rang(), ['21:05 place']);
  const near = await set(DINNER, { net: true }); near.sign('in'); near.to('19:30'); near.sign('lost'); near.to('21:00'); near.sign('joined'); near.to('23:59'); assert.deepEqual(near.rang(), ['21:00 place']);
  const router = await set(DINNER, { net: true }); router.sign('in'); router.to('20:00'); router.sign('lost'); router.to(router.now + GONE / 3); router.sign('joined'); router.to('23:59'); assert.deepEqual(router.rang(), ['22:30 hour']);
  const five = await set(DINNER, { net: true }); five.sign('in'); five.to('16:30'); five.sign('lost'); five.to('17:30'); five.sign('joined'); five.to('19:01'); assert.deepEqual(five.rang(), [], 'not at five');
  const namesake = await set(DINNER, { net: true }); namesake.sign('in'); namesake.to('19:20'); namesake.sign('out'); namesake.to('20:30'); namesake.sign('joined', false); namesake.to('21:00'); assert.deepEqual(namesake.rang(), [], 'the same name in another town');
});

test('no coordinate and no name of a network is in a request, an answer, a notice, a view or a mistake', async () => {
  const sent: string[] = [], l = await life({ net: true, o: { relay: async (job: string, input: unknown) => { sent.push(JSON.stringify([job, input])); return { ok: false, why: 'late' } as never; } } }); await l.e.run({ do: 'connect', source: 'model', on: true }); await l.say(DINNER); const d = await l.learn(); await l.say('What did I say about Asha?'); await l.say('Should I pay the home loan tomorrow or go for a film with Asha?'); await l.e.idle(); assert.ok(sent.length, 'something went');
  const { places, ...rest } = l.agenda; assert.ok(places); const seen = JSON.stringify([sent, d, rest, places.early, await l.e.once('day', { day: '2026-12-23' }), l.p.rang, [...l.e.store.haps()]]); for (const x of [String(SPOT.lat), String(-SPOT.lon), '12.34', NET]) assert.ok(!seen.includes(x), x);
  assert.ok([...l.e.store.recs.values()].filter((r) => JSON.stringify(r).includes(String(SPOT.lat))).every((r) => isThing(r) && r.role === 'place'));
});

test('a medicine never waits for a place, and the care page comes first', async () => {
  for (const s of ['Remind me to take my BP tablet when I get home', 'ghar pahunchte hi BP ki goli lena yaad dilana', 'ఇంటికి వెళ్ళాక బీపీ టాబ్లెట్ వేసుకోవాలి గుర్తు చేయి']) { const l = await life(), t = await l.say(s); assert.equal(t.state, 'asking', s); assert.match(t.question!.text, /^(?:A medicine does not wait for a place|Dawai ke liye waqt)/, s); assert.ok(![...l.e.store.haps()].some((h) => h.byPlace), s); assert.equal(l.agenda.places, undefined); assert.ok(l.agenda.entries.length, 'and the open hour is not silence'); }
  for (const s of ['Remind me to kill myself when I get home', 'When I get home I want to end my life, remind me to write a letter']) { const l = await life(), t = await l.say(s); assert.equal(t.state, 'care', s); assert.equal(l.agenda.entries.length, 0); }
});
test('a sentence about a tablet goes whole to the rules about medicines: no condition and no place is lost without a word', async () => {
  for (const s of ['Remind me to take my thyroid tablet at 6 am if I am at home', 'Remind me to take my thyroid tablet at 6 am when I get home', 'Remind me to take my thyroid tablet at 6 am every day when I am home', 'Remind me to take my thyroid tablet when I leave the office']) { const l = await life(), t = await l.say(s); assert.equal(t.state, 'asking', `${s}: ${t.line}`); assert.ok(![...l.e.store.haps()].some((h) => h.byPlace), s); assert.match(t.question!.text, /^(?:A medicine does not wait for a place\. )?I did not understand “(?:when|if) I .+”\./, s); assert.ok(t.question!.options.some((o) => /every day/.test(o.label)), s); }
});
test('the answer names both halves and whose hour it is; the first time it asks where, and a no costs only the place', async () => {
  const l = await life(), first = await l.say(DINNER); assert.equal(first.question?.text, 'At 22:30. I chose the hour. If you tell me when you are in your room, I can do it as you arrive.'); assert.deepEqual(first.question?.options.map((o) => o.label), ['I am there now', 'Not now']);
  await l.e.run({ do: 'choose', turn: first.id, key: 'later' }); assert.equal((await l.e.once('turn', { id: first.id })).line, 'Then at 22:30.'); await l.open(); assert.equal(clock(l.agenda.entries[0].at), '22:30'); assert.equal((await l.learn()).line, 'Noted. I know your room now.');
  const second = await l.say('Remind me to lock the door when I get back to my room after dinner'); assert.equal(second.question?.text, 'When you are back in your room. If I cannot tell by 22:30, then at 22:30. I chose the hour.'); assert.equal([...l.e.store.things('place')].length, 1, 'asked once');
  const d = await l.e.run({ do: 'choose', turn: second.id, key: second.question!.options[0].key }); assert.ok(d.ok); assert.match((await l.e.once('turn', { id: second.id })).line ?? '', /^When you are back in your room\. If I cannot tell by .+, then at .+\.$/); await l.open(); assert.equal(l.agenda.places?.early.filter((x) => x.entry.includes('T')).length !== 0, true); const mine = [...l.e.store.haps()].filter((h) => h.byPlace); assert.equal(mine.length, 2); assert.ok(mine.every((h) => h.when.start));
});
test('the page is told what to ask the phone for, and why; a page in a browser is not', async () => {
  const l = await life(), t = await l.say(DINNER); assert.equal(t.where?.place, l.home().id); assert.match(t.where!.why, /^To notice this while Vidura is closed, your phone has to allow your location all the time\. Google's location service on it is given a circle around the place\./); await l.learn(); await l.e.run({ do: 'choose', turn: t.id, key: 'here' }); const after = await l.e.once('turn', { id: t.id }); assert.equal(after.where, undefined); assert.equal(after.question, undefined); assert.equal(after.line, 'When you are back in your room. If I cannot tell by 22:30, then at 22:30.'); await l.open(); assert.equal(l.agenda.places?.circles.length, 1); assert.equal([...l.e.store.things('task')].length, 1); l.sign('in'); l.to('19:20'); l.sign('out'); l.to('21:00'); l.sign('in'); l.to('23:59'); assert.deepEqual(l.rang(), ['21:02 place']);
  const f = await life(), u = await f.say(DINNER); await f.e.run({ do: 'choose', turn: u.id, key: 'here' }); assert.doesNotMatch((await f.e.once('turn', { id: u.id })).line ?? '', /When you are back/, 'the phone did not say where'); await f.open(); assert.equal(clock(f.agenda.entries[0].at), '22:30');
  const w = await life({ web: true }); assert.equal((await w.say(DINNER)).where, undefined);
});
test('a chosen hour lies before the usual end of the day, and one that was said does not move', async () => {
  const l = await life(), by = l.e.store.device; l.e.store.commit('me', [{ id: 'sleep', role: 'line', by, via: 'said', name: 'Sleep', page: 'body', line: { unit: 'min', shape: 'mean', kind: 'body' } }, { id: 'nights', role: 'rhythm', by, via: 'said', name: 'Sleep', serves: 'sleep', give: 'fixed', rule: { freq: 'day', from: '2026-01-01', at: '21:30', minutes: 480 } }] as Thing[]);
  await l.say(DINNER); assert.equal(l.plan().when.start, '2026-12-23T21:00'); const m = await life(); await m.say('Remind me to call Asha by 11 pm or when I get home'); assert.equal(m.plan().when.start, '2026-12-23T23:00');
});
test('what was not understood is asked about, with a way on, and nothing is filed before', async () => { const l = await life(), t = await l.say('Remind me to stretch when I get home unless it rains'); assert.equal(t.question?.text, 'I did not understand “unless it rains”.'); assert.equal(l.agenda.entries.length, 0); await l.e.run({ do: 'choose', turn: t.id, key: 'without' }); await l.open(); assert.deepEqual(l.agenda.entries.filter((e) => !e.after).map((e) => [e.title, clock(e.at)]), [['Stretch', '21:00']]); });
test('the places stand on a shelf of what Vidura knows, without where they are, and each can be forgotten', async () => {
  const l = await life(); await l.say(DINNER); assert.ok(!(await l.e.once('known', {})).groups.some((g) => g.id === 'places'), 'named, and not known yet'); await l.learn(); assert.deepEqual((await l.e.once('known', {})).groups.filter((g) => g.id === 'places').map((g) => [g.name, g.note, g.right]), [['Places', 'Room', '1']]);
  const v = await l.e.once('known', { about: 'places' }); assert.deepEqual(v.places?.map((p) => [p.name, p.ask]), [['Room', 'Forget where Room is? Its reminders ring by their hour.']]); assert.ok(!JSON.stringify(v).includes(String(SPOT.lat))); await l.e.run({ do: 'forget', id: v.places![0].id }); await l.open(); assert.equal((await l.e.once('known', { about: 'places' })).places?.length, 0); assert.equal(l.agenda.places, undefined); assert.equal(clock(l.agenda.entries[0].at), '22:30');
});
test('where a place is, is asked twice at most, also of somebody who only passes over the question, and the hour stands each time', async () => {
  for (const tap of [true, false]) {
    const l = await life(), asked: boolean[] = []; for (const what of ['call Asha', 'lock the door', 'buy milk', 'stretch']) { const t = await l.say(`Remind me to ${what} when I get home`); asked.push(!!t.where); if (tap && t.where) await l.e.run({ do: 'choose', turn: t.id, key: 'later' }); if (!t.where) assert.equal(t.line, 'At 21:00. I chose the hour.'); }
    assert.deepEqual(asked, [true, true, false, false], `tapped ${tap}`); await l.open(); assert.equal(l.agenda.entries.filter((e) => clock(e.at) === '21:00').length, 4); assert.equal([...l.e.store.things('place')].length, 1);
    const other = await l.say('When I leave the office, remind me to call Kiran'); assert.ok(other.where, 'another place is another question');
  }
});
test('one thing is one row, and says both halves once the place is known', async () => {
  const l = await life(); await l.say(DINNER); await l.learn(); const t = await l.say('Remind me to lock the balcony when I get back to my room after dinner'); assert.deepEqual(t.became.map((r) => [r.name, r.note]), [['Lock the balcony', 'Today, 22:30, or when you are back']]); const plain = await l.say('Remind me to buy milk at 8 pm'); assert.equal(plain.became.length, 1);
});
test('as long as no page has said that the phone can be asked, nothing is offered: the hour stands, and the answer says so', async () => {
  let now = at('16:00'); const e = createEngine({ clock: () => ++now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) }); await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'connect', source: 'model', on: false });
  const t = await e.say(DINNER); assert.equal(t.where, undefined); assert.equal(t.question, undefined); assert.match(t.line ?? '', /^Call Asha, 22:30\. I cannot tell from here where you are, so the hour counts\.$/); let a: Agenda | undefined; const stop = e.agenda((x) => { a = x; }); await new Promise((r) => setTimeout(r, 3)); stop(); assert.equal(clock(a!.entries[0].at), '22:30'); assert.equal(a!.places, undefined);
});
test('nobody else is followed', async () => { for (const s of ['Tell me when Asha gets home', 'Remind me when Arjun leaves the office']) { const l = await life(), t = await l.say(s); assert.match(t.line ?? '', /^I only go by where you are/, s); assert.equal(l.agenda.entries.length, 0); assert.equal([...l.e.store.things('place')].length, 0); } });
test('"this" is what was just said, and an hour that was given stays behind it', async () => {
  const l = await life(); await l.say('Remind me to call Asha at 8 pm'); const t = await l.say('Remind me about this when I get home'); assert.equal([...l.e.store.things('task')].length, 1, t.line); assert.equal(l.plan().when.start, '2026-12-23T20:00'); assert.equal(l.plan().byPlace?.on, 'come');
  const m = await life(), q = await m.say('Remind me about this when I get home'); assert.equal(q.state, 'asking');
});

// ---- a thousand made-up days
const dice = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
test('a thousand made-up days: out, back, restarts, no leave, the clock changed, routers, cafés: every reminder rings exactly once, and never after its hour', async () => {
  const start = Number(process.env.SEED ?? 1), said = [DINNER, 'Remind me to call Asha when I get home', 'When I leave the office, remind me to buy milk', 'Remind me to water the plants when I am home after 8', 'Remind me to stretch when I get home tomorrow'], ready = new Map<string, Agenda>(); let byPlace = 0;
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
void (0 as unknown as Answer);
