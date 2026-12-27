// "Kept." and nothing else: four of six invented people did not know what had been kept, or where (#182 D). The words are a row under the answer, and it leads to them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

async function life(acts: { do: string; what?: string }[] = []) {
  let now = Date.parse('2026-12-23T10:00:00+05:30');
  const e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job === 'understand' ? { ok: true, out: { acts: acts.map((x) => ({ what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x })), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  await e.run({ do: 'connect', source: 'model', on: true });
  const turn = (id: string) => e.once('turn', { id }), say = async (words: string) => { const t = await e.say(words); await e.idle(); return turn(t.id); };
  return { e, say, turn };
}
const row = (id: string, name: string) => [{ id, name, right: 'in Notes', go: { to: 'said', id } }];

test('the reader finds nothing to file: the answer shows what was kept and where, and it stands there', async () => {
  for (const [said, line] of [['The baby slept well and I feel human again', 'Kept.'], ['El bebé durmió bien y me siento persona otra vez', 'Guardado.'], ['O jogo de ontem foi bonito demais', 'Guardado.']] as const) {
    const l = await life(), t = await l.say(said); assert.equal(t.line, line, said); assert.deepEqual(t.became, row(t.id, said), said);
    const at = await l.e.once('said', { id: t.id }); assert.equal(at.said, said, 'the row leads to the words'); assert.ok((await l.e.once('notes', {})).items.some((x) => x.id === t.id && x.title === said), `${said}: it stands on Notes, as the row says`);
  }
});
test('"Only words" is tapped: the same row', async () => {
  const l = await life([{ do: 'none' }]), t = await l.say('Marco has my Saturday'); assert.equal(t.question?.options.at(-1)?.label, 'Only words'); await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options.at(-1)!.key });
  const after = await l.turn(t.id); assert.equal(after.line, 'Kept.'); assert.deepEqual(after.became, row(t.id, 'Marco has my Saturday'));
});
test('what was made of a sentence stands there as before, and only once', async () => {
  const l = await life([{ do: 'note', what: 'Tass was limping after the walk' }]), t = await l.say('Tass was limping after the walk'); assert.equal(t.became.length, 1); assert.equal(t.became[0].go?.to, 'note');
});
test('beside a heavy word less is said, and "never mind" is no entry', async () => {
  const l = await life(), heavy = await l.say('I made myself sick after dinner'); assert.equal(heavy.line, 'Kept.'); assert.ok(heavy.near, 'the way to the help page stands there'); assert.deepEqual(heavy.became, []);
  await l.say('Remind me at 5'); const no = await l.say('never mind'); assert.deepEqual(no.became, []);
});
test('what waits to be read says that it waits, and shows no row', async () => {
  const e = createEngine({ clock: () => Date.parse('2026-12-23T10:00:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async () => ({ ok: false, why: 'late' }) } as never);
  await e.run({ do: 'connect', source: 'model', on: true }); const s = await e.say('The baby slept well and I feel human again'); await e.idle(); const t = await e.once('turn', { id: s.id }); assert.match(t.line!, /I will read it again/); assert.deepEqual(t.became, []);
});
