// After the move to vidura.day (docs/moving.md): two settings have changed and nothing else. The passkey itself is tried in
// a real browser, in apps/front/test/move.mjs.
import { expect, test } from 'vitest';
import { signIn } from '@vidura/crypto';
import { call, newLife } from './client.ts';

test('a device signs in from the new address and from the old one, and from no other', async () => {
  const l = await newLife();              // made at the old address: client.ts signs for vidura-app.pages.dev
  const from = async (host: string) => {
    const { challenge } = await call('challenge', { vault: l.vault });
    return call('session', { vault: l.vault, member: l.phone.me, challenge: challenge!, sig: signIn(l.phone.h, host, l.vault, l.phone.me, challenge!) });
  };
  expect((await from('vidura.day')).token).toBeDefined();
  expect((await from('vidura-app.pages.dev')).token).toBeDefined();
  for (const host of ['www.vidura.day', 'x.vidura-app.pages.dev', 'vidura.day.example', '']) expect(await from(host)).toEqual({ no: 'proof' });
  expect((await call('pull', { after: 0, max: 0 }, l.phone.token)).head).toBe(0);     // a session begun before goes on
});
