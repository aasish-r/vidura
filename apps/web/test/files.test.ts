// What a browser keeps, the icon of the Home Screen, and the way out of a version that is too old.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import tokens from '../../../docs/design/tokens.json' with { type: 'json' };
import { letIn, type Workers } from '../src/newer.ts';
import { iconPng } from '../tools/icon.ts';
import { type Bundle, kept } from '../tools/kept.ts';

const BUILD: Bundle = { 'index.html': { source: '<p>' }, 'privacy.html': { source: '<q>' }, 'early.html': { source: '<b>' }, 'parts.html': { source: 'x' }, 'sw.js': {}, 'icon.svg': { source: '<svg>' }, 'apple-touch-icon.png': { source: new Uint8Array([1]) }, 'app.webmanifest': { source: '{}' },
  'assets/index-a1.js': {}, 'assets/worker-b2.js': {}, 'assets/second-thread-c3.js': {}, 'assets/example-d4.js': {}, 'assets/parts-e5.js': {}, 'assets/long-f6.js': {}, 'assets/long-worker-g7.js': {}, '.vite/manifest.json': { source: '1' } };

test('a browser keeps the app, by the names its site answers to, and neither the example life nor our own pages', () => {
  assert.deepEqual(kept(BUILD).names, ['./app.webmanifest', './apple-touch-icon.png', './assets/index-a1.js', './assets/second-thread-c3.js', './assets/worker-b2.js', './early', './icon.svg', './privacy']);
});
test('what only the example life or our own pages fetch is not kept, and what they share with the app is', () => {
  const names = kept({ ...BUILD, 'assets/index-a1.js': { isEntry: true, code: 'new Worker("worker-b2.js")' }, 'assets/worker-b2.js': { source: 'import("./reading-h8.js"); import "./both-j1.js"' }, 'assets/example-d4.js': { source: 'import("./reading-i9.js"); import "./both-j1.js"' }, 'assets/reading-h8.js': {}, 'assets/reading-i9.js': { source: 'import "./more-k2.js"' }, 'assets/more-k2.js': {}, 'assets/both-j1.js': {} }).names;
  for (const f of ['reading-h8', 'both-j1', 'worker-b2', 'second-thread-c3']) assert.ok(names.includes(`./assets/${f}.js`), f); for (const f of ['reading-i9', 'more-k2', 'example-d4']) assert.ok(!names.includes(`./assets/${f}.js`), f);
});
test('any file that keeps its name when it changes makes a new version, and what is ours alone does not', () => {
  const was = kept(BUILD).version, with1 = (f: string) => kept({ ...BUILD, [f]: { source: 'another' } }).version;
  for (const f of ['index.html', 'privacy.html', 'early.html', 'icon.svg', 'apple-touch-icon.png', 'app.webmanifest']) assert.notEqual(with1(f), was, f);
  for (const f of ['parts.html', '.vite/manifest.json']) assert.equal(with1(f), was, f);
  assert.equal(kept(BUILD).version, was); assert.notEqual(kept({ ...BUILD, 'assets/index-a2.js': {} }).version, was);
});

test('the icon of the Home Screen is a whole square of 180 with nothing see-through, on our paper, with now across it', () => {
  const png = iconPng(), size = 180, ink = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]], [size, size, 8, 2], 'eight bits of three colours');
  const at = png.indexOf('IDAT'), raw = inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4))), dot = (x: number, y: number) => [...raw.subarray(y * (size * 3 + 1) + 1 + x * 3, y * (size * 3 + 1) + 4 + x * 3)];
  assert.equal(raw.length, size * (size * 3 + 1));
  for (const [x, y] of [[0, 0], [179, 0], [0, 179], [179, 179]]) assert.deepEqual(dot(x, y), ink(tokens.color.light.canvas), 'iOS rounds the corners itself');
  assert.deepEqual(dot(90, 90), ink(tokens.color.light.plan)); assert.deepEqual(dot(90, 50), ink(tokens.color.light.sleep)); assert.deepEqual(dot(90, 129), ink(tokens.color.light.sleep));
});

/** A browser's service workers, as far as `letIn` sees them. `next`: what looking for a new version finds. */
function browser(o: { next?: 'new' | 'same' | 'away' | 'broken'; waits?: boolean }) {
  const heard: string[] = [], make = (state: string) => Object.assign(new EventTarget(), { state, postMessage(m: string) { heard.push(m); move(this as never, 'activating'); setTimeout(() => { move(this as never, 'activated'); it.active = this as never; it.waiting = null; }); } });
  const move = (w: { state: string } & EventTarget, to: string) => { w.state = to; w.dispatchEvent(new Event('statechange')); };
  const it = { active: make('activated'), installing: null as ReturnType<typeof make> | null, waiting: o.waits ? make('installed') : null, async update() {
    if (o.next === 'away') throw new TypeError('no connection');
    if (o.next === 'new' || o.next === 'broken') { const w = make('installing'); it.installing = w; setTimeout(() => { it.installing = null; if (o.next === 'new') it.waiting = w; move(w, o.next === 'new' ? 'installed' : 'redundant'); }, 5); }
  } };
  return { heard, workers: { getRegistration: async () => it } as unknown as Workers, it };
}
test('the newer version is fetched, let in, and only then is the page told that a load brings it', async () => {
  const b = browser({ next: 'new' }); assert.equal(await letIn(b.workers), 'in'); assert.deepEqual(b.heard, ['come in']); assert.equal(b.it.waiting, null);
});
test('a newer version that waits already is let in without a connection too', async () => {
  const b = browser({ next: 'away', waits: true }); assert.equal(await letIn(b.workers), 'in'); assert.deepEqual(b.heard, ['come in']);
});
test('with no connection and none waiting, nothing is promised', async () => { const b = browser({ next: 'away' }); assert.equal(await letIn(b.workers), 'away'); assert.deepEqual(b.heard, []); });
test('a newer version that could not be kept whole is not let in, and nothing is promised', async () => { const b = browser({ next: 'broken' }); assert.equal(await letIn(b.workers), 'away'); assert.deepEqual(b.heard, []); });
test('where nothing is kept, the page comes from the site and a load is enough', async () => { assert.equal(await letIn(undefined), 'in'); assert.equal(await letIn({ getRegistration: async () => undefined } as unknown as Workers), 'in'); });
