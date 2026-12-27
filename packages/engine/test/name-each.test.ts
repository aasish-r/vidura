// Several things put on record at once, and one of them is a medicine: the answer names every one with its hour and its day. "Two things, both kept." told nobody that a tablet they had just left off rings from now on (#159).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';

const act = (x: Partial<Act>) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x }), pill = (what: string, time: string) => act({ what, time: time as Act['time'], repeat: 'daily' });
async function answer(said: string, acts?: object[]) {
  let before = true, now = Date.parse('2026-12-23T15:26:00+05:30');
  const e = createEngine({ rules: true, clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job !== 'understand' || (!before && !acts) ? { ok: false, why: 'late' } : { ok: true, out: { acts: before ? [act({ do: 'event', what: 'Dentist', day: 'sat' as Act['day'], time: '16:00' })] : acts, unsure: 'none' } }) } as never);
  await e.run({ do: 'connect', source: 'model', on: true }); await e.say('Dentist on Saturday at 4'); before = false;
  const { id } = await e.say(said); await e.idle(); const t = await e.once('turn', { id }); return { line: t.line ?? '', asks: t.question?.text, on: e.store.things('rhythm').filter((x) => !e.store.isOff(x.id) && x.state !== 'dropped' && x.rule?.at).map((x) => x.name).sort() };
}
const TOMORROW = 'tomorrow' as Act['day'];
test('two that ring from now on are both named, also names that no list knows, and nobody is told only "both kept"', async () => {
  const a = await answer('Zorvex and Xyzol at 8 am', [pill('Zorvex', '08:00'), pill('Xyzol', '08:00')]); assert.equal(a.line, 'Zorvex, 08:00, daily. Xyzol, 08:00, daily.'); assert.deepEqual(a.on, ['Xyzol', 'Zorvex']);
  assert.equal((await answer('Zorvex aur Xyzol raat 8 baje', [pill('Zorvex', '20:00'), pill('Xyzol', '20:00')])).line, 'Zorvex, 20:00, daily. Xyzol, 20:00, daily.');
});
test('beside a medicine everything else is named too, with its day and its hour', async () => {
  assert.equal((await answer('Take Metformin at 8 pm every day and call Asha tomorrow at 5 pm', [pill('Metformin', '20:00'), act({ what: 'Call Asha', time: '17:00' as Act['time'], day: TOMORROW })])).line, 'Metformin, every day at 20:00. Call Asha, Thu 24 at 17:00.');
  // Read by the phone alone, and looked at again later: what rings meanwhile is named as well.
  assert.equal((await answer('Take Metformin at 8 pm every day and call Asha tomorrow at 5 pm')).line, 'Metformin, every day at 20:00. Call Asha, Thu 24 at 17:00. Two things, as heard. I will check them later.');
  // Also when something else is still open: what rings already is said, and not only "The rest is kept."
  const q = await answer('Take Metformin at 8 pm every day, move the dentist', [pill('Metformin', '20:00'), act({ do: 'move', what: 'Dentist' })]); assert.ok(q.asks); assert.match(q.line, /^Metformin, .*20:00/);
});
test('past four the medicines are named, each of them, and the rest is a number', async () => {
  const rest = ['Call Asha', 'Buy milk', 'Water the plants', 'Fix the tap'].map((what) => act({ what }));
  assert.match((await answer('Take Metformin at 8 pm every day, call Asha, buy milk, water the plants, fix the tap', [pill('Metformin', '20:00'), ...rest])).line, /^Metformin, every day at 20:00\. And four more, all kept\./);
  const five = await answer('Every day at 8 pm Metformin, Ecosprin, Telma, Thyronorm and Pantop', ['Metformin', 'Ecosprin', 'Telma', 'Thyronorm', 'Pantop'].map((x) => pill(x, '20:00'))); if (!five.asks) for (const x of five.on) assert.ok(five.line.includes(x), `${x}: ${five.line}`);
});
test('where nothing is a medicine the short line stays', async () => {
  assert.equal((await answer('Buy milk and call Asha tomorrow', [act({ what: 'Buy milk' }), act({ what: 'Call Asha', day: TOMORROW })])).line.startsWith('Two things, both kept.'), true);
});
