// Ordinary sentences with parts of them missing: no clock time, no amount, no day, no unit, no name. Whatever is filed from them, every page opens,
// and no record had to be left out for it. "Slept 7 hours", without the hours of the night, once took the whole app with it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, VERBS } from './old-act.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { ALL } from './every-view.ts';

const NOW = Date.parse('2026-12-17T11:12:00Z');
/** What the model hands over, or undefined: then the sentence is read on the device alone. */
function engine(acts?: () => Act[]): Host {
  const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', ...(acts ? { relay: async (job: string) => (job === 'understand' ? { ok: true, out: { acts: acts(), unsure: 'none' } } : { ok: false, why: 'late' }) as never } : {}) });
  if (acts) e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'reads:model', role: 'service', name: 'model', by: 'me', via: 'said', state: 'open' }])); return e;
}
async function opens(e: Host, why: string): Promise<void> {
  const made = [...e.store.things(), ...e.store.haps()].map((r) => r.id);
  for (const [view, inputs] of ALL) for (const input of [...inputs, ...(view === 'line' || view === 'task' || view === 'goal' || view === 'said' || view === 'note' || view === 'person' ? made.map((id) => ({ id })) : [])]) try { await e.once(view as 'day', input as never); } catch (x) { assert.fail(`${why}: ${view} ${JSON.stringify(input)}: ${(x as Error).stack}`); }
  assert.deepEqual(e.store.aside(), [], `${why}: a page failed on it, and it was left out`);
}
/** Every choice of these parts, with each one there or not. */
const some = (parts: string[]): string[][] => parts.reduce<string[][]>((all, p) => [...all, ...all.map((x) => [...x, p])], [[]]);
const HEADS: [string, string[]][] = [
  ['Dentist', ['on Tuesday', 'at four', 'for an hour']], ['Meeting with Kiran', ['tomorrow', 'at 10:30', 'for 45 minutes']], ['Flight', ['on 3 January', 'at quarter to six']], ['Gym', ['every day', 'at seven', 'until eight']], ['Call the landlord', ['on Friday', 'at five']], ['Remind me to take my tablet', ['every night', 'at eight', 'until March']],
  ['Pay rent', ['22,000', 'on the 5th', 'every month']], ['Paid', ['600', 'for dinner', 'yesterday', 'to Kiran']], ['Lunch with the team', [', 400', 'yesterday', 'at one']], ['Got', ['5,000', 'from Amma', 'today']], ['Salary', ['82,000', 'on the 1st', 'every month']],
  ['Slept', ['7 hours', 'last night', 'badly']], ['Slept', ['11 to 6', 'yesterday']], ['Weight', ['64.1', 'kg', 'this morning']], ['Ran', ['5 km', 'in 30 minutes', 'this morning']], ['Two hours of deep work', ['this morning', 'on the plan']], ['Walked', ['8,000 steps', 'yesterday']],
  ['I want to save', ['50,000', 'for a trip', 'by March']], ['Get to 60 kg', ['by March']], ['The trip fund', ['has 20,000', 'today']], ['Count my headaches', ['every week']], ['Headache', ['at three', 'yesterday', 'for two hours']],
  ['Note:', ['the blue tiles', 'for the kitchen']], ['Buy milk', ['and eggs', 'tomorrow']], ['Asha', ['is my sister', 'and lives in Pune']], ['Call me', ['madam', 'not sir']], ['Can I', ['buy a phone', 'for 30,000', 'tomorrow']], ['Put', ['2 lakh', 'in shares', 'today']], ['What did I spend', ['on food', 'this month']],
];
const SAID = [...new Set(HEADS.flatMap(([head, parts]) => some(parts).map((p) => [head, ...p].join(' ').replace(' ,', ','))))];

test('every sentence, whole and with each part missing, read on the device alone: every page opens', async () => {
  assert.ok(SAID.length > 150, `${SAID.length}`); for (const s of SAID) { const e = engine(); await e.say(s); await opens(e, s); e.stop(); }
});
test('the same sentences in pairs, and then one life with all of them', async () => {
  for (let i = 0; i < SAID.length; i++) { const other = SAID[(i * 71 + 13) % SAID.length], e = engine(); await e.say(SAID[i]); await e.say(other); await opens(e, `${SAID[i]} + ${other}`); e.stop(); }
  const e = engine(); for (const s of SAID) await e.say(s); await opens(e, 'all of them'); e.stop();
});
/** What a model may hand over for each verb, with a value for every field that it can leave empty. */
const FULL: Partial<Act> = { what: 'swim', amount: '45 minutes', day: 'tomorrow', time: '18:00', until: '19:00', repeat: 'weekly', who: 'Kiran' };
const OTHER: Partial<Record<Act['do'], Partial<Act>[]>> = { log: [{ what: 'slept', amount: '7 hours', day: 'today' }, { what: 'weight', amount: '64 kg' }, { what: 'trip fund', amount: '20,000' }, { what: 'steps', amount: '8000' }], spend: [{ what: 'lunch', amount: '400' }], goal: [{ what: 'trip', amount: '50,000', day: '2027-03' }, { what: 'weight', amount: '60 kg', day: '2027-03' }], receive: [{ what: 'salary', amount: '82,000' }], lend: [{ who: 'Kiran', amount: '500' }] };
/** Everything, nothing, each part alone and each part missing. */
const each = (ks: string[]): string[][] => [ks, [], ...ks.map((k) => [k]), ...ks.map((k) => ks.filter((x) => x !== k))];
const OFTEN = new Set(['event', 'task', 'spend', 'log']);
test('what a model hands over, with every field of it missing in turn: every page opens', async () => {
  let n = 0;
  for (const verb of VERBS) for (const like of [FULL, ...OTHER[verb] ?? []]) for (const keys of (OFTEN.has(verb) ? some : each)(Object.keys(like))) {
    const act: Act = { do: verb, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...Object.fromEntries(keys.map((k) => [k, like[k as keyof Act]])) } as Act, e = engine(() => [act]); await e.say(Object.values(act).filter(Boolean).join(' ')); await opens(e, JSON.stringify(act)); e.stop(); n++;
  }
  assert.ok(n > 500, `${n}`);
});
