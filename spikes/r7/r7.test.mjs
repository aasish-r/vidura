import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pairs, ratio, tokens } from './contrast.mjs';
const doc = (p) => new URL(`../../docs/${p}`, import.meta.url);

test('both themes have the same colour names', () => assert.deepEqual(Object.keys(tokens.color.light), Object.keys(tokens.color.dark)));
for (const theme of ['light', 'dark']) test(`${theme}: every pair reaches its contrast`, () => {
  for (const [f, b, need] of pairs) if (need) { const r = ratio(tokens.color[theme][f], tokens.color[theme][b]); assert.ok(r >= need, `${f} on ${b} is ${r.toFixed(2)}`); }
});

const names = fs.existsSync(doc('personas/')) ? fs.readdirSync(doc('personas/')).filter((f) => f.endsWith('.md') && f !== 'README.md') : [];
test('eight personas, each complete enough to play', () => {
  assert.equal(names.length, 8);
  for (const f of names) {
    const t = fs.readFileSync(doc(`personas/${f}`), 'utf8');
    for (const h of ['## A week', '## The job', '## What they use now', '## Quits in the first ten minutes if', '## How to play', '## Five tasks', '## Starting records']) assert.ok(t.includes(h), `${f} lacks ${h}`);
    assert.equal(t.split('## Five tasks')[1].split('\n## ')[0].match(/^\d\. /gm).length, 5, f);
    const { things, happenings, zone, now, currency } = JSON.parse(t.match(/```json\n([\s\S]*?)```/)[1]);
    assert.ok(zone && now && currency, f);
    const ids = new Set(things.map((x) => x.id)); assert.equal(ids.size, things.length, `${f}: repeated id`);
    for (const x of things) for (const k of ['parent', 'about', 'serves', 'with', 'holder']) if (x[k]) assert.ok(ids.has(x[k]), `${f}: ${x.id}.${k} points at nothing`);
    for (const h of happenings) {
      assert.match(h.day, /^\d{4}-\d\d-\d\d$/); if (h.thing) assert.ok(ids.has(h.thing), `${f}: happening on ${h.thing}`);
      const net = {}; for (const e of h.effects ?? []) { assert.ok(ids.has(e.thing), `${f}: effect on ${e.thing}`); assert.ok(Number.isInteger(e.n)); if (e.kind === 'moves') net[e.unit] = (net[e.unit] ?? 0) + e.n; }
      for (const u in net) assert.equal(net[u], 0, `${f}: ${h.day} ${u} does not balance`);
    }
  }
});

test('forty example lines keep the rules of the voice', () => {
  const t = fs.readFileSync(doc('design/voice.md'), 'utf8').split('<!-- lines -->')[1].split('<!-- /lines -->')[0];
  const lines = t.split('\n').filter((l) => /^\| \d+ \|/.test(l)).map((l) => l.split('|')[3].trim());
  assert.equal(lines.length, 40);
  assert.equal(lines.filter((l) => /\bsorry\b/i.test(l)).length, 1, 'sorry is for a loss in their life, once');
  for (const l of lines) {
    assert.doesNotMatch(l, /[!—;]|\b(you should|you must|great job|well done|streak|oops|unfortunately|don't worry|amazing|failed|overspent|lazy)\b/i, l);
    assert.ok(l.split(/[.?](?:\s|$)/).filter(Boolean).length <= 3, `too many sentences: ${l}`);
    assert.ok(l.split(/\s+/).length <= 32, `too long: ${l}`);
    assert.ok((l.match(/\bmadam\b|\bsir\b/gi) ?? []).length <= 1, l);
  }
});
