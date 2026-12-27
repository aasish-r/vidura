// A file that no reader takes, a picture or a letter: it is kept as it came, found, opened and forgotten, and it has a page of its own. Statements are read in papers.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

/** A picture, as far as anybody here looks. */
const PICTURE = '\x89PNG and nothing that could be read';
const bytes = () => new TextEncoder().encode(PICTURE), at = { now: Date.UTC(2026, 11, 24, 5, 0) };
const engine = (sql = nodeSql()): Host => createEngine({ sql, clock: () => (at.now += 5), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) });
const hand = (e: Host, name = 'receipt.png') => e.run({ do: 'file', name, type: 'image/png', bytes: bytes() });

test('it is found by its name and by the words that were said with it, it opens as it came, and once it is forgotten nothing of it is left', async () => {
  const e = engine(), id = (await hand(e)).kept!; await e.say('This is the paper of the bank for the visa'); await e.idle();
  const hits = async (words: string) => (await e.once('find', { words })).groups.flatMap((g) => g.rows).filter((r) => JSON.stringify(r.go) === JSON.stringify({ to: 'line', id })).length;
  assert.equal(await hits('receipt'), 1); const page = await e.once('line', { id }); assert.deepEqual([page.title, page.open, page.forget?.id], ['receipt.png', { id, name: 'Open the file', called: 'receipt.png', type: 'image/png' }, id]); assert.match(page.text, /Kept .*You said: “This is the paper of the bank for the visa”/);
  const back = await e.run({ do: 'open', id }); assert.deepEqual([back.file?.name, back.file?.type], ['receipt.png', 'image/png']); assert.deepEqual([...back.file!.bytes], [...bytes()]);
  assert.ok((await e.run({ do: 'forget', id })).ok); assert.equal((await e.run({ do: 'open', id })).ok, false); assert.equal(await hits('receipt'), 0); assert.doesNotMatch(onDisk(e.ctx().sql!), /december\.pdf/); assert.equal(e.ctx().sql!.all('SELECT id FROM file').length, 0);
});
