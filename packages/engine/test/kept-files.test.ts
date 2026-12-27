// A file is kept and not read (#142, the owner's word): nothing is asked about it, nothing comes out of it, and it is found, opened and forgotten.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine, type Host } from '../src/host.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

/** What a bank prints, in the plainest PDF there is: every figure stands in it as text, so whoever reads it would find them. */
const STATEMENT = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 190>>stream
BT /F1 10 Tf 50 780 Td (Statement of account 1234, 01/12/2026 to 31/12/2026) Tj 0 -20 Td (05/12/2026 QUIKMART 1,250.00 Dr 48,750.00) Tj 0 -20 Td (Closing balance 48,750.00) Tj ET
endstream endobj 5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`;
const bytes = () => new TextEncoder().encode(STATEMENT), at = { now: Date.UTC(2026, 11, 24, 5, 0) };
const engine = (sql = nodeSql()): Host => createEngine({ sql, clock: () => (at.now += 5), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) });
const hand = (e: Host, name = 'december.pdf') => e.run({ do: 'file', name, type: 'application/pdf', bytes: bytes() });
/** Everything on record that is no sentence and no person. */
const made = (e: Host) => [...e.store.recs.values()].filter((r) => !r.gone && !('act' in r && r.act === 'said') && !('role' in r && r.role === 'person')).map((r) => ('role' in r ? r.role : r.act));

test('a statement that is handed over is a kept file and nothing else: no question, no entry, no account, now and later', async () => {
  const e = engine(), before = made(e), d = await hand(e); await e.idle(); assert.deepEqual(Object.keys(d).sort(), ['change', 'kept', 'line', 'ok']); assert.match(d.line!, /I keep files and do not read them/);
  at.now += 3 * 86_400_000; e.tick(); await e.idle(); assert.deepEqual(made(e).filter((x) => !before.includes(x)), ['file']); assert.deepEqual((await e.once('bell', {})).questions, []); assert.doesNotMatch(whole(e.store), /QUIKMART|48,?750/i, 'nothing that stands in it is on record');
});
test('one that another app shares is kept the same way, also after a restart', async () => {
  const sql = nodeSql(), e = engine(sql); assert.deepEqual(await e.take([{ id: 'one', at: at.now, source: 'share', kind: 'file', body: { name: 'december.pdf', type: 'application/pdf', size: bytes().length } }], async () => bytes() as Uint8Array<ArrayBuffer>), ['one']); await e.idle();
  e.stop(); const again = engine(sql); await again.idle(); assert.deepEqual([...again.store.things('file')].map((t) => t.name), ['december.pdf']); assert.deepEqual([...again.store.haps()].filter((h) => h.act !== 'said'), []); assert.deepEqual((await again.once('bell', {})).questions, []);
});
test('it is found by its name and by the words that were said with it, it opens as it came, and once it is forgotten nothing of it is left', async () => {
  const e = engine(), id = (await hand(e)).kept!; await e.say('This is the paper of the bank for the visa'); await e.idle();
  const hits = async (words: string) => (await e.once('find', { words })).groups.flatMap((g) => g.rows).filter((r) => JSON.stringify(r.go) === JSON.stringify({ to: 'line', id })).length;
  assert.equal(await hits('december'), 1); const page = await e.once('line', { id }); assert.deepEqual([page.title, page.open, page.forget?.id], ['december.pdf', { id, name: 'Open the file', type: 'application/pdf' }, id]); assert.match(page.text, /Kept .*You said: “This is the paper of the bank for the visa”.*does not read them/);
  const back = await e.run({ do: 'open', id }); assert.deepEqual([back.file?.name, back.file?.type], ['december.pdf', 'application/pdf']); assert.deepEqual([...back.file!.bytes], [...bytes()]);
  assert.ok((await e.run({ do: 'forget', id })).ok); assert.equal((await e.run({ do: 'open', id })).ok, false); assert.equal(await hits('december'), 0); assert.doesNotMatch(onDisk(e.ctx().sql!), /december\.pdf/); assert.equal(e.ctx().sql!.all('SELECT id FROM file').length, 0);
});
test('entries that an older version had read out of a file stay, and so does the file', async () => {
  const e = engine(), me = e.ctx().w.me; e.change(() => e.store.commit(me, [{ id: 'paper', role: 'file', name: 'november.pdf', by: me, via: 'said', file: { type: 'application/pdf', size: 3 } }, { id: 'acc', role: 'line', name: 'Bank account', by: me, via: 'read', line: { unit: 'INR', shape: 'level', kind: 'account' } }, { id: 'old', act: 'do', by: me, via: 'read', state: 'done', text: 'Quikmart', when: { day: '2026-11-05' }, from: [{ id: 'paper', as: 'statement', n: 125_000 }], effects: [{ thing: 'acc', kind: 'moves', n: -125_000, unit: 'INR' }, { thing: 'out', kind: 'moves', n: 125_000, unit: 'INR' }] }] as never));
  await hand(e); assert.match((await e.once('line', { id: 'old' })).text, /₹1,250/); assert.equal((await e.once('line', { id: 'paper' })).title, 'november.pdf');
});
