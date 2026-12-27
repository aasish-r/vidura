// The notice on the screen, after its dose was put at another hour or its medicine was stopped. An old "Taken" that is swallowed is a second tablet.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { agenda, medicine, minuteOf } from './medicines.ts';

const DAY = '2026-12-22', ms = (at: string) => Date.parse(`${DAY}T${at}:00+05:30`), notice = (at: string) => `dose@${DAY}T${at}`;
function life(...recs: Rec[]) {
  const t = { now: Date.parse('2026-12-21T05:00:00+05:30') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); let n = 0;
  return { e, to: (at: string) => { t.now = ms(at); }, over: async () => (await agenda(e)).over.filter((x) => x.startsWith(`dose@${DAY}`) && !x.includes('#')), rings: async () => [...new Set((await agenda(e)).entries.filter((x) => x.about?.startsWith(`dose@${DAY}`)).map((x) => minuteOf(x).slice(-5)))],
    doses: () => e.store.between(DAY, DAY).filter((h) => h.act === 'do' && isDose(e.store, h)).map((h) => `${e.store.find(h.thing)!.name} ${h.when.start!.slice(11)} ${h.state}`).sort(), taken: (about: string, at: string) => e.take([{ id: `f${n++}`, at: ms(at), source: 'reminder', kind: 'answered', body: { entry: 'x', about, button: 'taken' } }], async () => null) };
}
const TELMA = () => medicine('Telma', '07:00');

test('a dose that has rung is moved: its old notice goes, and "Taken" on it marks the dose, which rings no more', async () => {
  for (const words of ['Move Telma to 9 am', 'Move Telma to 9 am today']) {
    const l = life(...TELMA()); l.to('07:10'); await l.e.say(words); assert.deepEqual([l.doses(), await l.over(), await l.rings()], [['Telma 09:00 planned'], [notice('07:00')], ['09:00']], words);
    l.to('07:12'); await l.taken(notice('07:00'), '07:12'); assert.deepEqual([l.doses(), await l.rings()], [['Telma 07:12 done'], []], `${words}, then "Taken"`);
    // The same notice, pressed once more or handed over twice, takes nothing else.
    await l.taken(notice('07:00'), '07:13'); assert.equal(l.e.store.between(DAY, '2026-12-23').filter((h) => isDose(l.e.store, h) && h.state === 'done').length, 1, words);
  }
});
test('another tablet that is still due at that minute keeps its notice, and "Taken" is about that one', async () => {
  const l = life(...TELMA(), ...medicine('Iron tablet', '07:00')); l.to('07:10'); await l.e.say('Move Telma to 9 am today'); assert.deepEqual([await l.over(), await l.rings()], [[], ['07:00', '09:00']]); l.to('07:12'); await l.taken(notice('07:00'), '07:12'); assert.deepEqual(l.doses(), ['Iron tablet 07:12 done', 'Telma 09:00 planned']);
});
test('a medicine that is stopped takes its notice with it, and one that is stopped tomorrow has left none', async () => {
  const l = life(...TELMA()); l.to('07:10'); const t = await l.e.say('Stop Telma'); await l.e.run({ do: 'choose', turn: t.id, key: 'end' }); assert.ok((await l.over()).includes(notice('07:00'))); assert.deepEqual(await l.rings(), []);
  const early = life(...TELMA()); early.to('06:00'); const q = await early.e.say('Stop Telma'); await early.e.run({ do: 'choose', turn: q.id, key: 'end' }); assert.deepEqual(await early.over(), [], 'nothing had rung yet');
});
test('moved for good after it rang, and the new hour is over: today\'s stays where it was and goes on asking', async () => {
  const l = life(...TELMA()); l.to('10:00'); await l.e.say('Move Telma to 8 am'); assert.deepEqual(l.doses(), ['Telma 07:00 planned']); assert.deepEqual(await l.over(), []); l.to('10:05'); await l.taken(notice('07:00'), '10:05'); assert.deepEqual(l.doses(), ['Telma 10:05 done']); assert.equal(l.e.store.find('telmaday')!.rule!.at, '08:00');
});
test('moved before it rang: nothing has to leave the screen, and Undo brings the hour back', async () => {
  const l = life(...TELMA()); l.to('06:00'); const t = await l.e.say('Move Telma to 9 am'); assert.deepEqual([await l.over(), await l.rings()], [[], ['09:00']]); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual([l.doses(), await l.rings()], [['Telma 07:00 planned'], ['07:00']]);
  const late = life(...TELMA()); late.to('07:10'); const u = await late.e.say('Move Telma to 9 am'); await late.e.run({ do: 'undo', change: u.change! }); assert.deepEqual([late.doses(), await late.over(), await late.rings()], [['Telma 07:00 planned'], [], ['07:00']]);
});
