// One sentence about a medicine has one answer, whoever read it. Each is said twice: to a phone that asks no model, and with a reader that gives back one medicine, one hour and "daily", and leaves out everything else.
// It looks at what is filed, at what each button would file, at the hours at which the question rings, and at what is named. No live model is called.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Deed } from '@vidura/assistant';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';
import type { Reply } from '../src/reply.ts';

const NOW = Date.parse('2026-12-22T09:40:00+05:30');
type Read = Partial<{ do: string; what: string; time: string; repeat: string; day: string }>;
async function said(text: string, reads?: Read[]) {
  const e = createEngine({ clock: () => NOW, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async (job: string) => (job === 'understand' && reads ? { ok: true, out: { acts: reads.map((a) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: 'daily', ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never } as never);
  await e.run({ do: 'connect', source: 'model', on: !!reads }); const t = await e.say(text), reply = (e.store.recs.get(t.id) as unknown as { reply: Reply }).reply;
  let rings: string[] = []; const stop = e.agenda((a) => { rings = [...new Set(a.entries.filter((x) => !x.after && x.about?.startsWith('hour@')).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(11, 16)))].sort(); }); await new Promise((r) => { setTimeout(r, 3); }); stop();
  const rule = (x: { name: string; rule?: object }) => `${x.name.toLowerCase()} ${JSON.stringify(x.rule)}`, deed = (d: Deed) => JSON.stringify([d.what.toLowerCase(), d.repeat, d.days, d.when]);
  const out = { filed: [...e.store.things('rhythm')].map(rule).sort(), once: [...e.store.haps()].filter((h) => h.act === 'do').length, buttons: (reply.question?.options ?? []).flatMap((o) => (o.deeds?.length ? [`${o.label}: ${o.deeds.map(deed).join()}`] : [])), rings, names: t.question?.text ?? '', silent: !t.question && t.state === 'kept' && !/Nothing rings|kuch nahi bajega/.test(t.line ?? '') }; e.stop(); return { out, told: `${t.state} | ${t.line ?? ''} | ${out.names} | ${out.buttons.join(' ; ')} | ${out.filed.join(' + ')}` };
}
/** The sentence, the name the reader gives the medicine, and its hour. */
const SAID: [string, string, string][] = [
  ['thyroid tablet at 6 am, not on Sunday', 'thyroid tablet', '06:00'], ['thyroid tablet at 6 am unless I fast', 'thyroid tablet', '06:00'], ['Remind me to take insulin 10 units at 8 before breakfast and 12 units at 8 before dinner', 'insulin', '08:00'], ['insulin 12 units at 8 before dinner and 10 units at 8 before breakfast', 'insulin', '20:00'], ['insulin 12 units at 8 pm', 'insulin', '12:00'],
  ['no BP tablet at 9 pm', 'BP tablet', '21:00'], ['BP ki goli raat 9 baje mat lena', 'BP ki goli', '21:00'], ['thyroid tablet at 6 before breakfast but not the BP tablet at 9', 'thyroid tablet', '06:00'], ['no thyroid tablet at 6 am and BP tablet at 9 pm', 'BP tablet', '21:00'], ['thyroid tablet at 6 am today', 'thyroid tablet', '06:00'], ['thyroid tablet at 6 am tomorrow', 'thyroid tablet', '06:00'], ['BP tablet at 9 pm on Friday', 'BP tablet', '21:00'],
  ["Don't let me forget my thyroid tablet at 6 am", 'thyroid tablet', '06:00'], ['BP tablet at 9 pm for 5 days with juice', 'BP tablet', '21:00'], ['syrup 5 ml at 9 pm for 3 days', 'syrup', '21:00'], ['thyroid tablet at 6 am and dinner at 9 pm', 'thyroid tablet', '06:00'], ['BP tablet at 9 in the evening before breakfast', 'BP tablet', '09:00'], ['thyroid tablet at 6 am every second week', 'thyroid tablet', '06:00'], ['thyroid tablet at 6 am on Mondays and Thursdays', 'thyroid tablet', '06:00'],
  ['skip breakfast and take thyroid tablet at 6', 'thyroid tablet', '06:00'], ["Amma's thyroid tablet at 6 am", 'thyroid tablet', '06:00'], ['Metformin at 8 am and 8 pm', 'Metformin', '08:00'], ['thyroid ki goli subah 6 baje jab tak doctor bole', 'thyroid ki goli', '06:00'], ['Vitamin B12 tablet every day at 8 am', 'Vitamin B12 tablet', '08:00'], ['half a BP tablet at 9 pm', 'BP tablet', '21:00'], ['2 tablets of Glycomet at 8 am', 'Glycomet', '08:00'],
  ['take the BP tablet when the machine shows 150 at 9 pm', 'BP tablet', '21:00'], ['thyroid tablet at 6 am but only if Kiran calls', 'thyroid tablet', '06:00'], ['thyroid tablet at 6', 'thyroid tablet', '06:00'], ['remind me at 7 to take my thyroid tablet and at 9 my BP tablet', 'thyroid tablet', '07:00'], ['la pastilla de la tensión a las 9 de la noche si me duele la cabeza', 'pastilla de la tensión', '21:00'], ['BP tablet every 8 hours', 'BP tablet', '08:00'], ['thyroid tablet at 6 am and BP tablet at 9 pm, only on Mondays', 'thyroid tablet', '06:00'], ['iron tablet at 1 after lunch until Friday', 'iron tablet', '01:00'],
];
const same = (a: Awaited<ReturnType<typeof said>>, b: Awaited<ReturnType<typeof said>>): boolean => JSON.stringify({ ...a.out, names: '', silent: 0 }) === JSON.stringify({ ...b.out, names: '', silent: 0 }) && a.out.names === b.out.names;

test('a sentence about a medicine ends the same with a reader that leaves things out as with none, and never in silence', async () => {
  const wrong: string[] = []; for (const [text, what, time] of SAID) { const alone = await said(text), read = await said(text, [{ what, time }]); if (!same(alone, read)) wrong.push(`${text}\n  alone: ${alone.told}\n  read:  ${read.told}`); if (alone.out.silent || read.out.silent) wrong.push(`${text}: silent\n  ${alone.told}\n  ${read.told}`); }
  assert.equal(wrong.join('\n'), '');
});
test('whatever a reader makes of the hour, the day and the rhythm, nothing is filed that the words do not say', async () => {
  const wild = fc.record({ i: fc.nat(SAID.length - 1), time: fc.constantFrom('', '00:00', '06:00', '09:00', '10:00', '12:00', '18:00', '21:00'), repeat: fc.constantFrom('', 'daily', 'weekly', 'weekdays'), day: fc.constantFrom('', 'today', 'tomorrow', 'sun', 'fri'), twice: fc.boolean() });
  await fc.assert(fc.asyncProperty(wild, async ({ i, time, repeat, day, twice }) => {
    const [text, what] = SAID[i], alone = await said(text), act = { what, time, repeat, day }, read = await said(text, twice ? [act, { ...act, time: '15:00' }] : [act]);
    // Asking more is allowed, filing something else is not. And what is asked rings.
    if (read.out.filed.length) assert.deepEqual(read.out.filed, alone.out.filed, `${text} ${JSON.stringify(act)}\n  alone: ${alone.told}\n  read:  ${read.told}`); assert.ok(!read.out.silent, `${text}: ${read.told}`);
  }), { numRuns: 400 });
});
