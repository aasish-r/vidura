// A note's first line is its title, and is said once: when it is opened to be changed, and when it is quoted (issue 136, rows 37 and 38).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoEngine } from '../src/demo.ts';
import { hears, type Said } from './read-as.ts';

const without = (...acts: Said[]) => demoEngine({ relay: hears(...acts) });

test('a note told in small letters has its first line once when it is opened to be changed', async () => {
  const e = without({ do: 'note', what: 'tiles from Kajaria' }); await e.say('Note: tiles from Kajaria'); const n = [...e.store.things('note')].find((t) => t.name === 'Tiles from Kajaria')!; assert.ok(n, 'it is kept as a note');
  const v = await e.once('note', { id: n.id }); assert.equal(v.words!.match(/tiles from kajaria/gi)!.length, 1, v.words); assert.equal(v.text, '');
  // Changed and kept, it is still one line and what was added.
  await e.run({ do: 'write', id: n.id, text: `${v.words}\n45 a foot` }); const w = await e.once('note', { id: n.id }); assert.equal(w.words!.match(/tiles from kajaria/gi)!.length, 1, w.words); assert.equal(w.text, '45 a foot'); e.stop();
});
test('a note of one line is quoted once', async () => {
  const e = without({ do: 'ask_words', what: 'wardrobe' }); await e.run({ do: 'write', text: 'Order AB-12/77 for the wardrobe' }); const t = await e.say('What did I say about the wardrobe?');
  assert.equal(t.line!.match(/AB-12/g)?.length, 1, t.line); e.stop();
});
test('Find says how many there are, also when it shows only the first sixty', async () => {
  const e = without(); for (let i = 1; i <= 64; i++) await e.run({ do: 'write', text: `Beehive log ${i}` });
  const f = await e.once('find', { words: 'beehive' }); assert.equal(f.groups.reduce((n, g) => n + g.rows.length, 0), 60); assert.match(f.line, /^64 places\. The 60 that fit best are here\.$/); e.stop();
});
