// The move from vidura-app.pages.dev to vidura.day, in real Chromium with a virtual authenticator. Both names lead to a server
// on this machine that serves exactly what build.ts makes from the moved settings, so nothing reaches the real addresses.
//   node move.mjs <folder with key.pem and cert.pem>       Runs in GitHub Actions (move.yml).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import net from 'node:net';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { PRF_INPUT } from '@vidura/crypto';
import { files, site } from '../build.ts';
import { HEADERS } from '../policy.ts';

const OLD = 'vidura-app.pages.dev', NEW = 'vidura.day', PREVIEW = `x.${OLD}`, STRANGER = 'stranger.example', dir = process.argv[2];
const settings = readFileSync(new URL('../../../workers/vault/wrangler.jsonc', import.meta.url), 'utf8'), android = readFileSync(new URL('../android.json', import.meta.url), 'utf8');
const set = (host, also) => files(site(settings.replace(/"APP_HOST": "[^"]+"/, `"APP_HOST": "${host}"`).replace(/"ALSO_HOSTS": "[^"]*"/, `"ALSO_HOSTS": "${also}"`), android));
// `after` is what stands in the settings now, whatever that is: the run says whether it moves anybody.
const before = set(OLD, ''), after = files(site(settings, android)), back = set(OLD, NEW), hosts = site(settings, android).hosts;
/** The app's own way to a passkey, as the page has it. */
const { outputFiles: [{ text: ours }] } = await build({ stdin: { resolveDir: import.meta.dirname, contents: "export { phoneHere } from '@vidura/phone/here';" }, bundle: true, format: 'esm', write: false, target: 'es2024', logLevel: 'error' });
let served = before;
const server = createServer({ key: readFileSync(`${dir}/key.pem`), cert: readFileSync(`${dir}/cert.pem`) }, (req, res) => {
  const host = req.headers.host.split(':')[0], file = [OLD, NEW].includes(host) ? served[req.url.slice(1)] : undefined;
  if (req.url === '/ours.js') { res.writeHead(200, { ...HEADERS, 'content-type': 'text/javascript' }); res.end(ours); return; }
  res.writeHead(200, { ...HEADERS, 'content-type': file ? 'application/json' : 'text/html' });
  res.end(file ?? '<!doctype html><title>t</title>');
}).listen(8444, '127.0.0.1');
// A machine may make its browser ask a proxy for everything. The rule below sends that here as well, so this door also understands a proxy's first line, and every name still ends at our own server.
const door = net.createServer((from) => {
  from.on('error', () => {}); from.once('data', (first) => {
    const asked = first.toString('latin1').startsWith('CONNECT '), to = net.connect(8444, '127.0.0.1'); to.on('error', () => from.destroy());
    if (asked) from.write('HTTP/1.1 200 OK\r\n\r\n'); else to.write(first);
    from.pipe(to).pipe(from);
  });
}).listen(8443, '127.0.0.1');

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
/** The same through the app's own code: `get` as somebody who comes in, or `create`. Which address answered, and the two values. */
const app = (how) => page.evaluate(async ([how, hosts, input]) => {
  const { passkeys } = await (await import('/ours.js')).phoneHere(location.hostname, hosts), ask = { vault: new Uint8Array(input.first), sealed: new Uint8Array(input.second) };
  const r = how === 'get' ? await passkeys.get(ask, true) : await passkeys.create(crypto.getRandomValues(new Uint8Array(32)), ask);
  return r && [r.host, r.prf ? [r.prf.vault, r.prf.sealed].map((x) => [...x].join()).join(' ') : 'no values'];
}, [how, hosts, input]);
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
assert.deepEqual(await app('get'), [OLD, lock]); step('and so does the app itself, for somebody who comes in at vidura.day with nothing but the old passkey');
await at(OLD);
assert.equal(await passkey('get', OLD), lock); assert.deepEqual(await app('get'), [OLD, lock]); step('and the old address still works');
served = back; await at(NEW); assert.deepEqual(await app('get'), [OLD, lock]); step('with the settings turned back, both go on');
served = after;
await at(NEW);
await passkey('create', NEW);
const own = await passkey('get', NEW);
assert.match(own, /^\d+,/); assert.notEqual(own, lock); step('a second passkey, for the new address, has values of its own');
assert.deepEqual(await app('get'), [NEW, own]); step('and the app takes that one from then on');
await at(STRANGER);
assert.equal(await passkey('get', OLD), 'SecurityError'); step('another site may not use it');
/** How often the app opened a sheet, and what came of it. */
const sheets = () => page.evaluate(async ([hosts, input]) => {
  let n = 0; for (const k of ['get', 'create']) { const real = navigator.credentials[k].bind(navigator.credentials); navigator.credentials[k] = (...a) => { n++; return real(...a); }; }
  const { passkeys } = await (await import('/ours.js')).phoneHere(location.hostname, hosts), ask = { vault: new Uint8Array(input.first), sealed: new Uint8Array(input.second) };
  const got = await passkeys.get(ask, true), made = await passkeys.create(new Uint8Array(32), ask).then(() => 'made', () => 'refused'); return [n, got, made];
}, [hosts, input]);
assert.deepEqual(await sheets(), [0, null, 'refused']); step('and our own page, served from there, opens no sheet');
await at(PREVIEW);
assert.equal(await passkey('get', OLD), lock); step('a preview below the old address CAN use it, which is why there must never be one');
assert.deepEqual(await sheets(), [0, null, 'refused']); step('our own page opens no sheet there either');
await browser.close(); door.close(); server.close();
