import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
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

test('sleep is the darkest thing on the page, in the light theme and in the dark one', () => {
  const light = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((n, w, i) => n + w * (Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255) ** 2.2, 0);
  for (const [theme, all] of Object.entries(tokens.color)) for (const [name, value] of Object.entries(all)) assert.ok(light(all.sleep) <= light(value), `${theme}: ${name} is darker than sleep`);
  assert.ok(light(tokens.color.dark.sleep) < light(tokens.color.dark.canvas), 'and it can be told from a dark page');
});

test('a raw colour in a component is found', () => {
  for (const bad of ['color: #15171A;', '.a{background:#fff}', 'fill="#1F5C4A"', 'border: 1px solid rgb(0 0 0 / 10%);', 'color: white;', "style={{ background: 'red' }}", 'outline: 2px solid black', 'color: oklch(0.7 0.1 20);']) assert.equal(rawColours(bad).length, 1, bad);
});

test('what only looks like a colour is left alone', () => {
  for (const good of ['color: var(--ink);', 'background: transparent;', 'stroke="currentColor"', "address === '#/'", '// was #15171A in the drawing', '/* white\n on black */', 'color: color-mix(in srgb, var(--ink) 6%, transparent);', 'white-space: nowrap;', "href=\"#/task/add\"", 'const redraw = 1;']) assert.equal(rawColours(good).length, 0, good);
});

test('every list says that it is one: Safari forgets it for a list without bullets', () => {
  const root = path.resolve(import.meta.dirname, '../src'), bare: string[] = [];
  for (const f of readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'))) {
    for (const [tag] of readFileSync(path.join(root, f), 'utf8').matchAll(/<(?:ul|ol)\b(?:[^>{]|\{[^}]*\})*>/g)) if (!tag.includes('role="list"')) bare.push(`${f}: ${tag}`);
  }
  assert.deepEqual(bare, []);
});
