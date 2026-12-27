// Papa's BP tablet beside one's own (024, row 1): two people, two rings, two records. What one of them took, moved or stopped says nothing about the other.
// Held here: "It is filed under him" (docs/first-week.md).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDose } from '@vidura/core';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Says } from './hears.ts';
import { rings } from './medicines.ts';

const DAY = '2026-12-22', ms = (at: string) => Date.parse(`${DAY}T${at}:00+05:30`), OWN = 'BP tablet, their own', PAPAS = 'BP tablet, for P1';
function life() {
  const ai = mind(), t = { now: ms('06:00') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: ai.relay });
  const say = (words: string, act: Says) => ai.say(e, words, [act]), lines = () => e.store.things('line').filter((x) => x.line?.unit === 'dose'), of = (own: boolean) => lines().find((x) => /papa/i.test(x.name) !== own)!;
  const hours = (own: boolean) => e.store.things('rhythm').filter((x) => x.serves === of(own)?.id && x.state !== 'dropped').map((x) => x.rule!.at).join(), done = (own: boolean) => e.store.between(DAY, DAY).filter((h) => isDose(e.store, h) && h.state === 'done' && h.effects.some((q) => q.thing === of(own).id)).length;
  return { e, say, lines, of, hours, done, to: (at: string) => { t.now = ms(at); } };
}
const MINE = ['My BP tablet every day at 8 am', { do: 'med_set', name: 'BP tablet', times: ['08:00'], every: 'day' }] as [string, Says], HIS = ["Papa's BP tablet every day at 8 am", { ...MINE[1], whose: 'Papa' }] as [string, Says];
const both = async () => { const l = life(); await l.say(...MINE); await l.say(...HIS); l.to('08:05'); return l; };

test('two people with one medicine at one hour have two rings and two records, whichever was said first', async () => {
  for (const order of [[MINE, HIS], [HIS, MINE]]) {
    const l = life(); for (const [words, act] of order) assert.equal((await l.say(words, act)).question, undefined, words); const name = order.map((x) => x[0]).join(' | ');
    assert.equal(l.lines().length, 2, name); assert.deepEqual([l.hours(true), l.hours(false)], ['08:00', '08:00'], name); assert.equal(l.e.store.find(l.of(false).about)?.name, 'Papa', `${name}: the person stands on the record`); assert.equal(l.of(true).about, undefined, name);
    assert.match(JSON.stringify(await l.e.once('day', { day: DAY })), /Papa/, name); assert.ok((await rings(l.e)).length > 0);
  }
});
test('what one of them took, moved, left out or stopped says nothing about the other', async () => {
  for (const own of [true, false]) {
    const of = own ? OWN : PAPAS, did: [Says, (l: ReturnType<typeof life>) => unknown[], unknown[]][] = [
      [{ do: 'med_taken', of }, (l) => [l.done(own), l.done(!own)], [1, 0]], [{ do: 'med_set', of, times: ['09:00'] }, (l) => [l.hours(own), l.hours(!own)], ['09:00', '08:00']], [{ do: 'med_stop', of }, (l) => [l.hours(own), l.hours(!own)], ['', '08:00']],
      [{ do: 'med_skip', of, day: DAY, until: DAY }, (l) => [own, !own].map((x) => l.e.store.between(DAY, DAY).filter((h) => h.state === 'skipped' && h.effects.some((q) => q.thing === l.of(x).id)).length), [1, 0]],
    ];
    for (const [act, look, want] of did) { const l = await both(), t = await l.say('about the tablet', act); assert.deepEqual(look(l), want, `${act.do}, ${own ? 'my own' : 'his'}: ${t.line}`); }
  }
});
test('"Did I take it?" is about the one that was asked about, also when the other one is marked', async () => {
  for (const own of [true, false]) {
    const l = await both(), ask = async (x: boolean) => (await l.say('and was it taken?', { do: 'ask_records', kind: 'dose', of: x ? OWN : PAPAS, day: DAY })).line!; await l.say('taken', { do: 'med_taken', of: own ? OWN : PAPAS });
    assert.match(await ask(own), /marked at 08:05/); assert.match(await ask(!own), /nothing is marked|not marked/); assert.doesNotMatch(await ask(!own), /marked at/);
  }
});
