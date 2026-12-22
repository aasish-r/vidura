// The stage for the eight people of docs/personas. An agent that plays one of them sees a picture and hears what a screen reader hears, and nothing else.
//   node evals/personas/stage.mjs open kabir            their own small world on this machine, with a stand-in for the model. Needs `vite build` in apps/web
//        --laptop      at a computer      --at https://… --invite CODE   the real address, one day only, because no clock there can be moved
//        --model http://…  what the relay asks a model goes there and not to the stand-in. Only play.mjs does that
//   node evals/personas/stage.mjs close kabir           forgets everything through the app, sees that it is gone, takes all down, and writes the page of results
// `open` stays until it is closed. It prints the folder in which the agent has to sit: see README.md.
import { spawn } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { LAPTOP, later, missing, moment, PEOPLE, self, shows } from './people.mjs';

const here = import.meta.dirname, root = path.resolve(here, '../..'), [what, name, ...more] = process.argv.slice(2), flag = (f) => { const i = more.indexOf(`--${f}`); return i < 0 ? undefined : more[i + 1] ?? true; };
if (!['open', 'close'].includes(what) || !Object.hasOwn(PEOPLE, name ?? '')) { console.log(`open or close, and one of: ${Object.keys(PEOPLE).join(' ')}`); process.exit(1); }
const laptop = more.includes('--laptop'), address = path.join(tmpdir(), `vidura-persona-${name}.sock`);
const ask = (words) => new Promise((yes, no) => { const q = http.request({ socketPath: address, method: 'POST' }, (r) => { let t = ''; r.on('data', (d) => { t += d; }); r.on('end', () => yes({ ok: r.statusCode === 200, text: t })); }); q.on('error', no); q.end(JSON.stringify(words)); });
if (what === 'close') { const r = await ask(['close!']).catch(() => ({ ok: false, text: `${name} is not on the stage.` })); console.log(r.text); process.exit(r.ok ? 0 : 1); }
if (await ask(['clock']).then(() => true, () => false)) { console.log(`${name} is on the stage already. Close first.`); process.exit(1); }

const who = { ...PEOPLE[name], ...(laptop ? LAPTOP : {}) }, away = flag('at'), wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const out = path.join(here, 'out', `${new Date().toISOString().slice(0, 16).replaceAll(':', '')}-${name}-simulated`), room = mkdtempSync(path.join(tmpdir(), `room-${name}-`)); mkdirSync(path.join(room, 'pictures')); mkdirSync(out, { recursive: true });
writeFileSync(path.join(room, 'me.md'), self(readFileSync(path.join(root, 'docs/personas', `${name}.md`), 'utf8'))); copyFileSync(path.join(here, 'brief.md'), path.join(room, 'how.md'));
writeFileSync(path.join(room, 'phone'), `#!/usr/bin/env node
const q = require('node:http').request({ socketPath: ${JSON.stringify(address)}, method: 'POST' }, (r) => { r.pipe(process.stdout); r.on('end', () => { process.exitCode = r.statusCode === 200 ? 0 : 1; }); });
q.on('error', () => { console.log('The phone is off.'); process.exitCode = 1; }); q.end(JSON.stringify(process.argv.slice(2)));
`); chmodSync(path.join(room, 'phone'), 0o755); writeFileSync(path.join(room, 'package.json'), '{"type":"commonjs"}');

// ---- their world ----

let world, base; const control = async (n, m = '') => { const r = await fetch(`http://localhost:${base + 10}/${n}/${encodeURIComponent(m)}`); if (!r.ok) throw new Error(await r.text()); return r.json(); };
let site, invite, ahead = 0;
if (away) { site = away.replace(/\/$/, ''); invite = flag('invite'); if (!invite) { console.log('Everybody needs an invite of their own: --invite CODE'); process.exit(1); } } else {
  if (!existsSync(path.join(root, 'apps/web/dist/index.html'))) { console.log('Build it first: cd apps/web && npx vite build'); process.exit(1); }
  base = 4300 + 20 * Object.keys(PEOPLE).indexOf(name);
  world = spawn('node', ['e2e/world/world.mjs'], { cwd: path.join(root, 'apps/web'), env: { ...process.env, WORLD: `${base}`, ...(flag('model') ? { MODEL: flag('model') } : {}) }, stdio: 'ignore' });
  world.on('exit', (code) => { if (code) console.log(`Their world ended by itself (${code}).`); });
  for (let i = 0; ; i++) { if (await control('ready').then(() => true, () => false)) break; if (i > 120 || world.exitCode !== null) { console.log('Their world did not start.'); process.exit(1); } await wait(500); }
  site = `http://localhost:${base + 11}`; ahead = moment(who.opens, who.zone) - Date.now(); await control('ahead', ahead); invite = await control('invite');
}
const now = () => Date.now() + ahead;

// ---- their phone ----

const clockAt = (by) => `{ const R = globalThis.__clock ??= Date, now = () => R.now() + ${Math.round(by)}; globalThis.Date = new Proxy(R, { construct: (t, a, n) => Reflect.construct(t, a.length ? a : [now()], n), apply: () => new R(now()).toString(), get: (t, k) => (k === 'now' ? now : Reflect.get(t, k)) }); }`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const context = await browser.newContext({ viewport: who.size, locale: who.locale, timezoneId: who.zone, colorScheme: who.dark ? 'dark' : 'light', reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true, ...(who.device === 'phone' ? { hasTouch: true, isMobile: true } : {}) });
const page = await context.newPage(), cdp = await context.newCDPSession(page), told = [], happened = []; let finger, off = false;
await page.exposeBinding('vidura_told', (_, t) => { told.push(t); });
await page.exposeBinding('vidura_finger', () => new Promise((yes) => { finger = yes; happened.push('Your phone asks for your finger, for Vidura. You can answer with `finger yes` or `finger no`.'); }));
page.on('download', (d) => { void (async () => { const at = path.join(room, `saved-${d.suggestedFilename()}`); await d.saveAs(at); happened.push(`A file was saved: ${path.basename(at)}`); })(); });
page.on('dialog', (d) => { happened.push(`A question of the browser: ${d.message()}`); void d.dismiss(); });
page.on('filechooser', () => { happened.push('It opens your files, and you have none here.'); });
context.on('page', (p) => { if (p !== page) { happened.push('Another page opened beside it, and you closed it again.'); void p.close(); } });
await cdp.send('WebAuthn.enable'); await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true } });
if (who.slow) await cdp.send('Emulation.setCPUThrottlingRate', { rate: who.slow });
if (who.net) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: who.net[0] * 128, uploadThroughput: who.net[0] * 64, latency: who.net[1] }); }
await context.addInitScript(({ text }) => {
  // The machine's side asks the engine itself (`records!`), beside the page and with numbers that the page never uses. The page passes over answers that are not its own.
  const Real = globalThis.Worker; globalThis.Worker = class extends Real { constructor(...a) { super(...a); if (/\/worker-/.test(String(a[0]))) globalThis.vidura_engine = this; } };
  // This browser cannot hear, and falls over when it is asked. The keyboard's own microphone is what `type` plays.
  Object.defineProperty(globalThis, 'SpeechRecognition', { configurable: true, value: undefined });
  const real = navigator.credentials;
  if (real) for (const way of ['create', 'get']) { const own = real[way].bind(real); real[way] = async (o) => { if (o?.publicKey && !await globalThis.vidura_finger()) throw new DOMException('closed', 'NotAllowedError'); return own(o); }; }
  document.addEventListener('DOMContentLoaded', () => {
    if (text) document.documentElement.style.fontSize = `${text * 100}%`;
    new MutationObserver((all) => { for (const m of all) { const e = (m.target instanceof Element ? m.target : m.target.parentElement)?.closest('[aria-live]'), t = e?.textContent?.trim(); if (t) void globalThis.vidura_told(t); } }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
}, { text: who.text });
// The engine lives in a worker, which has a clock of its own. It is moved before the first line of it runs.
await context.route('**/assets/*.js', async (r) => {
  const file = r.request().url().split('/').pop();
  if (file.startsWith('__clock')) { await r.fulfill({ contentType: 'text/javascript', body: clockAt(ahead) }); return; }
  if (away || !/^(worker|pdf-thread)-/.test(file)) { await r.continue(); return; }
  const o = await r.fetch(); await r.fulfill({ response: o, body: `import './__clock.js';\n${await o.text()}` });
});

// Their phone holds the app's own files (apps/web/src/sw.ts), so it opens and reads without a connection too. That helper is shut out here, because no clock can be moved behind it. So the stage hands out the same files.
const HELD = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }; let head = {};
page.on('response', (r) => { if (!off && r.request().isNavigationRequest() && r.ok() && r.url().startsWith(`${site}/`)) head = r.headers(); });
if (!away) await context.route((u) => off && u.href.startsWith(`${site}/`), async (r) => {
  const asked = new URL(r.request().url()).pathname, name = ['/', '/i', '/link'].includes(asked) ? '/index.html' : asked, at = path.join(root, 'apps/web/dist', name), kind = HELD[path.extname(name)];
  if (r.request().method() !== 'GET' || !kind || name.includes('..') || !existsSync(at)) { await (/__clock/.test(asked) ? r.fallback() : r.abort('internetdisconnected')); return; }
  const body = readFileSync(at), clock = /^\/assets\/(worker|pdf-thread)-/.test(name) ? "import './__clock.js';\n" : '', { 'content-length': _, 'content-encoding': __, ...rest } = kind === 'text/html' ? head : {};
  await r.fulfill({ headers: { ...rest, 'content-type': kind }, body: Buffer.concat([Buffer.from(clock), body]) });
});

// ---- what they see and hear, and how long it takes them ----

const diary = [], sent = [], rang = []; let since = now(); let spent = 0, shot = 0, heard = new Set(), last = '', ended = false;
const minute = () => `${Math.floor(spent / 60)}m${String(Math.floor(spent % 60)).padStart(2, '0')}`;
const write = (does, more = {}) => { const row = { minute: minute(), clock: shows(now(), who.zone), does, ...more }; diary.push(row); writeFileSync(path.join(out, 'diary.jsonl'), diary.map((d) => JSON.stringify(d)).join('\n')); };
/** The roles and names in reading order. Addresses are no part of what anybody hears. */
const reader = async () => (await page.locator('body').ariaSnapshot().catch(() => '')).split('\n').filter((l) => !/^\s*- \/url:/.test(l)).join('\n');
async function see(does, more) {
  for (let i = 0; i < 20 && await page.locator('[aria-busy=true]').count().catch(() => 0); i++) await wait(150);
  const text = await reader(), lines = text.split('\n').map((l) => l.trim()), fresh = lines.filter((l) => !heard.has(l)); heard = new Set(lines);
  // Only what is new is read. The rest was read before.
  spent += fresh.join(' ').replace(/^- \w+|[":\-[\]]/g, ' ').split(/\s+/).filter(Boolean).length / who.reads;
  const picture = `${String(++shot).padStart(3, '0')}-${minute()}-simulated.png`; await page.screenshot({ path: path.join(room, 'pictures', picture) }).then(() => utimesSync(path.join(room, 'pictures', picture), new Date(0), new Date()), () => {});
  const aloud = told.splice(0).filter((t, i, all) => t !== all[i - 1]), also = happened.splice(0); write(does, { ...more, picture, ...(aloud.length ? { aloud } : {}), ...(also.length ? { also } : {}) });
  sent.at(-1)?.heard.push(...aloud.filter((t) => !sent.at(-1).heard.includes(t)));
  const same = text === last; last = text;
  // No keyboard is drawn in the picture, so whoever taps a field would think that nothing has happened.
  const field = await page.evaluate(() => { const e = document.activeElement; return (e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && !/^(checkbox|radio|button|submit|file)$/.test(e.type))) ? e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.placeholder || 'a field' : ''; }).catch(() => '');
  return [`${shows(now(), who.zone)}. You have been at it for ${minute()}.${off ? ' No connection.' : ''}`, ...also, ...aloud.map((t) => `Said aloud: ${t}`), ...(field ? [`${who.device === 'phone' ? 'The keyboard has come up from below (it is not in the picture), and the' : 'The'} cursor stands in "${field}". You can type now.`] : []), same ? 'Nothing you can hear has changed.' : text || 'Nothing is there.', `Picture: pictures/${picture}`].join('\n');
}
const TAPPED = ['button', 'link', 'textbox', 'checkbox', 'radio', 'searchbox', 'tab', 'switch', 'menuitem', 'combobox'];
/** Where a finger would really meet it: in its middle, or higher or lower where the middle is covered. Nobody taps what lies under something else or outside the screen. */
const open = (e) => e.evaluate((el) => {
  if (el.closest('[inert]')) return null; const b = el.getBoundingClientRect(), x = b.left + b.width / 2;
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
const press = async (x, y) => { await (who.device === 'phone' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)); spent += 1.5; await wait(700); };
const typing = () => page.evaluate(() => { const e = document.activeElement; return e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && !/^(checkbox|radio|button|submit|file)$/.test(e.type)); });
/** What stands in the fields. What stood there and is gone after Enter or a tap has been sent. */
const written = () => page.evaluate(() => [...document.querySelectorAll('textarea, input')].map((e) => e.value.trim()).filter(Boolean)).catch(() => []);
const local = (at) => new Intl.DateTimeFormat('sv-SE', { timeZone: who.zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(at);
const sending = async (act) => { const before = await written(), at = now(); await act(); const after = await written(); for (const text of before) if (!after.includes(text) && await page.evaluate(() => location.protocol !== 'about:')) sent.push({ day: local(at).slice(0, 10), moment: `${shows(at, who.zone).split(/[ ,]/)[0]} ${local(at).slice(11)}`, text, heard: [] }); };
/** One question to the engine beside the page. It writes nothing. */
const beside = (m, answer) => page.evaluate(({ m, answer }) => new Promise((yes, no) => {
  const w = globalThis.vidura_engine, n = 9e8 + Math.floor(Math.random() * 1e6); if (!w) { yes(null); return; }
  const over = setTimeout(() => { w.removeEventListener('message', hear); no(new Error('the engine said nothing')); }, 15_000);
  const hear = ({ data: d }) => { if (d.n !== n) return; clearTimeout(over); w.removeEventListener('message', hear); if (m.k === 'agenda') w.postMessage({ k: 'stop', n }); if (d.k !== answer) no(new Error(`the engine said ${d.k}`)); else yes(m.k === 'agenda' ? d.out : new TextDecoder().decode(d.out.file.bytes)); };
  w.addEventListener('message', hear); w.postMessage({ ...m, n });
}), { m, answer });
/** A page rings nothing. What an Android phone would have rung by then is kept, so that a day can be compared with what was asked for. */
async function passes(to) {
  const a = await beside({ k: 'agenda' }, 'draw').catch((e) => { console.log(`What rings could not be read: ${e.message.split('\n')[0]}`); return null; }), all = (a?.entries ?? []).map((e) => ({ id: e.id, at: e.at, local: local(e.at), title: e.title })).sort((x, y) => x.at - y.at);
  rang.push(...all.filter((e) => e.at > since && e.at <= to && !rang.some((r) => r.id === e.id))); since = Math.max(since, to); return all.filter((e) => e.at > to);
}
const KEYS = { enter: 'Enter', tab: 'Tab', escape: 'Escape', backspace: 'Backspace', space: 'Space' };
const wrong = (t) => { throw new Error(t); };
const does = {
  look: () => see('look'),
  clock: async () => shows(now(), who.zone),
  'now!': async () => `${Math.round(now())}`,
  'minute!': async () => minute(),
  /** For the machine's side and not for the person: play.mjs asks for it in the evening, and it leaves no line in the diary. */
  async 'records!'() { const agenda = await passes(now()), t = await beside({ k: 'run', c: { do: 'export', as: 'data' } }, 'back'); return JSON.stringify({ day: local(now()).slice(0, 10), sent, rang, agenda, records: t ? JSON.parse(t).records : [] }); },
  async tap(...a) {
    if (a.length === 2 && a.every((x) => /^\d+$/.test(x))) { const [x, y] = a.map(Number); if (x >= who.size.width || y >= who.size.height) wrong('That is beside the screen.'); await sending(() => press(x, y)); return see(`tap ${x} ${y}`); }
    const nth = /^\d+$/.test(a.at(-1)) && a.length > 1 ? Number(a.pop()) : 0, words = a.join(' ') || wrong('Tap what?'), all = await places(words), seen = all.filter((p) => p.at);
    if (!all.length) { spent += 3; write(`tap "${words}"`, { also: ['not there'] }); wrong(`There is no "${words}" to tap.`); }
    if (!seen.length) { spent += 3; write(`tap "${words}"`, { also: ['not in sight'] }); wrong(`"${words}" is not on the part you see. It is further ${all[0].b.y < 0 ? 'up' : 'down'}, or something lies over it.`); }
    if (seen.length > 1 && !nth) wrong(`There are ${seen.length} of those: ${seen.map((s, i) => `${i + 1} "${s.says}"`).join(', ')}. Say which, such as: tap "${words}" 1`);
    const { at } = seen[(nth || 1) - 1] ?? wrong(`There are only ${seen.length}.`); await sending(() => press(...at)); return see(`tap "${words}"${nth ? ` ${nth}` : ''}`);
  },
  async type(...a) { const words = a.join(' ') || wrong('Type what?'); if (!await typing()) wrong('Your words go nowhere: no field has the cursor. Tap one first.'); await page.keyboard.type(words, { delay: 15 }); spent += words.length / who.types; await wait(300); return see(`type "${words}"`); },
  async press(key = '', n = '1') {
    if (/^back$/i.test(key)) { const at = page.url(); await page.goBack({ timeout: 5000 }).catch(() => null); if (page.url() === 'about:blank') { await page.goForward().catch(() => null); happened.push('That was the first page. One more, and you are out of it.'); } else if (page.url() === at) happened.push('Back changed no page.'); }
    else { const k = KEYS[key.toLowerCase()] ?? wrong(`The keys are: ${Object.keys(KEYS).join(', ')}, back.`); const go = async () => { for (let i = 0; i < Math.min(200, Number(n) || 1); i++) await page.keyboard.press(k); await wait(700); }; if (k === 'Enter') await sending(go); else await go(); }
    spent += 1; return see(`press ${key}${n === '1' ? '' : ` ${n}`}`);
  },
  async scroll(way = 'down') { if (!/^(up|down)$/.test(way)) wrong('Up or down.'); await page.mouse.move(who.size.width / 2, who.size.height / 2); await page.mouse.wheel(0, (way === 'up' ? -0.7 : 0.7) * who.size.height); spent += 1; await wait(400); return see(`scroll ${way}`); },
  async wait(s = '3') { const n = Math.min(60, Math.max(1, Number(s) || 3)); await wait(n * 1000); spent += n; return see(`wait ${n}`); },
  async later(...a) {
    if (away) wrong('Here the time is the real one. Wait, or come back later.');
    const to = later(now(), a.join(' '), who.zone); await passes(to); await page.goto('about:blank'); ahead += to - now(); await control('ahead', Math.round(ahead)); await context.addInitScript(clockAt(ahead)); await page.goto(`${site}/`); heard = new Set(); await wait(1200); return see(`later ${a.join(' ')}`);
  },
  async data(way) { if (!/^(on|off)$/.test(way ?? '')) wrong('On or off.'); off = way === 'off'; await context.setOffline(off); if (base) await control(off ? 'cut' : 'mend', `${base + 11}`); await wait(1000); return see(`data ${way}`); },
  async finger(way) { if (!finger) wrong('Nothing asks for your finger.'); if (!/^(yes|no)$/.test(way ?? '')) wrong('Yes or no.'); const f = finger; finger = undefined; f(way === 'yes'); await wait(1200); return see(`finger ${way}`); },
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
    finger?.(false); off = false; await context.setOffline(false); if (base) await control('mend', `${base + 11}`);
    await page.goto('about:blank'); await page.goto(`${site}/`); const bar = page.getByRole('textbox', { name: /./ }).first(), yes = page.locator('.turn, .page-in').getByRole('button', { name: /^Forget everything/ }).first(), gone = page.getByText(/^Gone from this device now\./).first();
    // Whoever never said a word is still asked how to be addressed. A sentence in place of the answer is a sentence.
    for (let i = 0; i < 2 && !await yes.isVisible(); i++) { await bar.waitFor({ timeout: 20_000 }); await bar.fill('Forget everything'); await page.keyboard.press('Enter'); await yes.waitFor({ timeout: 15_000 }).catch(() => {}); }
    await yes.click({ timeout: 5000 }); await gone.waitFor({ timeout: 60_000 }); const line = await gone.innerText(); await page.screenshot({ path: path.join(out, 'gone-simulated.png') }); return line;
  } catch (e) { await page.screenshot({ path: path.join(out, 'not-gone-simulated.png') }).catch(() => {}); return e; }
}
/** Whoever never opened a picture has only listened, and says nothing about what is seen. The disk keeps when a file was last read. */
const looked = () => diary.filter((d) => d.picture && statSync(path.join(room, 'pictures', d.picture), { throwIfNoEntry: false })?.atimeMs > 0).length;
const SIMULATED = '> **Simulated.** An AI agent played this invented person. Nobody lived this. What stands here is a hint where to look, and never a proof that people like it or understand it. Two things a played person cannot tell at all: **whether somebody comes back after a month, and what it is worth to them.** Such a player is good at dead ends and confusing words, and bad at delight, boredom and trust.';
function page_of_results(gone) {
  const notes = path.join(room, 'notes.md'), t = [`# ${name[0].toUpperCase()}${name.slice(1)}, simulated`, '', SIMULATED, '', `On ${who.device === 'phone' ? 'a phone' : 'a laptop'}, ${who.size.width} by ${who.size.height}${who.text ? `, text at ${who.text * 100}%` : ''}${who.slow ? `, ${who.slow} times slower than this machine` : ''}. ${away ? 'At the real address.' : `In a world of its own on one machine, with ${more.includes('--pretended') ? 'nobody behind it: person and model were both pretended, to try the stage' : flag('model') ? 'the real model behind our own relay' : 'a stand-in for the model, so what it understood says nothing about Vidura'}.`} Their time is worked out from how fast they read, type and tap: ${minute()}. **Of ${diary.filter((d) => d.picture).length} pictures ${looked()} were opened**, and what was not opened was only heard.`, '',
    existsSync(path.join(room, 'days.md')) ? ['days.md', 'interview.md', 'machine.md'].filter((f) => existsSync(path.join(room, f))).map((f) => readFileSync(path.join(room, f), 'utf8').trim()).join('\n\n') : ended ? readFileSync(notes, 'utf8').replace(/^# /gm, '## ').trim() : '## No notes\n\nThe agent stopped before it wrote any.', '', '## Minute by minute (simulated)', '', '| Minute | Their clock | They | |', '| --- | --- | --- | --- |',
    ...diary.map((d) => `| ${d.minute} | ${d.clock} | ${(d.note ? `*${d.note}*` : d.does).replaceAll('|', '/').replaceAll('\n', ' ')} | ${[d.picture && `[picture](pictures/${d.picture})`, ...(d.also ?? []), ...(d.aloud ?? []).map((a) => `“${a}”`)].filter(Boolean).join('; ').replaceAll('|', '/').replaceAll('\n', ' ')} |`), '', `Wiped afterwards: ${gone instanceof Error ? '**not seen to be gone**' : `"${gone}"`}`, ''];
  writeFileSync(path.join(out, 'README.md'), t.join('\n')); cpSync(path.join(room, 'pictures'), path.join(out, 'pictures'), { recursive: true });
  for (const f of ['interview.json', 'machine.json']) if (existsSync(path.join(room, f))) copyFileSync(path.join(room, f), path.join(out, f));
}
let closing = false;
async function close() {
  if (closing) return 'It is closing already.'; closing = true; const gone = await forget(), failed = gone instanceof Error; page_of_results(gone);
  await browser.close().catch(() => {}); if (world) { const over = new Promise((r) => world.once('exit', r)); world.kill('SIGTERM'); await Promise.race([over, wait(10_000)]); }
  rmSync(room, { recursive: true, force: true }); rmSync(address, { force: true });
  return { ok: !failed || !!world, text: `${failed ? (away ? `NOT GONE at ${site}: ${gone.message.split('\n')[0]}. Somebody has to take this vault away by hand.` : `The app did not say that it is gone (${gone.message.split('\n')[0]}). Their world was on this machine only and is deleted.`) : 'Everything is forgotten, and the app said so.'}\nThe page of results: ${path.relative(root, path.join(out, 'README.md'))}` };
}

rmSync(address, { force: true }); let turn = Promise.resolve();
const server = http.createServer((q, r) => { let t = ''; q.on('data', (d) => { t += d; }); q.on('end', () => {
  // One thing at a time, as with one pair of hands.
  turn = turn.then(async () => {
    const [w = 'look', ...a] = JSON.parse(t);
    try {
      if (w === 'close!') { const c = await close(); r.statusCode = c.ok ? 200 : 500; r.end(`${c.text}\n`, () => process.exit(c.ok ? 0 : 1)); return; }
      if (ended) throw new Error('You have stopped already.');
      if (!Object.hasOwn(does, w)) throw new Error(`You can: ${Object.keys(does).filter((k) => !k.endsWith('!')).join(', ')}. See how.md.`);
      r.end(`${await does[w](...a.map(String))}\n`);
    } catch (e) { r.statusCode = 400; r.end(`${e.message.split('\n').slice(0, 6).join('\n')}\n`); }
  });
}); });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { void close().then((c) => { console.log(c.text ?? c); process.exit(1); }); });
if (!away) await context.addInitScript(clockAt(ahead));
await page.goto(`${site}/i#${invite}`); await wait(1000);
server.listen(address, () => { console.log(`${name} is on the stage, ${shows(now(), who.zone)} on their clock. The room of the agent:\n${room}`); });
