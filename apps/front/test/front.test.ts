import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { files, offering, page, privacy, site, TEST_CERTIFICATE, theApp, unanswered } from '../build.ts';
import { AT_CALENDAR, AT_MAIL, AT_WAY, HEADERS } from '../policy.ts';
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
test('a question as long as the relay takes goes through, and a longer one does not', async () => {
  const fits = await pass('/v1/ask', { method: 'POST', body: 'x'.repeat(64_000) }); assert.equal(fits.answer.status, 200); assert.equal((await fits.got[0].request.text()).length, 64_000);
  const told = await pass('/v1/ask', { method: 'POST', body: 'x', headers: { 'content-length': '99000000' } }); assert.equal(told.answer.status, 413); assert.equal(told.got.length, 0);
  let given = 0; const body = new ReadableStream({ pull(c) { given += 10_000; c.enqueue(new Uint8Array(10_000)); } }), endless = await pass('/v1/ask', { method: 'POST', body, duplex: 'half' } as RequestInit); assert.equal(endless.answer.status, 413); assert.equal(endless.got.length, 0); assert.ok(given <= 100_000, String(given));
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
test('mail switched off, nothing of ours may speak to Gmail; switched on, one address may, and every other rule stands there too', () => {
  const ID = '1234-abc.apps.googleusercontent.com', with1 = (mail: string) => site(settings, android, JSON.stringify({ mail, for: 'try' })), off = files(site(settings, android)), on = files(with1(ID)), html = '<meta name="google-calendar" content="" /><meta name="google-way" content="" /><meta name="google-mail" content="" />';
  assert.doesNotMatch(off._headers + off._redirects, /google|\/m\b/); assert.ok(on._redirects.includes('/m / 200\n')); assert.doesNotMatch(on._redirects, /\/(?:calendar|g)\b/, 'each has a switch of its own'); assert.equal(page(html, {}, 'vidura.day'), html);
  const rules = on._headers.split('\n\n').filter((r) => /google/i.test(r)); assert.equal(rules.length, 1); assert.match(rules[0], /^\/m\n {2}! Content-Security-Policy\n {2}Content-Security-Policy: /); assert.match(rules[0], /no-store/);
  const plain = HEADERS['Content-Security-Policy'].split('; '), there = AT_MAIL.split('; '); assert.ok(rules[0].includes(AT_MAIL)); assert.deepEqual(there.filter((x) => !plain.includes(x)), ["connect-src 'self' https://gmail.googleapis.com https://oauth2.googleapis.com/revoke"]); assert.equal(there.length, plain.length);
  for (const bad of ['x" onload="', 'abc', `${ID}.evil.example`]) assert.throws(() => with1(bad)); assert.ok(page(html, { mail: ID }, with1(ID).hosts[0]).endsWith(`<meta name="google-mail" content="${ID}" data-at="https://vidura.day" />`), 'the one address Google comes back to'); assert.throws(() => page('<p>', { mail: ID }, 'vidura.day'));
});
test('the page about privacy speaks of bank mail where it can be read, and only there', () => {
  const html = readFileSync(new URL('../../web/privacy.html', import.meta.url), 'utf8'), off = privacy(html, {}), on = privacy(html, { mail: 'x' }); assert.doesNotMatch(off, /bank mail|Gmail/); assert.match(on, /<h2>If you let it read your bank mail<\/h2>/); assert.doesNotMatch(on, /Your calendar at Google|data-when|hidden>/);
  for (const x of ['whole mailbox', 'never reach our server or a model', 'given back to Google']) assert.ok(on.includes(x), x);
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
const CERT = Array.from({ length: 32 }, () => 'AB').join(':'), APP = { number: 512, sha256: 'a'.repeat(64) }, named = (certs: string[], app: unknown) => JSON.stringify({ package: 'day.vidura.app', certs, app });
test('the site refuses the certificate of the test key, whose key is no secret', () => {
  const listed = /^SHA256: (.*)$/m.exec(readFileSync(new URL('../../android/signed-by.txt', import.meta.url), 'utf8'))?.[1]; assert.equal(listed, TEST_CERTIFICATE, 'the two places name one test key');
  for (const certs of [[TEST_CERTIFICATE], [CERT, TEST_CERTIFICATE]]) for (const app of [null, APP]) assert.throws(() => site(settings, named(certs, app)), /test key/);
});
test('the final certificate is the one that the owner sent on 31 December 2026, and no other stands beside it', () => {
  // A new one is a new app for everybody: docs/when-it-goes-wrong.md, "The signing key of the phone app".
  assert.deepEqual((JSON.parse(android) as { certs: string[] }).certs, ['11:E2:D0:F5:D8:31:0F:B0:4C:6F:CD:6D:05:A4:CD:1F:A1:2D:40:18:D9:11:2B:74:60:7B:3D:82:80:DC:B2:6D']);
});
test('the phone app is offered only when it is named whole, with the certificate that signed it', () => {
  const html = '<meta name="phone-app" content="" />', at = (certs: string[], app: unknown) => site(settings, named(certs, app));
  for (const bad of [{ number: 0, sha256: APP.sha256 }, { number: 1.5, sha256: APP.sha256 }, { number: '512', sha256: APP.sha256 }, { number: 512 }, { number: 512, sha256: 'A'.repeat(64) }]) assert.throws(() => at([CERT], bad));
  assert.throws(() => at([], APP), /certificate/);
  const off = at([CERT], null), on = at([CERT], APP);
  assert.equal(offering(html, off.android.app), html); assert.equal(offering(html, on.android.app), '<meta name="phone-app" content="512" />'); assert.throws(() => offering('', APP));
  assert.equal(files(off)['phone-app.json'], '{"number":0}'); assert.equal(files(on)['phone-app.json'], '{"number":512}'); assert.doesNotMatch(files(off)._headers, /vidura\.apk/);
  const rules = files(on)._headers.split(/\n(?=\/)/), rule = (p: string) => rules.find((r) => r.startsWith(`${p}\n`)) ?? '';
  assert.match(rule('/vidura.apk'), /android\.package-archive/); assert.match(rule('/vidura.apk'), /no-cache/); assert.match(rule('/phone-app.json'), /Allow-Origin: https:\/\/localhost\n/); assert.equal(files(on)._headers.split('Allow-Origin').length, 2, 'the phone app may read the one number and nothing else');
});
test('the app that lies there is the one that was named, or the site that goes online is not built', () => {
  const folder = mkdtempSync(join(tmpdir(), 'app-')), file = join(folder, 'vidura.apk');
  try {
    const app = { number: 512, sha256: createHash('sha256').update('the app').digest('hex') };
    assert.equal(theApp(null, file, true), null); assert.equal(theApp(app, file, false), null, 'a trial without the file offers nothing'); assert.throws(() => theApp(app, file, true), /not here/);
    writeFileSync(file, 'another'); for (const whole of [true, false]) assert.throws(() => theApp(app, file, whole), /not the app/); writeFileSync(file, 'the app'); assert.equal(theApp(app, file, true), app);
  } finally { rmSync(folder, { recursive: true, force: true }); }
  const deploy = readFileSync(new URL('../../../.github/workflows/deploy.yml', import.meta.url), 'utf8'); assert.match(deploy, /- run: apps\/front\/fetch-app\.sh\n\s+- run: npm run build --workspace apps\/front\n\s+env: \{ WHOLE: 'yes' \}/);
});
test('friends get the app only when it signs in through the browser: Google knows the final certificate in the project for mail alone', () => {
  const { app } = JSON.parse(android) as { app: unknown }; if (app) assert.ok(existsSync(new URL('../../android/app/src/main/java/day/vidura/app/Way.kt', import.meta.url)), 'docs/google.md, "The signing key comes first"');
});
test('one empty setting is the switch for Google’s calendar: off, there is no address, no wider policy and no id in the page', () => {
  const ID = '1234-abc.apps.googleusercontent.com', made = (calendar: string) => files(site(settings, android, JSON.stringify({ calendar, for: 'try' }))), off = made(''), on = made(ID), html = '<meta name="google-calendar" content="" /><meta name="google-way" content="" /><meta name="google-mail" content="" />';
  assert.deepEqual(files(site(settings, android)), off); assert.doesNotMatch(off._headers + off._redirects, /google|\/calendar\b|\/g\b/); assert.equal(page(html, {}, 'vidura.day'), html);
  assert.match(on._redirects, /^\/calendar \/ 200$/m); assert.match(page(html, { calendar: ID }, 'vidura.day'), /data-at="https:\/\/vidura\.day"/); assert.match(page(html, { calendar: ID }, 'vidura.day'), /data-for="try"/); assert.match(page(html, { calendar: ID, calendarFor: 'all' }, 'vidura.day'), /data-for="all"/); assert.throws(() => site(settings, android, JSON.stringify({ calendar: ID }))); assert.throws(() => site(settings, android, JSON.stringify({ calendar: ID, for: 'everybody' })));
  for (const bad of ['x', `${ID}" onload="x`, 'https://evil.example']) assert.throws(() => made(bad));
  const rule = on._headers.split('\n/').find((x) => x.startsWith('calendar\n'))!; assert.match(rule, /! Content-Security-Policy/); assert.match(rule, /no-store/); assert.equal(on._headers.split('googleapis').length, 3, 'at /calendar and nowhere else');
});
test('at /calendar the page may ask Google at two addresses and do nothing else that it may not do elsewhere', () => {
  const parts = (p: string) => new Map(p.split('; ').map((x) => [x.split(' ')[0], x])), a = parts(HEADERS['Content-Security-Policy']), b = parts(AT_CALENDAR); assert.deepEqual([...b.keys()], [...a.keys()]);
  for (const [k, v] of b) assert.equal(v, k === 'connect-src' ? "connect-src 'self' https://www.googleapis.com/calendar/v3/calendars/primary/events https://oauth2.googleapis.com/revoke" : a.get(k));
});
test('the page about privacy names Google where a calendar can be read, and only there', () => {
  const html = readFileSync(new URL('../../web/privacy.html', import.meta.url), 'utf8'), off = privacy(html, {}), on = privacy(html, { calendar: 'x' }); assert.doesNotMatch(off, /Your calendar at Google|data-when/); assert.match(on, /<h2>Your calendar at Google<\/h2>/); assert.doesNotMatch(on, /data-when|hidden>/);
  for (const x of [off, on]) assert.match(x, /What goes to a model/); assert.throws(() => privacy('<p>', {})); for (const x of ['before you say yes on Google', 'only what you have accepted', 'does not go to an AI model', 'kept nowhere']) assert.ok(on.includes(x), x);
});
test('what is deployed today: Google is the way in (issue 171)', () => { const { way } = JSON.parse(readFileSync(new URL('../google.json', import.meta.url), 'utf8')); assert.equal(way, '466128532518-vh2a97reb57mun9kbl07ivjpsog3au91.apps.googleusercontent.com'); });
test('the way in with a Google account: one setting opens /g, there the files of the Drive alone, and the page about privacy says what it means', () => {
  const ID = '1234-abc.apps.googleusercontent.com', on = files(site(settings, android, JSON.stringify({ way: ID, for: 'try' }))), html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8'), told = readFileSync(new URL('../../web/privacy.html', import.meta.url), 'utf8');
  assert.match(on._redirects, /^\/g \/ 200$/m);
  // Google's answer for the phone's app has an address of its own. A browser that is given it opens the page, and that page may do nothing it may not do elsewhere: it cannot speak to the Drive.
  assert.match(on._redirects, /^\/ga \/ 200$/m); assert.match(on._headers, /^\/ga\n {2}Cache-Control: no-store\n(?! )/m); const made = page(html, { way: ID }, 'vidura.day'); assert.match(made, new RegExp(`name="google-way" content="${ID}" data-at="https://vidura.day"`)); assert.match(made, /name="google-calendar" content=""/);
  assert.match(AT_WAY, /connect-src 'self' https:\/\/www\.googleapis\.com\/drive\/v3\/files https:\/\/www\.googleapis\.com\/drive\/v3\/files\/ https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files;/); assert.doesNotMatch(on._headers + on._redirects, /calendar/);
  assert.match(privacy(told, { way: ID }), /Whoever gets into your Google account gets into Vidura, and without that account your records cannot be opened\./); assert.doesNotMatch(privacy(told, {}), /gets into Vidura|data-(?:when|unless)/);
  // Nobody is told of a passkey of theirs, or of a key on paper, where neither is offered; and without Google both stand there as before.
  assert.doesNotMatch(privacy(told, { way: ID }), /your (?:passkey|key on paper|paper key)|data-(?:when|unless)/); assert.match(privacy(told, {}), /each time, your passkey or your key on paper opens it/); assert.match(privacy(told, {}), /The keys stay with your devices, your passkey and your paper key/);
});
test('what is deployed today holds the owner’s client id for the calendar, and offers it to everybody in a browser (the lead, 27 December 2026)', () => {
  const now = readFileSync(new URL('../google.json', import.meta.url), 'utf8'), { calendar, for: whom } = JSON.parse(now) as { calendar: string; for: string }; assert.match(calendar, /^457833672633-/); assert.equal(whom, 'all');
  assert.match(page('<meta name="google-calendar" content="" /><meta name="google-way" content="" /><meta name="google-mail" content="" />', site(settings, android, now), site(settings, android, now).hosts[0]), /data-at="https:\/\/vidura\.day" data-for="all"/);
});
test('what is deployed today offers the mail of banks to everybody in a browser (the owner, 27 December 2026), and in the phone app since 31 December (the owner: "Yes swap and switch on")', () => {
  const now = readFileSync(new URL('../google.json', import.meta.url), 'utf8'), { mail, app } = JSON.parse(now) as { mail: string; app: boolean }; assert.match(mail, /^41822090562-/);
  assert.equal(app, true, 'the app asks for mail in the project for mail, and signs in with the web client of the other one (decision 247)'); assert.notEqual(mail.split('-')[0], (JSON.parse(now) as { way: string }).way.split('-')[0], 'mail and the way in are two projects');
  const f = files(site(settings, android, now)); assert.match(f._headers, /\/m\n {2}! Content-Security-Policy\n.*gmail\.googleapis\.com/); assert.match(f._redirects, /^\/m \/ 200$/m);
});
