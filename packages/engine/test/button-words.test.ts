// What a button files, turned back into words, is what stands on it, and every word that was left over stands in the question. On the phone alone, for medicines.
// It is the leftover that decides and no list of exceptions: some of the words below exist in no language. A failure prints its sentence.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Deed } from '@vidura/assistant';
import { addDays, dayNo, dow } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import type { Reply } from '../src/reply.ts';
import { yes } from './medicines.ts';

const NOW = Date.parse('2026-12-22T09:40:00+05:30');
const NAMES = ['thyroid tablet', 'BP tablet', 'Thyronorm', 'Metformin', 'sugar tablet'], WHEN = [['at 6 am', '06:00'], ['at 9 pm', '21:00'], ['at 8 before breakfast', '08:00'], ['at 9 after dinner', '21:00']], OPEN = ['', 'Remind me to take ', 'Please remind me of ', "Don't let me forget ", "Don't forget "];
const LEFT = ['not on Sunday', 'never on Sunday', 'except Sundays', 'but not on Fridays', 'only on Mondays', 'on Mondays and Thursdays', 'every other day', 'three times a week', 'once a month', 'from next week', 'starting Monday', 'until Friday', 'unless I fast', 'if I have not eaten', 'as long as it hurts', 'on weekends', 'weekdays', 'during Ramzan', 'when the doctor says so', 'not with milk', 'on blurdays', 'save the frimpling', 'zonder zondag'];
/** What of these is understood word for word (rhythm.ts): the days it means, over the three weeks a phone knows ahead, and how it is said back. The rest is named. */
const from = (d: string) => (x: string) => x >= d, week = (...on: number[]) => (x: string) => on.includes(new Date(`${x}T12:00:00Z`).getUTCDay());
const MEANS: Record<string, [(day: string) => boolean, RegExp]> = { 'not on Sunday': [week(1, 2, 3, 4, 5, 6), /every day but Sunday/], 'never on Sunday': [week(1, 2, 3, 4, 5, 6), /every day but Sunday/], 'except Sundays': [week(1, 2, 3, 4, 5, 6), /every day but Sunday/], 'but not on Fridays': [week(0, 1, 2, 3, 4, 6), /every day but Friday/], 'only on Mondays': [week(1), /every Monday/], 'on Mondays and Thursdays': [week(1, 4), /every Monday and Thursday/],
  'from next week': [from('2026-12-28'), /every day, from Mon 28/], 'starting Monday': [from('2026-12-28'), /every day, from Mon 28/], 'until Friday': [(x) => x <= '2026-12-25', /every day,? until Fri 25/], 'on weekends': [week(0, 6), /every Saturday and Sunday/], weekdays: [week(1, 2, 3, 4, 5), /Monday to Friday/], 'every other day': [() => true, /every other day/], 'once a month': [(x) => x.endsWith('-22') || x.endsWith('-23'), /every month/] };
const DAYS = Array.from({ length: 20 }, (_, i) => addDays('2026-12-24', i));
const small = new Set('i it the a an on at of to as so and or but my me is not'.split(' ')), words = (s: string): string[] => s.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
async function said(text: string) {
  const e = createEngine({ rules: true, clock: () => NOW, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async () => { throw new Error('something went to a model'); } } as never);
  await e.run({ do: 'connect', source: 'model', on: false }); const first = await e.say(text); if (first.question?.options.some((o) => o.key === 'right')) assert.equal(e.store.things('rhythm').length, 0, `${text}: filed before the yes`); const t = await yes(e, first), h = e.store.recs.get(t.id) as unknown as { reply: Reply }, doses = [...e.store.things('rhythm')].filter((x) => x.rule?.at), rings = await new Promise<boolean>((yes) => { const stop = e.agenda((a) => { yes(a.entries.some((x) => !x.after && /^(?:hour|dose)@/.test(x.about ?? ''))); queueMicrotask(() => stop()); }); });
  return { t, options: h.reply.question?.options ?? [], doses, rings };
}
/** Does the label say all that the deed would file? */
const holds = (label: string, d: Deed): boolean => label.includes(d.when.at ?? '?') && (d.repeat === 'daily' ? /every day/.test(label) && !!d.when.untilDay === /until/.test(label) : d.repeat ? /every|each/.test(label) : /today|tomorrow|\d+ [A-Z][a-z]+|[A-Z][a-z]+ \d+/i.test(label.replace(/\d\d:\d\d/g, '')));

test('every word that was left over is named in the question, and a button says all that it files', async () => {
  const wrong: string[] = [];
  for (const [i, left] of LEFT.entries()) for (let k = 0; k < 10; k++) {
    const name = NAMES[(i + k) % NAMES.length], [when, at] = WHEN[(i * 3 + k) % WHEN.length], text = `${OPEN[(i + k * 2) % OPEN.length]}${name} ${when}${k % 2 ? ', ' : ' '}${left}`, { t, options, doses, rings } = await said(text), bad = (why: string) => { wrong.push(`${why}: ${text} | ${t.state} ${t.line ?? ''} ${t.question?.text ?? ''} | ${options.map((o) => o.label).join(' ; ')}`); };
    const means = MEANS[left];
    if (doses.length) {
      if (!means) { bad('filed, and nobody understood it'); continue; } const r = doses[0].rule!, on = DAYS.filter((d) => d >= r.from && (!r.until || d <= r.until) && (r.freq !== 'week' || r.on!.includes(dow(d))) && (r.freq !== 'month' || +d.slice(8) === r.monthDay) && (r.freq !== 'day' || (r.every ?? 1) === 1 || (dayNo(d) - dayNo(r.from)) % r.every! === 0)), want = left === 'every other day' ? on.every((d, k) => !k || dayNo(d) - dayNo(on[k - 1]) === 2) : JSON.stringify(on) === JSON.stringify(DAYS.filter(means[0]));
      if (!want || doses.length !== 1 || r.at !== at) bad(`filed on other days: ${on.join()}`); if (!means[1].test(`${t.line} ${t.question?.text ?? ''}`)) bad('the line does not say the whole rule'); continue;
    }
    if (means) { bad('understood, and asked all the same'); continue; }
    if (!rings) { bad('silent'); continue; }
    const deeds = options.flatMap((o) => (o.deeds ?? []).map((d) => ({ d, label: o.label }))), asks = words(t.question?.text ?? ''); for (const { d, label } of deeds) { if (!holds(label, d)) bad(`a button files ${d.repeat ?? 'once'} ${JSON.stringify(d.when)}`); if (d.when.at !== at) bad('an hour nobody said'); if (!d.repeat) bad('once, and no date was said'); }
    const lost = words(left).filter((w) => (/^(?:not|never|except|but|only|unless|if)$/.test(w) || !small.has(w)) && !asks.includes(w) && !deeds.every(({ label }) => words(label).some((x) => x.startsWith(w.replace(/s$/, ''))))); if (lost.length) bad(`not named: ${lost.join(', ')}`);
  }
  assert.deepEqual(wrong, []);
});
test('with nothing left over it is filed, every day, and nothing is asked about it', async () => {
  const wrong: string[] = []; for (const [i, open] of OPEN.entries()) for (const [k, name] of NAMES.entries()) { const [when, at] = WHEN[(i + k) % WHEN.length], { t, doses } = await said(`${open}${name} ${when}`); if (doses.length !== 1 || doses[0].rule?.at !== at || doses[0].rule?.freq !== 'day' || doses[0].rule.until) wrong.push(`${open}${name} ${when} | ${t.state} ${t.line ?? ''} ${t.question?.text ?? ''}`); }
  assert.deepEqual(wrong, []);
});
test('an hour of today that has passed is never filed in silence', async () => {
  for (const text of ['thyroid tablet at 6 am today', 'Remind me to take Thyronorm today at 8 am']) { const { rings, t } = await said(text); assert.ok(rings, `${text} | ${t.state} ${t.line} ${t.question?.text ?? ''}`); const on = t.question?.options.map((o) => o.label) ?? []; assert.ok(on.some((x) => /^Wed 23/.test(x)) && !on.some((x) => /today/i.test(x)), `${text}: ${on.join(' | ')}`); }
});
