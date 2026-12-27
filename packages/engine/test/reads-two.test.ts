// The version before the reports of labs: it writes none, and shows what a later one wrote (format 2). So whoever goes back by one version sees every value, with its point, its day and the lab's own range, and nothing is lost.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMAT, type Rec, Store } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 23, 5, 12), by = { by: 'me', via: 'read' as const, from: [{ id: 'file:1', as: 'lab' as const }] };
const line = (id: string, name: string, unit: string): Rec => ({ id, role: 'line', name, by: 'me', via: 'read', made: '2026-12-23T10:00', page: 'body', format: 2, decimals: 6, line: { unit, shape: 'level', kind: 'body' } }), value = (id: string, on: string, day: string, n: number, unit: string, range: [number, number, string], name: string): Rec => ({ id, act: 'reading', state: 'done', text: name, when: { day }, ...by, format: 2, lab: { test: name.toLowerCase(), name, decimals: 6, unit, lo: range[0], hi: range[1], range: range[2] }, effects: [{ thing: on, kind: 'reads', n, unit }] });
const later = (): Rec[] => [{ id: 'file:1', role: 'file', name: 'Lab report', page: 'body', by: 'me', via: 'said', made: '2026-12-23T10:00', file: { type: 'application/pdf', size: 10 } }, line('lab:tsh', 'TSH', 'µIU/mL'), value('lab:1:tsh', 'lab:tsh', '2026-12-19', 4_250_000, 'µIU/mL', [550_000, 4_780_000, '0.55 - 4.78'], 'TSH'), value('lab:0:tsh', 'lab:tsh', '2026-06-19', 5_100_000, 'µIU/mL', [550_000, 4_780_000, '0.55 - 4.78'], 'TSH'), { ...value('lab:1:crp', 'lab:tsh', '2026-12-19', 0, 'mg/L', [0, 5_000_000, '< 5.0'], 'CRP'), effects: [], lab: { test: 'crp', name: 'CRP', word: '<0.3', unit: 'mg/L', range: '< 5.0' } } as Rec];

test('what a later version wrote about a report is shown as it stands on the paper, and is kept whole', async () => {
  assert.equal(FORMAT, 2); const s = new Store('later', () => NOW); s.commit('me', later()); const e = createEngine({ rules: true, records: s, sql: nodeSql(), clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN' });
  const tsh = await e.once('line', { id: 'lab:tsh' }); assert.equal(tsh.text, '4.25 µIU/mL, Sat 19. The lab’s own range that day: 0.55 to 4.78.'); assert.deepEqual(tsh.values!.map((v) => v.right), ['4.25 µIU/mL', '5.1 µIU/mL']); assert.ok(tsh.drawing!.band);
  const report = await e.once('line', { id: 'file:1' }); assert.deepEqual(report.values!.map((v) => [v.name, v.right]).sort(), [['CRP', '<0.3 mg/L'], ['TSH', '4.25 µIU/mL'], ['TSH', '5.1 µIU/mL']]); assert.equal((await e.once('track', { page: 'body' })).labs!.cards[0].value, '4.25 µIU/mL'); assert.deepEqual((await e.once('bell', {})).questions, []);
  await e.run({ do: 'write', text: 'Said meanwhile' }); assert.equal([...e.store.haps()].filter((h) => h.lab).length, 3); assert.equal(onDisk(e.ctx().sql!), whole(e.store)); assert.doesNotMatch(JSON.stringify(await e.once('week', { day: '2026-12-19' })), /4250000|42,50,000/);
});
test('nothing that this version writes by itself is marked', async () => {
  const e = createEngine({ rules: true, sql: nodeSql(), clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN' }); for (const t of ['Weight 64.1 kg', 'Lunch 400', 'BP tablet every day at 9 am', 'Call Asha tomorrow', 'Count my migraines']) await e.say(t); assert.ok(e.store.recs.size > 8); for (const r of e.store.recs.values()) assert.equal(r.format, undefined, r.id);
});
