// Every pair of a medicine on record and a medicine that is asked for, marked and not, in many ways of asking: 1,078 questions, some seconds. By the keeper, and a test since the architect's proposal 033.
// A person who reads finds examples, and this finds the rule. Whoever adds a language or a way of asking adds it to the lists here, and every medicine is asked for in it.
// Invented people and medicines. The patterns know English and Hindi.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const at = (s: string) => Date.parse(`2026-12-${s}:00+05:30`), HINDI = /[ऀ-ॿ]/;
const MED: Record<string, string[]> = { bp: ['BP tablet', 'बीपी की गोली'], thyroid: ['thyroid tablet', 'थायरॉइड की गोली'], metformin: ['Metformin'], vitd: ['Vitamin D'], b12: ['Vitamin B12 tablet'], syrup: ['cough syrup'], papa: ["Papa's BP tablet", 'पापा की बीपी की गोली'], insulin: ['insulin'] };
const EN = ['Did I take X?', 'Did I take X today?', 'Have I taken X?', 'When did I last take X?', 'Did I take my X?', 'Have I already had my X today?'], HI = ['X ली क्या?'];
const UNSURE = /I am not sure which|Pakka nahi|I know of no|mere record mein nahi|No medicine with/i, NOT_MARKED = /not marked|nothing is marked|mark nahi|kuch mark nahi/i, CANNOT = /cannot tell|kehna mushkil/i;

test('for every medicine on record and every one that is asked for, the answer holds the rules', async () => {
  const bad: string[] = []; let asked = 0, read = 0;
  await Promise.all(Object.entries(MED).flatMap(([own, names]) => names.flatMap((name) => [true, false].map(async (marked) => {
    let now = at('21T12:00'); const e = createEngine({ rules: true, clock: () => (now += 5), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async () => { throw new Error('nobody reads'); } }); await e.run({ do: 'connect', source: 'model', on: false });
    const set = await e.say(HINDI.test(name) ? `${name} रोज़ सुबह 8 बजे` : `${name} every day at 8 am`), yes = set.question?.options.find((o) => o.key === 'right' || o.key === 'yes'); if (yes) await e.run({ do: 'choose', turn: set.id, key: yes.key }); assert.equal(e.store.things('rhythm').length, 1, `${name} is on record`);
    now = at('22T08:10'); e.tick(); if (marked) await e.run({ do: 'tick', id: e.store.between('2026-12-22', '2026-12-22').find((h) => h.act === 'do' && h.slot)!.id, done: true });
    for (const [other, ways] of Object.entries(MED)) for (const a of ways) for (const form of HINDI.test(a) ? HI : EN) {
      if (/^Papa/.test(a) && / my X/.test(form)) continue; now += 60_000; const s = form.replace('X', a), t = await e.say(s), l = `${t.line ?? ''} ${t.question?.text ?? ''}`.trim(), wrong = (what: string) => bad.push(`${what}: on record ${name}${marked ? ', marked' : ''}: "${s}" -> ${l || '(nothing)'}`); asked++;
      if (!l) wrong('an empty answer'); if (t.state === 'kept') continue; read++;   // not read is no claim
      if (NOT_MARKED.test(l) && !CANNOT.test(l)) wrong('"not marked" without "I cannot tell"'); if (/(?:^|: )(?:Yes|No|Haan|Nahi)[.,]/i.test(l)) wrong('a bare yes or no');
      if (other !== own && marked && /marked (?:at|today)|par mark|mark hai/i.test(l) && !UNSURE.test(l)) wrong('the mark of another one, and nobody says so');
      if (other === own && /know of no|record mein nahi/.test(l)) wrong('one that is on record is denied'); if (other === own && marked && !/8:10/.test(l)) wrong('its own mark is not said'); if (!marked && /marked at|par mark hai/.test(l)) wrong('a mark that is not there');
    } e.stop();
  }))));
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} of ${asked}`); assert.ok(asked >= 1078 && read > 1000, `${read} read of ${asked}`);
});
