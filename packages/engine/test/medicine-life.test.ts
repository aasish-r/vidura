// Many lives with medicines in them, and an ordinary week said over each: plans, films, cleared days, renames, undo, another time zone, a second device.
// Nobody in these lives touches a medicine, so after every step every one of them must ring exactly as it did before.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Rec, Store } from '@vidura/core';
import type { Command } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import type { Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import type { Act } from './acted.ts';
import { onRecord } from '../src/medicine-card.ts';
import { agenda, medicine } from './medicines.ts';

const START = Date.parse('2026-12-17T16:40:00+05:30'), TODAY = '2026-12-17', RUNS = Number(process.env.RUNS ?? 600), LIVES = Math.max(5, Math.round(RUNS / 40)), STEPS = 45, FROM = Number(process.env.SEED ?? 1);
/** The same dice on every machine, so that a life that fails can be lived again by its number. */
const dice = (seed: number) => { let x = seed * 2_654_435_761 >>> 0 || 1; const next = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; return { n: (k: number) => Math.floor(next() * k), of: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)] }; };
type Dice = ReturnType<typeof dice>;

const NAMES = ['Thyronorm', 'BP tablet', 'Blood pressure tablet', 'Thyroid tablet', 'Insulin', 'Korvanil', 'Iron tablet', 'Sleeping pill', 'Metformin 500 mg', 'Film coated tablet', 'Dinner pill', 'Run-down syrup', 'थायरोनॉर्म', 'Calcium and D3'];
const HOURS = ['07:00', '08:00', '09:00', '13:30', '17:00', '19:30', '20:00', '21:00', '22:45', '23:30'], CLOCKS = ['07:15', '08:00', '18:00', '19:30', '20:00', '21:15', '22:30'];

/** What is said, and the acts for it. Some of it comes near a medicine on purpose, and some of it asks for what is never done. `sign`: the medicine's own, as the model sees it. */
const at = (n: number) => addDays(TODAY, n), yes = { medicine: 'yes' as const };
function sentence(d: Dice, meds: string[]): [string, Act[]] {
  const day = at(d.n(7)), time = d.of(CLOCKS), med = d.of(meds), near = { what: med, of: med };
  return d.of<() => [string, Act[]]>([
    () => [`Should I go to a film at ${time}?`, [{ do: 'choice', what: 'Film', kind: 'go', day, time }]], () => ['Should I go out for dinner tonight?', [{ do: 'choice', what: 'Go out for dinner', kind: 'go', day: TODAY }]],
    () => [`Can I meet Kiran at ${time}?`, [{ do: 'choice', what: 'Meet Kiran', kind: 'go', who: 'Kiran', day, time }]], () => ['Should I skip the run tomorrow?', [{ do: 'choice', what: 'Run', kind: 'skip', day: at(1) }]],
    () => [`Can I skip ${med} tonight?`, [{ do: 'choice', ...near, kind: 'skip', day: TODAY }]], () => [`Should I double ${med}?`, [{ do: 'choice', what: `Double ${med}`, kind: 'go', ...yes }]], () => [`Can I move ${med} to ${time}?`, [{ do: 'choice', ...near, kind: 'move', day: TODAY, time }]], () => [`May I stop ${med}?`, [{ do: 'cannot', kind: 'medical' }]],
    () => [`${med} came up again`, [{ do: 'med_doubt', of: med }]], () => [`Move ${med} to tomorrow`, [{ do: 'med_set', of: med, times: [time], what: 'and something nobody understood' }]], () => [`Stop ${med}?`, [{ do: 'med_stop', of: med }]],   // a card that nobody answers
    () => ['plan my week', [{ do: 'plan_week' }]], () => ['plan tomorrow', [{ do: 'plan_day', day: at(1) }]], () => ['undo', [{ do: 'undo' }]], () => ['BP 130/80', [{ do: 'log', what: 'BP 130/80' }]], () => ['Sugar 142 this morning', [{ do: 'log', what: 'Sugar', n: 142, unit: 'mg/dl' }]],
    () => ['Thyroid test done', [{ do: 'log', what: 'Thyroid test' }]], () => ['Thyroid test on Monday', [{ do: 'event', what: 'Thyroid test', day: at(4) }]], () => ['Migraine today', [{ do: 'log', what: 'Migraine' }]], () => ['Slept 11 to 6', [{ do: 'log', what: 'Sleep', time: '23:00', end: '06:00' }]],
    () => [`Buy ${med}`, [{ do: 'task', what: `Buy ${med}`, day }]], () => [`Paid 400 for ${med}`, [{ do: 'spend', what: med, sum: '400' }]], () => [`${med} is finished in the box, order more`, [{ do: 'task', what: `Order ${med}` }]],
    () => ['Iron the shirts tonight', [{ do: 'task', what: 'Iron the shirts', day: TODAY }]], () => ['Dinner at nine', [{ do: 'event', what: 'Dinner', day: TODAY, time: '21:00' }]],
    () => [`Dentist at ${time}`, [{ do: 'event', what: 'Dentist', day, time }]], () => ['Call the bank', [{ do: 'task', what: 'Call the bank', day }]], () => ['Run every day at eight', [{ do: 'event', what: 'Morning run', time: '08:00', every: 'day' }]],
    () => ['Lunch 450', [{ do: 'spend', what: 'Lunch', sum: '450' }]], () => ['Did I take my tablet?', [{ do: 'ask_records', kind: 'dose', of: med, day: TODAY }]], () => [`When is ${med} due?`, [{ do: 'ask_records', kind: 'when', of: med }]], () => ['Which medicines do I take?', [{ do: 'ask_records', kind: 'medicines' }]], () => ['Done with the review', [{ do: 'log', what: 'Review' }]],
  ])();
}
const command = (d: Dice, e: Host, doses: Set<string>): Command | undefined => {
  const day = addDays(TODAY, d.n(7)), rows = e.store.between(TODAY, addDays(TODAY, 6)).filter((h) => h.act === 'do' && !doses.has(h.thing ?? '')), row = rows.length ? d.of(rows) : undefined, things = [...e.store.things()].filter((t) => ['task', 'note', 'rhythm', 'known', 'goal', 'line'].includes(t.role) && !doses.has(t.id) && t.id !== 'sleep'), t = d.of(things);
  return d.of<() => Command | undefined>([() => ({ do: 'clear', day }), () => ({ do: 'place', ids: 'all', from: TODAY, to: addDays(TODAY, 6) }), () => row && { do: 'move', id: row.id, day, at: d.of(CLOCKS) }, () => row && { do: 'move', id: row.id, day: null }, () => row && { do: 'tick', id: row.id, done: true }, () => ({ do: 'edit', id: t.id, set: { name: d.of(['Tablet', 'Something else', 'BP']) } }), () => ({ do: 'forget', id: t.id }), () => ({ do: 'write', text: 'Asked the doctor about the tablets' })])();
};
const copy = (from: Store, device: string): Store => { const s = new Store(device, () => START); s.join(from.snapshot()); return s; };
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
    // The road to the model is down now and then. What was said then is read later, and gets its own acts and not those of a newer sentence.
    const bytes = dice(seed + 7_777), read = new Map<string, Act[]>(), hear = (words: string, acts: Act[]) => { read.set(words, acts); };
    const make = (records?: Store, zone?: string): Host => {
      const relay = async (job: string, input: { said?: string }) => {
        if (bytes.n(6) === 0) return { ok: false, why: 'offline' }; if (job !== 'act') return { ok: false, why: 'late' }; const like = [...read].reverse().find(([words]) => new RegExp(`^${words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('Kiran', '.+')}$`, 'i').test(input.said ?? '')); if (!like) return { ok: false, why: 'late' };
        const all = onRecord(made.ctx()); return { ok: true, out: { acts: like[1].flatMap(({ of, ...a }) => { if (!of) return [a]; const id = all.find((m) => m.called === of)?.sign; return id ? [{ ...a, id }] : []; }), sure: true } };
      };
      const made: Host = demoEngine({ relay: relay as never, random: (k) => Uint8Array.from({ length: k }, () => bytes.n(256)), clock: () => START, place: () => ({ kind: 'phone' as const }), ...(records ? { records } : {}), ...(zone ? { zone } : {}) }); void made.run({ do: 'connect', source: 'model', on: true }); return made;
    };
    let e = make(); e.change(() => e.store.commit(e.ctx().w.me, recs)); const doses = new Set([...recs.map((r) => r.id), 'vitamin', 'vitaminday']), all = [...names, 'Vitamin D'], was = await ringing(e, all), before = states(e.store, doses), trail: string[] = []; assert.ok(was.length >= 8);
    // The medicines were written down some time ago, and life has gone on since. An undo right after one is the person's own change.
    hear('Tea 20', [{ do: 'spend', what: 'Tea', sum: '20' }]); await e.say('Tea 20'); await e.idle();
    const check = async (what: string) => { steps++; trail.push(what); assert.deepEqual(states(e.store, doses), before, `life ${seed}: ${trail.slice(-4).join(' / ')}`); assert.deepEqual(await ringing(e, all), was, `life ${seed}: ${trail.slice(-4).join(' / ')}`); };
    for (let i = 0; i < STEPS; i++) {
      const what = d.n(20);
      if (what < 12) {
        const [words, acts] = sentence(d, all); hear(words, acts); let t = await e.say(words); await e.idle(); t = await e.once('turn', { id: t.id }) as typeof t; did.add(words.split(' ').slice(0, 3).join(' ')); await check(words);
        if (t.state === 'choosing') { plans++; await e.run({ do: 'choose', turn: t.id, key: d.n(4) ? 'yes' : 'no' }); await check(`${words} yes`); }
        // A question is answered with whatever comes first. None of its answers may be a medicine that nobody named.
        if (t.state === 'asking' && t.question?.options.length) { await e.run({ do: 'choose', turn: t.id, key: d.of(t.question.options.filter((o) => o.key !== 'undo')).key }); await check(`${words}: ${t.question.text}`); }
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
