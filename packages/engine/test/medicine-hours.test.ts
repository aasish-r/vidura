// The promise under every reminder for a medicine: no ring, no question and no button ever holds an hour that nobody said, and never more hours than were said. An amount of insulin that becomes an hour is one dose too many.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import type { Turn } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';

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
