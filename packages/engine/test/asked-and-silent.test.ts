// "Remind me", and what is asked back stays open: it is never silent, whatever was asked (079, #149). Said on Thursday 17 December 2026 at 14:00, without a model and with one. Nobody answers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';
import { agenda } from './medicines.ts';

function life(acts?: Partial<Act>[]) {
  let now = Date.parse('2026-12-17T14:00:00+05:30'); const e = createEngine({ rules: true, clock: () => now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => acts && job === 'understand' ? { ok: true, out: { acts: acts.map((m) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m })), unsure: 'none' } } : { ok: false, why: 'late' } } as never);
  const asks = async () => (await agenda(e)).entries.filter((x) => x.about?.startsWith('hour@') && !x.after), at = (n: number) => new Date(n + 19_800_000).toISOString().slice(5, 16);
  return { e, asks, rings: async () => (await asks()).map((x) => at(x.at)), to: (iso: string) => { now = Date.parse(`${iso}:00+05:30`); }, say: async (words: string) => { await e.run({ do: 'connect', source: 'model', on: !!acts }); const t = await e.say(words); await e.idle(); return e.once('turn', { id: t.id }); } };
}
const REPEATS: [string, Partial<Act>, string][] = [
  ['Remind me to pay the rent every month on the 5th', { what: 'pay the rent', repeat: 'monthly', day: '2027-01-05' }, '12-17T18:00'], ['Remind me on the first of every month to pay rent', { what: 'pay rent', repeat: 'monthly', day: '2027-01-01' }, '12-17T18:00'], ['Remind me to water the plants every Sunday', { what: 'water the plants', repeat: 'weekly', day: 'sun' }, '12-20T10:00'],
  ['Remind me to call Amma every day', { what: 'call Amma', repeat: 'daily' }, '12-17T18:00'], ['Remind me to send the invoice every Friday', { what: 'send the invoice', repeat: 'weekly', day: 'fri' }, '12-18T10:00'],
];
test('what repeats and has no hour yet: the question is brought up once, and it names nothing', async () => {
  for (const [words, act, first] of REPEATS) for (const acts of [undefined, [act]]) { const l = life(acts), t = await l.say(words); assert.equal(t.state, 'asking', words); const r = await l.asks(); assert.equal(r.length, 1, `${words} (${acts ? 'model' : 'alone'})`); if (!acts) assert.deepEqual(await l.rings(), [first], words); assert.doesNotMatch(`${r[0].title} ${r[0].locked}`, /rent|plants|Amma|invoice/i); }
});
test('asked which day, or how often: that is brought up too', async () => {
  for (const words of ['Remind me to back up my laptop every week', 'Remind me to call Asha twice a week at 9 am', 'Remind me on the last working day of every month at 9 am to send the invoice']) { const l = life(), t = await l.say(words); assert.equal(t.state, 'asking', words); assert.deepEqual(await l.rings(), ['12-17T18:00'], words); }
});
test('a Thursday said on a Thursday: a quarter of an hour before the hour that it may be, and at the hour itself where that is over', async () => {
  const l = life(), t = await l.say('Remind me on Thursday at 5 pm to call Kiran'); assert.match(t.question!.text, /Which day/); assert.deepEqual(await l.rings(), ['12-17T16:45']);
  const m = life(); m.to('2026-12-17T16:50'); await m.say('Remind me on Thursday at 5 pm to call Kiran'); assert.deepEqual(await m.rings(), ['12-17T17:00']);
});
test('an answer, and "No reminder", take it off the screen, and what is answered rings as said', async () => {
  for (const words of ['Remind me on Thursday at 5 pm to call Kiran', REPEATS[2][0], REPEATS[0][0]]) for (const last of [false, true]) {
    const l = life(), t = await l.say(words), [x] = await l.asks(), key = last ? t.question!.options.at(-1)!.key : t.question!.options[0].key; assert.ok((await l.e.run({ do: 'choose', turn: t.id, key })).ok); await l.e.idle(); const a = await agenda(l.e);
    assert.deepEqual(await l.asks(), [], `${words}: ${key}`); assert.ok(a.over.includes(x.about!), `${words}: ${key}`); assert.equal(a.entries.some((y) => !y.id.startsWith('open/')), key !== 'none', `${words}: ${key}`);
  }
});
test('taken back or forgotten, nothing is brought up', async () => { const l = life(), t = await l.say(REPEATS[1][0]); assert.equal((await l.asks()).length, 1); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await l.asks(), []); });
test('nobody asked to be reminded: a question about a day stays quiet', async () => { const l = life(), t = await l.say('Call Asha on Thursday at 5 pm'); assert.equal(t.state, 'asking'); assert.deepEqual(await l.asks(), []); });
test('a bare hour goes to the question that stands open, also an hour later, and to nobody where something else with an hour was said in between', async () => {
  const AMMA = 'Remind me to call Amma every day', RENT = 'Remind me to pay the rent on the 5th', TABLET = 'Thyroid tablet at 6', ASHA = 'Remind me to call Asha at 5 pm', at = (l: ReturnType<typeof life>, name: RegExp) => l.e.store.between('2026-12-17', '2027-01-31').filter((h) => h.state === 'planned' && !!h.when.start?.endsWith('T09:00') && name.test(l.e.store.find(h.thing!)?.name ?? ''));
  for (const first of [AMMA, RENT, TABLET]) {
    const own = first === AMMA ? /amma/i : first === RENT ? /rent/i : /thyroid/i;
    // Asha is taken back, or stands: "at 9" may be meant for her, so nobody gets it, and it is asked.
    for (const between of [[ASHA, 'undo'], [ASHA]]) { const l = life(); await l.say(first); for (const x of between) await l.say(x); const a = await l.say('at 9 am'); assert.equal(a.state, 'asking', `${first} / ${between}: ${a.line}`); assert.deepEqual(at(l, own), [], first); assert.ok((await l.asks()).length, 'the older question still stands, and is brought up'); }
    if (first !== TABLET) for (const between of [['undo'], [], ['Buy milk']]) { const l = life(); await l.say(first); for (const x of between) await l.say(x); await l.say('at 9 am'); assert.ok(at(l, own).length, `${first} / ${between}`); }
    if (first !== TABLET) { const l = life(); await l.say(first); await l.say(ASHA); l.to('2026-12-17T15:30'); await l.say('at 9 am'); assert.ok(at(l, own).length, `${first}, long after Asha`); }
  }
});
