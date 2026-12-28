// The stage for the people of docs/personas. An agent that plays one of them sees a picture and hears what a screen reader hears, and nothing else.
//   node evals/personas/stage.mjs open kabir            their own small world on this machine, with a stand-in for the model. Needs `vite build` in apps/web
//        --laptop      at a computer      --at https://… --invite CODE   the real address, one day only, because no clock there can be moved
//        --model http://…  what the relay asks a model goes there and not to the stand-in. Only play.mjs does that
//   node evals/personas/stage.mjs close kabir           forgets everything through the app, sees that it is gone, takes all down, and writes the page of results
// `open` stays until it is closed. It prints the folder in which the agent has to sit: see README.md.
import { spawn } from 'node:child_process';
import { createDecipheriv, createECDH, hkdfSync, randomBytes } from 'node:crypto';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import jsQR from 'jsqr';
import { LAPTOP, later, missing, moment, PEOPLE, SECOND, self, shows, WITH } from './people.mjs';

const here = import.meta.dirname, root = path.resolve(here, '../..'), [what, name, ...more] = process.argv.slice(2), flag = (f) => { const i = more.indexOf(`--${f}`); return i < 0 ? undefined : more[i + 1] ?? true; };
if (!['open', 'close'].includes(what) || !Object.hasOwn(PEOPLE, name ?? '')) { console.log(`open or close, and one of: ${Object.keys(PEOPLE).join(' ')}`); process.exit(1); }
const laptop = more.includes('--laptop'), address = path.join(tmpdir(), `vidura-persona-${name}.sock`);
const ask = (words) => new Promise((yes, no) => { const q = http.request({ socketPath: address, method: 'POST' }, (r) => { let t = ''; r.on('data', (d) => { t += d; }); r.on('end', () => yes({ ok: r.statusCode === 200, text: t })); }); q.on('error', no); q.end(JSON.stringify(words)); });
if (what === 'close') { const r = await ask(['close!']).catch(() => ({ ok: false, text: `${name} is not on the stage.` })); console.log(r.text); process.exit(r.ok ? 0 : 1); }
if (await ask(['clock']).then(() => true, () => false)) { console.log(`${name} is on the stage already. Close first.`); process.exit(1); }

const who = { ...PEOPLE[name], ...(laptop ? LAPTOP : {}), ...(process.env.FILM ? { size: { width: 390, height: 844 } } : {}) }, away = flag('at'), wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const out = path.join(here, 'out', `${new Date().toISOString().slice(0, 16).replaceAll(':', '')}-${name}-simulated`), room = mkdtempSync(path.join(tmpdir(), `room-${name}-`)); mkdirSync(path.join(room, 'pictures')); mkdirSync(path.join(out, 'evenings'), { recursive: true });
writeFileSync(path.join(room, 'me.md'), self(readFileSync(path.join(root, 'docs/personas', `${name}.md`), 'utf8'))); copyFileSync(path.join(here, 'brief.md'), path.join(room, 'how.md'));
writeFileSync(path.join(room, 'phone'), `#!/usr/bin/env node
const q = require('node:http').request({ socketPath: ${JSON.stringify(address)}, method: 'POST' }, (r) => { r.pipe(process.stdout); r.on('end', () => { process.exitCode = r.statusCode === 200 ? 0 : 1; }); });
q.on('error', () => { console.log('The phone is off.'); process.exitCode = 1; }); q.end(JSON.stringify(process.argv.slice(2)));
`); chmodSync(path.join(room, 'phone'), 0o755); writeFileSync(path.join(room, 'package.json'), '{"type":"commonjs"}');

// ---- their world ----

let world, base; const control = async (n, m = '') => { const r = await fetch(`http://localhost:${base + 10}/${n}/${encodeURIComponent(m)}`); if (!r.ok) throw new Error(await r.text()); return r.json(); };
let site, invite, ahead = 0;
/** Google is the one way in, as online. `--before`: with the ways from before it, which are still in the app and switched off. */
const google = !more.includes('--before'), APP = '1234-stage.apps.googleusercontent.com';
if (away) { site = away.replace(/\/$/, ''); invite = process.env.INVITE; if (!invite || !process.env.LIVE) { console.log('At a real address everybody needs an invite of their own, in INVITE and not on the line, where it would be seen; and LIVE, a folder outside the repository that all who play at once share.'); process.exit(1); } } else {
  if (!existsSync(path.join(root, 'apps/web/dist/index.html'))) { console.log('Build it first: cd apps/web && npx vite build'); process.exit(1); }
  base = 4300 + 20 * Object.keys(PEOPLE).indexOf(name);
  world = spawn('node', ['e2e/world/world.mjs'], { cwd: path.join(root, 'apps/web'), env: { ...process.env, WORLD: `${base}`, ...(flag('model') ? { MODEL: flag('model') } : {}) }, stdio: 'ignore' });
  world.on('exit', (code) => { if (code) console.log(`Their world ended by itself (${code}).`); });
  for (let i = 0; ; i++) { if (await control('ready').then(() => true, () => false)) break; if (i > 120 || world.exitCode !== null) { console.log('Their world did not start.'); process.exit(1); } await wait(500); }
  site = `http://localhost:${base + 11}`; ahead = moment(who.opens, who.zone) - Date.now(); await control('ahead', ahead); invite = await control('invite', who.code ?? ''); if (google) await control('google', APP);
}
const now = () => Date.now() + ahead;
/** At a real address the model is real as well. So many questions may go to it for each person, a try that is repeated counted too, and none once the service rests: then everybody stops. What stands here is kept in a file, so that a stage that fell over can still go back and forget what it began. */
const MOST = Number(process.env.QUESTIONS ?? 12), SAY = Number(process.env.SENTENCES ?? Infinity), mine = away && path.join(process.env.LIVE, `${name}.json`), rests = away && path.join(process.env.LIVE, 'rests'), held_ = mine && existsSync(mine) ? JSON.parse(readFileSync(mine, 'utf8')) : { asked: 0, folder: [] };
const keepLive = () => { if (mine) writeFileSync(mine, JSON.stringify({ asked: held_.asked, folder: [...folder] }), { mode: 0o600 }); };
const over = () => (!away ? '' : existsSync(rests) ? 'The service has said that it rests. Everybody stops here.' : held_.asked >= MOST ? 'That is all you say to it today.' : '');
async function bounds(context) {
  const host = new URL(site).hostname;
  await context.route((u) => u.hostname !== host && !/^(data|blob|about):/.test(u.protocol), (q) => q.abort());                    // the invented Google is laid over this. Nothing else outside is reached
  await context.route((u) => u.hostname === host && /^\/v1\/(count|words)$/.test(u.pathname), (q) => q.abort());       // the sums and the letters of real people stay free of invented ones
  await context.route((u) => u.hostname === host && u.pathname === '/v1/ask', async (q) => {
    if (over()) { await q.abort(); return; } held_.asked++; keepLive();
    const a = await q.fetch({ timeout: 60_000 }).catch(() => undefined); if (!a) { await q.abort().catch(() => {}); return; }
    const said = await a.json().catch(() => ({})); if (said.no === 'resting') writeFileSync(rests, name); write('the service answered', { also: [said.no ? `no: ${said.no}` : 'read'], asked: held_.asked }); await q.fulfill({ response: a }).catch(() => {});
  });
}

// ---- their phone ----

const clockAt = (by) => `{ const R = globalThis.__clock ??= Date, now = () => R.now() + ${Math.round(by)}; globalThis.Date = new Proxy(R, { construct: (t, a, n) => Reflect.construct(t, a.length ? a : [now()], n), apply: () => new R(now()).toString(), get: (t, k) => (k === 'now' ? now : Reflect.get(t, k)) }); }`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const PASSKEYS = { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true, defaultBackupEligibility: true, defaultBackupState: true };
// Their phone holds the app's own files (apps/web/src/sw.ts), so it opens and reads without a connection too. That helper is shut out here, because no clock can be moved behind it. So the stage hands out the same files.
// It is a little kinder than a real phone: there the files are held some seconds after the very first opening, and whoever loses the connection before that is not read. Nobody here loses it that early.
const HELD = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }; let head = {};
/** Their Google account: which keys lie in Vidura's hidden folder there. It is invented, and both of its addresses are played here (as in apps/web/e2e/world/google-way.spec.ts), so nothing of this ever reaches Google. Every device of theirs has the same account. */
const folder = new Map(held_.folder), leaves = new Set(); let filed = 0;
const called = `${name[0].toUpperCase()}${name.slice(1)}`, plain = (body) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Google account</title><body style="font:16px/1.5 sans-serif;margin:24px">${body}</body></html>`;
async function account(context, d, { folder, called }) {
  await context.route('https://accounts.google.com/**', async (route) => {
    if (d.off) { await route.abort('internetdisconnected'); return; }
    const q = new URL(route.request().url()).searchParams, token = `leave-${++filed}`, to = (m) => `${q.get('redirect_uri')}#${new URLSearchParams({ state: q.get('state'), ...m })}`, yes = to({ access_token: token, token_type: 'Bearer', expires_in: '3599', scope: q.get('scope') }), no = to({ error: 'access_denied' }); leaves.add(token);
    if (q.get('prompt') === 'none') { await route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(to({ error: 'interaction_required' }))})</script>` }); return; }
    const goes = (u) => `onclick="location.href='${u}'" style="display:block;font:inherit;padding:12px 16px;margin:12px 0"`;
    await route.fulfill({ contentType: 'text/html', body: plain(`<h1 style="font-size:22px">Choose an account</h1><p>to continue to Vidura</p><p>Vidura will be able to see, create and delete its own configuration data in your Google Drive.</p><button ${goes(yes)}>${called}</button><button ${goes(no)}>Cancel</button>`) });
  });
  await context.route('https://www.googleapis.com/**', async (route) => {
    const q = route.request(), u = new URL(q.url()), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': '*' };
    if (d.off) { await route.abort('internetdisconnected'); return; }
    if (q.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers }); return; }
    if (!leaves.has((q.headers().authorization ?? '').replace('Bearer ', ''))) { await route.fulfill({ status: 401, headers, body: '' }); return; }
    if (q.method() === 'POST') { const id = `file${Date.now()}${++filed}`; folder.set(id, /\{"v":1[^}]*\}/.exec(q.postData())[0]); keepLive(); await route.fulfill({ headers, json: { id } }); return; }
    const one = /\/files\/(.+)$/.exec(u.pathname)?.[1];
    if (one && q.method() === 'DELETE') { folder.delete(one); keepLive(); await route.fulfill({ status: 204, headers }); return; }
    if (one) { await route.fulfill(folder.has(one) ? { headers, contentType: 'application/json', body: folder.get(one) } : { status: 404, headers, body: '' }); return; }
    await route.fulfill({ headers, json: { files: [...folder.keys()].reverse().map((id) => ({ id })) } });
  });
}
// The browser's maker is the one part of a notification that is not here (the walks in a real Chrome are in apps/web/e2e/chrome). The browser's question, the place that it gives, the hours in the vault and their locked words are the real ones.
// The vault's own alarm cannot be moved to another day, so the stage takes what waits there at its hour, opens it with this browser's key, and tells the person what stands on their screen.
const CURVE = 'prime256v1';
function unlock(d, body) {
  const b = Buffer.from(body, 'base64'), salt = b.subarray(0, 16), own = b.subarray(21, 21 + b[20]), locked = b.subarray(21 + b[20]), z = (s) => Buffer.from(`${s}\0`), key = (s, l, info, n) => Buffer.from(hkdfSync('sha256', s, l, info, n));
  const first = key(d.ear.computeSecret(own), d.auth, Buffer.concat([z('WebPush: info'), d.ear.getPublicKey(), own]), 32), open = createDecipheriv('aes-128-gcm', key(first, salt, z('Content-Encoding: aes128gcm'), 16), key(first, salt, z('Content-Encoding: nonce'), 12)); open.setAuthTag(locked.subarray(-16));
  try { const all = Buffer.concat([open.update(locked.subarray(0, -16)), open.final()]); return JSON.parse(all.subarray(0, all.lastIndexOf(2)).toString()).notification; } catch { return undefined; }              // it is for another browser
}
/** One thing with a screen. `door`: where it reaches the service. A browser keeps the records of each address apart, so another door is another device. */
async function device(as, door, whose = { folder, called }) {
  const context = await browser.newContext({ viewport: as.size, locale: as.locale, timezoneId: as.zone, colorScheme: as.dark ? 'dark' : 'light', reducedMotion: process.env.FILM ? 'no-preference' : 'reduce', serviceWorkers: 'block', acceptDownloads: true, ...(process.env.FILM ? { recordVideo: { dir: path.join(out, 'film'), size: as.size }, deviceScaleFactor: 2 } : {}), ...(as.agent ? { userAgent: as.agent } : {}), ...(as.device === 'phone' ? { hasTouch: true, isMobile: true } : {}) });
  const page = await context.newPage(), cdp = await context.newCDPSession(page), d = { as, context, page, cdp, site: door, told: [], happened: [], heard: new Set(), last: '', off: false, finger: undefined, touches: 0, ear: createECDH(CURVE), auth: randomBytes(16), leave: undefined, notices: [] }; d.ear.generateKeys();
  await page.exposeBinding('vidura_told', (_, t) => { d.told.push(t); });
  await page.exposeBinding('vidura_copied', (_, t, sheet) => { copied = t; if (sheet) d.happened.push('Your phone asks whom to send it to. You can say so now.'); });
  await page.exposeBinding('vidura_finger', () => {
    if (as.keeper === 'none') { d.happened.push('The computer says: there is no passkey for this here.'); return false; }
    return new Promise((yes) => { d.finger = yes; d.happened.push('Your phone asks for your finger, for Vidura. You can answer with `finger yes` or `finger no`.'); });
  });
  await page.exposeBinding('vidura_leave', () => new Promise((yes) => { d.leave = yes; d.happened.push('Your browser asks: "Vidura wants to show notifications. Allow, or block?" You can answer with `allow yes` or `allow no`.'); }));
  page.on('download', (f) => { void (async () => { const at = path.join(room, `saved-${f.suggestedFilename()}`); await f.saveAs(at); d.happened.push(`A file was saved: ${path.basename(at)}`); })(); });
  page.on('dialog', (q) => { d.happened.push(`A question of the browser: ${q.message()}`); void q.dismiss(); });
  page.on('filechooser', () => { d.happened.push('It opens your files, and you have none here.'); });
  context.on('page', (p) => { if (p !== page) { d.happened.push('Another page opened beside it, and you closed it again.'); void p.close(); } });
  if (as.keeper !== 'none') { await cdp.send('WebAuthn.enable'); d.keeper = (await cdp.send('WebAuthn.addVirtualAuthenticator', { options: PASSKEYS })).authenticatorId; for (const e of ['Asserted', 'Added']) cdp.on(`WebAuthn.credential${e}`, () => { d.touches++; }); }
  if (as.slow) await cdp.send('Emulation.setCPUThrottlingRate', { rate: as.slow });
  if (as.net) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: as.net[0] * 128, uploadThroughput: as.net[0] * 64, latency: as.net[1] }); }
  if (!away && !/iPhone/.test(as.agent ?? '')) await context.addInitScript(({ name, key, auth }) => {
    if (!navigator.serviceWorker || !globalThis.Notification) return; const raw = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer, may = () => localStorage.getItem('stage-may') ?? 'default', sub = { endpoint: `https://fcm.googleapis.com/fcm/send/${name}`, options: {}, getKey: (k) => raw(k === 'auth' ? auth : key), unsubscribe: async () => true };
    Object.defineProperty(Notification, 'permission', { get: may }); Notification.requestPermission = async () => { if (may() === 'default') localStorage.setItem('stage-may', await globalThis.vidura_leave() ? 'granted' : 'denied'); return may(); };
    const it = { pushManager: { getSubscription: async () => (localStorage.getItem('stage-sub') ? sub : null), subscribe: async () => { localStorage.setItem('stage-sub', '1'); return sub; } }, getNotifications: async () => [], showNotification: async () => {} };
    navigator.serviceWorker.getRegistration = async () => it; Object.defineProperty(navigator.serviceWorker, 'ready', { get: async () => it });
  }, { name: `${name}-${new URL(door).port}`, key: d.ear.getPublicKey('base64'), auth: d.auth.toString('base64') });
  await context.addInitScript(({ text }) => {
    // The machine's side asks the engine itself what would ring, beside the page and with numbers that the page never uses. The page passes over answers that are not its own.
    const Real = globalThis.Worker; globalThis.Worker = class extends Real { constructor(...a) { super(...a); if (/\/worker-/.test(String(a[0]))) globalThis.vidura_engine = this; } };
    // This browser cannot hear, and falls over when it is asked. The keyboard's own microphone is what `type` plays.
    Object.defineProperty(globalThis, 'SpeechRecognition', { configurable: true, value: undefined });
    // What is copied can be sent to oneself and opened on the other device.
    if (navigator.clipboard) navigator.clipboard.writeText = async (t) => { await globalThis.vidura_copied(t); };
    // The phone's own sheet for sending is not drawn. What is handed to it is sent on, as if they had picked the right person there.
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (x) => { await globalThis.vidura_copied(x.url ?? x.text ?? '', true); } });
    const real = navigator.credentials;
    if (real) for (const way of ['create', 'get']) { const own = real[way].bind(real); real[way] = async (o) => { if (o?.publicKey && !await globalThis.vidura_finger()) throw new DOMException('closed', 'NotAllowedError'); return own(o); }; }
    document.addEventListener('DOMContentLoaded', () => {
      if (text) document.documentElement.style.fontSize = `${text * 100}%`;
      new MutationObserver((all) => { for (const m of all) { const e = (m.target instanceof Element ? m.target : m.target.parentElement)?.closest('[aria-live]'), t = e?.textContent?.trim(); if (t) void globalThis.vidura_told(t); } }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
  }, { text: as.text });
  // The engine lives in a worker, which has a clock of its own. It is moved before the first line of it runs.
  await context.route('**/assets/*.js', async (r) => {
    const file = r.request().url().split('/').pop();
    if (file.startsWith('__clock')) { await r.fulfill({ contentType: 'text/javascript', body: clockAt(ahead) }); return; }
    // LATE: the rules for reading come six seconds late, as on a slow line. For rehearse.mjs, so that it proves something on a quick machine too.
    if (process.env.LATE && !d.off && /^reading-/.test(file)) { await wait(6000); if (d.off) { await held(r); return; } }
    if (away || !/^(worker|pdf-thread)-/.test(file)) { await r.continue(); return; }
    const o = await r.fetch(); await r.fulfill({ response: o, body: `import './__clock.js';\n${await o.text()}` });
  });
  page.on('response', (r) => { if (!d.off && r.request().isNavigationRequest() && r.ok() && r.url().startsWith(`${d.site}/`)) { head = r.headers(); if (/^\/(i|g)?$/.test(new URL(r.url()).pathname)) void r.text().then((t) => { d.first = t; }, () => {}); } });
  const held = async (r) => {
    const asked = new URL(r.request().url()).pathname, name = ['/', '/i', '/link', '/g'].includes(asked) ? '/index.html' : asked, at = path.join(root, 'apps/web/dist', name), kind = HELD[path.extname(name)];
    if (r.request().method() !== 'GET' || !kind || name.includes('..') || !existsSync(at)) { await (/__clock/.test(asked) ? r.fallback() : r.abort('internetdisconnected')); return; }
    const body = name === '/index.html' && d.first ? Buffer.from(d.first) : readFileSync(at), clock = /^\/assets\/(worker|pdf-thread)-/.test(name) ? "import './__clock.js';\n" : '', { 'content-length': _, 'content-encoding': __, ...rest } = kind === 'text/html' ? head : {};
    await r.fulfill({ headers: { ...rest, 'content-type': kind }, body: Buffer.concat([Buffer.from(clock), body]) });
  };
  if (!away) await context.route((u) => d.off && u.href.startsWith(`${d.site}/`), held);
  if (away) await bounds(context);
  if (google) await account(context, d, whose);
  if (!away) await context.addInitScript(clockAt(ahead));
  return d;
}
/** What was copied last, on whichever device; and the key on paper, if they said that they wrote it down. */
let copied = '', paper = '';
/** `hand` is what they hold. `devices`: all that they can still take up. */
let hand = await device(who, site), devices = [hand], page = hand.page; const first = hand;
const take = (d) => { hand = d; page = d.page; };

// ---- what they see and hear, and how long it takes them ----

const diary = [], sent = [], rang = []; let since = now(); let spent = 0, shot = 0, ended = false;
/** How they get in on the second device, counted from the moment they hold it. */
let way;
const minute = () => `${Math.floor(spent / 60)}m${String(Math.floor(spent % 60)).padStart(2, '0')}`;
const write = (does, more = {}) => { const row = { minute: minute(), clock: shows(now(), who.zone), does, ...more }; diary.push(row); writeFileSync(path.join(out, 'diary.jsonl'), diary.map((d) => JSON.stringify(d)).join('\n')); };
/** The roles and names in reading order. Addresses are no part of what anybody hears. */
const reader = async () => (await page.locator('body').ariaSnapshot().catch(() => '')).split('\n').filter((l) => !/^\s*- \/url:/.test(l)).join('\n');
/** The key on paper that the page showed them, for forgetting everything afterwards. It is kept in this process and written nowhere. */
let shownKey = '';
async function see(does, more) {
  await delivers(now());
  for (let i = 0; i < 20 && await page.locator('[aria-busy=true]').count().catch(() => 0); i++) await wait(150);
  const key = page.locator('[data-paper]'); if (await key.count().catch(() => 0)) shownKey = await key.textContent().catch(() => null) ?? shownKey;
  // An empty page is waited out, as a person would, and its seconds are theirs. They are measured on this machine and not on a real phone.
  const from = Date.now(); let text = await reader(); while (!text.trim() && Date.now() - from < 30_000) { await wait(250); text = await reader(); }
  const empty = (Date.now() - from) / 1000; if (empty > 1.5) { spent += empty; hand.happened.push(`The page was empty for ${Math.round(empty)} seconds.`); }
  const lines = text.split('\n').map((l) => l.trim()), fresh = lines.filter((l) => !hand.heard.has(l)), read = fresh.join(' ').replace(/^- \w+|[":\-[\]]/g, ' ').split(/\s+/).filter(Boolean).length; hand.heard = new Set(lines); if (/"Lock it"/.test(text)) offered = true;
  // Only what is new is read. The rest was read before.
  spent += read / who.reads;
  await wayOn(does, text, read);
  const picture = `${String(++shot).padStart(3, '0')}-${minute()}-simulated.png`; await page.screenshot({ path: path.join(room, 'pictures', picture) }).then(() => utimesSync(path.join(room, 'pictures', picture), new Date(0), new Date()), () => {});
  const aloud = hand.told.splice(0).filter((t, i, all) => t !== all[i - 1]), also = hand.happened.splice(0); write(does, { ...more, picture, ...(away ? { real: new Date().toISOString(), page: text } : {}), ...(aloud.length ? { aloud } : {}), ...(also.length ? { also } : {}) });
  sent.at(-1)?.heard.push(...aloud.filter((t) => !sent.at(-1).heard.includes(t)));
  const same = text === hand.last; hand.last = text;
  // No keyboard is drawn in the picture, so whoever taps a field would think that nothing has happened.
  const field = await page.evaluate(() => { const e = document.activeElement; return (e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && !/^(checkbox|radio|button|submit|file)$/.test(e.type))) ? e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.placeholder || 'a field' : ''; }).catch(() => '');
  return [`${shows(now(), who.zone)}. You have been at it for ${minute()}.${hand.off ? ' No connection.' : ''}${devices.length > 1 ? ` You hold ${hand === first ? 'your old phone' : SECOND[name].kind}.` : ''}`, ...also, ...aloud.map((t) => `Said aloud: ${t}`), ...(field ? [`${hand.as.device === 'phone' ? 'The keyboard has come up from below (it is not in the picture), and the' : 'The'} cursor stands in "${field}". You can type now.`] : []), same ? 'Nothing you can hear has changed.' : text || 'Nothing is there.', `Picture: pictures/${picture}`].join('\n');
}
const TAPPED = ['button', 'link', 'textbox', 'checkbox', 'radio', 'searchbox', 'tab', 'switch', 'menuitem', 'combobox'];
/** Where a finger would really meet it (of words that go over two lines, the longer line): in its middle, or higher or lower where the middle is covered. Nobody taps what lies under something else or outside the screen. */
const open = (e) => e.evaluate((el) => {
  if (el.closest('[inert]')) return null; const b = [...el.getClientRects()].sort((p, q) => q.width * q.height - p.width * p.height)[0] ?? el.getBoundingClientRect(), x = b.left + b.width / 2;
  for (const part of [0.5, 0.25, 0.75]) {
    const y = b.top + b.height * part; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
    const hit = document.elementFromPoint(x, y); if (hit && (el.contains(hit) || [...(el.labels ?? [])].some((l) => l.contains(hit)) || (hit.contains(el) && hit !== document.body && hit !== document.documentElement))) return [x, y];
  }
  return null;
}).catch(() => null);
/** Where the words are that somebody means, among what is on the screen now. */
async function places(words) {
  for (const exact of [true, false]) for (const find of [...TAPPED.map((r) => page.getByRole(r, { name: words, exact })), page.getByText(words, { exact })]) {
    const all = []; for (const e of await find.all()) { const b = await e.boundingBox().catch(() => null); if (b && b.width > 1 && b.height > 1) all.push({ b, at: await open(e), says: (await e.getAttribute('aria-label').catch(() => null)) ?? (await e.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 60) }); }
    if (all.length) return all;
  }
  return [];
}
const press = async (x, y) => { if (way && !way.done) way.taps++; const key = await page.locator('[data-paper]').first().textContent({ timeout: 200 }).catch(() => ''), said = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.innerText ?? '', [x, y]).catch(() => ''); if (key && /written it down/i.test(said)) paper = key; await (hand.as.device === 'phone' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)); spent += 1.5; await wait(700); };
const typing = () => page.evaluate(() => { const e = document.activeElement; return e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && !/^(checkbox|radio|button|submit|file)$/.test(e.type)); });
/** What stands in the fields. What stood there and is gone after Enter or a tap has been sent. */
const written = () => page.evaluate(() => [...document.querySelectorAll('textarea, input:not([type=checkbox], [type=radio])')].map((e) => e.value.trim()).filter(Boolean)).catch(() => []);
const local = (at) => new Intl.DateTimeFormat('sv-SE', { timeZone: who.zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(at);
const sending = async (act) => { const before = await written(), at = now(), real = Date.now(); await act(); const after = await written(); for (const text of before) if (!after.includes(text) && await page.evaluate(() => location.protocol !== 'about:')) sent.push({ day: local(at).slice(0, 10), moment: `${shows(at, who.zone).split(/[ ,]/)[0]} ${local(at).slice(11)}`, text, real, heard: [] }); };
/** One question to the engine beside the page. It writes nothing. */
const beside = (m, answer) => page.evaluate(({ m, answer }) => new Promise((yes, no) => {
  const w = globalThis.vidura_engine, n = 9e8 + Math.floor(Math.random() * 1e6); if (!w) { yes(null); return; }
  const over = setTimeout(() => { w.removeEventListener('message', hear); no(new Error('the engine said nothing')); }, 15_000);
  const hear = ({ data: d }) => { if (d.n !== n) return; clearTimeout(over); w.removeEventListener('message', hear); if (m.k === 'agenda') w.postMessage({ k: 'stop', n }); if (d.k !== answer) no(new Error(`the engine said ${d.k}`)); else yes(m.k === 'agenda' ? d.out : new TextDecoder().decode(d.out.file.bytes)); };
  w.addEventListener('message', hear); w.postMessage({ ...m, n });
}), { m, answer });
/** A page rings nothing. What an Android phone would have rung by then is kept, so that a day can be compared with what was asked for. */
async function passes(to) {
  // A medicine rings on one device only, so all that they still have are asked.
  const was = hand, some = []; for (const d of devices) { take(d); some.push(...(await beside({ k: 'agenda' }, 'draw').catch((e) => { console.log(`What rings could not be read: ${e.message.split('\n')[0]}`); return null; }))?.entries ?? []); } take(was);
  const all = some.filter((e, i) => some.findIndex((x) => x.id === e.id) === i).map((e) => ({ id: e.id, at: e.at, local: local(e.at), title: e.title })).sort((x, y) => x.at - y.at);
  rang.push(...all.filter((e) => e.at > since && e.at <= to && !rang.some((r) => r.id === e.id))); since = Math.max(since, to); return all.filter((e) => e.at > to);
}
/** What came up on their screens, for the machine's side: `{ at, came, title }`. */
const notified = [], given = new Set();
/** Hands over what waits in the vault up to this moment. One that is about the same thing takes the place of the one before it, as on a phone. */
async function delivers(to) {
  if (away) return; const came = new Map(); for (const r of await control('waits').catch(() => [])) {
    const id = `${r.id}/${r.at}`; if (r.at * 1000 > to || given.has(id)) continue; const d = devices.find((x) => (r.n = unlock(x, r.body))); if (!d) continue; given.add(id);
    const at = Math.max(r.at * 1000, since0), row = { at, came: local(at), title: r.n.title, ...(r.n.body ? { body: r.n.body } : {}), on: d === first ? 'the first device' : 'the second device' }; notified.push(row); d.notices = [...d.notices.filter((x) => x.tag !== r.n.tag), { ...r.n, at }];
    came.set(d, [...(came.get(d) ?? []), `At ${local(at).slice(11)}${local(at).slice(0, 10) === local(to).slice(0, 10) ? '' : ` on ${shows(at, who.zone).split(' ').slice(0, 3).join(' ')}`} a notification came up on ${d.as.device === 'phone' ? 'your phone' : 'your computer'}, from Vidura: "${r.n.title}"${r.n.body ? `, and under it: "${r.n.body}"` : ''}. `.trim()]);
  }
  // After weeks away nobody reads every line of the shade.
  for (const [d, all] of came) d.happened.push(...(all.length > 6 ? [`${all.length - 5} notifications came up from Vidura before these.`] : []), ...all.slice(-5), 'You can open the last one with `open`.');
}
const since0 = now();
/** Everybody's clock at once: the pages, the engines and the server. */
async function moves(to) { await delivers(to); const all = [...devices, ...(other ? [other.d] : [])]; for (const d of all) await d.page.goto('about:blank'); ahead += to - now(); await control('ahead', Math.round(ahead)); for (const d of all) { await d.context.addInitScript(clockAt(ahead)); await d.page.goto(`${d.site}/`); d.heard = new Set(); } }
/** What is said after midnight stands on the evening before, so that day is looked at as well. */
const nights = (days) => [...new Set(days.flatMap((d) => [new Date(Date.parse(`${d}T00:00Z`) - 864e5).toISOString().slice(0, 10), d]))].sort();
/** Goes to a page of the app by its address and hears it whole. Whoever plays never does this, and hears nothing of it. */
const pageAt = async (hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await wait(250); for (let i = 0; i < 40 && await page.locator('[aria-busy=true]').count().catch(() => 0); i++) await wait(100); return reader(); };
const flat = (t) => t.normalize('NFKC').replace(/\s+/g, ' ').trim();
/** What stands under "What you said" on a day, and what each sentence became, as the page shows it to the person: `{ text, became }`. No tool reads the records themselves (the lead, 27 December): what the person can see is what counts. */
const ROWS = 'main .said-list a[href*="#/said/"], main .said-list a[href*="#/turn/"]', idOf = (href) => decodeURIComponent(/#\/(?:said|turn)\/([^/]+)/.exec(href)?.[1] ?? '');
async function saidOn(day) {
  // A sentence with an answer opens its answer, and any other opens itself. What it became stands on the page of the sentence, whichever it was.
  await pageAt(`#/words/${day}`); const all = await page.locator(ROWS).evaluateAll((e) => e.map((x) => ({ href: x.getAttribute('href'), row: x.innerText }))).catch(() => []), out = [];
  for (const { href, row } of all) { const id = idOf(href); await pageAt(`#/said/${encodeURIComponent(id)}`); out.push({ id, day, row: flat(row), text: flat(await page.locator('main .turn').first().innerText({ timeout: 5000 }).catch(() => '')), became: await page.locator('main .gutter li').evaluateAll((e) => e.map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => []) }); }
  return out;
}
const PAGES = { day: '#/', tasks: '#/tasks/personal', work: '#/tasks/work', goals: '#/track/goals', money: '#/track/money', body: '#/track/body', time: '#/track/time', notes: '#/notes', bell: '#/bell' };
/** Is somebody in, so that there are pages to look at? */
const isIn = () => page.getByRole('textbox', { name: /./ }).count().then((n) => n > 0, () => false);
/** The app gone through in the evening, page by page, and put back where it was. A picture of each is kept, taller than their screen, so that whoever looks afterwards sees it whole. `more`: other days that something was wanted for. */
async function pagesOf(days, more, keep) {
  if (!await isIn()) return { pages: {}, said: [] }; const was = new URL(page.url()).hash || '#/', pages = {}, said = [], tall = { ...hand.as.size, height: 1500 };
  try {
    await page.setViewportSize(tall); for (const [n, at] of [...Object.entries(PAGES), ...more.map((d) => [d, `#/day/${d}`])]) { pages[n] = await pageAt(at); await wait(250); if (keep) await page.screenshot({ path: path.join(out, 'evenings', `${keep}-${n}-simulated.png`) }).catch(() => {}); }
    for (const d of nights(days)) said.push(...await saidOn(d));
  } finally { await page.setViewportSize(hand.as.size); await pageAt(was); hand.told.length = 0; hand.last = ''; }
  return { pages, said };
}
/** Which sentences stand there, by the address that the page gives each. */
const standing = async () => { await page.getByRole('navigation', { name: 'Places' }).waitFor({ timeout: 15_000 }).catch(() => {}); if (!await isIn()) return []; const was = new URL(page.url()).hash || '#/', all = []; for (const d of nights(sent.map((s) => s.day))) { await pageAt(`#/words/${d}`); all.push(...(await page.locator(ROWS).evaluateAll((e) => e.map((x) => x.getAttribute('href'))).catch(() => [])).map(idOf)); } await pageAt(was); return all; };

// ---- the other one ----

/** Who shares something with them (`WITH`): a phone, an account and an invite of his own, and a script in place of a head. */
let other;
const theirs = (p, name) => p.getByRole('button', { name, exact: true });
async function tells(words) {
  const p = other.d.page, bar = p.getByRole('textbox', { name: 'Tell Vidura, or ask' }); await p.evaluate(() => { location.hash = '#/'; }); await bar.fill(words, { timeout: 20_000 }); await p.keyboard.press('Enter'); await wait(1500);
  const may = theirs(p, 'Yes, you may'); if (await may.isVisible()) await may.click(); await p.locator('.turn .voice, .gutter-card .voice').first().waitFor({ timeout: 40_000 }).catch(() => {}); await wait(1500); console.log(`The other one said "${words}": ${(await p.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300)}`);
}
async function otherComes(link) {
  const w = WITH[name]; if (!other) {
    const mine = { folder: new Map(), called: w.name }, door = `http://localhost:${base + 13}`, d = await device({ ...who, blind: undefined, slow: undefined, net: undefined, text: undefined }, door, mine); other = { d, w, in: false, did: 0 };
    d.finger = undefined; await d.page.goto(`${door}/i#${await control('invite')}`); await theirs(d.page, 'Continue with Google').click({ timeout: 30_000 }); await theirs(d.page, w.name).click({ timeout: 30_000 }); await d.page.getByRole('textbox', { name: /./ }).first().waitFor({ timeout: 40_000 }); const sir = theirs(d.page, 'Sir'); if (await sir.isVisible()) await sir.click(); await wait(800); await tells('Remind me to pay the rent');
  }
  const p = other.d.page, u = new URL(link); await p.goto('about:blank'); await p.goto(`${other.d.site}${u.pathname}${u.hash}`); await p.getByLabel('What the others call you').fill(w.name, { timeout: 30_000 }); await theirs(p, 'Join').click();
  const digits = (await p.locator('[data-digits] .hidden').textContent({ timeout: 60_000 })).replace(/\s/g, ''); void theirs(p, 'Yes, the same').click().then(() => p.locator('[data-digits]').waitFor({ state: 'detached', timeout: 180_000 })).then(async () => { await wait(1500); other.in = true; for (const t of w.first) await tells(t); }, (e) => { console.log(`The other one did not get in: ${e.message.split('\n')[0]}`); });
  return `${w.name} opens it on his phone and reads out six digits: ${digits.slice(0, 3)} ${digits.slice(3)}. He has tapped that they are the same.`;
}
/** What he does by himself on a later day. */
async function otherDoes() { if (!other?.in) return; const p = other.d.page; await p.goto(`${other.d.site}/`).catch(() => {}); await wait(2500); for (const t of other.did++ ? [] : other.w.later) await tells(t).catch((e) => console.log(`The other one could not say it: ${e.message.split('\n')[0]}`));
  await p.evaluate(() => { location.hash = '#/tasks/shared'; }); await wait(1500); const box = p.getByRole('checkbox', { name: /^Done: / }).first(); if (await box.isVisible()) await box.click(); await wait(1500); console.log(`The other one, day ${other.did}, ends at: ${(await p.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400)}`); await p.screenshot({ path: path.join(out, 'evenings', `other-${other.did}-simulated.png`) }).catch(() => {}); }

// ---- the second device ----

let offered = false, lost; const missed = () => { if (way && !way.done) way.missed++; };
/** A page that a link leads to, on what they hold. Every device reaches the service through a door of its own, so the link is opened at that door. */
async function comes(link) { const u = new URL(link); await page.goto('about:blank'); await page.goto(`${hand.site}${u.pathname}${u.hash}`); hand.heard = new Set(); await wait(1200); }
const dark = await (await browser.newContext()).newPage();
async function scan(png) {
  const { w, h, px } = await dark.evaluate(async (b) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data; let t = ''; for (let k = 0; k < d.length; k += 32768) t += String.fromCharCode(...d.subarray(k, k + 32768)); return { w: i.width, h: i.height, px: btoa(t) }; }, png.toString('base64'));
  const t = jsQR(new Uint8ClampedArray(Buffer.from(px, 'base64')), w, h)?.data; return t && /^https?:/.test(t) ? t : undefined;
}
/** After each step on the way in: how many new words, and whether they are back at something they have seen. It ends when they are in. */
async function wayOn(does, text, read) {
  if (!way || way.done) return; way.steps++; way.words += read; const face = text.split('\n').filter((l) => /heading|button|link/.test(l)).slice(0, 12).join('\n');
  if (/^(tap|press)/.test(does) && way.seen.has(face) && face !== way.face) way.again++; way.seen.add(face); way.face = face;
  if (hand === first && way.old) return;
  // They are in once the four words of the app stand there. What came along is looked at when all is over (`ended_`): a look now would move the page under their finger.
  // With the ways from before an empty app stands there too, so on its first page, and nowhere else, it is looked whether the old sentences are there.
  const home = /^(#\/)?$/.test(new URL(page.url()).hash), have = !google && home && way.before.length && /navigation "Places"/.test(text) ? await standing() : [];
  if (/navigation "Places"/.test(text) && (google || (home && way.before.length && way.before.every((t) => have.includes(t))))) { way.done = true; way.seconds = Math.round(spent - way.from); way.touches = devices.reduce((n, d) => n + d.touches, 0) - way.at0; }
}
/** By its address and not by its words: whoever begins again without the old may well say the same once more. */
/** How it ended: everything is there, part of it, a new beginning without the old, or not in at all. */
async function ended_() {
  const d = devices.at(-1), was = hand; take(d); const have = await standing(); const left = SECOND[name].gives ? (take(first), (await standing()).length > 0) : undefined; take(was); const there = way.before.filter((t) => have.includes(t)).length;
  return { had: way.before.length, there, left, end: !way.before.length ? 'nothing was there before' : there === way.before.length ? 'everything is there' : there ? 'a part is there' : have.length ? 'began again without the old' : 'not in', ...(way.done ? {} : { seconds: Math.round(spent - way.from), touches: devices.reduce((n, x) => n + x.touches, 0) - way.at0 }), before: undefined };
}
const KEYS = { enter: 'Enter', tab: 'Tab', escape: 'Escape', backspace: 'Backspace', space: 'Space' };
const wrong = (t) => { throw new Error(t); };
const does = {
  look: () => see('look'),
  clock: async () => shows(now(), who.zone),
  'now!': async () => `${Math.round(now())}`,
  'minute!': async () => minute(),
  /** For the machine's side and not for the person: play.mjs asks for it in the evening, and it leaves no line in the diary. `days`: whose sentences are looked at; `more`: other days whose page is; `keep`: how the pictures begin. */
  async 'evening!'(wants = '{}') { const { days = [...new Set(sent.map((s) => s.day))], more: days_ = [], keep = '' } = JSON.parse(wants), agenda = await passes(now()); return JSON.stringify({ now: now(), day: local(now()).slice(0, 10), sent, rang, notified, agenda, ...await pagesOf(days, days_, keep) }); },
  /** Said in passing, on a day that nobody plays. The stage writes it into the bar and waits for the answer. A card that wants a tap stays as it is, as with somebody who puts the phone away. */
  async 'says!'(...a) {
    const words = a.join(' '), bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }); if (!await bar.isVisible().catch(() => false)) { write(`in passing: ${words}`, { also: ['there was nowhere to say it'] }); return 'There was nowhere to say it.'; }
    await bar.fill(words); await sending(async () => { await page.keyboard.press('Enter'); await wait(900); }); for (let i = 0; i < 80 && await page.locator('[aria-busy=true], .turn p.reading[role=status]').count().catch(() => 0); i++) await wait(250); await wait(500);
    await see(`in passing: ${words}`); return sent.at(-1)?.heard.join(' / ') || 'Nothing was said aloud.';
  },
  'sent!': async () => JSON.stringify(sent),
  'other!': async () => { await otherDoes(); return 'Done.'; },
  /** Gives the link that was copied to whoever shares something with them, and says what comes back. */
  async give() { if (!WITH[name] || away) wrong('There is nobody beside you to give it to.'); if (!/\/with#/.test(copied)) wrong('You have copied no link that would let anybody in.'); spent += 10; hand.happened.push(await otherComes(copied)); return see(`send the link to ${WITH[name].name}`); },
  async tap(...a) {
    if (a.length === 2 && a.every((x) => /^\d+$/.test(x))) { const [x, y] = a.map(Number); if (x >= hand.as.size.width || y >= hand.as.size.height) wrong('That is beside the screen.'); await sending(() => press(x, y)); return see(`tap ${x} ${y}`); }
    const nth = /^\d+$/.test(a.at(-1)) && a.length > 1 ? Number(a.pop()) : 0, words = a.join(' ') || wrong('Tap what?'), all = await places(words), seen = all.filter((p) => p.at);
    if (!all.length) { spent += 3; missed(); write(`tap "${words}"`, { also: ['not there'] }); wrong(`There is no "${words}" to tap.`); }
    if (!seen.length) { spent += 3; missed(); write(`tap "${words}"`, { also: ['not in sight'] }); wrong(`"${words}" is not on the part you see. It is further ${all[0].b.y < 0 ? 'up' : 'down'}, or something lies over it.`); }
    if (seen.length > 1 && !nth) wrong(`There are ${seen.length} of those: ${seen.map((s, i) => `${i + 1} "${s.says}"`).join(', ')}. Say which, such as: tap "${words}" 1`);
    const { at } = seen[(nth || 1) - 1] ?? wrong(`There are only ${seen.length}.`); await sending(() => press(...at)); return see(`tap "${words}"${nth ? ` ${nth}` : ''}`);
  },
  async type(...a) { const words = a.join(' ') || wrong('Type what?'); if (!await typing()) wrong('Your words go nowhere: no field has the cursor. Tap one first.'); await page.keyboard.type(words, { delay: 15 }); spent += words.length / who.types; await wait(300); return see(`type "${words}"`); },
  async press(key = '', n = '1') {
    if (/^back$/i.test(key)) { const at = page.url(); await page.goBack({ timeout: 5000 }).catch(() => null); if (way && !way.done) way.back++; if (page.url() === 'about:blank') { await page.goForward().catch(() => null); hand.happened.push('That was the first page. One more, and you are out of it.'); } else if (page.url() === at) hand.happened.push('Back changed no page.'); }
    else { const k = KEYS[key.toLowerCase()] ?? wrong(`The keys are: ${Object.keys(KEYS).join(', ')}, back.`); const go = async () => { for (let i = 0; i < Math.min(200, Number(n) || 1); i++) await page.keyboard.press(k); await wait(700); }; if (k === 'Enter') await sending(go); else await go(); }
    spent += 1; return see(`press ${key}${n === '1' ? '' : ` ${n}`}`);
  },
  async scroll(way = 'down') { if (!/^(up|down)$/.test(way)) wrong('Up or down.'); await page.mouse.move(hand.as.size.width / 2, hand.as.size.height / 2); await page.mouse.wheel(0, (way === 'up' ? -0.7 : 0.7) * hand.as.size.height); spent += 1; await wait(400); return see(`scroll ${way}`); },
  async wait(s = '3') { const n = Math.min(60, Math.max(1, Number(s) || 3)); await wait(n * 1000); spent += n; return see(`wait ${n}`); },
  async later(...a) {
    if (away) wrong('Here the time is the real one. Wait, or come back later.');
    const to = later(now(), a.join(' '), who.zone); await passes(to); await moves(to); await wait(1200); return see(`later ${a.join(' ')}`);
  },
  async data(way) { if (!/^(on|off)$/.test(way ?? '')) wrong('On or off.'); hand.off = way === 'off'; await hand.context.setOffline(hand.off); if (base) await control(hand.off ? 'cut' : 'mend', new URL(hand.site).port); await wait(1000); return see(`data ${way}`); },
  async finger(way) { if (!hand.finger) wrong('Nothing asks for your finger.'); if (!/^(yes|no)$/.test(way ?? '')) wrong('Yes or no.'); const f = hand.finger; hand.finger = undefined; f(way === 'yes'); await wait(1200); return see(`finger ${way}`); },
  async allow(way) { if (!hand.leave) wrong('Your browser asks for nothing.'); if (!/^(yes|no)$/.test(way ?? '')) wrong('Yes or no.'); const f = hand.leave; hand.leave = undefined; f(way === 'yes'); await wait(1800); return see(`allow ${way}`); },
  /** A tap on the notification that came last. It leads where it says, and nowhere else. */
  async open() { const n = hand.notices.pop() ?? wrong('There is no notification to open.'), to = new URL(n.navigate); await page.goto('about:blank'); await page.goto(`${hand.site}/${to.hash}`); hand.heard = new Set(); spent += 2; await wait(1200); return see(`open the notification "${n.title}"`); },
  /** Puts one down and takes the other up. The one that lies there stays as it is. */
  async other() { if (devices.length < 2) wrong('You have only this one.'); take(devices.find((d) => d !== hand)); spent += 2; return see('take the other one'); },
  /** The camera of what they hold, pointed at the screen of the other. It reads what is really drawn there. */
  async camera() {
    const there = devices.find((d) => d !== hand) ?? wrong('There is no other screen to point it at.'); if (hand.as.device !== 'phone') wrong('This one has no camera that you could point at anything.');
    const link = await scan(await there.page.screenshot()); spent += 4; if (!link) { missed(); write('camera', { also: ['nothing to read there'] }); wrong('The camera shows the other screen, and there is nothing on it that it could read.'); }
    if (way && !way.done) way.taps++; await comes(link); return see('camera, and tap what it shows');
  },
  /** What was copied, sent to oneself and tapped here. */
  async sent() { if (!/^https?:/.test(copied)) wrong('You have copied no link that you could send to yourself.'); spent += 15; if (way && !way.done) way.taps += 3; await comes(copied); return see('open the link you sent yourself'); },
  /** The day of the second device. play.mjs says it, and the person cannot. */
  async 'second!'() {
    const two = SECOND[name] ?? wrong('Nobody has said why.'); if (way || away) wrong('Not here, or not again.'); const to = moment(two.at, who.zone); if (to > now()) { await passes(to); await moves(to); }
    const there = await standing(), locks = first.keeper ? (await first.cdp.send('WebAuthn.getCredentials', { authenticatorId: first.keeper })).credentials.length : 0; way = { kind: two.kind, old: two.old, offered, locked: locks > 0, paper: !!paper, before: there, taps: 0, back: 0, missed: 0, again: 0, words: 0, from: spent, seen: new Set(), touches: 0, steps: 0, done: false };
    const door = `http://localhost:${base + 12}`;
    // The same account keeps the passkeys, so it is the same keeper at another door. A made-up keeper cannot hand its secret to a second one.
    if (two.keeper === 'same') { await first.page.goto('about:blank'); lost = first.site; first.site = door; first.heard = new Set(); first.last = ''; first.told.length = 0; first.happened.length = 0; } else { const d = await device({ ...who, ...two, device: two.device ?? 'phone' }, door); devices.push(d); take(d); }
    way.at0 = devices.reduce((n, d) => n + d.touches, 0); await page.goto(two.from === 'message' ? `${door}/i#${invite}` : `${door}/`); await wait(1200);
    return `${paper ? `On a slip of paper, in your own writing: ${paper}\n` : ''}${await see('take up the second device')}`;
  },
  async 'way!'() { return JSON.stringify(way ? { ...way, ...await ended_(), seen: undefined, from: undefined, at0: undefined } : null); },
  async note(...a) { write('note', { note: a.join(' ') || wrong('Note what?') }); return 'Noted.'; },
  async done() {
    const at = path.join(room, 'notes.md'); if (!existsSync(at)) wrong('First write notes.md in this folder. how.md says what goes in.');
    const m = missing(readFileSync(at, 'utf8')); if (m.length) wrong(m.join('\n')); ended = true; write('done'); return 'Thank you. That was all.';
  },
};

// ---- afterwards ----

/** The way a person would do it. What it says is looked at, and nothing is taken for gone that was not said to be gone. */
async function forget() {
  try {
    await other?.d.context.close().catch(() => {}); for (const d of devices) { d.finger?.(false); d.off = false; await d.context.setOffline(false); if (base) await control('mend', new URL(d.site).port); }
    take(first); if (lost) { first.site = lost; }
    await page.goto('about:blank'); await page.goto(`${hand.site}/`); const pick = page.getByRole('button', { name: called, exact: true });
    if (google) { await page.getByRole('button', { name: 'Continue with Google' }).or(page.getByRole('textbox', { name: /./ })).first().waitFor({ timeout: 20_000 }); if (!folder.size && await page.getByRole('button', { name: 'Continue with Google' }).isVisible()) return 'Nothing was begun: they never came in.';
      // A stage that fell over comes back as a new device, with the key that was kept.
      if (await page.getByRole('button', { name: 'Continue with Google' }).isVisible()) { await page.getByRole('button', { name: 'Continue with Google' }).click(); await pick.click(); await page.getByRole('textbox', { name: /./ }).first().waitFor({ timeout: 40_000 }); } }
    const bar = page.getByRole('textbox', { name: /./ }).first(), yes = page.locator('.turn, .page-in').getByRole('button', { name: /^Forget everything/ }).first(), gone = page.getByText(/^Gone from this device now\./).first();
    // By the button on the page about them. Since only the AI reads, a sentence would have to go out to it first. Whoever never said how to be addressed is asked that before anything else.
    await bar.waitFor({ timeout: 20_000 }); const sir = page.getByRole('button', { name: 'Sir', exact: true }); if (await sir.isVisible()) { await sir.click(); await wait(1500); }
    await page.evaluate(() => { location.hash = '#/you'; }); await page.getByRole('button', { name: 'Forget everything' }).first().click({ timeout: 15_000 }); await yes.waitFor({ timeout: 15_000 });
    await yes.click({ timeout: 5000 });
    // It is asked once more, in a box of its own, and then for the lock where the person made one. Their finger says yes, or the key on paper that they were shown.
    await page.getByRole('button', { name: 'Yes, forget it all' }).click({ timeout: 15_000 }); const typed = page.getByLabel(/our key on paper$/);
    // Back from Google the page stands there as before, and both buttons have to be pressed once more.
    for (let i = 0; i < 60 && !await gone.isVisible(); i++) { const asks = devices.find((d) => d.finger); if (asks) { const f = asks.finger; asks.finger = undefined; f(true); } else if (/^https:\/\/accounts\./.test(page.url())) await pick.click(); else if (google && await page.locator('main').getByRole('button', { name: 'Continue with Google' }).isVisible()) await page.locator('main').getByRole('button', { name: 'Continue with Google' }).click(); else if (i > 3 && await yes.isVisible() && !await page.getByRole('button', { name: 'Yes, forget it all' }).isVisible()) { await yes.click(); await page.getByRole('button', { name: 'Yes, forget it all' }).click({ timeout: 15_000 }); } else if (shownKey && await typed.isVisible() && !await typed.inputValue()) { await typed.fill(shownKey); await page.keyboard.press('Enter'); } await wait(1000); }
    await gone.waitFor({ timeout: 1000 }); const line = await gone.innerText(); await page.screenshot({ path: path.join(out, 'gone-simulated.png') }); return line;
  } catch (e) { await page.screenshot({ path: path.join(out, 'not-gone-simulated.png') }).catch(() => {}); console.log(`What stood there when it was not gone:\n${(await reader()).slice(0, 2500)}`); return e; }
}
/** Whoever never opened a picture has only listened, and says nothing about what is seen. The disk keeps when a file was last read. */
const looked = () => diary.filter((d) => d.picture && statSync(path.join(room, 'pictures', d.picture), { throwIfNoEntry: false })?.atimeMs > 0).length;
const SIMULATED = '> **Simulated.** An AI agent played this invented person. Nobody lived this. What stands here is a hint where to look, and never a proof that people like it or understand it. Two things a played person cannot tell at all: **whether somebody comes back after a month, and what it is worth to them.** Such a player is good at dead ends and confusing words, and bad at delight, boredom and trust.';
function page_of_results(gone) {
  const notes = path.join(room, 'notes.md'), t = [`# ${name[0].toUpperCase()}${name.slice(1)}, simulated`, '', SIMULATED, '', `On ${who.device === 'phone' ? 'a phone' : 'a laptop'}${way ? `, and later on ${way.kind} as well` : ''}, ${who.size.width} by ${who.size.height}${who.text ? `, text at ${who.text * 100}%` : ''}${who.slow ? `, ${who.slow} times slower than this machine` : ''}. ${away ? 'At the real address.' : `In a world of its own on one machine, with ${more.includes('--pretended') ? 'nobody behind it: person and model were both pretended, to try the stage' : flag('model') ? 'the real model behind our own relay' : 'a stand-in for the model, so what it understood says nothing about Vidura'}.`} ${way ? 'The fingerprint is a made-up one of the test browser, and it always works. The iPhone and the computer are the same browser with another name and size, and no Safari. ' : ''}The browser's maker is played: a notification is what waited in the vault at its hour, opened with that browser's key. Their time is worked out from how fast they read, type and tap: ${minute()}. **Of ${diary.filter((d) => d.picture).length} pictures ${looked()} were opened**, and what was not opened was only heard.`, '',
    existsSync(path.join(room, 'days.md')) ? ['days.md', 'interview.md', 'machine.md'].filter((f) => existsSync(path.join(room, f))).map((f) => readFileSync(path.join(room, f), 'utf8').trim()).join('\n\n') : ended ? readFileSync(notes, 'utf8').replace(/^# /gm, '## ').trim() : '## No notes\n\nThe agent stopped before it wrote any.', '', '## Minute by minute (simulated)', '', '| Minute | Their clock | They | |', '| --- | --- | --- | --- |',
    ...diary.map((d) => `| ${d.minute} | ${d.clock} | ${(d.note ? `*${d.note}*` : d.does).replaceAll('|', '/').replaceAll('\n', ' ')} | ${[d.picture && `[picture](pictures/${d.picture})`, ...(d.also ?? []), ...(d.aloud ?? []).map((a) => `“${a}”`)].filter(Boolean).join('; ').replaceAll('|', '/').replaceAll('\n', ' ')} |`), '', `Wiped afterwards: ${gone instanceof Error ? '**not seen to be gone**' : `"${gone}"`}`, ''];
  writeFileSync(path.join(out, 'README.md'), t.join('\n')); cpSync(path.join(room, 'pictures'), path.join(out, 'pictures'), { recursive: true });
  for (const f of ['interview.json', 'machine.json', 'asked.json']) if (existsSync(path.join(room, f))) copyFileSync(path.join(room, f), path.join(out, f));
}
let closing = false;
async function close() {
  if (closing) return 'It is closing already.'; closing = true;
  // At a real address nothing is forgotten unless it is asked for in so many words: somebody may want to look at what was tried.
  const stays = away && !process.env.FORGET, gone = stays ? 'Not forgotten. The account stands.' : await forget(), failed = gone instanceof Error; page_of_results(gone);
  // The browser is the only thing that can still forget it, so it stays open.
  if (failed && away) { closing = false; return { ok: false, stays: true, text: `NOT GONE at ${site}: ${gone.message.split('\n')[0].replaceAll(invite, '…')}. The stage stays open: close it once more, or somebody has to take this vault away by hand.` }; }
  if (away) for (const d of devices) await d.context.close().catch(() => {});                    // only then is the film whole
  await browser.close().catch(() => {}); if (world) { const over = new Promise((r) => world.once('exit', r)); world.kill('SIGTERM'); await Promise.race([over, wait(10_000)]); }
  rmSync(room, { recursive: true, force: true }); rmSync(address, { force: true });
  return { ok: !failed || !!world, text: `${failed ? `The app did not say that it is gone (${gone.message.split('\n')[0]}). Their world was on this machine only and is deleted.` : /^(Nothing was begun|Not forgotten)/.test(gone) ? gone : 'Everything is forgotten, and the app said so.'}\nThe page of results: ${path.relative(root, path.join(out, 'README.md'))}` };
}

rmSync(address, { force: true }); let turn = Promise.resolve();
const server = http.createServer((q, r) => { let t = ''; q.on('data', (d) => { t += d; }); q.on('end', () => {
  // One thing at a time, as with one pair of hands.
  turn = turn.then(async () => {
    const [w = 'look', ...a] = JSON.parse(t);
    try {
      if (w === 'close!') { const c = await close(); r.statusCode = c.ok ? 200 : 500; r.end(`${c.text}\n`, () => { if (!c.stays) process.exit(c.ok ? 0 : 1); }); return; }
      if (ended) throw new Error('You have stopped already.');
      if (w === 'type' && sent.length >= SAY) throw new Error('That is all you say to it today. You can still look around and tap.');
      if (over() && ['type', 'press', 'tap'].includes(w)) throw new Error(`${over()} Look at what stands there if you want to, then write notes.md and stop with ./phone done.`);
      if (!Object.hasOwn(does, w)) throw new Error(`You can: ${Object.keys(does).filter((k) => !k.endsWith('!')).join(', ')}. See how.md.`);
      r.end(`${await does[w](...a.map(String))}\n`);
    } catch (e) { r.statusCode = 400; r.end(`${e.message.split('\n').slice(0, 6).join('\n')}\n`); }
  });
}); });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { void close().then((c) => { console.log(c.text ?? c); process.exit(1); }); });
await page.goto(`${site}/i#${invite}`).catch((e) => { console.log(`The page did not open: ${e.message.split('\n')[0].replaceAll(invite, '…')}`); process.exit(1); }); await wait(1000);
if (who.helped && google) { const by = (n) => page.getByRole('button', { name: n, exact: true }); await by('Continue with Google').click({ timeout: 30_000 }); await by(called).click({ timeout: 30_000 }); await by(who.called ?? 'Madam').click({ timeout: 40_000 }); await wait(1500); hand.told.length = 0; }
server.listen(address, () => { console.log(`${name} is on the stage, ${shows(now(), who.zone)} on their clock. The room of the agent:\n${room}`); });
