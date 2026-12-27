// A chore with a day and an hour rings (proposal 074). "Take out the bins every Tuesday at 8 pm" was filed as an appointment, answered with "Noted", and silent.
// Without a model: no yes yet, no connection, or no answer in time.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';

const START = '2026-12-23T14:00', at = (wall: string) => Date.parse(`${wall}:00+05:30`), wall = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(0, 16);
async function said(text: string, press?: string) {
  let now = at(START); const e = createEngine({ rules: true, clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) });
  await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.say(text); await e.idle(); if (press) { await e.run({ do: 'choose', turn: t.id, key: press }); await e.idle(); }
  const filed = [...e.store.things('rhythm'), ...e.store.things('task')].length > 0 || [...e.store.haps()].some((h) => h.act === 'do');
  /** All that rings within three days of this moment, by its hour. */
  const rings = async (from: string) => { now = at(from); e.tick(); let a: Agenda | undefined; const stop = e.agenda((x) => { a = x; }); await new Promise((r) => { setTimeout(r, 3); }); stop(); return a!.entries.filter((x) => !x.after && x.about).map((x) => wall(x.at)); };
  return { t, filed, rings, end: () => { e.stop(); } };
}
const rows = readFileSync(new URL('../../../evals/chores/chores.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { text: string; said: string; want: 'ring' | 'ask' | 'note' });
// Seen from shortly before it, so that a day that is weeks away is looked at too.
const SOON: Record<string, [from: string, rings: string]> = { 'every day': [START, '2026-12-23T20:00'], weekdays: [START, '2026-12-23T20:00'], 'two days': [START, '2026-12-24T20:00'], once: [START, '2026-12-24T20:00'], weekly: ['2026-12-28T14:00', '2026-12-29T20:00'], remind: ['2026-12-28T14:00', '2026-12-29T20:00'], 'day first': ['2026-12-28T14:00', '2026-12-29T20:00'], monthly: ['2027-01-04T14:00', '2027-01-05T20:00'] };
// An errand that Vidura cannot run ("Order groceries", "Email the team") rings since #178, and the answer says that nothing was ordered or sent. In the ways of saying how often that were not read, it is still a note.
test('twenty chores with an hour, each said in eight ways: none is filed and silent, and each does what its row says', async () => {
  assert.equal(rows.length, 160); const wrong: string[] = [];
  for (const { text, said: how, want } of rows) {
    const { t, filed, rings, end } = await said(text), [from, hour] = SOON[how], is = t.question ? 'ask' : (await rings(from)).includes(hour) ? 'ring' : filed ? 'silent' : 'note'; if (is !== want) wrong.push(`${text}: ${is}, and not ${want}`); end();
  }
  assert.deepEqual(wrong, []);
});
test('where people meet, or something is on, it is an appointment, as before', async () => {
  for (const s of ['Meet the accountant Friday at 3 pm', 'See the doctor Friday at 3 pm', 'Dinner at the club Friday at 8 pm', 'Lunch with the team Friday at 1 pm', 'Watch the match Friday at 8 pm', 'Concert in the park Friday at 7 pm', 'Picnic on the beach Saturday at 11 am', 'Webinar on the budget Friday at 4 pm', 'Teach a class Friday at 3 pm', 'Catch the train Friday at 6 am']) {
    const { t, filed, rings, end } = await said(s); assert.ok(filed, s); assert.match(t.line!, /^Noted\. I will keep /, s); assert.deepEqual(await rings('2026-12-25T00:30'), [], s); end();
  }
});
test('"in" and "on" behind a word that takes them are something to do; so are "over" and "off"', async () => {
  for (const s of ['Bring in the washing Friday at 6 pm', 'Hand in the form Friday at 6 pm', 'Put on the geyser Friday at 6 pm', 'Go over the accounts Friday at 6 pm', 'Turn off the oven Friday at 6 pm', 'Feed the cat Friday at 6 pm']) { const { rings, end } = await said(s); assert.deepEqual(await rings('2026-12-25T14:00'), ['2026-12-25T18:00'], s); end(); }
});
test('"No, it is no medicine" leaves something that rings', async () => {
  const { t, rings, end } = await said('Take Bruno every evening at 7', 'no'); assert.match(t.question!.text, /Bruno a medicine/); assert.ok((await rings(START)).includes('2026-12-23T19:00')); end();
});
