// A rewrite goes with its note, and only with it. The browser's half is in e2e/words.spec.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Engine, Status } from '@vidura/engine';

Object.assign(globalThis, { location: { search: '', hostname: 'localhost' }, addEventListener: () => {} });                  // no drawer: what is kept is not what is tried here
const { connect } = await import('../src/engine.ts');
const { leave, rewrite, rewrites } = await import('../src/rewrites.ts');
let state: (s: Status) => void = () => {}; const draws = new Map<string, (v: object) => void>();
await connect(async () => ({
  status: (draw: (s: Status) => void) => { state = draw; return () => {}; },
  watch: (view: string, input: { id: string }, draw: (v: object) => void) => { draws.set(`${view}:${input.id}`, draw); return () => { draws.delete(`${view}:${input.id}`); }; },
} as unknown as Engine));
const settled = () => new Promise((r) => setImmediate(r)), kept = () => [...rewrites.value.keys()];

test('it goes when the note is forgotten, when it is what stands there, and when it is left', async () => {
  for (const id of ['a', 'b', 'c']) rewrite(`note:${id}`, 'new words', 'old words');
  await settled();
  for (const id of ['a', 'b', 'c']) draws.get(`note:${id}`)!({ title: 'old words', words: 'old words' });
  assert.deepEqual(kept(), ['note:a', 'note:b', 'note:c']);
  draws.get('note:a')!({ title: '', words: undefined }); draws.get('note:b')!({ title: 'new words', words: 'new words' }); leave('note:c');
  assert.deepEqual(kept(), []); assert.equal(draws.size, 0, 'and nobody watches for it any more');
  rewrite('fact:f', 'x', 'y'); await settled(); draws.get('fact:f')!({ text: '' }); assert.deepEqual(kept(), []);
  rewrite('note:d', 'the same', 'the same'); assert.deepEqual(kept(), [], 'the same words are no rewrite');
});

test('records that the browser cleared come back piece by piece, and until the note has been there it is not forgotten', async () => {
  state({ trouble: 'lost' } as Status); rewrite('note:e', 'new words', 'old words'); await settled(); const draw = draws.get('note:e')!;
  draw({ title: '' }); state({} as Status); draw({ title: '' }); assert.deepEqual(kept(), ['note:e']);
  draw({ title: 'old words', words: 'old words' }); draw({ title: '' }); assert.deepEqual(kept(), []);
});
