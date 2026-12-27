import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { own } from '../../../packages/engine/src/own-lock.ts';

const read = (f: string): string => readFileSync(new URL(`../../../${f}`, import.meta.url), 'utf8');
/** What the product can say, with the name of the lock on each kind of device put in. */
const said = ['apps/web/src/copy.ts', 'packages/engine/src/lines.ts', 'packages/engine/src/further-lines.ts', 'packages/engine/src/money-lines.ts', 'packages/engine/src/bank-told.ts', 'packages/engine/src/comes-again.ts', 'packages/engine/src/keys-lines.ts', 'packages/engine/src/paper-lines.ts'].map(read).join('\n'), all = (['finger', 'face', 'computer'] as const).map((k) => own(said, k)).join('\n');
/** Made of a name and a line, or no words of a screen at all. */
const MADE = /^(Words in these marks|(Edge|Chrome|Safari) on \w+( (came in|was shut out))?|your other devices|Back\.)$/;

test('every word of a screen that the walks by hand name is one that Vidura says', () => {
  const words = [...read('docs/ways-in-by-hand.md').matchAll(/“([^”]+)”/g)].map((m) => m[1]).filter((w) => !MADE.test(w)); assert.ok(words.length > 50);
  assert.deepEqual([...new Set(words.filter((w) => !all.includes(w)))], []);
});
