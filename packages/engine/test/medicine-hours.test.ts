// The promise under every reminder for a medicine: no ring, no question and no button ever holds an hour that nobody said, and never more hours than were said. An amount of insulin that becomes an hour is one dose too many.
import { atHours } from '../../assistant/src/turn.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import type { Turn } from '../src/api.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { yes } from './medicines.ts';

const NOW = Date.parse('2026-12-22T09:40:00+05:30'), two = (n: number) => String(n).padStart(2, '0');
const person = (relay?: unknown) => createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', ...(relay ? { relay: relay as never } : {}) });
/** One medicine as people say it: how much stands before or behind its name, and its hour is exact, or can be two. `may`: the hours it can ring at. */
const NAMES = ['insulin', 'Metformin', 'thyroid tablet', 'BP tablet', 'syrup'], UNITS = ['units', 'unit', 'IU', 'mg', 'mcg', 'ml', 'drops', 'puffs'], WHEN = ['am', 'pm', 'before breakfast', 'after dinner', '', 'at night', 'in the morning'];
const one = fc.record({ name: fc.constantFrom(...NAMES), n: fc.integer({ min: 1, max: 60 }), unit: fc.constantFrom(...UNITS), place: fc.constantFrom('behind', 'before', 'tablets', 'none'), h: fc.integer({ min: 1, max: 12 }), when: fc.constantFrom(...WHEN) }).map(({ name, n, unit, place, h, when }) => ({
  text: `${place === 'before' ? `${n} ${unit} ` : place === 'tablets' ? `${n} tablets ` : ''}${name}${place === 'behind' ? ` ${n} ${unit}` : ''} at ${h}${when ? ` ${when}` : ''}`, may: [`${two(h % 12)}:00`, `${two(h % 12 + 12)}:00`],
}));
const said = fc.tuple(fc.constantFrom('', 'Remind me to take ', 'I take '), fc.array(one, { minLength: 1, maxLength: 3 }), fc.constantFrom(' and ', ', ', ' '), fc.constantFrom('', ' please', ' for 5 days', ' every day', ' for 2 weeks', ' 3 times')).map(([lead, all, join, end]) => ({ text: `${lead}${all.map((x) => x.text).join(join)}${end}`, may: new Set(all.flatMap((x) => x.may)), most: all.length }));
const hours = (deeds: { when: { at?: string } }[] | undefined) => (deeds ?? []).flatMap((d) => (d.when.at ? [d.when.at] : []));
type Kept = { reply?: { question?: { rings?: string[]; options: { label: string; deeds?: { when: { at?: string } }[] }[]; next?: Kept['reply'] extends infer R ? unknown[] : never } } };
function holds(e: Host, t: Turn, s: { text: string; may: Set<string>; most: number }) {
  const r = (e.store.get(t.id) as unknown as Kept).reply, all = [r?.question, ...(r?.question?.next ?? []) as never[]].filter(Boolean) as NonNullable<NonNullable<Kept['reply']>['question']>[];
  for (const q of all) { for (const at of q.rings ?? []) assert.ok(s.may.has(at), `${s.text}: the question rings at ${at}`); for (const o of q.options) { const at = hours(o.deeds); assert.ok(at.every((x) => s.may.has(x)) && at.length <= s.most && new Set(at).size === at.length, `${s.text}: the button "${o.label}" holds ${at.join()}`); } }
  const filed = e.store.things('rhythm').flatMap((x) => (x.rule?.at ? [x.rule.at] : [])); assert.ok(filed.every((x) => s.may.has(x)) && filed.length <= s.most, `${s.text}: filed at ${filed.join()}`);
}
test('on the phone alone: no hour that nobody said, and never more than were said', async () => {
  await fc.assert(fc.asyncProperty(said, async (s) => { const e = person(); await e.run({ do: 'connect', source: 'model', on: false }); holds(e, await e.say(s.text), s); e.stop(); }), { numRuns: 400 });
});
test('with a model that takes the amount for the hour: the same', async () => {
  const wrong = fc.tuple(one, fc.integer({ min: 1, max: 23 })).map(([x, h]) => ({ text: `Remind me about ${x.text}, the one from Asha`, may: new Set(x.may), most: 1, h }));
  await fc.assert(fc.asyncProperty(wrong, async (s) => {
    const act = { do: 'task', what: 'insulin', gloss: '', who: '', amount: '', day: '', time: `${two(s.h)}:00`, until: '', repeat: 'daily' }, e = person(async () => ({ ok: true, out: { acts: [act], unsure: 'none' } })); await e.run({ do: 'connect', source: 'model', on: true }); holds(e, await e.say(s.text), s); e.stop();
  }), { numRuns: 200 });
});
test('the twelve units of the evening are no hour', async () => {
  for (const s of ['Remind me to take insulin 10 units at 8 before breakfast and 12 units at 8 before dinner', 'Remind me to take insulin 12 units at 8 before dinner and 10 units at 8 before breakfast']) {
    const e = person(); await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.say(s); assert.equal(t.question!.options.filter((o) => (o.label.match(/\d\d:00/g) ?? []).length > 2).length, 0, s); holds(e, t, { text: s, may: new Set(['08:00', '20:00']), most: 2 });
  }
});
/** What people add to a medicine and its hour. `on`: the button itself says it. Otherwise the question has to name it, in the words it was said in. */
const ADDED = [' three times a week', ' twice a week', ' with a big glass of water', ' if I am at home', ' when Asha is away', ' unless I am travelling', ', not with milk', ' during Ramzan', ' on blurdays', ' twice in the month'], ON = [[' for 5 days', /every day,? until Sun 27/], [' for two weeks', /every day,? until/], [' every Monday', /every Monday/], [' every Monday and Thursday', /every Monday and Thursday/]] as const;
test('what was said and not understood is named beside the button, and no button says the opposite of it', async () => {
  const s = fc.record({ name: fc.constantFrom('thyroid tablet', 'BP tablet', 'Metformin', 'insulin 10 units'), at: fc.constantFrom('6 am', '9 pm', '8 before breakfast', '6'), add: fc.constantFrom(...ADDED), lead: fc.constantFrom('', 'Remind me to take my ', 'Please remind me about my ') });
  await fc.assert(fc.asyncProperty(s, async ({ name, at, add, lead }) => {
    const e = person(), text = `${lead}${name} at ${at}${add}`; await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.say(text); assert.equal(t.state, 'asking', `${text}: ${t.line}`); assert.equal(e.store.things('rhythm').length, 0, text);
    assert.ok(t.question!.text.includes(add.replace(/^,? /, '')), `${text}: "${t.question!.text}"`); for (const o of t.question!.options) assert.doesNotMatch(o.label, /Sun|Mon|Thu|Fri|only/, `${text}: the button "${o.label}"`);
    // A locked phone names nothing, so there it is only opened.
    let all: { about?: string; after?: string; buttons: unknown[] }[] = []; const stop = e.agenda((a) => { all = a.entries as never; }); await new Promise((r) => { setTimeout(r, 3); }); stop(); assert.ok(all.filter((x) => x.about?.startsWith('hour@') && !x.after).every((x) => !x.buttons.length), text); e.stop();
  }), { numRuns: 150 });
  for (const [add, says] of ON) { const e = person(); await e.run({ do: 'connect', source: 'model', on: false }); const first = await e.say(`BP tablet at 6 before breakfast${add}`); assert.equal(e.store.things('rhythm').length, 0, `before the yes: ${add}`); const t = await yes(e, first); assert.equal(e.store.things('rhythm').length, 1, `understood, so it is filed: ${add}`); assert.match(`${t.line} ${t.question?.text}`, says, add); e.stop(); }
  { const e = person(); await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.say('BP tablet at 6 am for 5 days with juice'); assert.match(t.question!.options[0].label, /^06:00, every day until Sun 27$/); assert.match(t.question!.text, /“with juice”/); e.stop(); }
  // Of two medicines nobody can say which one the days belong to: asked, and the button says them.
  const e = person(); await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.say('thyroid tablet at 6 am and BP tablet at 9 pm, not on Sunday'); assert.equal(t.question?.options[0].label, '06:00, 21:00, every day but Sunday'); assert.equal(e.store.things('rhythm').length, 0);
});
test('of two medicines one is not to be taken: only the other is asked about, and where nobody can tell, both names are there and none rings', async () => {
  const say = async (s: string) => { const e = person(); await e.run({ do: 'connect', source: 'model', on: false }); return { e, t: await e.say(s) }; };
  for (const s of ['thyroid tablet at 6 before breakfast but not the BP tablet at 9', 'thyroid tablet at 6 am and do not take the BP tablet at 9', 'no BP tablet at 9 but thyroid tablet at 6 am']) { const { e, t } = await say(s); assert.deepEqual([t.state, t.question?.options[0].label], ['asking', '06:00, every day'], s); assert.match(t.question!.text, /thyroid tablet/i); assert.doesNotMatch(JSON.stringify(t.question), /BP|09:00|21:00/, s); assert.equal(e.store.things('rhythm').length, 0); }
  const { e, t } = await say('no thyroid tablet at 6 before breakfast and BP tablet at 9 after breakfast'); assert.deepEqual(t.question!.options.slice(0, 2).map((o) => o.label), ['Thyroid tablet, 06:00, every day', 'BP tablet, 09:00, every day']); assert.equal(e.store.things('rhythm').length, 0);
  await e.run({ do: 'choose', turn: t.id, key: t.question!.options[1].key }); assert.deepEqual(e.store.things('rhythm').map((r) => `${r.name} ${r.rule?.at}`), ['BP tablet 09:00']);
});
test('one button holds no hour twice', () => {
  const h = { me: { now: '2026-12-22T09:40', today: '2026-12-22' }, f: { clock: (w: string) => w.slice(11, 16) } } as unknown as Parameters<typeof atHours>[2], got = atHours({ deed: { do: 'task', what: 'BP tablet', dose: 'BP tablet', when: {} }, need: 'time' }, [['19:00'], ['07:00', '19:00']], h, { address: '', lang: 'en' }); assert.ok('question' in got); assert.equal(got.question.options[0].label, '19:00'); assert.equal(got.question.options[0].deeds?.length, 1);
});
