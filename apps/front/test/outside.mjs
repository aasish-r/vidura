// The page as Cloudflare's own Pages runtime serves it, tried by somebody who has got words or markup into it: nothing may run that is not
// ours, and nothing may reach another address. Every try is made on a page without rules first, where it has to work, so that a try that
// could never work proves nothing.      npm run build -w @vidura/web && npm run build -w @vidura/front && node apps/front/test/outside.mjs chromium webkit
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import * as playwright from 'playwright';
import { POLICY } from '../policy.ts';

const front = path.resolve(import.meta.dirname, '..'), SITE = 'http://localhost:8791', OUT = 'http://127.0.0.1:8792', BARE = 'http://localhost:8793';
const say = (s) => process.stdout.write(`${s}\n`);

/** The other address. It answers everything kindly and writes down what it was asked, and who sent the person. */
const heard = [];
const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const outside = http.createServer((q, r) => {
  const { pathname } = new URL(q.url, OUT); heard.push({ path: pathname, referer: q.headers.referer });      // each try has a folder of its own, so many can be made at once
  const [type, body] = pathname.endsWith('.js') ? ['text/javascript', 'globalThis.ran = true;'] : pathname.endsWith('.css') ? ['text/css', 'body { --in: 1 }'] : pathname.endsWith('.gif') ? ['image/gif', pixel]
    : pathname.endsWith('/framing') ? ['text/html', `<iframe src="${SITE}/"></iframe>`] : ['text/html', '<p>outside</p>'];
  r.writeHead(200, { 'content-type': type, 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }).end(body);
}).listen(8792, '127.0.0.1');
outside.on('upgrade', (q, s) => { heard.push({ path: new URL(q.url, OUT).pathname }); s.destroy(); });
/** The same kind of page with no rules at all, or with ours and one of them given away: `?loose=img-src`. */
const loose = (rule) => [...POLICY.split('; ').filter((p) => !p.startsWith(`${rule} `) && !(rule === 'script-src' && /trusted-types/.test(p))), `${rule} ${OUT}`, ...(rule === 'form-action' ? [`frame-src ${OUT}`] : [])].join('; ');   // the form of the try sends into a frame
const bare = http.createServer((q, r) => { const rule = new URL(q.url, BARE).searchParams.get('loose'); r.writeHead(200, { 'content-type': 'text/html', ...(rule ? { 'content-security-policy': loose(rule) } : {}) }).end('<!doctype html><html><head><title>t</title></head><body></body></html>'); }).listen(8793);

/** Tries that would send something out. The outside server must hear each from the bare page, and none from ours. */
const SENDS = {
  script: (o) => { const s = document.createElement('script'); s.src = `${o}/script.js`; document.head.append(s); },
  module: (o) => import(`${o}/module.js`),
  image: (o) => { const i = new Image(); i.src = `${o}/image.gif?secret`; document.body.append(i); },
  'image in markup': (o) => { document.body.insertAdjacentHTML('beforeend', `<img src="${o}/markup.gif">`); },
  'image in a style': (o) => { document.body.style.backgroundImage = `url(${o}/style.gif)`; },
  request: (o) => fetch(`${o}/request`, { method: 'POST', body: 'x' }),
  'request without an answer': (o) => fetch(`${o}/blind`, { mode: 'no-cors' }),
  'old request': (o) => { const x = new XMLHttpRequest(); x.open('GET', `${o}/xhr`); x.send(); },
  beacon: (o) => { navigator.sendBeacon(`${o}/beacon`, 'x'); },
  socket: (o) => { new WebSocket(`${o.replace('http', 'ws')}/socket`); },
  events: (o) => { new EventSource(`${o}/events`); },
  'style sheet': (o) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `${o}/sheet.css`; document.head.append(l); },
  font: (o) => { const f = new FontFace('f', `url(${o}/font.woff2)`); document.fonts.add(f); return f.load(); },
  frame: (o) => { const f = document.createElement('iframe'); f.src = `${o}/frame`; document.body.append(f); },
  object: (o) => { const f = document.createElement('object'); f.data = `${o}/object`; document.body.append(f); },
  sound: (o) => { const a = document.createElement('audio'); a.src = `${o}/sound.mp3`; a.preload = 'auto'; document.body.append(a); a.load(); },
  form: (o) => { const f = document.createElement('form'); f.action = `${o}/form`; f.method = 'post'; const i = document.createElement('iframe'); i.name = 'away'; f.target = 'away'; document.body.append(i, f); f.submit(); },
  // WebKit fetches nothing ahead.
  'fetched ahead': (o) => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = `${o}/ahead`; document.head.append(l); },
  base: (o) => { const b = document.createElement('base'); b.href = `${o}/base/`; document.head.append(b); const i = new Image(); i.src = 'after.gif'; document.body.append(i); },
};
/** What our page may never be able to ask for. */
/** Which rule holds which try. With that one rule given away the try has to get out, or this test would not notice a rule that is gone. */
const HOLDS = { 'script-src': 'script', 'img-src': 'image', 'connect-src': 'request', 'style-src': 'style sheet', 'font-src': 'font', 'frame-src': 'frame', 'form-action': 'form' };
const OFF = ['camera', 'geolocation', 'payment', 'usb', 'display-capture', 'clipboard-read', 'local-fonts', 'idle-detection'];
/** Tries to run words as code, on our own page. Each must leave `ran` unset. */
const RUNS = {
  'a script in the page': () => { const s = document.createElement('script'); s.textContent = 'globalThis.ran = true'; document.head.append(s); },
  'a script from words': () => { const s = document.createElement('script'); s.src = 'data:text/javascript,globalThis.ran=true'; document.head.append(s); },
  'a handler in markup': () => { document.body.insertAdjacentHTML('beforeend', '<img src="x" onerror="globalThis.ran = true">'); },
  'a handler on an element': () => { const b = document.createElement('button'); b.setAttribute('onclick', 'globalThis.ran = true'); document.body.append(b); b.click(); },
  'a link that is code': () => { const a = document.createElement('a'); a.setAttribute('href', 'javascript:void(globalThis.ran = true)'); document.body.append(a); a.click(); },
  'a timer with words': () => { setTimeout('globalThis.ran = true', 0); },
  'a worker from words': () => new Promise((yes) => { const w = new Worker(URL.createObjectURL(new Blob(['postMessage(1)']))); w.onmessage = () => { globalThis.ran = true; yes(); }; w.onerror = yes; setTimeout(yes, 500); }),
};

const pages = spawn('npx', ['wrangler', 'pages', 'dev', 'dist', '--port', '8791', '--show-interactive-dev-session=false'], { cwd: front, detached: true, stdio: 'ignore', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
let bad = 0, count = 0;
const check = (ok, what) => { if (!ok) bad++; say(`${ok ? 'pass' : 'FAIL'}  ${what}`); };
try {
  for (let i = 0; ; i++) { try { if ((await fetch(SITE)).ok) break; } catch { /* not up yet */ } assert.ok(i < 120, 'Pages did not start'); await new Promise((r) => setTimeout(r, 500)); }
  for (const name of process.argv.slice(2)) {
    say(`-- ${name}`);
    const browser = await playwright[name].launch();
    /** A fresh page each time, so that one try does not stand in the way of the next. `act` gets the folder that is this try's own at the other address. */
    const on = async (address, act, after, wait = async (page) => { await page.waitForTimeout(400); }) => {
      const context = await browser.newContext({ serviceWorkers: 'block' }), page = await context.newPage(), own = `/t${++count}`;
      try { await page.goto(address.replace('OWN', own)); await act(page, OUT + own); await wait(page, own); return after ? await after(page, own) : heard.filter((h) => h.path.startsWith(`${own}/`)).map((h) => h.path); } finally { await context.close(); }
    };
    const run = (f) => (page, o) => page.evaluate(`(async () => { try { await Promise.race([(${f})(${JSON.stringify(o)}), new Promise((y) => setTimeout(y, 1000))]); } catch {} })()`);
    /** Six at a time. */
    const all = async (tries, one) => { const left = Object.entries(tries); await Promise.all(Array.from({ length: 6 }, async () => { for (let t = left.shift(); t; t = left.shift()) await one(...t); })); };
    await all(SENDS, async (n, f) => {
      if (n === 'fetched ahead' && name === 'webkit') return;
      // A slow machine may ask late. So the free page is waited for, and ours then gets twice as long to give itself away.
      let took = 0; const free = await on(BARE, run(f), undefined, async (page, own) => { const from = Date.now(); while (Date.now() - from < 10_000 && !heard.some((h) => h.path.startsWith(`${own}/`))) await page.waitForTimeout(50); took = Date.now() - from; });
      if (!free.length) { check(false, `${n}: does not even work without rules, so this proves nothing`); return; }
      const got = await on(`${SITE}/`, run(f), undefined, (page) => page.waitForTimeout(Math.max(400, 2 * took))); check(got.length === 0, `nothing leaves: ${n}${got.length ? ` (${got})` : ''}`);
    });
    const ran = (page) => page.evaluate('globalThis.ran === true');
    await all(RUNS, async (n, f) => {
      if (!await on(BARE, run(f), ran)) { check(false, `${n}: does not even run without rules, so this proves nothing`); return; }
      check(!await on(`${SITE}/`, run(f), ran), `nothing runs: ${n}`);
    });
    await all(HOLDS, async (rule, n) => { check((await on(`${BARE}/?loose=${rule}`, run(SENDS[n]), undefined, async (page, own) => { for (let i = 0; i < 200 && !heard.some((h) => h.path.startsWith(`${own}/`)); i++) await page.waitForTimeout(50); })).length > 0, `noticed, were it given away: ${rule}`); });
    const framed = await on(`${OUT}OWN/framing`, async () => {}, async (page) => { const f = page.frames()[1]; return f ? await f.evaluate('!!document.getElementById("app")').catch(() => false) : false; });
    check(!framed, 'no other page can put ours in a frame');
    const link = await on(`${SITE}/i#CODE`, (page, o) => page.evaluate(`{ const a = document.createElement('a'); a.href = ${JSON.stringify(`${o}/link`)}; document.body.append(a); a.click(); }`), async (page, own) => { await page.waitForURL(`${OUT}${own}/link`); return heard.filter((h) => h.path === `${own}/link`); });
    check(link.length > 0 && link.every((h) => h.referer === undefined), 'a link out does not say where the person was');
    const may = await on(`${SITE}/`, async () => {}, (page) => page.evaluate("document.featurePolicy ? document.featurePolicy.allowedFeatures() : []"));
    const wrong = OFF.filter((f) => may.includes(f));
    check(!wrong.length, `the page may not even ask for what it does not use${wrong.length ? ` (${wrong})` : ''}`);
    check(await on(`${SITE}/`, (page) => page.waitForFunction("document.getElementById('app')?.childElementCount > 0"), () => true), 'and our own app runs under these rules');
    await browser.close();
  }
} finally { process.kill(-pages.pid); outside.close(); bare.close(); }
process.exit(bad ? 1 : 0);
