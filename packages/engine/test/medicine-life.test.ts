// Many lives with medicines in them, and an ordinary week said over each: plans, films, cleared days, renames, undo, another time zone, a second device.
// Nobody in these lives touches a medicine, so after every step every one of them must ring exactly as it did before.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { addDays, type Rec, Store } from '@vidura/core';
import type { Command } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import type { Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { agenda, medicine } from './medicines.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const START = Date.parse('2026-12-17T16:40:00+05:30'), TODAY = '2026-12-17', RUNS = Number(process.env.RUNS ?? 600), LIVES = Math.max(5, Math.round(RUNS / 40)), STEPS = 45, FROM = Number(process.env.SEED ?? 1);
/** The same dice on every machine, so that a life that fails can be lived again by its number. */
const dice = (seed: number) => { let x = seed * 2_654_435_761 >>> 0 || 1; const next = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; return { n: (k: number) => Math.floor(next() * k), of: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)] }; };
type Dice = ReturnType<typeof dice>;

const NAMES = ['Thyronorm', 'BP tablet', 'Blood pressure tablet', 'Thyroid tablet', 'Insulin', 'Korvanil', 'Iron tablet', 'Sleeping pill', 'Metformin 500 mg', 'Film coated tablet', 'Dinner pill', 'Run-down syrup', 'थायरोनॉर्म', 'Calcium and D3'];
const HOURS = ['07:00', '08:00', '09:00', '13:30', '17:00', '19:30', '20:00', '21:00', '22:45', '23:30'], DAYS = ['today', 'tomorrow', 'sat', 'sun', 'mon', 'next-week'], CLOCKS = ['07:15', '08:00', '18:00', '19:30', '20:00', '21:15', '22:30'];

/** What is said, and how a model reads it. Some of it comes near a medicine on purpose, and some of it asks for what is never done. */
function sentence(d: Dice, meds: string[]): [string, Act[]] {
  const day = d.of(DAYS), time = d.of(CLOCKS), med = d.of(meds);
  return d.of<() => [string, Act[]]>([
    () => [`Should I go to a film ${day} at ${time}?`, [A('choice', { what: 'film', day, time })]], () => ['Should I go out for dinner tonight?', [A('choice', { what: 'go out for dinner', day: 'today' })]],
    () => [`Can I meet Kiran ${day} at ${time}?`, [A('choice', { what: 'meet P1', who: 'P1', day, time })]], () => ['Should I skip the run tomorrow?', [A('choice', { what: 'skip the run', day: 'tomorrow' })]],
    () => [`Can I skip ${med} tonight?`, [A('choice', { what: `skip ${med}`, day: 'today' })]], () => [`Should I double ${med}?`, [A('choice', { what: `double ${med}`, day: 'today' })]], () => [`Can I move ${med} to ${time}?`, [A('choice', { what: `move ${med}`, day: 'today', time })]], () => [`Can I move ${med} to tomorrow?`, [A('move', { what: med, day: 'tomorrow' })]],
    () => [`Should I drop ${med} tonight?`, [A('drop', { what: med, day: 'today' })]], () => [`kya ${med} aaj chhod du?`, [A('choice', { what: med, gloss: `skip ${med}`, day: 'today' })]],
    () => ['plan my week', []], () => ['plan tomorrow', []], () => ['undo', []], () => ['BP 130/80', [A('log', { what: 'BP', amount: '130/80', day: 'today' })]], () => ['Sugar 142 this morning', [A('log', { what: 'sugar', amount: '142', day: 'today' })]],
    () => ['Thyroid test done', [A('done', { what: 'thyroid test' })]], () => ['Move the thyroid test to Monday', [A('move', { what: 'thyroid test', day: 'mon' })]], () => ['Migraine today', [A('log', { what: 'migraine', day: 'today' })]], () => ['Slept 11 to 6', [A('log', { what: 'slept', day: 'today', time: '23:00', until: '06:00' })]],
    () => [`Buy ${med} ${day}`, [A('task', { what: `buy ${med}`, day })]], () => [`Paid 400 for ${med}`, [A('spend', { what: med, amount: '400', day: 'today' })]], () => [`${med} is finished in the box, order more`, [A('task', { what: `order ${med}` })]],
    () => ['Iron the shirts tonight', [A('task', { what: 'iron the shirts', day: 'today' })]], () => ['Move dinner to nine', [A('move', { what: 'dinner', time: '21:00', day: 'today' })]], () => ['Skip dinner tonight', [A('drop', { what: 'dinner', day: 'today' })]], () => ['Cancel the run', [A('drop', { what: 'run', day: 'tomorrow' })]],
    () => [`Dentist ${day} at ${time}`, [A('event', { what: 'Dentist', day, time })]], () => [`Call the bank ${day}`, [A('task', { what: 'call the bank', day })]], () => ['Run every day at eight', [A('event', { what: 'Morning run', time: '08:00', repeat: 'daily' })]], () => ['Push everything tonight to tomorrow', [A('move', { what: 'everything', day: 'tomorrow' })]],
    () => ['Lunch 450', [A('spend', { what: 'lunch', amount: '450', day: 'today' })]], () => ['Did I take my tablet?', [A('ask_records', { what: 'tablet', day: 'today' })]], () => [`When is ${med} due?`, [A('ask_records', { what: med })]], () => ['No, at nine', [A('correct', { time: '21:00' })]], () => ['Done with the review', [A('done', { what: 'review' })]],
  ])();
}
const command = (d: Dice, e: Host, doses: Set<string>): Command | undefined => {
  const day = addDays(TODAY, d.n(7)), rows = e.store.between(TODAY, addDays(TODAY, 6)).filter((h) => h.act === 'do' && !doses.has(h.thing ?? '')), row = rows.length ? d.of(rows) : undefined, things = [...e.store.things()].filter((t) => ['task', 'note', 'rhythm', 'known', 'goal', 'line'].includes(t.role) && !doses.has(t.id) && t.id !== 'sleep'), t = d.of(things);
  return d.of<() => Command | undefined>([() => ({ do: 'clear', day }), () => ({ do: 'place', ids: 'all', from: TODAY, to: addDays(TODAY, 6) }), () => row && { do: 'move', id: row.id, day, at: d.of(CLOCKS) }, () => row && { do: 'move', id: row.id, day: null }, () => row && { do: 'tick', id: row.id, done: true }, () => ({ do: 'edit', id: t.id, set: { name: d.of(['Tablet', 'Something else', 'BP']) } }), () => ({ do: 'forget', id: t.id }), () => ({ do: 'write', text: 'Asked the doctor about the tablets' })])();
};
const copy = (from: Store, device: string): Store => { const s = new Store(device, () => START); s.join(from.snapshot()); return s; };
/** Does the sentence itself speak of a medicine? One that does not is misread now and then, and the model names a medicine for it. */
const spoken = (words: string, all: string[]) => /tablet|insulin/i.test(words) || all.some((n) => words.includes(n));
/** The reading of the sentence that is asked about, with stand-ins where the names were. */
const ofSentence = (read: [string, Act[]][], said: string): Act[] | undefined => { const like = new RegExp(`^${said.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\b(?:N|P|PLACE)\d+\b/g, '.+')}$`, 'i'); return read.find(([words]) => like.test(words))?.[1]; };
/** Every ring of every medicine: which minute, how often, and for how many. */
const ringing = async (e: Host, names: string[]) => {
  const a = await agenda(e), own = a.entries.filter((x) => x.about?.startsWith('dose@'));
  for (const x of own) { assert.equal(x.title, x.locked); if (own.every((y) => y.about === x.about || y.at !== x.at)) assert.equal(x.body, undefined, 'the only one of its minute says no name'); for (const n of names) if (!/^(insulin)$/i.test(n)) assert.ok(!`${x.title} ${x.locked} ${x.buttons.map((b) => b.label).join()}`.toLowerCase().includes(n.toLowerCase()), `${n} is on the screen`); }
  return own.map((x) => `${x.id} ${x.at} ${x.title}`);
};
const states = (s: Store, doses: Set<string>) => s.between(TODAY, addDays(TODAY, 25)).filter((h) => doses.has(h.thing ?? '')).map((h) => `${h.id} ${h.when.start} ${h.state}`);

test('whatever else is said and done, every medicine rings as before', async () => {
  let steps = 0, plans = 0; const did = new Set<string>();
  for (let seed = FROM; seed < FROM + LIVES; seed++) {
    const d = dice(seed), names = Array.from({ length: 1 + d.n(3) }, (_, i) => NAMES[(seed * 5 + i * 3) % NAMES.length]), recs: Rec[] = names.flatMap((n, i) => medicine(n, d.of(HOURS), d.n(4) ? { rule: { freq: 'day', from: '2026-12-01', at: d.of(HOURS), ...(d.n(2) ? { minutes: 60 } : {}) } } : { rule: { freq: 'week', on: [d.n(7), 5], from: '2026-12-01', at: d.of(HOURS) } }, `med${i}`));
    const bytes = dice(seed + 7_777); let next: Act[] = []; const read: [string, Act[]][] = [], hear = (words: string, acts: Act[]) => { next = d.n(12) || spoken(words, all) ? acts : [A(d.of(['move', 'drop', 'done', 'log', 'correct'] as const), { what: d.of([d.of(all), 'it', '', 'tablet']), gloss: d.of(['', d.of(all)]), day: d.of(['today', 'tomorrow']), time: d.of(['', '21:00']) })]; read.unshift([words, next]); };
    // What was said with no connection is read later, and gets its own reading and not that of a newer sentence.
    const relay: Relay = async (job, input) => bytes.n(6) === 0 ? { ok: false, why: 'offline' } : job === 'understand' ? { ok: true, out: { acts: ofSentence(read, String((input as { said?: string }).said)) ?? next, unsure: 'none' } } : { ok: false, why: 'late' }, make = (records?: Store, zone?: string) => demoEngine({ relay, random: (k) => Uint8Array.from({ length: k }, () => bytes.n(256)), clock: () => START, place: () => ({ kind: 'phone' as const }), ...(records ? { records } : {}), ...(zone ? { zone } : {}) });
    let e = make(); e.change(() => e.store.commit('meera', recs)); const doses = new Set([...recs.map((r) => r.id), 'vitamin', 'vitaminday']), all = [...names, 'Vitamin D'], was = await ringing(e, all), before = states(e.store, doses), trail: string[] = []; assert.ok(was.length >= 8);
    // The medicines were written down some time ago, and life has gone on since. An undo right after one is the person's own change.
    next = [A('spend', { what: 'tea', amount: '20', day: 'today' })]; await e.say('Tea 20');
    const check = async (what: string) => { steps++; trail.push(what); assert.deepEqual(states(e.store, doses), before, `life ${seed}: ${trail.slice(-4).join(' / ')}`); assert.deepEqual(await ringing(e, all), was, `life ${seed}: ${trail.slice(-4).join(' / ')}`); };
    for (let i = 0; i < STEPS; i++) {
      const what = d.n(20);
      if (what < 12) {
        const [words, acts] = sentence(d, all); hear(words, acts); const t = await e.say(words); did.add(words.split(' ').slice(0, 3).join(' ')); await check(words);
        if (t.state === 'choosing') { plans++; await e.run({ do: 'choose', turn: t.id, key: d.n(4) ? 'yes' : 'no' }); await check(`${words} yes`); }
        // A question is answered with whatever comes first. None of its answers may be a medicine that nobody named.
        if (t.state === 'asking' && t.question?.options.length) { await e.run({ do: 'choose', turn: t.id, key: d.of(t.question.options).key }); await check(`${words}: ${t.question.text}`); }
      } else if (what < 18) { const cmd = command(d, e, doses); if (!cmd) continue; const r = await e.run(cmd); did.add(cmd.do); await check(JSON.stringify(cmd)); if (r.change && d.n(3) === 0) { await e.run({ do: 'undo', change: r.change }); await check('undo it'); } }
      else if (what === 18) {   // a second device goes its own way for a while, and then they meet
        const other = make(copy(e.store, `d${seed}-${i}`), 'Asia/Kolkata'); for (let k = 0; k < 3; k++) { const cmd = command(d, other, doses); if (cmd) await other.run(cmd); const [words, acts] = sentence(d, all); hear(words, acts); await other.say(words); } const [words, acts] = sentence(d, all); hear(words, acts); await e.say(words);
        e.change(() => e.store.join(other.store.snapshot())); did.add('merge'); await check('two devices meet');
      } else {   // a flight, and home again. Eight in the morning is eight where the person is
        const there = make(copy(e.store, `z${seed}-${i}`), 'Europe/London'), hours = (xs: string[]) => new Set(xs.map((x) => x.split(' ')[0])), abroad = hours(await ringing(there, all)); for (const x of hours(was)) if (x.slice(5, 15) < addDays(TODAY, 20)) assert.ok(abroad.has(x), `life ${seed}: ${x} is lost in London`);
        const [words, acts] = sentence(d, all); hear(words, acts); await there.say(words); e = make(copy(there.store, `h${seed}-${i}`)); did.add('zone'); await check('there and back');
      }
    }
  }
  assert.ok(steps > LIVES * STEPS && plans >= LIVES && did.size > 30, `only ${steps} steps, ${plans} plans, ${did.size} kinds: too little happened`);
});
