// A picture shared to Vidura from another app (the owner, 31 December 2026): it stands with the notes, whole, and nothing in it is an order.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import type { Fact } from '../src/phone.ts';
import { nodeSql } from './node-sql.ts';

const now = Date.parse('2026-12-31T10:00:00+05:30'), life = () => createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql() });
const share = (name: string, type: string, bytes: Uint8Array<ArrayBuffer>, id = 'share:1'): [Fact[], () => Promise<Uint8Array<ArrayBuffer>>] => [[{ id, at: now, source: 'share', kind: 'file', body: { name, type, size: bytes.length } } as Fact], async () => bytes];
test('on an empty app a shared picture becomes a note with the picture in it, once, and it opens whole', async () => {
  const e = life(), bytes = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]); assert.deepEqual(await e.take(...share('Fridge list.jpg', 'image/jpeg', bytes)), ['share:1']); await e.take(...share('Fridge list.jpg', 'image/jpeg', bytes));
  const notes = (await e.once('notes', {})).items; assert.deepEqual(notes.map((n) => [n.id, n.title]), [['in:share:1:note', 'Fridge list']]);
  const d = await e.run({ do: 'open', id: 'in:share:1' }); assert.deepEqual([d.ok, d.file?.type, [...d.file?.bytes ?? []]], [true, 'image/jpeg', [...bytes]]); assert.equal(e.store.find('in:share:1')?.parent, 'in:share:1:note'); e.stop();
});
test('what can carry a script is no picture, and a PDF stays a paper', async () => {
  const e = life(); await e.take(...share('a.svg', 'image/svg+xml', new Uint8Array([60, 115, 118, 103]))); await e.take(...share('b.pdf', 'application/pdf', new Uint8Array([1, 2, 3]), 'share:2')); assert.deepEqual([...e.store.things('note')], []); assert.equal(e.store.find('in:share:2')?.role, 'file'); e.stop();
});
