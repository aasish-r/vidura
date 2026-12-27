// Vidura asks, and somebody types the answer in place of tapping it (#131). Wednesday 23 December at 15:26. The danger on the other side: an open question must not swallow a new sentence.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';

type Some = Partial<Act> & Pick<Act, 'do'>;
async function life(model = false) {
  let now = Date.parse('2026-12-23T15:26:00+05:30'), acts: Some[] = [];
  const e = createEngine({ rules: true, clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job === 'understand' && acts.length ? { ok: true, out: { acts: acts.map((x) => ({ what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x })), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  await e.run({ do: 'connect', source: 'model', on: model });
  const say = async (words: string, ...as: Some[]) => { acts = as; const t = await e.say(words); await e.idle(); return e.once('turn', { id: t.id }); }, wait = (minutes: number) => { now += minutes * 60_000; };
  const at = (of = 'Call Asha') => [...e.store.recs.values()].flatMap((x) => ('when' in x && 'thing' in x && x.thing && x.state === 'planned' && e.store.find(x.thing)?.name.startsWith(of) ? [x.when.start ?? x.when.day ?? ''] : [])).sort();
  const rings = () => e.store.things('rhythm').filter((x) => x.state !== 'dropped' && x.rule?.at && x.rule.until !== x.rule.from).map((x) => `${x.name} ${x.rule!.at}`).sort(), spent = () => [...e.store.recs.values()].flatMap((x) => ('effects' in x && !e.store.isOff(x.id) ? (x.effects ?? []).flatMap((f) => ('n' in f && x.act !== 'said' && f.n! < 0 ? [f.n] : [])) : []));
  return { e, say, wait, at, rings, spent, open: async (id: string) => (await e.once('turn', { id })).state === 'asking' };
}
const ASHA = 'Remind me to call Asha on her birthday at 5 pm';

test('"Which day?" hears a day in the usual ways of saying one, with an hour or without', async () => {
  for (const [typed, day] of [['Friday 6 pm', '2026-12-25T18:00'], ['Friday at 6 pm', '2026-12-25T18:00'], ['Christmas', '2026-12-25T17:00'], ['on Christmas', '2026-12-25T17:00'], ['5/1', '2027-01-05T17:00'], ['2027-01-05', '2027-01-05T17:00'], ['in 3 days', '2026-12-26T17:00'], ['day after tomorrow', '2026-12-25T17:00'], ['The day after tomorrow at 6 pm.', '2026-12-25T18:00'], ['next Friday', '2027-01-01T17:00'], ['5 January at 10 am', '2027-01-05T10:00'], ['Friday please', '2026-12-25T17:00'], ['tomorrow', '2026-12-24T17:00']] as const) {
    const l = await life(), q = await l.say(ASHA); assert.equal(q.state, 'asking'); await l.say(typed); assert.deepEqual([l.at(), await l.open(q.id)], [[day], false], typed);
  }
});
test('a thing that is moved goes to the day and the hour that are typed', async () => {
  for (const [typed, day] of [['Friday 5 pm', '2026-12-25T17:00'], ['Christmas', '2026-12-25T16:00'], ['in 5 days', '2026-12-28T16:00']] as const) { const l = await life(true); await l.say('Dentist on Saturday at 4 pm', { do: 'task', what: 'Dentist', day: 'sat', time: '16:00' }); const q = await l.say('Move the dentist', { do: 'move', what: 'Dentist' }); assert.equal(q.state, 'asking'); await l.say(typed); assert.deepEqual([l.at('Dentist'), await l.open(q.id)], [[day], false], typed); }
});
test('the words on a button do what the button does', async () => {
  for (const typed of ['Leave it', 'leave it.', 'Never mind']) { const l = await life(), q = await l.say(ASHA), t = await l.say(typed); assert.deepEqual([l.at(), await l.open(q.id), t.alone?.task], [[], false, undefined], typed); }
  { const l = await life(), q = await l.say(ASHA); await l.say(q.question!.options[1].label); assert.deepEqual([l.at(), await l.open(q.id)], [['2026-12-24T17:00'], false]); }
  for (const [typed, rings] of [['Instead of 09:00', ['BP tablet 21:00']], ['instead', ['BP tablet 21:00']], ['As well', ['BP tablet 09:00', 'BP tablet 21:00']], ['Leave it', ['BP tablet 09:00']]] as const) { const l = await life(); await l.say('BP tablet every day at 9 am'); const q = await l.say('BP tablet every day at 9 pm'); assert.equal(q.state, 'asking'); await l.say(typed); assert.deepEqual([l.rings(), await l.open(q.id)], [rings, false], typed); }
  { const l = await life(), q = await l.say('Remind me to call Asha'); assert.ok(q.question!.options.some((o) => o.label === 'No reminder')); await l.say('No reminder'); assert.equal(await l.open(q.id), false); assert.deepEqual(l.at().filter((x) => x.includes('T')), []); }
  { const l = await life(); await l.say('Metformin every day at 8 pm'); const q = await l.say('Stop Metformin'), good = q.question?.options.find((o) => o.key === 'good' || o.key === 'end'); assert.ok(good, JSON.stringify(q.question)); await l.say(good.label.toLowerCase()); assert.deepEqual([l.rings(), await l.open(q.id)], [[], false]); }
});
test('after "undo", "no" or "I don\'t know" the answer still reaches the question that stands open', async () => {
  // The second has no "remind me", so it is not brought up, and nothing but this rule keeps the ear open for it.
  for (const words of [ASHA, 'Call Asha on Wednesday at 5 pm']) for (const between of ['undo', 'no', "I don't know", 'hmm']) { const l = await life(); await l.say('Lunch 400'); const q = await l.say(words); await l.say(between); await l.say('Friday'); assert.deepEqual([l.at(), await l.open(q.id)], [['2026-12-25T17:00'], false], between); }
  // A bare day finds its question by another way as well (#149). A sum and a button have only this one.
  for (const between of ['undo', 'no', "I don't know", 'hmm']) {
    { const l = await life(true), q = await l.say('I paid the plumber', { do: 'spend', what: 'Plumber' }); await l.say(between); await l.say('640'); assert.deepEqual([l.spent(), await l.open(q.id)], [[-64_000], false], `a sum after "${between}"`); }
    { const l = await life(); await l.say('BP tablet every day at 9 am'); const q = await l.say('BP tablet every day at 9 pm'); await l.say(between); await l.say('As well'); assert.deepEqual([l.rings(), await l.open(q.id)], [['BP tablet 09:00', 'BP tablet 21:00'], false], `a button after "${between}"`); }
  }
});
test('the quarter of an hour begins when the question is put, and not with the first sentence', async () => {
  const l = await life(true); await l.say('Dentist on Saturday at 4 pm', { do: 'task', what: 'Dentist', day: 'sat', time: '16:00' });
  const q = await l.say('I paid the plumber and move the dentist', { do: 'spend', what: 'Plumber' }, { do: 'move', what: 'Dentist' }); l.wait(10); await l.say('640'); assert.deepEqual(l.spent(), [-64_000]); assert.ok(await l.open(q.id)); l.wait(10); await l.say('Friday'); assert.deepEqual([l.at('Dentist'), await l.open(q.id)], [['2026-12-25T16:00'], false]);
  const late = await life(true); await late.say('Dentist on Saturday at 4 pm', { do: 'task', what: 'Dentist', day: 'sat', time: '16:00' }); const old = await late.say('Move the dentist', { do: 'move', what: 'Dentist' }); late.wait(16); await late.say('Friday'); assert.deepEqual([late.at('Dentist'), await late.open(old.id)], [['2026-12-26T16:00'], true], 'a quarter of an hour after the question it is a new sentence');
});
test('an answer that asks something itself: the yes is heard, and the sum after it too', async () => {
  const l = await life(true); await l.say('Take Metformin every month and I paid the plumber', { do: 'task', what: 'Metformin', repeat: 'monthly' }, { do: 'spend', what: 'Plumber' }); await l.say('10 pm'); await l.say('yes'); await l.say('640'); assert.deepEqual([l.spent(), l.rings()], [[-64_000], ['Metformin 22:00']]);
});
test('a new sentence is no answer: the question stays open, and nothing is filed for it', async () => {
  for (const typed of ['Lunch 400', 'Call Kiran on Friday', 'Friday lunch with Kiran', 'Leave it at the door', 'next week is busy', 'not Friday', 'Friday or Saturday', 'every Friday', 'Friday was hard', '5 pm', '300', 'Christmas cake', 'I leave in 3 days', 'Did I call on Friday?', 'yesterday']) {
    const l = await life(), q = await l.say(ASHA); await l.say(typed); assert.deepEqual([l.at(), await l.open(q.id)], [[], true], typed);
  }
});
test('"Leave it" is for what was said last: where something was filed since, an older question stays', async () => {
  const l = await life(), q = await l.say(ASHA); await l.say('Lunch 400'); await l.say('Leave it'); assert.equal(await l.open(q.id), true);
});
test('"Shall I ask you for it once a week?" hears a day with a part of the day or an hour, and it rings then', async () => {
  for (const [typed, on, at] of [['every Sunday morning', 0, '09:00'], ['Every Sunday morning, please.', 0, '09:00'], ['Sunday mornings', 0, '09:00'], ['har Sunday subah', 0, '09:00'], ['Friday evening', 5, '19:00'], ['every Monday at 7 am', 1, '07:00'], ['Sundays at 9', 0, '09:00'], ['Sunday at 8 in the evening', 0, '20:00'], ['yes, Saturday morning', 6, '09:00'], ['every Sunday', 0, undefined], ['yes', 0, undefined]] as const) {
    const l = await life(); await l.say('I want to track my health'); await l.say('My weight'); const q = await l.say('72.4 kg'), t = await l.say(typed), all = l.e.store.things('rhythm').map((x) => [/wazan|weight/.test(x.name), x.rule!.freq, x.rule!.on, x.rule!.at]);
    assert.deepEqual([all, await l.open(q.id)], [[[true, 'week', [on], at]], false], `${typed}: ${t.line}`); if (at) assert.ok(t.line?.includes(at), `the hour is said: ${t.line}`);
  }
  for (const typed of ['every Sunday I go to Amma', 'Sunday morning was good', 'Lunch 400', 'morning', 'Monday and Thursday morning', 'yes, but not in the morning']) { const l = await life(); await l.say('I want to track my health'); await l.say('My weight'); await l.say('72.4 kg'); await l.say(typed); assert.deepEqual(l.e.store.things('rhythm').map((x) => x.name), [], typed); }
});
test('"When shall I remind you?" keeps the day that is typed beside the hour', async () => {
  for (const [typed, day] of [['tomorrow at 6 pm', '2026-12-24T18:00'], ['Friday 6 pm', '2026-12-25T18:00'], ['Christmas at 9 am', '2026-12-25T09:00'], ['6 pm', '2026-12-23T18:00'], ['today at 6 pm', '2026-12-23T18:00']] as const) { const l = await life(), q = await l.say('Remind me to call Asha'); await l.say(typed); assert.deepEqual([l.at(), await l.open(q.id)], [[day], false], typed); }
  const l = await life(), q = await l.say('Remind me to call Asha'); await l.say('Leave it'); assert.equal(await l.open(q.id), false);
});
test('an hour that is over is no answer: the day is asked again, and nothing else is made of the words', async () => {
  const l = await life(); await l.say(ASHA); const t = await l.say('today at 2 pm'); assert.deepEqual([t.state, t.question?.text, l.at()], ['asking', 'Which day, for calling Asha on her birthday?', []]); await l.say('Friday'); assert.deepEqual(l.at(), ['2026-12-25T17:00']);
});
// On 27 December this froze the app: the answer read the first sentence again, and that reading found the same answer. In a process of its own, because what never ends cannot be waited for here; it takes along what lays a planted fault over the code.
test('a typed yes or no to "Is tablet a medicine?" ends, and does what the button does', () => {
  const play = `import { createEngine } from ${JSON.stringify(new URL('../src/host.ts', import.meta.url).href)};
    const out = []; for (const first of ['Marta takes her tablet at nine', 'My tablet at 9 pm every day', 'Charge the tablet at 8 pm']) for (const key of ['Yes', 'No']) for (const typed of [true, false]) {
      let now = Date.parse('2026-12-23T15:26:00+05:30'), k = 0; const e = createEngine({ rules: true, clock: () => (now += 5), random: (n) => new Uint8Array(n).map(() => (k = (k * 73 + 41) % 251)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) });
      await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.say(first); await e.idle(); const o = t.question?.options.find((x) => x.label === key); if (!o) { out.push([first, key, typed, 'no question']); continue; }
      let id = t.id; if (typed) { id = (await e.say(key)).id; await e.idle(); } else await e.run({ do: 'choose', turn: t.id, key: o.key });
      const r = await e.once('turn', { id }); out.push([first, key, typed, r.state, r.question?.text ?? r.line ?? '', [...e.store.recs.values()].filter((x) => x.act !== 'said' && !x.id.startsWith('reads:')).map((x) => x.name ?? x.text ?? '').sort()]);
    } console.log(JSON.stringify(out)); process.exit(0);`;
  const all = JSON.parse(execFileSync(process.execPath, [...process.execArgv.flatMap((x, i, all) => (x === '--import' ? [x, all[i + 1]] : [])), '--input-type=module', '-e', play], { timeout: 30_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) as [string, string, boolean, ...unknown[]][];
  assert.ok(all.some((x) => x[3] !== 'no question')); for (let i = 0; i < all.length; i += 2) assert.deepEqual(all[i].slice(3), all[i + 1].slice(3), `${all[i][0]} / ${all[i][1]}: typed, and tapped`);
});
