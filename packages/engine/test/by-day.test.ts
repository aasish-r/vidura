// "Finish the report by Thursday" is a task on the phone too, without a model (#157), and what is only told stays a note.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const rows = readFileSync(new URL('../../../evals/last-day/set.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { text: string; want: 'task' | 'no task'; name?: string; by?: string; on?: string; week?: string });
async function said(text: string) {
  let now = Date.parse('2026-12-23T14:00:00+05:30'); const e = createEngine({ rules: true, clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }); await e.run({ do: 'connect', source: 'model', on: false });
  const t = await e.say(text); await e.idle(); const made = [...e.store.things('task'), ...e.store.things('rhythm')], [task] = made; e.stop();
  return { made: made.length, name: task?.name, by: task?.due?.day, on: [...e.store.haps()].find((h) => h.act === 'do' && h.thing === task?.id)?.when.day, asks: !!t.question };
}
test('something to do with its day or its last day is one task, with a name that holds no day', async () => {
  const all = rows.filter((r) => r.want === 'task'), wrong: string[] = []; assert.ok(all.length >= 50);
  for (const r of all) { const x = await said(r.text); if (x.made !== 1 || x.asks || x.name !== r.name || (r.by && x.by !== r.by) || (r.on && x.on !== r.on)) wrong.push(`${r.text}: ${JSON.stringify(x)}`); } assert.deepEqual(wrong, []);
});
test('what is told, asked, denied, somebody else’s, or about a medicine makes nothing to be done', async () => {
  const all = rows.filter((r) => r.want === 'no task'), wrong: string[] = []; assert.ok(all.length >= 50); for (const r of all) { const x = await said(r.text); if (x.made) wrong.push(`${r.text}: ${JSON.stringify(x)}`); } assert.deepEqual(wrong, []);
});
