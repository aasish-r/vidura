// The move from vidura-app.pages.dev to vidura.day, in real Chromium with a virtual authenticator. Both names lead to a server
// on this machine that serves exactly what build.ts makes from the moved settings, so nothing reaches the real addresses.
//   node move.mjs <folder with key.pem and cert.pem>       Runs in GitHub Actions (move.yml).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { chromium } from 'playwright';
import { PRF_INPUT } from '@vidura/crypto';
import { files, site } from '../build.ts';
import { HEADERS } from '../policy.ts';

const OLD = 'vidura-app.pages.dev', NEW = 'vidura.day', PREVIEW = `x.${OLD}`, STRANGER = 'stranger.example', dir = process.argv[2];
const settings = readFileSync(new URL('../../../workers/vault/wrangler.jsonc', import.meta.url), 'utf8'), android = readFileSync(new URL('../android.json', import.meta.url), 'utf8');
const before = files(site(settings, android)), after = files(site(settings.replace(/"APP_HOST": "[^"]+"/, `"APP_HOST": "${NEW}"`).replace(/"ALSO_HOSTS": "[^"]*"/, `"ALSO_HOSTS": "${OLD}"`), android));
let served = before;
const server = createServer({ key: readFileSync(`${dir}/key.pem`), cert: readFileSync(`${dir}/cert.pem`) }, (req, res) => {
  const host = req.headers.host.split(':')[0], file = [OLD, NEW].includes(host) ? served[req.url.slice(1)] : undefined;
  res.writeHead(200, { ...HEADERS, 'content-type': file ? 'application/json' : 'text/html' });
  res.end(file ?? '<!doctype html><title>t</title>');
}).listen(8443);

const browser = await chromium.launch({ args: ['--ignore-certificate-errors', '--host-resolver-rules=MAP * 127.0.0.1:8443'] });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage(), cdp = await page.context().newCDPSession(page);
await cdp.send('WebAuthn.enable');
await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true } });

const input = { first: [...PRF_INPUT.vault], second: [...PRF_INPUT.sealed] };
/** Makes or uses a passkey for `rpId` on the page that is open. The two unlocking values as text, or the error's name. */
const passkey = (how, rpId) => page.evaluate(async ([how, rpId, input]) => {
  const extensions = { prf: { eval: { first: new Uint8Array(input.first), second: new Uint8Array(input.second) } } }, challenge = crypto.getRandomValues(new Uint8Array(32));
  try {
    const c = how === 'get' ? await navigator.credentials.get({ publicKey: { rpId, challenge, userVerification: 'required', extensions } })
      : await navigator.credentials.create({ publicKey: { rp: { id: rpId, name: 'Vidura' }, user: { id: crypto.getRandomValues(new Uint8Array(32)), name: 'Vidura', displayName: 'Vidura' }, challenge,
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }], authenticatorSelection: { residentKey: 'required', userVerification: 'required' }, extensions } });
    const v = c.getClientExtensionResults().prf?.results;
    return v ? [v.first, v.second].map((x) => [...new Uint8Array(x)].join()).join(' ') : 'no values';
  } catch (e) { return e.name; }
}, [how, rpId, input]);
const at = (host) => page.goto(`https://${host}/`);
const step = (name) => process.stdout.write(`ok  ${name}\n`);

await at(OLD);
await passkey('create', OLD);
const lock = await passkey('get', OLD);
assert.match(lock, /^\d+(,\d+){31} \d+(,\d+){31}$/); step('a passkey made at the old address gives its two values');
await at(NEW);
assert.equal(await passkey('get', OLD), 'SecurityError'); step('before the move, vidura.day may not use it');
served = after;
await at(NEW);
assert.equal(await passkey('get', OLD), lock); step('after the move, vidura.day gets the same two values from it');
await at(OLD);
assert.equal(await passkey('get', OLD), lock); step('and the old address still works');
await at(NEW);
await passkey('create', NEW);
const own = await passkey('get', NEW);
assert.match(own, /^\d+,/); assert.notEqual(own, lock); step('a second passkey, for the new address, has values of its own');
await at(STRANGER);
assert.equal(await passkey('get', OLD), 'SecurityError'); step('another site may not use it');
await at(PREVIEW);
assert.equal(await passkey('get', OLD), lock); step('a preview below the old address CAN use it, which is why there must never be one');
await browser.close(); server.close();
