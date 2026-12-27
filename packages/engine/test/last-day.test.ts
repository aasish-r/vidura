// Something with a last day and no hour of its own (#143). It once was weighed as ninety minutes on the morning of that day: "There is time for it", about fourteen hours of work.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import { createEngine } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
async function life() {
  let now = Date.parse('2026-12-17T10:00:00+05:30'), acts: object[] = []; const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: (async (job: string) => (job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  return { e, async say(words: string, a: object) { acts = [a]; now += 60_000; const t = await e.say(words); await e.idle(); return t; }, tasks: () => e.store.things('task').filter((t) => t.state !== 'dropped').map((t) => [t.name, t.minutes, t.guessed?.join() ?? '', t.due?.day ?? '']) };
}
test('a choice with a last day is not weighed as ninety minutes: their days are shown, and keeping them keeps the hours that were said', async () => {
  for (const [words, a, name, minutes, day] of [
    ['Should I take on the Meridian website, 14 hours, due the 24th?', { what: 'take on the Meridian website, 14 hours', day: '2026-12-24' }, 'Meridian website', 840, '2026-12-24'], ['Should I take on the Meridian website, 14 hours, due the 24th?', { what: 'take on the Meridian website', until: '2026-12-24' }, 'Meridian website', 840, '2026-12-24'],
    ['Rohan ka logo kar dun kya, Saturday tak, 5 ghante lagenge?', { what: 'Rohan ka logo', who: 'Rohan', day: 'sat' }, 'Rohan ka logo', 300, '2026-12-19'], ['Soll ich die Webseite übernehmen, 14 Stunden, bis Donnerstag?', { what: 'die Webseite übernehmen', until: 'thu' }, 'Die Webseite', 840, '2026-12-24']] as const) {
    const l = await life(); await l.say("Ravi's draft by Saturday", { do: 'task', what: "Ravi's draft", until: 'sat' }); const t = await l.say(words, { do: 'choice', ...a });
    assert.equal(t.shows?.view, 'ahead', words); assert.equal(t.futures, undefined, words); const v = await l.e.once('ahead', { turn: t.id }); assert.doesNotMatch(v.line, /There is time/); assert.equal(v.hours!.value, String(minutes / 60), words);
    assert.equal(l.tasks().length, 1, 'nothing is saved by asking'); await l.e.run({ do: 'choose', turn: t.id, key: v.keep!.key }); await l.e.idle(); assert.deepEqual(l.tasks().at(-1), [name, minutes, '', day], words);
    await l.e.run({ do: 'undo', change: (await l.e.once('turn', { id: t.id })).change! }); assert.equal(l.tasks().length, 1, 'and one Undo takes it back');
  }
});
test('something on record that has a length, asked about with a last day, is not put on today either', async () => { const l = await life(); await l.say('Write the report, 3 hours', { do: 'task', what: 'write the report, 3 hours' }); const t = await l.say('Should I write the report by Saturday?', { do: 'choice', what: 'write the report', until: 'sat' }); assert.equal(t.futures, undefined); assert.match(t.question!.text, /^I cannot weigh this yet/); });
test('no hours were said, and it is taken on: they are asked for, and nothing is saved with a guess', async () => { const l = await life(), t = await l.say('Should I take on the Acme website, due the 24th?', { do: 'choice', what: 'take on the Acme website', until: '2026-12-24' }), v = await l.e.once('ahead', { turn: t.id }); assert.match(v.line, /^About how long will it take\?/); assert.equal(v.keep, undefined); assert.equal(l.tasks().length, 0); });
test('a choice with a last day that is no such work says that it is not weighed, with what is due by then, and its length is a guess and marked', async () => { const l = await life(); await l.say("Ravi's draft by Saturday", { do: 'task', what: "Ravi's draft", until: 'sat' }); const t = await l.say('Should I repair the fence by the 24th?', { do: 'choice', what: 'repair the fence', until: '2026-12-24' }); assert.equal(t.state, 'asking'); assert.match(t.question!.text, /^I cannot weigh this yet: it has a last day and no hour of its own\. Due by then as well: Ravi's draft, Sat 19\./); await l.e.run({ do: 'choose', turn: t.id, key: 'add' }); await l.e.idle(); assert.deepEqual(l.tasks().at(-1), ['Repair the fence', 30, 'minutes', '2026-12-24']); await l.e.run({ do: 'undo', change: (await l.e.once('turn', { id: t.id })).change! }); assert.equal(l.tasks().length, 1); });
test('a task keeps the hours that were said', async () => {
  for (const [words, a, want] of [['Take on the Zeta website, 14 hours, due the 24th', { what: 'Zeta website, 14 hours', until: '2026-12-24' }, ['Zeta website', 840, '', '2026-12-24']], ['Paint the balcony, 6 hours, by Sunday', { what: 'paint the balcony', day: 'sun' }, ['Paint the balcony', 360, '', '2026-12-20']], ['Write the report, 3 hours', { what: 'write the report, 3 hours' }, ['Write the report', 180, '', '']],
    ['Buy milk and write the report, 3 hours, by Friday', { what: 'buy milk' }, ['Buy milk', 30, 'minutes', '']], ['Find a 24 hours pharmacy', { what: 'find a 24 hours pharmacy' }, ['Find a 24 hours pharmacy', 30, 'minutes', '']]] as const) { const l = await life(), t = await l.say(words, { do: 'task', ...a }); if (t.shows?.view === 'ahead') { assert.equal(l.tasks().length, 0, 'not before it is kept'); await l.e.run({ do: 'choose', turn: t.id, key: 'keep' }); } assert.deepEqual(l.tasks()[0], want, words); }
});
test('what has its own hour or day is weighed as before, now with the length that was said', async () => {
  const l = await life(); for (const [words, a, times] of [['Should I go to the film tomorrow at 8 pm?', { what: 'go to the film', day: 'tomorrow', time: '20:00' }, '20:00'], ['Should I help Kiran on Saturday, 5 hours?', { what: 'help Kiran, 5 hours', who: 'Kiran', day: 'sat' }, '15:00'], ['Should I buy the ticket by Friday for 500?', { what: 'buy the ticket', amount: '500', day: 'fri' }, '10:00']] as const) { const t = await l.say(words, { do: 'choice', ...a }); assert.equal(t.state, 'choosing', words); assert.ok(JSON.stringify(t.futures).includes(times), words); }
});
