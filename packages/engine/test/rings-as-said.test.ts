// After any row of stops, pauses, moves and beginnings: the hour that the last line names is the hour that rings next, and no medicine has two rings at one hour (the LEAD's test by dice of 23 December, on V1's four rows).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '@vidura/core';
import * as fc from 'fast-check';
import { type Act, clockOf, life as begin, type Life } from './acted.ts';

const D = '2026-12-23', M = 'Metformin', day = (n: number) => addDays(D, n), tonight = { day: day(0), until: day(0) }, crocin = (time: string, more: Act = tonight): Act => ({ do: 'task', medicine: 'yes', name: 'Crocin', times: [time as never], ...more });
async function life(at: string) { const l = await begin('2026-12-22T05:00'); await l.say('metformin', [{ do: 'task', medicine: 'yes', name: M, times: ['20:00'] }]); l.to(`${D}T${at}`); return l; }
const to = (time: string, more: Act = {}): Act => ({ do: 'move', medicine: 'yes', of: M, times: [time as never], ...more }), off = (a: number, b: number): Act => ({ do: 'drop', medicine: 'yes', of: M, day: day(a), until: day(b) });
const due = (l: Life, name = M, n = 8) => l.all(D, day(n)).filter((x) => x.includes(` ${name} `)).map((x) => x.replace(` ${name}`, '').replace(' planned', ''));
const first = async (l: Life, name: string) => { const id = [...l.e.store.things('rhythm')].filter((t) => t.name === name).map((t) => t.id); return (await l.agenda()).entries.filter((x) => x.about?.startsWith('dose@') && id.some((i) => x.about!.includes(i)) && x.at > l.t.now && x.id.endsWith('/0')).map((x) => clockOf(x.at))[0]; };

test('the four rows: what is said to ring rings, and one medicine at one hour is one record', async () => {
  const five = async () => { const l = await life('10:00'); await l.say('five days without', [off(0, 4)]); assert.equal(await first(l, M), '2026-12-28T20:00'); return l; };
  const again = await five(); await again.say('start it again', [{ do: 'task', medicine: 'yes', name: M, times: ['20:00'] }]); assert.equal(await first(again, M), `${D}T20:00`); assert.ok(due(again).every((x) => !/skipped/.test(x)));
  const both = await five(); await both.say('tonight at nine', [to('21:00', tonight)]); assert.deepEqual(due(both).slice(0, 2), ['23 21:00', '24 20:00 skipped'], 'only tonight was said'); assert.equal(await first(both, M), `${D}T21:00`);
  const ten = await life('10:00'); await ten.say('for eight days', [to('20:00', { until: day(7) })]); assert.deepEqual([due(ten).length, due(ten).at(-1)], [8, '30 20:00']); ten.to('20:10'); await ten.say('taken', [{ do: 'done', medicine: 'yes', of: M }]); assert.equal(due(ten).filter((x) => x.startsWith('23')).join(), '23 20:10 done', 'one mark closes tonight');
  const set = await five(); await set.say('every day at eight, for eight days', [{ do: 'task', medicine: 'yes', name: M, times: ['20:00'], until: day(7) }]); assert.equal(set.meds().length, 1); assert.equal(new Set(due(set)).size, due(set).length); assert.equal(await first(set, M), `${D}T20:00`);
  const nine = await life('10:00'); await nine.asks('every day at nine for eight days', [{ do: 'task', medicine: 'yes', name: M, times: ['21:00'], until: day(7) }]); assert.deepEqual(due(nine).slice(0, 2), ['23 20:00', '23 21:00'], 'said with its name alone it is one more, and the one it has is not lost');
});
test('one for tonight alone, taken, and said once more: it is the same one, and no second rings', async () => {
  const l = await life('10:00'); await l.say('crocin tonight', [crocin('21:00')]); assert.deepEqual(due(l, 'Crocin'), ['23 21:00']); await l.say('crocin tonight', [crocin('21:00')]); assert.deepEqual(due(l, 'Crocin'), ['23 21:00']);
  l.to('20:55'); await l.say('taken', [{ do: 'done', medicine: 'yes', of: 'Crocin' }]); assert.deepEqual(due(l, 'Crocin'), ['23 20:55 done']); await l.say('crocin tonight', [crocin('21:00')]); assert.deepEqual(due(l, 'Crocin').filter((x) => !/skipped/.test(x)), ['23 20:55 done']); assert.equal(await first(l, 'Crocin'), undefined);
});
test('tonight at nine, at ten, and nine again: it rings at nine, once', async () => {
  const l = await life('10:00'); for (const time of ['21:00', '22:00', '21:00']) { const at = l.meds().some((m) => m.startsWith('Crocin')) ? { do: 'move', medicine: 'yes', of: 'Crocin', times: [time as never], ...tonight } as Act : crocin(time), t = await l.say('crocin', [at]); assert.ok(t.change, t.line); assert.deepEqual(due(l, 'Crocin'), [`23 ${time}`]); assert.equal(await first(l, 'Crocin'), `${D}T${time}`); }
});
test('tonight\'s left out, and said again: it rings', async () => {
  const l = await life('10:00'); await l.say('crocin', [crocin('21:00')]); await l.say('not tonight', [{ do: 'drop', medicine: 'yes', of: 'Crocin', ...tonight }]); assert.deepEqual(due(l, 'Crocin'), ['23 21:00 skipped']); await l.say('crocin', [crocin('21:00')]); assert.deepEqual(due(l, 'Crocin'), ['23 21:00']);
});
test('a course said twice is one course, and it rings once', async () => {
  const l = await life('10:00'), course = crocin('21:00', { until: day(4) }); await l.say('crocin', [course]); const was = due(l, 'Crocin'); assert.equal(was.length, 5); await l.say('crocin', [course]); assert.deepEqual(due(l, 'Crocin'), was);
});
test('by dice: the hour that the last line names is the one that rings next, nothing rings twice at one hour, and days that were left out are never lost in silence', async () => {
  const STEPS: Act[] = [off(0, 4), off(0, 1), off(0, 0), off(1, 1), off(2, 5), to('21:00', tonight), to('21:00'), to('20:00'), to('09:00', { day: day(1), until: day(3) }), to('20:00', { until: day(7) }), { do: 'task', medicine: 'yes', name: M, times: ['20:00'] }, { do: 'task', medicine: 'yes', name: M, times: ['20:00'], until: day(7) }, { do: 'done', medicine: 'yes', of: M }, { do: 'drop', medicine: 'yes', of: M, until: day(6) }];
  await fc.assert(fc.asyncProperty(fc.constantFrom('10:00', '20:10'), fc.array(fc.nat(STEPS.length - 1), { minLength: 1, maxLength: 6 }), async (at, steps) => {
    const l = await life(at); l.t.now += 30_000; const row: string[] = [at]; try {
      for (const i of steps) {
        if (!l.meds().length) return; const was = due(l), { line, change } = await l.say('x', [STEPS[i]]), is = due(l); row.push(`${JSON.stringify(STEPS[i])} ${line}`); const why = row.join('\n'), open = is.filter((x) => !/done|skipped/.test(x)); assert.equal(new Set(open).size, open.length, `two rings at one hour: ${why}`); assert.ok(l.meds().length <= 1, why); if (!change) assert.deepEqual(is, was, why);
        const next = await first(l, M), said = /Next: (\w+)(?: (\d+))?.* at (\d\d:\d\d)\./.exec(line ?? ''), days: Record<string, string> = { today: '23', tomorrow: '24', Friday: '25', Saturday: '26', Sunday: '27', Monday: '28', Tuesday: '29' }; if (said) assert.equal(`${days[said[1]] ?? said[2].padStart(2, '0')} ${said[3]}`, next?.slice(8).replace('T', ' '), why);
        // Whatever hour was set for good is there the day after the last day that anything else was said of.
        if (/^(?:task|move)$/.test(STEPS[i].do!) && !STEPS[i].until && change) assert.ok(open.some((x) => x.slice(3) === STEPS[i].times![0]), `it rings no more: ${why}`);
      }
    } finally { l.e.stop(); }
  }), { numRuns: Number(process.env.RUNS ?? 60) }).catch((e: Error) => { throw new Error(`${e.message}\n${(e.cause as Error | undefined)?.message}`); });
});
