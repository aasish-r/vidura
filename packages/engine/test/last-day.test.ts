// Something with a last day and no hour of its own (#143). It once was weighed as ninety minutes on the morning of that day: "There is time for it", about fourteen hours of work.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import { createEngine } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
async function life() {
  let now = Date.parse('2026-12-17T10:00:00+05:30'), acts: object[] = []; const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: (async (job: string) => (job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  return { e, async say(words: string, a: object) { acts = [a]; now += 60_000; const t = await e.say(words); await e.idle(); return t; }, tasks: () => e.store.things('task').filter((t) => t.state !== 'dropped').map((t) => [t.name, t.minutes, t.guessed?.join() ?? '', t.due?.day ?? '']) };
}
test('a choice with a last day is not weighed: that is said, with what is known, and a tap keeps the hours that were said', async () => {
  for (const [words, a, name, minutes, day] of [
    ['Should I take on the Meridian website, 14 hours, due the 24th?', { what: 'take on the Meridian website, 14 hours', day: '2026-12-24' }, 'Take on the Meridian website', 840, '2026-12-24'], ['Should I take on the Meridian website, 14 hours, due the 24th?', { what: 'take on the Meridian website', until: '2026-12-24' }, 'Take on the Meridian website', 840, '2026-12-24'],
    ['Rohan ka logo kar dun kya, Saturday tak, 5 ghante lagenge?', { what: 'Rohan ka logo', who: 'Rohan', day: 'sat' }, 'Rohan ka logo', 300, '2026-12-19'], ['Soll ich die Webseite übernehmen, 14 Stunden, bis Donnerstag?', { what: 'die Webseite übernehmen', until: 'thu' }, 'Die Webseite übernehmen', 840, '2026-12-24']] as const) {
    const l = await life(); await l.say("Ravi's draft by Saturday", { do: 'task', what: "Ravi's draft", until: 'sat' }); const t = await l.say(words, { do: 'choice', ...a });
    assert.equal(t.state, 'asking', words); assert.equal(t.futures, undefined, words); assert.match(t.question!.text, /Ravi's draft, (?:Sat 19|Sa)/, 'what is due by then as well'); if (words.startsWith('Should')) { assert.match(t.question!.text, /^I cannot weigh this yet: it has a last day and no hour of its own\. /); assert.doesNotMatch(t.question!.text, /There is time/); }
    assert.equal(l.tasks().length, 1, 'nothing is saved by asking'); await l.e.run({ do: 'choose', turn: t.id, key: 'add' }); await l.e.idle(); assert.deepEqual(l.tasks().at(-1), [name, minutes, '', day], words);
    await l.e.run({ do: 'undo', change: (await l.e.once('turn', { id: t.id })).change! }); assert.equal(l.tasks().length, 1, 'and one Undo takes it back');
  }
});
test('something on record that has a length, asked about with a last day, is not put on today either', async () => { const l = await life(); await l.say('Write the report, 3 hours', { do: 'task', what: 'write the report, 3 hours' }); const t = await l.say('Should I write the report by Saturday?', { do: 'choice', what: 'write the report', until: 'sat' }); assert.equal(t.futures, undefined); assert.match(t.question!.text, /^I cannot weigh this yet/); });
test('no hours were said: the last day alone is enough not to weigh it, and the length is a guess and marked', async () => { const l = await life(), t = await l.say('Should I take on the Acme website, due the 24th?', { do: 'choice', what: 'take on the Acme website', until: '2026-12-24' }); assert.match(t.question!.text, /^I cannot weigh this yet/); await l.e.run({ do: 'choose', turn: t.id, key: 'add' }); await l.e.idle(); assert.deepEqual(l.tasks(), [['Take on the Acme website', 30, 'minutes', '2026-12-24']]); });
test('a task keeps the hours that were said', async () => {
  for (const [words, a, want] of [['Take on the Zeta website, 14 hours, due the 24th', { what: 'Zeta website, 14 hours', until: '2026-12-24' }, ['Zeta website', 840, '', '2026-12-24']], ['Paint the balcony, 6 hours, by Sunday', { what: 'paint the balcony', day: 'sun' }, ['Paint the balcony', 360, '', '2026-12-20']], ['Write the report, 3 hours', { what: 'write the report, 3 hours' }, ['Write the report', 180, '', '']],
    ['Buy milk and write the report, 3 hours, by Friday', { what: 'buy milk' }, ['Buy milk', 30, 'minutes', '']], ['Find a 24 hours pharmacy', { what: 'find a 24 hours pharmacy' }, ['Find a 24 hours pharmacy', 30, 'minutes', '']]] as const) { const l = await life(), t = await l.say(words, { do: 'task', ...a }); assert.deepEqual(l.tasks()[0], want, words); if (want[1] === 840) assert.match(t.line!, /, 14h/); }
});
test('what has its own hour or day is weighed as before, now with the length that was said', async () => {
  const l = await life(); for (const [words, a, times] of [['Should I go to the film tomorrow at 8 pm?', { what: 'go to the film', day: 'tomorrow', time: '20:00' }, '20:00'], ['Should I help Kiran on Saturday, 5 hours?', { what: 'help Kiran, 5 hours', who: 'Kiran', day: 'sat' }, '15:00'], ['Should I buy the ticket by Friday for 500?', { what: 'buy the ticket', amount: '500', day: 'fri' }, '10:00']] as const) { const t = await l.say(words, { do: 'choice', ...a }); assert.equal(t.state, 'choosing', words); assert.ok(JSON.stringify(t.futures).includes(times), words); }
});
test('what somebody must not have is told before a last day is spoken of', async () => { const l = await life(); await l.say('Kiran is allergic to peanuts', { do: 'remember', what: 'allergic to peanuts', who: 'Kiran' }); const t = await l.say('Should I get Kiran a cake by Friday?', { do: 'choice', what: 'get Kiran a cake', who: 'Kiran', until: 'fri' }); assert.match(`${t.line ?? ''} ${t.question?.text ?? ''}`, /You told me: “Kiran: Allergic to peanuts”/); });
