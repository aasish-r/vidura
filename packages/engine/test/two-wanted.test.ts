// Two tablets that are wanted beside one that is stopped, and a tablet that begins on a day (#164, rows 5 and 6). None of them may be lost without a word.
import '../../assistant/test/many-languages.ts';
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createEngine } from '../src/host.ts';

const START = Date.parse('2026-12-28T10:00:00+05:30');
async function life() {
  let now = START; const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async () => ({ ok: false as const, why: 'late' as const }) });
  await e.run({ do: 'connect', source: 'model', on: false }); now += 60_000; return e;
}
const rings = (e: Awaited<ReturnType<typeof life>>) => e.store.things('rhythm').map((r) => `${r.name} ${r.rule!.at} ${r.rule!.from}${r.rule!.until ? ` to ${r.rule!.until}` : ''}`).sort();

for (const [said, first, want] of [
  ['Stop Metformin, take Telma at 9 am and Ecosprin at 9 pm', 'Both', ['Ecosprin 21:00', 'Telma 09:00']],
  ['stop metformin. telma 9 am, ecosprin 9 pm', 'Both', ['Ecosprin 21:00', 'Telma 09:00']],
  ['Telma at 9 am, Xyzol at 1 pm and Ecosprin at 9 pm, stop Metformin', 'All of them', ['Ecosprin 21:00', 'Telma 09:00', 'Xyzol 13:00']],
] as const) test(`every tablet that is wanted beside a no can be had with one tap: ${said}`, async () => {
  const e = await life(), t = await e.say(said); assert.equal(rings(e).length, 0, 'nothing rings before the tap');
  const both = t.question?.options.find((o) => o.key === 'both'); assert.ok(both?.label.startsWith(first), both?.label ?? 'no such button'); await e.run({ do: 'choose', turn: t.id, key: 'both' }); await e.idle();
  assert.deepEqual(rings(e).map((r) => r.split(' ').slice(0, 2).join(' ')), want); assert.ok(!rings(e).some((r) => r.startsWith('Metformin')));
});

test('a tablet that was said no to is in no button for all', async () => {
  for (const said of ['Not Telma at 9 am but Ecosprin at 9 pm', 'I dont want Zorvex at 8 am, only Xyzol at 9 pm', 'No Telma at 9 am and Ecosprin at 9 pm']) { const e = await life(), t = await e.say(said); assert.equal(t.question?.options.find((o) => o.key === 'both'), undefined, said); assert.deepEqual(rings(e), [], said); }
});

test('the second hour of the one that is wanted is not lost beside a no', async () => {
  const e = await life(), t = await e.say('Telma at 9 am and at 9 pm, not Metformin'); assert.ok(t.question?.options.some((o) => /09:00.*21:00/.test(o.label)), t.question?.options.map((o) => o.label).join(' / '));
});

for (const [said, name, from] of [
  ['Metformin kal se shuru raat 8 baje', 'Metformin', '2026-12-29'], ['Metformin kal se raat 8 baje', 'Metformin', '2026-12-29'], ['Telma parso se subah 8 baje', 'Telma', '2026-12-30'], ['Metformin ab morgen um 20 Uhr', 'Metformin', '2026-12-29'],
  ['Start Metformin tomorrow at 8 pm', 'Metformin', '2026-12-29'], ['Start giving Amma Metformin on Monday at 8 pm', "Amma's Metformin", '2027-01-04'],
] as const) test(`a tablet that begins on a day rings from then on, and not once: ${said}`, async () => {
  const e = await life(), t = await e.say(said); assert.equal(t.state, 'asking'); assert.deepEqual(rings(e), []); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); await e.idle();
  const all = rings(e); assert.equal(all.length, 1, all.join()); assert.ok(all[0].startsWith(name) && all[0].endsWith(from), all[0]);
});
