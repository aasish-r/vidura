// "She had it", after her ring or after a no: which one is asked, and it is never only kept (blind reading of 26 December, E). And a course that says "from today" has its hour on a button, with its last day.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';
import { agenda } from './medicines.ts';

const act = (x: Partial<Act>) => ({ do: 'log', what: 'it', gloss: '', who: 'Amma', amount: '', day: 'today', time: '', until: '', repeat: '', ...x });
/** A life told in words: Amma's two tablets and two of one's own. `reads`: what a model makes of the sentence. */
async function life(told: string[], at: string) {
  let now = Date.parse('2026-12-27T12:00+05:30'), reads: object[] | undefined, n = 0;
  const e = createEngine({ rules: true, clock: () => (now += 5), random: (k: number) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job === 'understand' && reads ? { ok: true, out: { acts: reads, unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  await e.run({ do: 'connect', source: 'model', on: true }); for (const s of told) { now += 60_000; await e.say(s); await e.idle(); } now = Date.parse(`${at}:00+05:30`); e.tick(); await e.idle();
  const say = async (words: string, acts?: object[]) => { now += 60_000; reads = acts; const { id } = await e.say(words); await e.idle(); const t = await e.once('turn', { id }); return { line: t.line ?? '', q: t.question?.text ?? '', options: t.question?.options.map((o) => o.label) ?? [], tap: async (key: string) => { await e.run({ do: 'choose', turn: id, key }); await e.idle(); }, keys: t.question?.options.map((o) => o.key) ?? [] }; };
  const later = async () => { const x = (await agenda(e)).entries.find((y) => y.about?.startsWith('dose@') && !y.after)!; await e.take([{ id: `r${++n}`, at: now, source: 'reminder', kind: 'answered', body: { entry: x.id, about: x.about!, button: 'later' } }], async () => null); };
  return { e, say, later, taken: () => [...e.store.haps()].filter((h) => h.act === 'do' && h.state === 'done').map((h) => e.store.find(h.thing)?.name), rings: () => e.store.things('rhythm').filter((x) => !e.store.isOff(x.id) && x.state !== 'dropped').map((x) => `${x.name} ${x.rule?.at} ${x.rule?.until ?? ''}`.trim()) };
}
const OURS = ['Give Amma Telma every day at 9 am', 'Give Amma Metformin every day at 8 pm', 'Take Thyronorm every day at 7 am', 'Take Metformin every day at 9 pm'];
test('"she had it" after her ring, after a no or alone asks which one, whatever a reader makes of "it", and one tap marks hers', async () => {
  for (const words of ['she had it', 'yes she took it', 'ok she took it now']) for (const what of ['it', 'Telma', '']) {
    const x = await life(OURS, '2026-12-28T09:02'); await x.later(); const a = await x.say(words, [act({ what })]); assert.equal(a.q, 'Which one?', `${words}, read as "${what}": ${a.line}`); assert.ok(a.options.includes("Amma's Telma"), words);
    await a.tap(a.keys[a.options.indexOf("Amma's Telma")]); assert.deepEqual(x.taken(), ["Amma's Telma"], words);
  }
  const y = await life(OURS, '2026-12-28T09:20'); await y.say('amma refused her telma today', [act({ do: 'words', what: 'amma refused her telma today' })]); const b = await y.say('ok she took it now', [act({})]); assert.equal(b.q, 'Which one?'); assert.deepEqual(y.taken(), []);
});
test('what somebody else had that is no tablet marks nothing and asks nothing', async () => {
  for (const [words, m] of [['she had a fever', { what: 'fever' }], ['she had 102', { what: 'fever', amount: '102' }], ['she had lunch', { what: 'lunch' }]] as [string, Partial<Act>][]) { const x = await life(OURS, '2026-12-28T09:20'), a = await x.say(words, [act(m)]); assert.deepEqual([a.q, x.taken()], ['', []], words); }
});
test('a course that begins today has its hour on a button, with its last day', async () => {
  for (const [words, first, rings] of [
    ['azithromycin 8 pm for 3 days from today', /^20:00, every day until Wed 30/, /20:00 2026-12-30$/], ['azithromycin 8 pm for 3 days starting today', /^20:00, every day until Wed 30/, /20:00 2026-12-30$/],
    ['amma has an antibiotic now 8 am and 8 pm for 5 days', /^08:00, 20:00, every day until Sat 2 Jan/, /(?:08|20):00 2027-01-0[12]$/], ['telma at 10 now', /^10:00, every day/, /./]] as const) {
    const x = await life([], '2026-12-28T10:00'), a = await x.say(words); assert.match(a.options[0] ?? '', first, `${words}: ${a.q} ${a.options.join(' / ')}`); assert.deepEqual(x.rings(), [], `${words}: nothing rings before the answer`);
    if (rings.source !== '.') { await a.tap(a.keys[0]); assert.ok(x.rings().length > 0 && x.rings().every((r) => rings.test(r)), `${words}: ${x.rings().join(' / ')}`); }
  }
  // A day that nobody understood still offers none: every hour on a button would be a guess (#149).
  const x = await life([], '2026-12-28T10:00'), a = await x.say('azithromycin 8 pm from the day after the scan'); assert.ok(!a.options.some((o) => /20:00/.test(o)), a.options.join(' / '));
});
test('"Set a reminder for Telma at 8 pm" has its hour on a button: "set" is no September there', async () => {
  for (const [words, first] of [['Set a reminder for Telma at 7:30 every morning', '07:30, every day'], ['set a reminder to take Telma at 8 pm daily', '20:00, every day'], ['Set an alarm for Telma at 8 pm', '20:00, every day'], ['set reminder telma 8pm', '20:00, every day'], ['Can you set a reminder for Telma at 8 pm every day', '20:00, every day'], ['Please set a reminder for my BP tablet at 8 pm', '20:00, every day'], ['Set a daily reminder for Telma at 8 pm', '20:00, every day'], ['Set a reminder for Telma at 8 pm for 5 days', '20:00, every day until Fri 1 Jan']]) {
    const x = await life([], '2026-12-28T10:00'), a = await x.say(words); assert.equal(a.options[0], first, `${words}: ${a.q} ${a.options.join(' / ')}`); assert.deepEqual(x.rings(), [], words);
  }
  // The month itself still offers no guess.
  for (const words of ['Telma 8 pm a partir de set', 'Set a reminder for Telma at 8 pm at month end']) { const x = await life([], '2026-12-28T10:00'), a = await x.say(words); assert.ok(!a.options.some((o) => /every day/.test(o)), `${words}: ${a.options.join(' / ')}`); }
});
