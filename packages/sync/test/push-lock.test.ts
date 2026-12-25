import assert from 'node:assert/strict';
import { test } from 'node:test';
import { b64, unb64 } from '@vidura/crypto';
import { lockPush, PUSH_TEXT } from '../src/push-lock.ts';

const CURVE = { name: 'ECDH', namedCurve: 'P-256' } as const;
/** The example of RFC 8291, appendix A. */
const RFC = { text: 'When I grow up, I want to be a watermelon', mine: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', pub: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', key: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg', salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  out: 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN' };
test('locked as the standard says, byte for byte', async () => {
  const p = unb64(RFC.pub), jwk = { kty: 'EC', crv: 'P-256', x: b64(p.slice(1, 33)), y: b64(p.slice(33)) }, pair = { privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: RFC.mine }, CURVE, false, ['deriveBits']), publicKey: await crypto.subtle.importKey('jwk', jwk, CURVE, true, []) };
  assert.equal(b64(await lockPush(RFC.text, { key: unb64(RFC.key), auth: unb64(RFC.auth) }, RFC.text.length, { salt: unb64(RFC.salt), pair })), RFC.out);
});
test('every ring is equally long, is never the same twice, and one that is too long is not cut', async () => {
  const to = { key: unb64(RFC.key), auth: unb64(RFC.auth) }, [a, b, c] = await Promise.all(['Tablet, 08:00', 'Tablet, 08:00', 'A reminder, 18:00, and more words than that'].map((x) => lockPush(x, to)));
  assert.equal(a.length, b.length); assert.equal(a.length, c.length); assert.notDeepEqual(a, b); await assert.rejects(lockPush('x'.repeat(PUSH_TEXT + 1), to), RangeError);
});
