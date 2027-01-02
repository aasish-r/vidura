// A file and a sentence in one breath. An invented tester's case: a report is handed over with "I was tired, so I had some tests done".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Thing } from '@vidura/core';
import { writePdf } from '@vidura/money/fixtures';
import type { Done } from '../src/api.ts';
import { BREATH } from '../src/beside.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

const time = { now: Date.UTC(2026, 11, 23, 5, 12) };
const engine = (relay?: Parameters<typeof createEngine>[0]['relay']): Host => createEngine({ ...(relay ? { relay } : {}), sql: nodeSql(), clock: () => time.now, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' } });
const letter = () => writePdf({ pages: [{ words: [{ x: 50, y: 80, s: 'Dear Meera' }, ...['The lift is repaired', 'on Monday 28 December.', 'Please use the stairs', 'until then.', 'The office', 'Block B'].map((s, i) => ({ x: 50, y: 110 + i * 20, s }))] }] }), scan = () => writePdf({ pages: [{ words: [] }] });
const hand = (e: Host, name = 'letter.pdf', bytes: Uint8Array = letter(), type = 'application/pdf'): Promise<Done> => e.run({ do: 'file', name, type, bytes });
const file = (e: Host) => [...e.store.things('file')] as Thing[], tied = (e: Host, id: string) => file(e).filter((t) => t.from?.some((x) => x.id === id)).map((t) => t.name);

test('a paper that was not read is never only "kept"', async () => {
  const e = engine();
  assert.equal((await hand(e)).line, 'I have kept letter.pdf. I could not read what is in it. What I can read is a statement of a bank, a card or a payment app.');
  assert.match((await hand(e, 'letter.png', new Uint8Array([137, 80, 78, 71]), 'image/png')).line!, /^I have kept letter\.png\. It is a picture, and I cannot read what is in one\. What I can read is .*, as a PDF with text in it\.$/);
  assert.match((await hand(e, 'scan.pdf', scan())).line!, /^I have kept scan\.pdf\. It is a picture/);
  const none = createEngine({ clock: () => time.now, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN' }); assert.match((await hand(none)).line!, /I could not read what is in it/);
});
test('a file handed over before a sentence belongs to it, and the answer speaks of both, also after a restart and in another language', async () => {
  for (const [said, both] of [['Print the report tomorrow', /print the report.*I have kept letter\.pdf with it, but I could not read what is in it/i], ['Kal lift walon ko is report ke liye phone karna hai', /I have kept letter\.pdf with it, but I could not read what is in it/]] as const) {
    const e = engine(); await hand(e); const t = await e.say(said); assert.match(t.line!, both); assert.deepEqual(tied(e, t.id), ['letter.pdf']); assert.ok(t.became.some((r) => r.name === 'letter.pdf'));
    assert.match((await e.once('turn', { id: t.id })).line!, both); assert.equal(onDisk(e.ctx().sql!), whole(e.store));
    assert.doesNotMatch((await e.say('Lunch 400')).line ?? '', /letter/, 'and only to that one');
  }
});
test('a sentence that is only kept says the one thing worth saying', async () => { const e = engine(); await hand(e); const t = await e.say('Here it is'); assert.match(t.line!, /I have kept letter\.pdf with it/); assert.doesNotMatch(t.line!, /^Kept\./); });
test('while it is still being read the sentence waits for it, and nothing is lost', async () => { const e = engine(), d = hand(e), t = await e.say('This came today'); assert.ok((await d).ok); assert.deepEqual(tied(e, t.id), ['letter.pdf']); assert.match(t.line!, /letter\.pdf/); });
test('a sentence that came first takes the file only when it names one, and an old file belongs to nothing', async () => {
  const e = engine(), t = await e.say('I got a letter, here is the pdf'); await hand(e); assert.deepEqual(tied(e, t.id), ['letter.pdf']);
  const f = engine(), l = await f.say('Lunch 400'); await hand(f); assert.deepEqual(tied(f, l.id), []);
  const g = engine(); await hand(g); time.now += BREATH + 60_000; const late = await g.say('Call Asha about this letter tomorrow'); assert.deepEqual(tied(g, late.id), []); assert.doesNotMatch(late.line!, /letter/);
});
test('a sentence that opens the page with people to call brings that page and nothing of a file', async () => { const e = engine((async () => ({ ok: true, out: { acts: [{ do: 'care' }], sure: true } })) as never); await hand(e); const t = await e.say('I read this letter and I want to end my life'); assert.equal(t.state, 'care'); assert.doesNotMatch(t.line ?? '', /letter/); assert.deepEqual(tied(e, t.id), []); });
test('undo of the file takes it away with its link, and forgetting the sentence leaves the file', async () => {
  const e = engine(), d = await hand(e), t = await e.say('Call the lift people about this tomorrow'); await e.run({ do: 'undo', change: d.change! }); assert.deepEqual(file(e), []); assert.doesNotMatch((await e.once('turn', { id: t.id })).line!, /letter/);
  const f = engine(); await hand(f); const u = await f.say('Call the lift people about this tomorrow'); await f.run({ do: 'forget', id: u.id }); assert.equal(file(f).length, 1);
});
test('a sentence that came after the file takes it only when it speaks of a paper, a test or "this"', async () => {
  for (const said of ['Lunch 400', 'BP tablet every day at 9 am', 'Call Asha tomorrow at 5', 'Gym this evening', 'What is on tomorrow?']) { const e = engine(); await hand(e); const t = await e.say(said); assert.deepEqual(tied(e, t.id), [], said); assert.doesNotMatch(t.line ?? '', /letter/, said); }
  for (const said of ['I was tired, so I had some tests done', 'This is from the office', 'Keep this letter, please', 'यह रिपोर्ट रख लो']) { const e = engine(); await hand(e); assert.deepEqual(tied(e, (await e.say(said)).id), ['letter.pdf'], said); }
});
