import assert from 'node:assert/strict';
import test from 'node:test';
import jsqr from 'jsqr';
import { MOST, qr, squares } from '../src/qr.ts';

/** Drawn as a camera would see it, and read by a reader that we did not write. */
function read(words: string): string | undefined {
  const dark = squares(words), by = 4, side = (dark.length + 8) * by, seen = new Uint8ClampedArray(side * side * 4).fill(255);
  dark.forEach((row, y) => { row.forEach((on, x) => { if (on) for (let j = 0; j < by; j++) for (let i = 0; i < by; i++) seen.fill(0, (((y + 4) * by + j) * side + (x + 4) * by + i) * 4, (((y + 4) * by + j) * side + (x + 4) * by + i) * 4 + 3); }); });
  return (jsqr as unknown as { default?: typeof jsqr } & typeof jsqr)(seen, side, side)?.data;
}
test('the code on the screen is read back as the link, whatever its secret', () => {
  for (let i = 0; i < 40; i++) { const link = `https://vidura.example.org/link#${Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url')}`; assert.equal(read(link), link); }
  for (const words of ['', 'x', 'y'.repeat(106)]) assert.equal(read(words), words);
  assert.throws(() => squares('y'.repeat(231))); assert.equal(qr('x').size, 45);
});
test('a longer link, as a group has it, takes a larger code, up to the largest there is, in any script', () => {
  const secret = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
  for (const [from, name] of [['Meera', 'Flat 402'], ['Arjun', 'The whole family and the neighbours'], ['मीरा', 'हमारा परिवार']]) for (let i = 0; i < 6; i++) { const link = `https://vidura.day/with#${secret()}.${Buffer.from(JSON.stringify([from, name, i])).toString('base64url')}`; assert.equal(read(link), link); }
  for (let n = 100; n <= MOST; n++) { const words = secret().repeat(6).slice(0, n); assert.equal(read(words), words, `${n} bytes`); }
});
