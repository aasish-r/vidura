// Does the check of a server hear a ring? The same sender as on the server, with a key made for this one run, and Mozilla's real service. `node workers/maker.mjs`
import assert from 'node:assert/strict';
import { lockPush } from '../packages/sync/src/push-lock.ts';
import { aBrowser } from './a-browser.ts';
import { pushKey, sendPush } from './vault/src/webpush.ts';

const env = async () => ({ VAPID: JSON.stringify(await crypto.subtle.exportKey('jwk', (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])).privateKey)), APP_HOST: 'vidura.day' });
const ours = await env(), b = await aBrowser(pushKey(ours)), box = async (words) => (await lockPush(words, b)).buffer;
assert.equal(await sendPush(await env(), b.url, await box('signed with another key'), Date.now()), 'no', 'a place takes nothing that is signed with another key');
assert.equal(await sendPush(ours, b.url, await box('made up for a test'), Date.now()), 'sent'); assert.equal(await b.next(20_000), 'made up for a test'); b.close();
process.stdout.write(`YES  ${new URL(b.url).host} takes what our server signs, and it was opened here\n`);
