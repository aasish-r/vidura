// Which medicine is meant, and whose (#84, #86). The AI says which one by its sign; here stands what becomes of the others: a mark, a skip or a new hour touches the one that was named and no other, and no mark is lost.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin } from './acted.ts';

const D = '2026-12-23', T = '2026-12-24', set = (name: string, ...times: string[]): Act => ({ do: 'task', medicine: 'yes', name, times }), TWO = [set('Metformin', '20:00'), set('Thyronorm', '07:00')], HIS: Act[] = [set('Metformin', '20:00'), { ...set('Metformin', '08:00'), whose: 'Papa' }], took = (of: string, more: Act = {}): Act => ({ do: 'done', medicine: 'yes', of, ...more });
/** Said on Wednesday 23 December. */
const life = async (at: string, meds: Act[]) => { const l = await begin('2026-12-20T05:00'); await l.say('set', meds); l.to(`${D}T${at}`); return l; };

test('a word that two names share: "Which one?", nothing changes before the tap, and then only the one that was tapped', async () => {
  const l = await life('10:00', [set('Vitamin D', '09:00'), set('Vitamin B12', '20:00')]), was = l.all(D, T), t = await l.asks('Skip the vitamin today', [], { sure: false, ask: 'Which one?', options: ['Vitamin D', 'Vitamin B12'] }); assert.deepEqual(t.question?.options.map((o) => o.label).slice(0, 2), ['Vitamin D', 'Vitamin B12']); assert.deepEqual(l.all(D, T), was);
  await l.tap(t, t.question!.options[1].key, [{ do: 'drop', medicine: 'yes', of: 'Vitamin B12', day: D, until: D }]); assert.deepEqual(l.all(D, T), was.map((x) => x.replace('23 20:00 Vitamin B12 planned', '23 20:00 Vitamin B12 skipped')));
});
test('a mark goes only to the one that was named: mine is never Papa\'s, his is never mine, and of two that are due the other one rings on', async () => {
  const l = await life('20:05', HIS); await l.say('I took mine', [took('Metformin')]); assert.deepEqual(l.all(D), ["23 08:00 Papa's Metformin planned", '23 20:05 Metformin done']); const p = await life('20:05', HIS); await p.say('Papa took his', [took("Papa's Metformin")]); assert.deepEqual(p.all(D), ['23 20:00 Metformin planned', "23 20:05 Papa's Metformin done"]);
  for (const act of [{ do: 'done', medicine: 'yes', name: 'Metformin', whose: 'Papa' }, { do: 'drop', medicine: 'yes', kind: 'missed', name: 'Metformin', whose: 'my friend' }] as Act[]) { const o = await life('20:05', [set('Metformin', '20:00')]); await o.say('he took his Metformin', [act]); assert.deepEqual(o.all(D), ['23 20:00 Metformin planned'], `whoever took it, one's own is not marked: ${JSON.stringify(act)}`); }
  const two = await life('20:05', TWO); await two.say('took Thyronorm, Metformin later', [took('Thyronorm')]); assert.deepEqual(two.all(D), ['23 20:00 Metformin planned', '23 20:05 Thyronorm done']);
});
test('one medicine never rings twice at one hour: moved to where it rings already, it is that one alone', async () => {
  const l = await life('10:00', [set('Metformin', '08:00', '20:00')]); await l.say('the morning one to 8 pm', [{ do: 'move', medicine: 'yes', of: 'Metformin', times: ['20:00'] }]); assert.deepEqual(l.open(T), ['24 20:00 Metformin']); assert.equal(l.open(D).filter((x) => x.includes('20:00')).length, 1);
  const m = await life('10:00', [set('Metformin', '08:00', '20:00')]); await m.say('the morning one to 8 pm', [{ do: 'move', of: 'Metformin', time: '20:00' }]); assert.equal(m.open(T).filter((x) => x.includes('20:00')).length, 1);
});
test('the one that rings at that hour is left out: the other is not ended for it, so that something rings', async () => {
  const l = await life('06:00', [set('Metformin', '08:00', '20:00')]); await l.say('no evening one for five days', [{ do: 'drop', medicine: 'yes', of: 'Metformin', times: ['20:00'], day: D, until: '2026-12-27' }]); await l.say('the morning one to 8 pm', [{ do: 'move', medicine: 'yes', of: 'Metformin', times: ['20:00'] }]); assert.ok(l.open(T).length > 0, l.all(T).join());
});
test('what was marked as taken never becomes left out by "Forget it" or "Skip it": the mark stays, and the next one rings', async () => {
  for (const act of [{ do: 'drop', of: 'Thyronorm' }, { do: 'drop', medicine: 'yes', of: 'Thyronorm', day: D, until: D }] as Act[]) { const l = await life('10:00', TWO); await l.say('took it', [took('Thyronorm')]); await l.asks('Forget it', [act]); assert.ok(l.all(D).includes('23 10:00 Thyronorm done')); assert.ok(l.all(D).includes('23 10:00 Thyronorm done'), JSON.stringify(act)); if (act.day) assert.ok(l.open(T).includes('24 07:00 Thyronorm')); }
});
test('after a mark, "I did not take it" takes it back, and the one of the evening is not touched', async () => {
  const l = await life('08:05', [set('Metformin', '08:00', '20:00')]), was = l.all(D), t = await l.say('took it', [took('Metformin')]); assert.ok(l.all(D).includes('23 08:05 Metformin done')); await l.say('no, I did not take it', [{ do: 'undo' }]); assert.deepEqual(l.all(D), was, t.line);
  const m = await life('08:05', [set('Metformin', '08:00', '20:00')]); await m.say('took it', [took('Metformin')]); await m.say('no, I skipped it', [{ do: 'drop', medicine: 'yes', kind: 'missed', of: 'Metformin' }]); assert.deepEqual(m.all(D), ['23 08:00 Metformin skipped', '23 20:00 Metformin planned'], 'no mark stands that they have taken back'); assert.deepEqual(m.all('2026-12-22').filter((x) => /skipped/.test(x)), [], 'and yesterday is not touched');
});
test('it was left out, and "I will take it after all" makes it ring; a doubt or another day starts nothing again', async () => {
  const off: Act = { do: 'drop', medicine: 'yes', of: 'Metformin', day: D, until: D }, l = await life('10:00', TWO); await l.say('skip tonight', [off]); assert.ok(!l.open(D).includes('23 20:00 Metformin')); await l.say('after all', [{ do: 'move', medicine: 'yes', of: 'Metformin', day: D, until: D }]); assert.ok(l.open(D).includes('23 20:00 Metformin')); assert.equal(l.open(T).length, 2);
  for (const act of [{ do: 'done', medicine: 'yes', kind: 'doubt', of: 'Metformin' }, { do: 'words', what: 'I will not take Metformin' }] as Act[]) { const x = await life('10:00', TWO); await x.say('skip tonight', [off]); const was = x.all(D, '2026-12-25'); await x.say('hm', [act]); assert.deepEqual(x.all(D, '2026-12-25'), was, JSON.stringify(act)); }
});
test('"Skip it tomorrow" after a mark, or after today\'s was left out: only tomorrow\'s goes, and never tonight\'s in its place', async () => {
  for (const first of [took('Metformin'), { do: 'drop', medicine: 'yes', of: 'Metformin', day: D, until: D, times: ['08:00'] } as Act]) { const l = await life('08:05', [set('Metformin', '08:00', '20:00')]); await l.say('first', [first]); const was = l.all(D, '2026-12-25'); await l.say('skip it tomorrow', [{ do: 'drop', medicine: 'yes', of: 'Metformin', day: T, until: T }]); assert.deepEqual(l.all(D, '2026-12-25'), was.map((x) => (x.startsWith('24') ? x.replace('planned', 'skipped') : x))); }
});
test('several tablets are how many: no hour and no sum of money, one mark, and the count stands on it', async () => {
  const l = await life('10:00', TWO); await l.say('I took 3 of them', [took('Thyronorm', { n: 3, unit: 'tablets' })]); assert.deepEqual(l.all(D), ['23 10:00 Thyronorm done', '23 20:00 Metformin planned']); assert.ok(l.haps().every((h) => h.effects.every((f) => f.unit !== 'INR')));
});
