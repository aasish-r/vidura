import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { files, page, site, unanswered } from '../build.ts';
import { pages } from '../pages.ts';
import { onRequest } from '../functions/v1/[[path]].ts';

const settings = readFileSync(new URL('../../../workers/vault/wrangler.jsonc', import.meta.url), 'utf8'), android = readFileSync(new URL('../android.json', import.meta.url), 'utf8');

/** Calls the function with stand-ins for the two Workers, and says what each was sent. */
async function pass(path: string, init: RequestInit = {}) {
  const got: { to: string; request: Request }[] = [];
  const worker = (to: string) => ({ fetch: async (r: Request | string, i?: RequestInit) => { got.push({ to, request: new Request(r, i) }); return new Response(`from ${to}`, { headers: { 'retry-after': '60' } }); } });
  const answer = await (onRequest as unknown as (c: object) => Promise<Response>)({ request: new Request(`https://vidura-app.pages.dev${path}`, init), env: { VAULT: worker('vault'), RELAY: worker('relay') } });
  return { answer, got };
}
const PRIVATE = { authorization: 'Bearer x', 'cf-connecting-ip': '2001:db8::1', 'x-forwarded-for': '2001:db8::1', 'user-agent': 'a browser', 'accept-language': 'hi', 'cf-ray': 'x', 'content-type': 'application/json' };

test('a question reaches the relay with its words and nothing about who asks', async () => {
  const { answer, got } = await pass('/v1/ask?who=me', { method: 'POST', body: '{"job":"understand"}', headers: PRIVATE });
  assert.equal(await answer.text(), 'from relay'); assert.equal(got.length, 1); assert.equal(got[0].to, 'relay');
  assert.deepEqual([...got[0].request.headers.keys()].sort(), ['content-length', 'content-type']);
  assert.equal(got[0].request.url, 'https://relay/v1/ask'); assert.equal(await got[0].request.text(), '{"job":"understand"}');
});
test('so do an answer about use and what somebody tells us, and only the sums carry the key that reads them', async () => {
  for (const path of ['/v1/count', '/v1/words', '/v1/sums']) {
    const { got } = await pass(path, { method: 'POST', body: '{}', headers: { ...PRIVATE, 'x-count': 'k' } });
    assert.deepEqual(got.map((g) => [g.to, g.request.url]), [['relay', `https://relay${path}`]]);
    assert.deepEqual([...got[0].request.headers.keys()].sort(), ['content-length', 'content-type', ...(path === '/v1/sums' ? ['x-count'] : [])]);
  }
});
test('everything else goes to the vault as it came', async () => {
  for (const path of ['/v1/push', '/v1/live', '/v1/ask/x', '/v1/']) {
    const { got } = await pass(path, { method: 'POST', body: 'b', headers: PRIVATE });
    assert.deepEqual(got.map((g) => g.to), ['vault'], path); assert.equal(got[0].request.headers.get('authorization'), 'Bearer x'); assert.equal(got[0].request.headers.get('cf-connecting-ip'), '2001:db8::1');
  }
});
test('answers are kept nowhere, framed nowhere and run nowhere', async () => {
  for (const path of ['/v1/ask', '/v1/pull']) {
    const h = (await pass(path, { method: 'POST', body: '{}' })).answer.headers;
    assert.deepEqual([h.get('cache-control'), h.get('x-content-type-options'), h.get('content-security-policy'), h.get('access-control-allow-origin')], ['no-store', 'nosniff', "default-src 'none'; frame-ancestors 'none'", null]);
  }
});
test('the phone app may call from its own page, and no other site may', async () => {
  const from = (origin: string, method = 'POST') => pass('/v1/pull', { method, ...(method === 'POST' ? { body: 'b' } : {}), headers: { origin } });
  const ok = (await from('https://localhost')).answer.headers;
  assert.equal(ok.get('access-control-allow-origin'), 'https://localhost'); assert.equal(ok.get('access-control-expose-headers'), 'retry-after'); assert.equal(ok.get('access-control-allow-credentials'), null);
  const ask = await from('https://localhost', 'OPTIONS'); assert.equal(ask.answer.status, 204); assert.equal(ask.got.length, 0); assert.equal(ask.answer.headers.get('access-control-allow-headers'), 'authorization, content-type, x-proof');
  for (const origin of ['http://localhost', 'https://localhost.example', 'https://localhost:8443', 'https://x.vidura-app.pages.dev', 'null']) {
    assert.equal((await from(origin)).answer.headers.get('access-control-allow-origin'), null, origin); assert.equal((await from(origin, 'OPTIONS')).answer.status, 403, origin);
  }
});
test('a Worker that was ended half-way is said so, in a form that the phone app can read', async () => {
  const ended = { fetch: async () => { throw new Error('exceeded'); } };
  for (const path of ['/v1/begin', '/v1/ask']) { const r = await (onRequest as unknown as (c: object) => Promise<Response>)({ request: new Request(`https://vidura-app.pages.dev${path}`, { method: 'POST', body: 'b', headers: { origin: 'https://localhost' } }), env: { VAULT: ended, RELAY: ended } }); assert.deepEqual([r.status, r.headers.get('access-control-allow-origin')], [502, 'https://localhost']); }
});

test('the files the address needs come from the settings', () => {
  const now = files(site(settings, android)), [host, also] = ['APP_HOST', 'ALSO_HOSTS'].map((n) => new RegExp(`"${n}": "([^"]*)"`).exec(settings)![1]);
  assert.deepEqual(JSON.parse(now['.well-known/webauthn']), { origins: [host, ...also.split(' ')].map((h) => `https://${h}`) }); assert.equal(host, 'vidura.day'); assert.equal(also, 'vidura-app.pages.dev', 'for as long as a passkey made there is in use');
  assert.deepEqual(JSON.parse(now['_routes.json']).include, ['/v1/*']);
  for (const part of ["default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "require-trusted-types-for 'script'", 'trusted-types vidura', "frame-ancestors 'none'", 'Referrer-Policy: no-referrer', 'Cross-Origin-Opener-Policy: same-origin', 'Cross-Origin-Resource-Policy: same-origin']) assert.ok(now._headers.includes(part), part);
  // Everything a page could ask for is off, but for the microphone and the passkeys. A new one is a decision.
  const on = /Permissions-Policy: (.*)/.exec(now._headers)![1].split(', ').filter((p) => !p.endsWith('=()'));
  assert.deepEqual(on, ['microphone=(self)', 'publickey-credentials-get=(self)', 'publickey-credentials-create=(self)']);
  for (const bad of ['unsafe-inline', "'unsafe-eval'", 'http:', '*.']) assert.ok(!now._headers.includes(bad), bad);
  assert.ok(now._headers.split('\n').every((l) => l.length < 2000), 'Pages takes 2,000 characters a line');
});
test('switched off, nothing of ours may speak to Google; switched on, one address may speak to Gmail, and every other rule stands there too', () => {
  const ID = '1234-abc.apps.googleusercontent.com', with1 = (mail: string) => site(settings, android, JSON.stringify({ mail })), off = files(site(settings, android)), on = files(with1(ID)); const ours = JSON.parse(readFileSync(new URL('../google.json', import.meta.url), 'utf8')) as { mail: string; app: boolean }; assert.match(ours.mail, /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/); assert.equal(ours.app, false, "the phone's app has no client at Google yet");
  assert.ok(!/google/i.test(off._headers + off._redirects) && !off._redirects.includes('/m ')); assert.ok(on._redirects.includes('/m / 200\n'));
  const rules = on._headers.split('\n\n').filter((r) => /google/i.test(r)); assert.equal(rules.length, 1); assert.match(rules[0], /^\/m\n {2}! Content-Security-Policy\n {2}Content-Security-Policy: /);
  const parts = (h: string) => /^ {2}Content-Security-Policy: (.*)$/m.exec(h)![1].split('; '), plain = parts(on._headers), there = parts(rules[0]); assert.deepEqual(there.filter((p) => !plain.includes(p)), ["connect-src 'self' https://gmail.googleapis.com https://oauth2.googleapis.com/revoke"]); assert.equal(there.length, plain.length);
  for (const bad of ['x" onload="', 'abc', `${ID}.evil.example`]) assert.throws(() => with1(bad)); const empty = '<meta name="google-mail" content="" />'; assert.equal(page(empty, ID, on['.well-known/webauthn'].includes('vidura.day') ? with1(ID).hosts[0] : ''), `<meta name="google-mail" content="${ID}" data-at="https://vidura.day" />`, 'the one address Google comes back to'); assert.equal(page(empty, '', 'vidura.day'), empty); assert.throws(() => page('<p>', ID, 'vidura.day'));
});
test('the servers of our tests answer for a file as Pages does', () => {
  const there = ['/index.html', '/privacy.html', '/404.html', '/sw.js', '/assets/a.js'], ask = (path: string) => pages(path, (f) => there.includes(f));
  assert.deepEqual(['/', '/i', '/link', '/privacy', '/sw.js', '/assets/a.js'].map((p) => ask(p).file), ['/index.html', '/index.html', '/index.html', '/privacy.html', '/sw.js', '/assets/a.js']);
  assert.deepEqual(['/index.html', '/index', '/privacy.html', '/404.html'].map((p) => ask(p).to), ['/', '/', '/privacy', '/404'], 'a page has one address, and every other name of it is sent on');
  for (const none of ['/nothing', '/nothing.html', '/assets/', '/assets/b.js']) assert.deepEqual(ask(none), {}, none);
});
test('every file the service worker asks for is answered under that very name, or the site is not put together', () => {
  const worker = (...names: string[]) => `var e=["./i","./link"],t=${JSON.stringify(names)};addEventListener("install",x)`, site = (...there: string[]) => (f: string) => there.includes(f);
  const all = worker('./assets/a.js', './icon.svg', './privacy'), there = ['/index.html', '/privacy.html', '/assets/a.js', '/icon.svg'];
  assert.deepEqual(unanswered(all, site(...there)), []);
  for (const [file, name] of [['/index.html', './'], ['/privacy.html', './privacy'], ['/assets/a.js', './assets/a.js']]) assert.deepEqual(unanswered(all, site(...there.filter((f) => f !== file))), [name]);
  assert.deepEqual(unanswered(worker('./privacy', './privacy.html'), site(...there)), ['./privacy.html'], 'a name that is sent on is no answer');
  assert.throws(() => unanswered('var t=[]', site(...there)), /was not found/);
});
test('going back is the same two settings the other way round: each address still lets the other use its passkeys', () => {
  const back = settings.replace(/"APP_HOST": "[^"]+"/, '"APP_HOST": "vidura-app.pages.dev"').replace(/"ALSO_HOSTS": "[^"]*"/, '"ALSO_HOSTS": "vidura.day"');
  assert.deepEqual(JSON.parse(files(site(back, android))['.well-known/webauthn']), { origins: ['https://vidura-app.pages.dev', 'https://vidura.day'] });
  // Nobody is ever sent on from one address to the other: a passkey's file has to answer at its own.
  for (const s of [settings, back]) for (const line of files(site(s, android))._redirects.trim().split('\n')) assert.match(line, /^\/\w+ \/ 200$/);
});
test('the phone app is named only with a whole certificate', () => {
  const cert = Array.from({ length: 32 }, () => 'AB').join(':'), with1 = (c: string) => JSON.stringify({ package: 'day.vidura.app', certs: [c] });
  assert.equal(files(site(settings, JSON.stringify({ package: 'day.vidura.app', certs: [] })))['.well-known/assetlinks.json'], '[]');
  const [link] = JSON.parse(files(site(settings, with1(cert)))['.well-known/assetlinks.json']);
  assert.equal(link.target.package_name, 'day.vidura.app'); assert.deepEqual(link.target.sha256_cert_fingerprints, [cert]); assert.ok(link.relation.includes('delegate_permission/common.get_login_creds'));
  for (const bad of ['', 'AB:CD', cert.toLowerCase(), `${cert}:AB`]) assert.throws(() => site(settings, with1(bad)));
  assert.throws(() => site(settings.replace(/"APP_HOST": "[^"]+"/, '"APP_HOST": "https://vidura.day"'), android));
});
