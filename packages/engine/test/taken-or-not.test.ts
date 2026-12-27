// What the real reader made of sentences near to "taken" and of two tablets in one breath, 27 December (evals/round, `tries`): a mark that nobody gave, a ring that fell silent, a tablet on the wrong person (#164).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createEngine } from '../src/host.ts';

type A = Record<string, string>; const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
async function life(acts: A[], before: string[] = []) {
  let now = Date.parse('2026-12-28T07:00:00+05:30');
  const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job) => (job === 'understand' ? { ok: true as const, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false as const, why: 'late' as const }) });
  await e.run({ do: 'connect', source: 'model', on: false }); for (const s of before) { assert.equal((await e.say(s)).state, 'done', s); now += 60_000; }
  now = Date.parse('2026-12-28T21:05:00+05:30'); e.tick(); await e.run({ do: 'connect', source: 'model', on: true }); return e;
}
type E = Awaited<ReturnType<typeof life>>; const names = (e: E) => new Map(e.store.things('rhythm').map((r) => [r.id, r.name]));
const today = (e: E) => { const by = names(e); return e.store.between('2026-12-28', '2026-12-28').filter((h) => h.thing && by.has(h.thing)).map((h) => `${by.get(h.thing!)} ${h.state}`).sort(); };
const MINE = ['Metformin at 8 am every day', 'Telma at 9 pm every day'];

test('half a tablet is not marked as taken, and it goes on ringing', async () => {
  for (const said of ['I only took half the Telma', 'Took half a Telma at 9', 'aadhi Telma li', 'I only took part of the Telma', 'He tomado media Telma']) { const e = await life([{ do: 'log', what: said, day: 'today' }], MINE); await e.say(said); await e.idle(); assert.deepEqual(today(e), ['Metformin planned', 'Telma planned'], said); }
});
test('half an hour and half past are times, and no half of a tablet', async () => {
  for (const said of ['took Telma half an hour ago', 'took Telma at half past eight']) { const e = await life([{ do: 'log', what: said, day: 'today' }], MINE); await e.say(said); await e.idle(); assert.deepEqual(today(e), ['Metformin planned', 'Telma done'], said); }
});
test('"I have not taken it" keeps tonight\'s ring and the name of the tablet, in five languages', async () => {
  for (const said of ["I haven't taken Telma", 'No he tomado Telma', 'Non ho preso Telma', "Je n'ai pas pris Telma", 'Ich habe Telma nicht genommen']) for (const what of [said, 'Telma']) { const e = await life([{ do: 'log', what, day: 'today' }], MINE); await e.say(said); await e.idle(); assert.deepEqual(today(e), ['Metformin planned', 'Telma planned'], said); }
});

const DAILY = { repeat: 'daily' }, rings = (e: E) => e.store.things('rhythm').map((r) => `${r.about ? `${e.store.things('person').find((p) => p.id === r.about)?.name}: ` : ''}${r.name} ${r.rule!.at}`).sort();
test('two tablets of two people, read as something to count: both ring, each for its own', async () => {
  const e = await life([{ do: 'track', what: 'Telma', who: 'Kiran', time: '08:00', ...DAILY }, { do: 'track', what: 'Xyzol', time: '21:00', ...DAILY }]), t = await e.say('Kiran takes Telma at 8 am every day, I take Xyzol at 9 pm every day'); await e.idle();
  for (let q = await e.once('turn', { id: t.id }), i = 0; q.question && i < 3; q = await e.once('turn', { id: t.id }), i++) { await e.run({ do: 'choose', turn: t.id, key: q.question.options[0].key }); await e.idle(); }
  const all = rings(e); assert.equal(all.length, 2, all.join()); assert.ok(all.some((x) => /Kiran.*Telma 08:00/.test(x)) && all.some((x) => /^Xyzol 21:00/.test(x)), all.join());
});
test('"Telma for Amma and Zorvex for me, both at 8": hers is hers, and mine rings while it is asked about', async () => {
  const e = await life([{ do: 'task', what: 'Telma', who: 'Amma', time: '08:00', ...DAILY }, { do: 'task', what: 'Zorvex', time: '08:00', ...DAILY }]), t = await e.say('Telma for Amma and Zorvex for me, both at 8 am every day'); await e.idle();
  const all = rings(e); assert.equal(all.length, 2, all.join()); assert.ok(all.some((x) => /Amma.*Telma 08:00/.test(x)) && all.some((x) => /^Zorvex 08:00/.test(x)), all.join()); assert.match(t.question?.text ?? '', /Is Zorvex a medicine/);
});
test('a tablet is not given to somebody whom the sentence does not name', async () => {
  const e = await life([{ do: 'task', what: 'Telma', who: 'Kiran', time: '08:00', ...DAILY }, { do: 'task', what: 'Ecosprin', who: 'Kiran', time: '21:00', ...DAILY }], ['Give Kiran Dolo at 1 pm every day']); await e.say('Telma at 8 am and Ecosprin at 9 pm every day'); await e.idle();
  assert.deepEqual(rings(e).filter((x) => !/Dolo/.test(x)), ['Ecosprin 21:00', 'Telma 08:00']);
});
test('"for BP" is nobody, and football beside a tablet is none', async () => {
  { const e = await life([{ do: 'task', what: 'Telma', time: '08:00', ...DAILY }]); await e.say('Telma for BP at 8 am every day'); await e.idle(); assert.ok(!rings(e).some((x) => /BP's/.test(x)), rings(e).join()); }
  { const e = await life([{ do: 'task', what: 'Telma', time: '08:00', ...DAILY }, { do: 'task', what: 'Football', time: '17:00', ...DAILY }]), t = await e.say('Telma at 8 am and football at 5 pm every day'); await e.idle(); assert.doesNotMatch(t.question?.text ?? '', /Football a medicine/i); }
});

test('"Kiran needs Xyzol": it is Kiran\'s, it rings at once, and a no makes it an ordinary reminder of the same hour', async () => {
  const e = await life([{ do: 'task', what: 'Xyzol', who: 'Kiran', time: '21:00', ...DAILY }], ['Give Kiran Dolo at 1 pm every day']), t = await e.say('Kiran needs Xyzol at 9 pm every day'); await e.idle();
  assert.match(t.question?.text ?? '', /Is Xyzol a medicine/); assert.ok(rings(e).some((x) => /Kiran's Xyzol 21:00/.test(x)), rings(e).join()); await e.run({ do: 'choose', turn: t.id, key: 'no' }); await e.idle(); assert.deepEqual(rings(e).filter((x) => /Xyzol/.test(x)), ['Kiran: Xyzol 21:00']);
  for (const what of ['Milk', 'Football']) { const o = await life([{ do: 'task', what, who: 'Kiran', time: '17:00', ...DAILY }], ['Give Kiran Dolo at 1 pm every day']), x = await o.say(`Kiran needs ${what.toLowerCase()} at 5 pm every day`); assert.equal(x.question, undefined, what); }
});
test('"the tablet is for Amma" is heard with a name that nobody knows', async () => {
  const e = await life([{ do: 'task', what: 'Zorvex', who: 'Amma', time: '21:00', ...DAILY }]), t = await e.say('Zorvex at 9 pm every day, the tablet is for Amma'); await e.idle(); assert.match(t.question?.text ?? '', /Is Zorvex a medicine/); assert.ok(rings(e).some((x) => /Amma's Zorvex 21:00/.test(x)), rings(e).join());
});
test('"Switch from Telma to Ecosprin at 8": the new one rings every day, and the old one is asked about', async () => {
  const acts = [{ do: 'task', what: 'Switch from Telma to Ecosprin', day: 'tomorrow', time: '08:00' }], e = await life(acts, ['Telma at 9 am every day']), t = await e.say('Switch from Telma to Ecosprin at 8 am'); await e.idle();
  assert.deepEqual(rings(e), ['Ecosprin 08:00', 'Telma 09:00']); assert.match(t.question?.text ?? '', /^Telma (?:still rings|does not ring then)/); assert.ok(e.store.things('rhythm').every((r) => r.rule!.until === undefined));
  { const n = await life(acts); await n.say('Switch from Telma to Ecosprin at 8 am'); await n.idle(); assert.deepEqual(rings(n), ['Ecosprin 08:00']); }
  { const n = await life([{ do: 'task', what: 'Switch from Netflix to Prime', day: 'today', time: '22:00' }]), x = await n.say('Switch from Netflix to Prime at 10 pm'); await n.idle(); assert.equal(x.question, undefined); assert.deepEqual(rings(n), []); }
});
test('"Give Telma to Amma at 8 am and Zorvex to me at 9 pm": each for its own, and mine is not lost', async () => {
  const e = await life([{ do: 'task', what: 'Telma', who: 'Amma', time: '08:00', ...DAILY }, { do: 'task', what: 'Zorvex', time: '21:00', ...DAILY }]); await e.say('Give Telma to Amma at 8 am and Zorvex to me at 9 pm every day'); await e.idle(); assert.deepEqual(rings(e), ["Amma: Amma's Telma 08:00", 'Zorvex 21:00']);
});
