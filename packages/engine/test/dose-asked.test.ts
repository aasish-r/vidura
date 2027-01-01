// "Did I take the BP tablet yesterday?" (#77 h) and "I have taken the BP tablet, did I take the thyroid one?" (#69). Whoever trusts a wrong answer may take a second tablet.
// The answer states what stands on record, with the name, the day and the hour, and never a bare yes or no, and no model words it. A sentence that nobody read stands in every answer about the tablets.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin, type Life } from './acted.ts';

const TUE = '2026-12-22', WED = '2026-12-23', CANNOT = 'I cannot tell whether you took it.', BP: Act = { do: 'task', medicine: 'yes', name: 'BP tablet', times: ['09:00'] }, THYROID: Act = { do: 'task', medicine: 'yes', name: 'Thyroid tablet', times: ['06:00'] }, took = (of: string, more: Act = {}): Act => ({ do: 'done', medicine: 'yes', of, ...more });
const life = async (at: string, ...set: Act[]) => { const l = await begin('2026-12-14T05:00'); if (set.length) await l.say('these', set); l.to(at.length > 5 ? at : `${TUE}T${at}`); return l; };
const ask = async (l: Life, of: string | undefined, day?: string, more: Act = {}): Promise<string> => { const n = l.haps().length, was = l.sent.length, t = await l.say('did I take it?', [{ do: 'ask_records', kind: 'dose', ...(of ? { of } : {}), ...(day ? { day: day as never } : {}), ...more }]); assert.equal(l.haps().length, n, 'a question marks nothing'); assert.doesNotMatch(t.line!, /(?:^|[:.] )(?:yes|no)[.,]/i); assert.ok(!l.sent.slice(was).some((x) => x.job !== 'act'), 'no model words it'); return t.line!; };

test('the day that was meant is the day that is looked at, and the answer names it', async () => {
  const l = await life('09:10', BP, THYROID); await l.say('taken', [took('BP tablet')]); l.to(`${WED}T10:00`);
  assert.equal(await ask(l, 'BP tablet', TUE), 'BP tablet, yesterday, Tue 22 Dec, 09:00: marked at 09:10.'.replace('yesterday, Tue 22 Dec', 'Tue 22')); assert.equal(await ask(l, 'BP tablet', WED), `BP tablet, today, 09:00: nothing is marked. ${CANNOT}`); assert.equal(await ask(l, 'Thyroid tablet', TUE), `Thyroid tablet, Tue 22, 06:00: nothing is marked. ${CANNOT}`); assert.match(await ask(l, 'BP tablet', '2026-12-21'), /Mon 21, 09:00: nothing is marked/);
});
test('of several days each is told by itself, up to now, and never the first of them for all', async () => {
  const l = await life(`2026-12-21T09:10`, BP); await l.say('taken', [took('BP tablet')]); l.to(`${WED}T10:00`);
  assert.equal(await ask(l, 'BP tablet', '2026-12-21', { until: '2026-12-27' }), `BP tablet, Mon 21, 09:00: marked at 09:10. BP tablet, Tue 22, 09:00: nothing is marked. BP tablet, today, 09:00: nothing is marked. ${CANNOT}`);
});
test('two a day: the hour stands beside the day, and the mark of the one is never said of the other', async () => {
  const l = await life('08:11', { do: 'task', medicine: 'yes', name: 'Metformin', times: ['08:00', '20:00'] }); await l.say('taken', [took('Metformin')]); l.to('21:00'); assert.equal(await ask(l, 'Metformin', TUE), `Metformin, today, 08:00: marked at 08:11. Metformin, today, 20:00: nothing is marked. ${CANNOT}`);
});
test('after midnight the evening is still today\'s, and a dose of the night is found with its own date', async () => {
  const l = await life('21:05', { ...BP, times: ['21:00'] }); await l.say('taken', [took('BP tablet')]); l.to(`${WED}T00:40`); assert.equal(await ask(l, 'BP tablet', TUE), 'BP tablet, today, 21:00: marked at 21:05.'); l.to(`${WED}T07:30`); assert.equal(await ask(l, 'BP tablet', TUE), 'BP tablet, Tue 22, 21:00: marked at 21:05.');
  const n = await life(`${WED}T00:40`, { ...BP, times: ['00:30'] }); await n.say('taken', [took('BP tablet')]); l.to(`${WED}T12:00`); n.to(`${WED}T12:00`); assert.equal(await ask(n, 'BP tablet', WED), 'BP tablet, today, 00:30: marked at 00:40.');
});
test('nobody gets the mark of another tablet, nor of another person', async () => {
  const l = await life('10:00', BP, THYROID, { ...BP, whose: 'Papa', times: ['08:00'] }); await l.say('taken', [took('BP tablet')]); assert.equal(await ask(l, 'BP tablet', TUE), 'BP tablet, today, 09:00: marked at 10:00.'); assert.match(await ask(l, "Papa's BP tablet", TUE), /^Papa's BP tablet, today, 08:00: nothing is marked\./); assert.match(await ask(l, 'Thyroid tablet', TUE), /^Thyroid tablet, today, 06:00: nothing is marked\./);
  const all = await ask(l, undefined, TUE); for (const x of [/BP tablet, today, 09:00: marked at 10:00\./, /Thyroid tablet, today, 06:00: nothing is marked\./]) assert.match(all, x);
  const none = await life('10:00'); assert.match(await ask(none, undefined, TUE), /No medicine|nothing/i);
});
test('a mark on a day when nothing was due is stated, also when it was said without an hour', async () => {
  const l = await life(`${WED}T10:00`, { ...BP, every: 'week', on: [1] }); await l.say('taken', [took('BP tablet')]); assert.match(await ask(l, 'BP tablet', WED), /BP tablet, today(?:, 10:00)?: marked/); assert.match(await ask(l, 'BP tablet', TUE), new RegExp(CANNOT)); assert.match(await ask(l, 'BP tablet'), /today, 10:00/);
  l.to('16:00'); await l.say('and once more', [took('BP tablet')]); assert.match(await ask(l, 'BP tablet', WED), /marked at 10:00\. .*marked at 16:00\./, 'said twice there are two marks, and the hour of each tells them apart');
});
test('left out, undone and moved are stated as they stand', async () => {
  const said = async (...acts: Act[]) => { const l = await life('09:05', BP); for (const a of acts) await l.say('x', [a]); return ask(l, 'BP tablet', TUE); };
  assert.match(await said({ do: 'drop', medicine: 'yes', kind: 'missed', of: 'BP tablet' }), /^BP tablet, today, 09:00: left out\./); assert.equal(await said(took('BP tablet'), { do: 'undo' }), `BP tablet, today, 09:00: nothing is marked. ${CANNOT}`); assert.equal(await said({ do: 'move', medicine: 'yes', of: 'BP tablet', times: ['11:00'], day: TUE, until: TUE }), `BP tablet, today, 11:00: nothing is marked. ${CANNOT}`);
});
test('"when" is the last mark, with what nobody read', async () => {
  const l = await life('09:10', BP); await l.say('taken', [took('BP tablet')]); l.to(`${WED}T10:00`); assert.match(await ask(l, 'BP tablet'), /BP tablet: last marked Tue 22, 09:10\./); const u = await life('10:00', BP); assert.match(await ask(u, 'BP tablet'), /no mark is on record.* I cannot tell whether you took it\.$/);
});
test('one thing told and one asked in a sentence: the one is marked and named, and the other is answered', async () => {
  const l = await life('09:40', BP, THYROID), t = await l.say('I have taken the BP tablet, did I take the thyroid one?', [took('BP tablet'), { do: 'ask_records', kind: 'dose', of: 'Thyroid tablet', day: TUE }]); assert.equal(l.dose(TUE, '09:40').state, 'done'); assert.match(t.line!, /BP tablet, 09:00: taken\./); assert.match(t.line!, /Thyroid tablet, today, 06:00: nothing is marked\./); assert.ok(t.change, 'and it can be undone');
});
test('a sentence that nobody read, or that was doubtful, stands in the answer, also on the next day, and also where there is a mark', async () => {
  for (const [words, act] of [['finally swallowed that thing', undefined], ['I think I have taken it', { do: 'done', medicine: 'yes', kind: 'doubt', of: 'BP tablet' }]] as [string, Act | undefined][]) {
    const l = await life('09:40', BP); if (!act) l.cut('offline'); await l.say(words, act ? [act] : []); l.cut(); assert.deepEqual(l.all(TUE), ['22 09:00 BP tablet planned'], 'nothing is marked by it'); assert.match(await ask(l, 'BP tablet', TUE), new RegExp(`09:40.*“${words}”.*nothing is marked\\. I cannot tell`));
    await l.say('taken', [took('BP tablet')]); assert.match(await ask(l, 'BP tablet', TUE), new RegExp(`“${words}”.*marked at 09:40\\.$`)); l.to(`${WED}T10:00`); assert.match(await ask(l, 'BP tablet', TUE), new RegExp(`“${words}”`)); assert.doesNotMatch(await ask(l, 'BP tablet', WED), /“/, 'and says nothing about today');
  }
  const l = await life('09:40', BP); await l.say('is it the white one?', [{ do: 'ask_records', kind: 'open', what: 'The white one' }]); await l.say('lovely evening', [{ do: 'words', what: 'Lovely evening' }]); assert.equal(await ask(l, 'BP tablet', TUE), `BP tablet, today, 09:00: nothing is marked. ${CANNOT}`, 'a question or a remark is nothing that was said of a tablet');
});
