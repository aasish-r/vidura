import assert from 'node:assert/strict';
import test from 'node:test';
import tokens from '../../../docs/design/tokens.json' with { type: 'json' };
import { rawColours } from '../tools/colours.ts';
import { css } from '../tools/tokens.ts';

test('every colour of the design is a variable in both themes', () => {
  const [light, dark] = css().split('@media');
  for (const [name, value] of Object.entries(tokens.color.light)) assert.ok(light.includes(`:${value};`), name);
  assert.deepEqual(Object.keys(tokens.color.light), Object.keys(tokens.color.dark));
  for (const value of Object.values(tokens.color.dark)) assert.ok(dark.includes(`:${value}`));
  assert.ok(light.includes('--on-attention-fill:#FFFFFF;') && light.includes('--type-body:400 0.9375rem/1.4 var(--font-text);'));
  assert.ok(light.includes('--type-voice:italic 400 1.3125rem/1.2857 var(--font-voice);'));
});

test('a raw colour in a component is found', () => {
  for (const bad of ['color: #15171A;', '.a{background:#fff}', 'fill="#1F5C4A"', 'border: 1px solid rgb(0 0 0 / 10%);', 'color: white;', "style={{ background: 'red' }}", 'outline: 2px solid black', 'color: oklch(0.7 0.1 20);']) assert.equal(rawColours(bad).length, 1, bad);
});

test('what only looks like a colour is left alone', () => {
  for (const good of ['color: var(--ink);', 'background: transparent;', 'stroke="currentColor"', "address === '#/'", '// was #15171A in the drawing', '/* white\n on black */', 'color: color-mix(in srgb, var(--ink) 6%, transparent);', 'white-space: nowrap;', "href=\"#/task/add\"", 'const redraw = 1;']) assert.equal(rawColours(good).length, 0, good);
});
