// What people say after a tablet, read on the phone alone (#69). None is marked wrongly: that is worth more than a question too few.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine, minuteOf, rings } from './medicines.ts';

const DAY = '2026-12-22', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`), BP = () => medicine('BP tablet', '09:00'), THYROID = () => medicine('Thyroid tablet', '06:00');
function life(at: string, ...recs: Rec[]) {
  const t = { now: ms('05:00', '2026-12-21') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); const to = (at: string, day = DAY) => { t.now = ms(at, day); }; to(at);
  return { e, to, taken: (a = DAY, b = a) => e.store.between(a, b).filter((h) => h.act === 'do' && h.state === 'done' && isDose(e.store, h)).map((h) => `${h.effects[0].thing} ${h.when.start}`).sort() };
}
const pressed = async (l: ReturnType<typeof life>, words: string, ...labels: string[]) => { let t = await l.e.say(words); for (const label of labels) { const o = t.question!.options.find((x) => x.label === label); assert.ok(o, `${words}: ${label} of ${t.question!.options.map((x) => x.label)}`); await l.e.run({ do: 'choose', turn: t.id, key: o.key }); t = await l.e.once('turn', { id: t.id }) as typeof t; } return t; };

test('what people say after a tablet marks it without any service, and the answer names it', async () => {
  for (const words of ['I have taken the BP tablet.', 'BP tablet done', 'BP tablet taken', 'Took my BP tablet', 'took my b.p. tab', 'swallowed the blood pressure tablet', 'took my BP tablet with water', 'yes, already took the BP tablet', 'maine BP ki goli kha li', 'BP ki goli le li hai', 'BP wali dawai le li', 'मैंने बीपी की गोली खा ली', 'BP tablet vesukunnanu', 'బీపీ మాత్ర వేసుకున్నాను', 'BP mathirai saptten', 'பிபி மாத்திரை சாப்பிட்டேன்', 'he tomado la pastilla de la tensión', 'me tomé la pastilla de la presión', 'BP tablet le li, done', 'aaj BP tablet vesukunna']) {
    const l = life('09:20', ...BP(), ...THYROID()), t = await l.e.say(words); assert.deepEqual(l.taken(), [`bptablet ${DAY}T09:20`], `${words}: ${t.state} ${t.line}`); assert.match(t.line!, /^BP tablet, 09:00: \S/, words); assert.ok(t.change, `${words}: Undo`);
    await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(l.taken(), [], `${words}: taken back`);
  }
  const l = life('09:20', ...BP(), ...THYROID()); assert.equal((await l.e.say('took my thyroid tablet')).line, 'Thyroid tablet, 06:00: taken.');
  const at = life('09:20', ...BP()); await at.e.say('took my BP tablet at 9'); assert.deepEqual(at.taken(), [`bptablet ${DAY}T09:00`]);
});
test('with a service that cannot be reached it is the same answer, and nothing is left to be read again', async () => {
  const t = { now: ms('09:20') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async () => ({ ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, BP())); await e.run({ do: 'connect', source: 'model', on: true });
  const x = await e.say('I have taken the BP tablet'); assert.deepEqual([x.line, x.provisional], ['BP tablet, 09:00: taken.', undefined]);
});
test('what only sounds like it marks nothing, and nobody is asked which one it was', async () => {
  for (const words of ['I have to take the BP tablet', 'I did not take the BP tablet', 'did I take the BP tablet', 'have I taken the BP tablet', 'should I take the BP tablet', 'I will take the BP tablet', 'Amma took the BP tablet', 'Amma has taken her BP tablet', 'took half the BP tablet', 'took half a BP tablet', 'took two BP tablets', 'almost took the BP tablet', 'took the BP tablet yesterday', 'took out the BP tablet', 'if I had taken the BP tablet', 'BP tablets done', 'took the BP tablet again', 'gave Amma the BP tablet', 'BP tablet to be taken', 'took my BP',
    'BP ki goli leni hai', 'BP ki goli nahi li', 'aadhi BP ki goli kha li', 'Amma ne BP ki goli kha li', 'kal BP ki goli kha li', 'kya maine BP ki goli kha li', 'BP ki goli le lo', 'BP ki goli khatam ho gayi', 'आधी बीपी की गोली खा ली', 'मैंने बीपी की गोली नहीं ली', 'BP tablet vesukunnava', 'BP tablet vesukovali', 'BP tablet vesukoledu', 'sagam BP tablet vesukunna', 'ninna BP tablet vesukunna', 'బీపీ మాత్ర వేసుకోలేదు', 'BP mathirai sapidala', 'nethu BP mathirai saptten', 'tome la pastilla de la presión', 'se tomó la pastilla de la presión', 'no me tomé la pastilla de la presión', 'took the BP tablet at 11']) {
    const l = life('09:20', ...BP(), ...THYROID()), was = await rings(l.e), t = await l.e.say(words); assert.ok(was.length, 'something rings, or there is nothing to compare'); assert.deepEqual(l.taken('2026-12-20', '2026-12-24'), [], `${words}: ${t.line}`); assert.doesNotMatch(t.question?.text ?? '', /which one|kaun si|did you|the one of/i, words);   // "Leni hai" may be asked when it shall ring
    assert.deepEqual((await rings(l.e)).map((x) => x.id), was.map((x) => x.id), words);
  }
});
test('no name among several is asked, and "both" is both of two', async () => {
  for (const words of ['goli le li', 'took my tablet', 'I took it', 'మాత్ర వేసుకున్నాను']) { const l = life('09:20', ...BP(), ...THYROID()), t = await l.e.say(words); assert.deepEqual([t.state, l.taken()], ['asking', []], words); }
  const one = life('09:20', ...BP()); await one.e.say('goli le li'); assert.equal(one.taken().length, 1, 'one on record: it is that one');
  const l = life('09:20', ...BP(), ...THYROID()); assert.equal((await l.e.say('took both tablets')).line, 'BP tablet, 09:00: taken. Thyroid tablet, 06:00: taken.');
  const three = life('09:20', ...BP(), ...THYROID(), ...medicine('Iron tablet', '08:00')); await three.e.say('took both tablets'); assert.deepEqual(three.taken(), [], 'both of three: nobody can tell');
});
test('before its hour nothing is marked in silence, on any way to it', async () => {
  const Q = 'BP tablet: The one of 09:00 is still to come. Did you take it already?';
  const l = life('08:00', ...BP(), ...THYROID()), t = await l.e.say('took the BP tablet'); assert.deepEqual([t.question?.text, t.question?.options.map((o) => o.label), l.taken()], [Q, ['Yes', 'No'], []]);
  const no = life('08:00', ...BP()), was = (await rings(no.e)).map((x) => x.id); await pressed(no, 'took the BP tablet', 'No'); assert.deepEqual([no.taken(), (await rings(no.e)).map((x) => x.id)], [[], was], 'it still rings');
  const yes = life('08:00', ...BP()); await pressed(yes, 'took the BP tablet', 'Yes'); assert.deepEqual(yes.taken(), [`bptablet ${DAY}T08:00`]); assert.ok((await rings(yes.e)).every((x) => x.about !== `dose@${DAY}T09:00`));
  // "Which one?" "BP tablet": the same question comes there.
  const which = life('08:00', ...BP(), ...THYROID()), q = await pressed(which, 'took my tablet', 'BP tablet'); assert.deepEqual([q.question?.text, which.taken()], [Q, []]);
  // Said in the evening about the morning, and only the evening's is on record.
  const part = life('21:10', ...medicine('BP tablet', '21:00')), p = await part.e.say('took the BP tablet this morning'); assert.deepEqual([p.question?.text, part.taken()], ['BP tablet: Did you take the one of 21:00?', []]);
});
test('said twice it is asked, and another one is counted only after a yes', async () => {
  const l = life('09:05', ...BP()); await l.e.say('took the BP tablet'); l.to('09:20'); const t = await l.e.say('took the BP tablet');
  assert.deepEqual([t.question?.text, t.question?.options.map((o) => o.label), l.taken().length], ['BP tablet: The one of 09:00 is marked as taken at 09:05. Did you take another?', ['Yes', 'No'], 1]);
  const key = (label: string) => t.question!.options.find((o) => o.label === label)!.key; await l.e.run({ do: 'choose', turn: t.id, key: key('Yes') }); assert.deepEqual(l.taken(), [`bptablet ${DAY}T09:05`, `bptablet ${DAY}T09:20`]);
  const no = life('09:05', ...BP()); await no.e.say('took the BP tablet'); no.to('09:20'); await pressed(no, 'took the BP tablet', 'No'); assert.equal(no.taken().length, 1);
});
test('two a day, said twice in the morning: the one of the evening is not marked, and it rings', async () => {
  // L1's find: tablets at 08:00 and 20:00, said at 08:11 and at 08:21, and nothing rang that evening.
  const two = [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec], l = life('08:11', ...two); await l.e.say('took my metformin'); l.to('08:21'); const t = await l.e.say('took my metformin');
  assert.equal(t.question?.text, 'Metformin: The one of 08:00 is marked as taken at 08:11. Did you take another?'); assert.deepEqual(l.taken(), [`metformin ${DAY}T08:11`]); assert.ok((await rings(l.e)).some((x) => minuteOf(x) === `dose@${DAY}T20:00`));
  await l.e.run({ do: 'choose', turn: t.id, key: 'yes' }); assert.ok((await rings(l.e)).some((x) => minuteOf(x) === `dose@${DAY}T20:00`), 'also after "Yes": that was another one, and not the one of the evening');
});
test('the hour that was said is one that has come, for every hour of the clock', async () => {
  // At half past three in the afternoon, over the whole table: am and pm and none.
  for (let n = 1; n <= 12; n++) for (const part of ['am', 'pm', '']) {
    const l = life('15:30', ...BP()); await l.e.say(`took the BP tablet at ${n}${part && ` ${part}`}`); const of = part === 'am' ? [n % 12] : part === 'pm' ? [n % 12 + 12] : [n % 12, n % 12 + 12], past = of.filter((h) => h <= 15);
    const marked = l.taken().map((x) => x.slice(-5)); if (past.length === 1 && Math.abs(past[0] - 9) <= 4) assert.deepEqual(marked, [`${String(past[0]).padStart(2, '0')}:00`], `${n} ${part}`); else assert.deepEqual(marked, [], `${n} ${part}: it can be two hours, or none, or is far from the hour of this tablet`);
  }
});
test('it is the newest dose whose hour has come, also after midnight', async () => {
  const two = [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec], l = life('20:10', ...two); assert.equal((await l.e.say('took Metformin')).line, 'Metformin, 20:00: taken.'); assert.deepEqual(l.taken(), [`metformin ${DAY}T20:10`]);
  const morning = life('20:10', ...two); assert.equal((await morning.e.say('took Metformin this morning')).line, 'Metformin, 08:00: taken.');
  const night = life('00:40', ...medicine('Telma', '00:30')); await night.e.say('took Telma'); assert.deepEqual(night.e.store.between('2026-12-21', '2026-12-23').filter((h) => isDose(night.e.store, h)).map((h) => `${h.slot} ${h.state}`).sort(), ['2026-12-21 planned', `${DAY} done`, '2026-12-23 planned']);
});
test('a sentence that nobody read stands in the answer to "Did I take it?", before "I cannot tell"', async () => {
  const words = 'finally swallowed that BP tablet, was late', cannot = 'BP tablet, today: not marked. I cannot tell whether you took it.';
  for (const ask of ['Did I take the BP tablet?', 'Did I take it?']) { const l = life('09:10', ...BP()); assert.equal((await l.e.say(words)).state, 'kept'); l.to('09:15'); assert.equal((await l.e.say(ask)).line, `You said at 09:10: “${words}” I have not read that. ${cannot}`, ask); assert.deepEqual(l.taken(), [], 'it marks nothing'); }
  const open = life('09:10', ...BP(), ...THYROID()); await open.e.say('took my tablet'); open.to('09:15'); assert.equal((await open.e.say('Did I take the BP tablet?')).line, `You said at 09:10: “took my tablet” My question about it is still open. ${cannot}`);
  const left = life('09:10', ...BP(), ...THYROID()); await pressed(left, 'took my tablet', 'Leave it'); assert.equal((await left.e.say('Did I take the BP tablet?')).line, `You said at 09:10: “took my tablet” ${cannot}`);
  // Before its hour: "Not yet" alone would send them to a second one just the same.
  const early = life('08:00', ...BP()); await early.e.say(words); assert.match((await early.e.say('Did I take the BP tablet?')).line!, /^You said at 08:00: .+ BP tablet, today: not marked\. It is due at 09:00\. I cannot tell whether you took it\.$/);
  // Another tablet, lunch, and a day that is over say nothing about this one. A sentence that says it was taken stands before a newer one.
  const other = life('09:10', ...BP(), ...THYROID()); await other.e.say('finally swallowed that thyroid tablet, was late'); await other.e.say('the canteen was full again'); assert.equal((await other.e.say('Did I take the BP tablet?')).line, cannot);
  const newer = life('09:10', ...BP()); await newer.e.say(words); newer.to('09:12'); await newer.e.say('where is the BP tablet box, Kiran knows'); assert.match((await newer.e.say('Did I take the BP tablet?')).line!, /^You said at 09:10: /);
  const next = life('09:10', ...BP()); await next.e.say(words); next.to('09:15', '2026-12-23'); assert.equal((await next.e.say('Did I take the BP tablet?')).line, cannot);
});
test('400 sentences of helpers who saw no rule: none is marked wrongly, and no fewer are read than on the day this was written', async () => {
  // evals/medicines/took.jsonl. The first 220 shaped the lists of words, the other 180 were counted before anything was changed for them: 38 of 80 read, 100 of 100 traps left alone. Of what is not read, the net below holds every one that speaks of a tablet.
  const rows = readFileSync(new URL('../../../evals/medicines/took.jsonl', import.meta.url), 'utf8').trim().split('\n').map((x) => JSON.parse(x) as { said: string; want: string; has: string }); let read = 0;
  for (const { said, want, has } of rows) {
    const l = life('09:20', ...medicine(has, '09:00', {}, 'mine'), ...THYROID()), t = await l.e.say(said), marked = l.taken('2026-12-20', '2026-12-24').map((x) => (x.startsWith('mine') ? 'mine' : 'thyroid')), right = want === 'both' ? ['mine', 'thyroid'] : want === 'thyroid' ? ['thyroid'] : want === 'which' || want === 'none' ? [] : ['mine'];
    if (marked.length) assert.deepEqual(marked, right, said); if (want !== 'none' && (marked.length || t.question)) read++;
  }
  assert.equal(rows.length, 400); assert.ok(read >= 111, `${read} of ${rows.filter((x) => x.want !== 'none').length} are read`);
});
