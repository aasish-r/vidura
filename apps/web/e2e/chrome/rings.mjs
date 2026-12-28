// Does a ring come through Google's own service into a real Chrome, and onto the desktop? Everything is real here but three things: the server runs on this machine (world.mjs), the AI is a stand-in, and the desktop is
// desktop.py, which writes down what Chrome hands to it, as a Windows or a Mac would show it. `xvfb-run dbus-run-session -- node e2e/chrome/rings.mjs`, after `vite build`. It waits for real minutes, so it takes most of an hour.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { chromium } from '@playwright/test';

const HERE = import.meta.dirname, WEB = path.resolve(HERE, '../..'), BASE = 4170, ONE = BASE + 11, TWO = BASE + 12, ZONE = 'Asia/Kolkata', MIN = 60_000, STEP = 5 * MIN;
const world = async (name, more = '') => { const r = await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`); if (!r.ok) throw new Error(await r.text()); return r.json(); };
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), clock = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(ms), day = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(ms), tell = (...a) => { console.log(new Date().toISOString().slice(11, 19), ...a); };
const until = async (what, look, ms = 60_000) => { const end = Date.now() + ms; for (;;) { const got = await look(); if (got) return got; if (Date.now() > end) throw new Error(`waited ${Math.round(ms / 1000)} s for: ${what}`); await wait(300); } };

const wrong = []; let judged = 0;
/** One thing that is to be so. The next ones are looked at all the same: a run costs an hour. */
async function so(what, look) { judged++; try { const more = await look(); tell('YES ', what, typeof more === 'string' ? `(${more})` : ''); return true; } catch (e) { wrong.push(what); tell('NO  ', what, '\n      ', e.message); return false; } }

// ---- the desktop ----
const shown = [], desk = spawn('/usr/bin/python3', [path.join(HERE, 'desktop.py')], { stdio: ['pipe', 'pipe', 'inherit'] });
createInterface({ input: desk.stdout }).on('line', (l) => { const x = JSON.parse(l); shown.push(x); tell('desk', l); });
await until('the desktop', () => shown.some((x) => x.is_ === 'ready'), 15_000);
const rings = (title, from = 0) => shown.filter((x) => x.is_ === 'shown' && x.when >= from && x.title === title);

// ---- the server ----
const server = spawn(process.execPath, ['e2e/world/world.mjs'], { cwd: WEB, env: { ...process.env, MAKERS: 'real' }, stdio: ['ignore', 'inherit', 'inherit'] });
await until('the server', () => fetch(`http://localhost:${BASE + 10}/ready`).then((r) => r.ok, () => false), 90_000);

// ---- Chrome, as it is installed and as a person starts it. Only the port for this script is ours ----
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
class Chrome {
  constructor(name, port) { this.name = name; this.port = port; this.folder = mkdtempSync(path.join(tmpdir(), `chrome-${name}-`)); }
  async open(at = 'about:blank') {
    this.run = spawn(CHROME, [`--user-data-dir=${this.folder}`, `--remote-debugging-port=${this.port}`, '--no-first-run', '--no-default-browser-check', '--password-store=basic', '--force-renderer-accessibility', '--window-size=1100,900', at], { env: { ...process.env, TZ: ZONE, LANGUAGE: 'en_IN', ACCESSIBILITY_ENABLED: '1' }, stdio: 'ignore' });
    const url = `http://127.0.0.1:${this.port}`; await until(`${this.name} to start`, () => fetch(`${url}/json/version`).then((r) => r.ok, () => false), 60_000);
    this.on = await chromium.connectOverCDP(url); this.at = this.on.contexts()[0]; return this;
  }
  page() { return this.at.newPage(); }
  /** As somebody who closes Chrome itself, and not a window of it. */
  async quit() { const gone = new Promise((r) => { this.run.once('exit', r); }), cdp = await this.on.newBrowserCDPSession(); await cdp.send('Browser.close').catch(() => {}); await Promise.race([gone, wait(20_000)]); if (this.run.exitCode === null && this.run.signalCode === null) { tell(this.name, 'did not end by itself'); this.run.kill('SIGKILL'); } }
}
const press = (name) => new Promise((yes, no) => { const p = spawn('/usr/bin/python3', [path.join(HERE, 'press.py'), name, '30'], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; }); p.on('exit', (code) => { if (code) no(new Error(out)); else yes(out.trim()); }); });

const at = (door, place = '') => `http://localhost:${door}/${place}`, button = (page, name) => page.getByRole('button', { name }), goes = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
async function say(page, words) {
  await goes(page, '#/'); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); const yes = page.locator('.may-go').getByRole('button', { name: 'Yes, you may' }), done = page.locator('main').getByRole('button', { name: /^(Undo|Right)$/ });
  await yes.or(done).first().waitFor({ timeout: 60_000 }); if (await yes.isVisible()) { await yes.click(); await done.first().waitFor({ timeout: 60_000 }); } return page.locator('main').innerText();
}
const copied = async (page) => { await goes(page, '#/devices'); await until('the locked copy', async () => /^Last locked copy: /.test(await page.locator('.title p').textContent().catch(() => '') ?? ''), 60_000); };

let first, page; try {
  first = await new Chrome('one', 9333).open(); tell('Chrome', (await first.on.version())); page = await first.page();
  await page.goto(at(ONE, `i#${await world('invite', 'choices,medicines')}`)); await button(page, 'I am 18 or over. Use my invite').click(); await say(page, 'Remind me to water the plants'); await copied(page);

  // Three hours, one after the other. The nearest leaves time for all that has to be done before it.
  const t1 = Math.ceil((Date.now() + 2 * MIN) / STEP) * STEP, t2 = t1 + STEP, t3 = t2 + STEP, at1 = clock(t1), at2 = clock(t2), at3 = clock(t3);
  await so('the page has not been allowed anything yet', async () => { const p = await page.evaluate(() => Notification.permission); if (p !== 'default') throw new Error(p); });
  tell(await say(page, `Remind me to call the bank on ${day(t1)} at ${at1}`));
  await so('under the answer it asks, and Chrome shows its own question', async () => { await button(page, 'Allow').click({ timeout: 30_000 }); return press('Allow'); });
  await so('Chrome has a place at its maker, and our server took it', async () => { await page.getByText(/I have just rung once/).first().waitFor({ timeout: 90_000 }); const p = await page.evaluate(async () => { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); return s && new URL(s.endpoint).host; }); if (!p) throw new Error(`no place: ${await page.locator('main').innerText()}`); return p; });
  await so('the first ring, to try it, stands on the desktop', async () => { const x = await until('it', () => rings('This is how I ring.')[0]); return `${x.app}: ${x.title} ${x.body}`; });
  await say(page, `Remind me to pay the rent on ${day(t2)} at ${at2}`); await say(page, `Remind me to post the letter on ${day(t3)} at ${at3}`); await copied(page);
  tell('the server sent', JSON.stringify(await world('pushed')));

  await so(`with the page open it rings at ${at1}`, async () => { const x = await until('it', () => rings(`A reminder, ${at1}`)[0], t1 - Date.now() + 90_000); return `${Math.round((x.when - t1) / 1000)} s after the hour`; });
  // The page is closed, and Chrome runs on.
  const blank = await first.page(); for (const p of first.at.pages()) if (p !== blank) await p.close();
  await so(`with the page closed it rings at ${at2}`, async () => { const x = await until('it', () => rings(`A reminder, ${at2}`)[0], t2 - Date.now() + 90_000); return `${Math.round((x.when - t2) / 1000)} s after the hour`; });
  await so('a tap opens Vidura at the thing that rang', async () => { const x = rings(`A reminder, ${at2}`)[0]; if (!x) throw new Error('nothing to tap'); const came = first.at.waitForEvent('page', { timeout: 30_000 }); desk.stdin.write(`tap ${x.id}\n`); page = await came; await page.getByText('Pay the rent').first().waitFor({ timeout: 30_000 }); return page.url().replace(/[0-9a-z-]{12,}/g, '…'); });
  // Chrome is closed altogether.
  await first.quit(); await wait(Math.max(0, t3 - Date.now() + 40_000)); const again = Date.now(); if (rings(`A reminder, ${at3}`).length) tell('it rang while Chrome was closed');
  await first.open(); await so(`with Chrome itself closed at ${at3} it comes when Chrome is opened again, with no page of ours`, async () => { const x = await until('it', () => rings(`A reminder, ${at3}`, again)[0], 120_000); return `${Math.round((x.when - again) / 1000)} s after the opening`; });
} catch (e) { wrong.push('the way itself'); tell('BROKEN', e.stack); if (page) tell(await page.locator('body').innerText().catch(() => 'no page')); }
tell('the server sent', JSON.stringify(await world('pushed').catch(() => 'nothing: no server')));
await first?.quit().catch(() => {}); server.kill(); desk.kill();
console.log(`\n${judged} looked at, ${wrong.length} wrong${wrong.map((w) => `\n  - ${w}`).join('')}`); process.exit(wrong.length || !judged ? 1 : 0);
