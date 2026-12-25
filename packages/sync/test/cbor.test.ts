import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { decode, encode } from '../src/cbor.ts';
import { fits, isCall } from '../src/protocol.ts';

const hex = (b: Uint8Array) => Buffer.from(b).toString('hex'), un = (h: string) => new Uint8Array(Buffer.from(h, 'hex'));
const key = fc.string({ maxLength: 30, unit: 'grapheme' }).filter((k) => k !== '__proto__');
const value = fc.letrec((tie) => ({
  v: fc.oneof({ maxDepth: 5 }, fc.maxSafeInteger(), fc.double({ noNaN: true }), fc.string({ maxLength: 300, unit: 'grapheme' }), fc.boolean(), fc.constant(null),
    fc.uint8Array({ maxLength: 300 }), fc.array(tie('v'), { maxLength: 5 }), fc.dictionary(key, tie('v'), { maxKeys: 5, noNullPrototype: true })),
})).v;

test('any value comes back the same', async () => {
  await fc.assert(fc.property(value, (v) => { assert.deepEqual(decode(encode(v)), v); }), { numRuns: 2000 });
});
test('the examples of RFC 8949 that we support', () => {
  const V: [unknown, string][] = [[0, '00'], [23, '17'], [24, '1818'], [1000, '1903e8'], [1000000, '1a000f4240'], [1000000000000, '1b000000e8d4a51000'], [-1, '20'], [-1000, '3903e7'],
    [1.1, 'fb3ff199999999999a'], [false, 'f4'], [true, 'f5'], [null, 'f6'], ['', '60'], ['IETF', '6449455446'], ['\u00fc', '62c3bc'], [un('01020304'), '4401020304'], [[1, [2, 3], [4, 5]], '8301820203820405'], [{ a: 1, b: [2, 3] }, 'a26161016162820203']];
  for (const [v, h] of V) { assert.equal(hex(encode(v)), h); assert.deepEqual(decode(un(h)), v); }
});
test('broken bytes are refused, whatever they are', async () => {
  for (const h of ['', '18', '62c3', '9f', 'c100', '00ff', 'a16161', 'a1010101', 'a2616101616102', '9b0000000100000000', 'a1695f5f70726f746f5f5fa0', '81'.repeat(100) + '00']) assert.throws(() => decode(un(h)), h);
  await fc.assert(fc.property(fc.uint8Array({ maxLength: 60 }), (b) => { try { decode(b); } catch (e) { assert.ok(e instanceof Error && !(e instanceof RangeError)); } }), { numRuns: 5000 });
});
test('a name that objects have already is a field like any other, and changes nothing outside its own object', () => {
  const got = decode(encode({ constructor: 1, prototype: { x: 2 }, toString: 3 })) as Record<string, unknown>;
  assert.deepEqual(Object.keys(got).sort(), ['constructor', 'prototype', 'toString']); assert.equal(Object.getPrototypeOf(got), Object.prototype);
  assert.equal({}.constructor, Object); assert.equal(typeof {}.toString, 'function'); assert.equal(({} as { x?: number }).x, undefined);
  assert.throws(() => decode(Uint8Array.from([0xa1, 0x69, ...new TextEncoder().encode('__proto__'), 0xa0])));
});
test('what cannot be written throws', () => {
  for (const v of [new Date(), new Map(), () => 1, Symbol('x'), 10n]) assert.throws(() => encode({ v }), /cannot be written/);
  assert.equal(hex(encode({ a: undefined })), 'a0');
});
test('a message must have exactly its own parts', () => {
  const ok = { items: [{ n: 1, box: new Uint8Array(302) }] };
  assert.ok(fits('push', ok)); assert.ok(isCall('push')); assert.ok(!isCall('toString'));
  for (const bad of [null, [], {}, { ...ok, clientExtensionResults: { prf: 1 } }, { items: [] }, { items: [{ n: -1, box: new Uint8Array(302) }] }, { items: [{ n: 1, box: 'x' }] }, { items: [{ n: 1, box: new Uint8Array(302), dev: 2 }] }]) assert.ok(!fits('push', bad), JSON.stringify(bad));
  assert.ok(!fits('erase', { sure: false }));
});
