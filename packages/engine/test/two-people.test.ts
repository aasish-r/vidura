// Papa's BP tablet beside one's own (024, row 1): two people, two rings, two records. What one of them took, moved or stopped says nothing about the other.
// Held here: "It is filed under him" (docs/first-week.md).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { rings } from './medicines.ts';

const DAY = '2026-12-22', ms = (at: string) => Date.parse(`${DAY}T${at}:00+05:30`), A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
/** `by`: whether a model read it, with a reading given by hand that names the medicine and puts the person beside it, or the phone alone. */
function life(by: 'model' | 'phone') {
  let acts: Act[] = []; const t = { now: ms('06:00') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (by === 'model' && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) });
  const say = async (words: string, act: Act) => { acts = [act]; if (by === 'model') await e.run({ do: 'connect', source: 'model', on: true }); return e.say(words); }, lines = () => e.store.things('line').filter((x) => x.line?.unit === 'dose'), of = (own: boolean) => lines().find((x) => /papa/i.test(x.name) !== own)!;
  const hours = (own: boolean) => e.store.things('rhythm').filter((x) => x.serves === of(own)?.id && x.state !== 'dropped').map((x) => x.rule!.at).join(), done = (own: boolean) => e.store.between(DAY, DAY).filter((h) => isDose(e.store, h) && h.state === 'done' && h.effects.some((q) => q.thing === of(own).id)).length;
  return { e, say, lines, of, hours, done, to: (at: string) => { t.now = ms(at); } };
}
const MINE = ['My BP tablet every day at 8 am', A('task', { what: 'BP tablet', time: '08:00', repeat: 'daily' })] as const, HIS = (words: string, what = 'BP tablet') => [words, A('task', { what, who: 'Papa', time: '08:00', repeat: 'daily' })] as const;

test('two people with one medicine at one hour have two rings and two records, however it is said', async () => {
  for (const by of ['phone', 'model'] as const) for (const his of [HIS("Papa's BP tablet every day at 8 am"), HIS('Papa has his BP tablet every day at 8 am'), HIS('Papa takes his BP tablet every day at 8 am'), HIS('Remind me to give Papa his BP tablet every day at 8 am', 'give Papa his BP tablet'), HIS('Papa ki BP ki goli roz subah 8 baje', 'BP ki goli')]) for (const order of [[MINE, his], [his, MINE]]) {
    const l = life(by); for (const [words, act] of order) assert.equal((await l.say(words, act)).question, undefined, `${by}: ${words}`); const name = `${by}: ${order.map((x) => x[0]).join(' | ')}`;
    assert.equal(l.lines().length, 2, name); assert.deepEqual([l.hours(true), l.hours(false)], ['08:00', '08:00'], name); assert.equal(l.e.store.find(l.of(false).about)?.name, 'Papa', `${name}: the person stands on the record`); assert.equal(l.of(true).about, undefined, name);
    assert.match(JSON.stringify(await l.e.once('day', { day: DAY })), /Papa/, name); assert.ok((await rings(l.e)).length > 0);
  }
});
test('what one of them took, moved, left out or stopped says nothing about the other', async () => {
  const did: [string, Act, (l: ReturnType<typeof life>) => unknown, unknown][] = [
    ['Took my BP tablet', A('log', { what: 'BP tablet' }), (l) => [l.done(true), l.done(false)], [1, 0]], ['Papa took his BP tablet', A('log', { what: 'BP tablet', who: 'Papa' }), (l) => [l.done(true), l.done(false)], [0, 1]], ["took Papa's BP tablet", A('log', { what: 'BP tablet', who: 'Papa' }), (l) => [l.done(true), l.done(false)], [0, 1]], ['I gave Papa his BP tablet', A('log', { what: 'BP tablet', who: 'Papa' }), (l) => [l.done(true), l.done(false)], [0, 1]],
    ['Papa ne BP ki goli kha li', A('log', { what: 'BP ki goli', who: 'Papa' }), (l) => [l.done(true), l.done(false)], [0, 1]], ["Move Papa's BP tablet to 9 am", A('move', { what: 'BP tablet', who: 'Papa', time: '09:00' }), (l) => [l.hours(true), l.hours(false)], ['08:00', '09:00']], ['Move my BP tablet to 9 am', A('move', { what: 'BP tablet', time: '09:00' }), (l) => [l.hours(true), l.hours(false)], ['09:00', '08:00']],
    ["Stop Papa's BP tablet", A('drop', { what: 'BP tablet', who: 'Papa' }), (l) => [l.hours(true), l.hours(false)], ['08:00', '']], ['Stop my BP tablet', A('drop', { what: 'BP tablet' }), (l) => [l.hours(true), l.hours(false)], ['', '08:00']],
  ];
  for (const by of ['phone', 'model'] as const) for (const [words, act, look, want] of did) {
    const l = life(by); await l.say(...MINE); await l.say(...HIS("Papa's BP tablet every day at 8 am")); l.to('08:05'); const t = await l.say(words, act), end = t.question?.options.find((o) => o.key === 'end'); if (end) await l.e.run({ do: 'choose', turn: t.id, key: 'end' }); assert.deepEqual(look(l), want, `${by}: ${words}: ${t.line} ${t.question?.text}`);
  }
});
test('"Did I take my BP tablet?" is about one\'s own, also when Papa\'s is not marked', async () => {
  const l = life('phone'); await l.say(...MINE); await l.say(...HIS("Papa's BP tablet every day at 8 am")); l.to('08:05'); await l.say('took my BP tablet', A('log')); assert.equal((await l.say('Did I take my BP tablet?', A('ask_records'))).line, 'BP tablet, today: marked at 08:05.'); assert.equal((await l.say('Did I take my tablets?', A('ask_records'))).line, 'BP tablet, today: marked at 08:05.');
  const his = life('phone'); await his.say(...MINE); await his.say(...HIS("Papa's BP tablet every day at 8 am")); his.to('08:05'); await his.say('Papa took his BP tablet', A('log')); assert.match((await his.say('Did I take my BP tablet?', A('ask_records'))).line!, /not marked/);
});
test('only Papa\'s is on record: "the BP tablet" may be his or a new one, and nothing is taken for his', async () => {
  const l = life('phone'); await l.say(...HIS("Papa's BP tablet every day at 8 am")); l.to('08:05'); await l.say('took my BP tablet', A('log')); assert.equal(l.done(false), 0);
});
test('with a word between the person and the medicine a reader may lose whose it is, and it is never filed as one\'s own, also after the tap', async () => {
  // The simple "Amma's thyroid tablet" is put right by the name alone (whose.ts), so it does not show whether the second look (turn.ts) does its part. These do.
  for (const [words, what] of [["Papa's morning BP tablet at 8 am", 'BP tablet'], ["Papa's white BP tablet at 8 am", 'BP tablet'], ["Papa's BP tab at 8 am", 'BP tablet'], ["Papa's 8 am BP tablet", 'BP tablet'], ["Papa's tablet for BP at 8 am", 'BP tablet'], ['BP tablet for Papa at 8 am', 'BP tablet'], ['Papa ki subah wali BP ki goli 8 baje', 'BP ki goli']]) {
    const l = life('model'), t = await l.say(words, A('task', { what, time: '08:00', repeat: 'daily' })), names = () => l.e.store.things('rhythm').filter((x) => x.state !== 'dropped').map((x) => x.name); assert.ok(names().every((x) => /papa/i.test(x)), `${words}: ${names()}`);
    const o = t.question?.options.find((x) => /08:00/.test(x.label)); if (o) { await l.e.run({ do: 'choose', turn: t.id, key: o.key }); assert.ok(names().length > 0 && names().every((x) => /papa/i.test(x)), `${words}, after the tap: ${names()}`); }
  }
});
