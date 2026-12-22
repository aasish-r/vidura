// The same calls with FILES = "r2". Only where the bytes sit may differ.
import { expect, test } from 'vitest';
import { rand } from '@vidura/crypto';
import { E, box, call, inside, newLife } from './client.ts';

const held = async () => (await E.BUCKET!.list()).objects.map((o) => o.key);
const part = (l: Awaited<ReturnType<typeof newLife>>) => box(l, l.phone, 5000, 1).box;

test('locked parts go to R2, and leave it with the file and with the vault', async () => {
  const l = await newLife(), t = l.phone.token, [a, b] = [rand(16), rand(16)], parts = [part(l), part(l), part(l)];
  await call('filePut', { file: a, i: 0, parts: 2, box: parts[0] }, t); await call('filePut', { file: a, i: 1, parts: 2, box: parts[1] }, t);
  await call('filePut', { file: b, i: 0, parts: 1, box: parts[2] }, t);
  expect(await held()).toHaveLength(3);
  expect(await inside(t, (_, s) => s.storage.sql.exec('SELECT count(box) AS c FROM file').one().c)).toBe(0);
  expect(await call('fileGet', { file: a, i: 1 }, t)).toEqual({ parts: 2, box: parts[1] });
  await call('fileDrop', { files: [a] }, t);
  expect(await held()).toHaveLength(1);
  expect(await call('fileGet', { file: a, i: 1 }, t)).toEqual({ no: 'unknown' });
  expect(await call('erase', { sure: true }, t)).toEqual({});
  expect(await held()).toEqual([]);
});
test('a part written before the switch is still found, and bytes in R2 count towards the limit', async () => {
  const l = await newLife(), t = l.phone.token, file = rand(16), p = part(l);
  await inside(t, (_, s) => { s.storage.sql.exec('INSERT INTO file VALUES(?, 0, 1, ?, ?)', file.slice().buffer, p.length, p.slice().buffer); });
  expect(await call('fileGet', { file, i: 0 }, t)).toEqual({ parts: 1, box: p });
  await call('filePut', { file: rand(16), i: 0, parts: 1, box: p }, t);
  await inside(t, (_, s) => { s.storage.sql.exec('UPDATE file SET bytes = 5000000 WHERE box IS NULL'); });
  expect(await call('filePut', { file: rand(16), i: 0, parts: 1, box: p }, t)).toEqual({ no: 'full' });
});
