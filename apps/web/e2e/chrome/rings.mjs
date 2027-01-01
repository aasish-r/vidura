// Does a ring come through Google's own service into a real Chrome, and onto the desktop? Everything is real here but three things: the server runs on this machine (world.mjs), the AI is a stand-in, and the desktop is
// desktop.py, which writes down what Chrome hands to it, as a Windows or a Mac would show it. `xvfb-run dbus-run-session -- node e2e/chrome/rings.mjs tasks`, after `vite build`. It waits for real minutes, so it takes most of an hour.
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
/** `title`: what it is about, in whatever case. `body`: its hour, or which medicine it is. */
const rings = (title, from = 0, body = '') => shown.filter((x) => x.is_ === 'shown' && x.when >= from && x.title.toLowerCase() === title.toLowerCase() && String(x.body ?? '').includes(body));

// ---- the server ----
const which = process.argv[2] ?? 'tasks';
const server = spawn(process.execPath, ['e2e/world/world.mjs'], { cwd: WEB, env: { ...process.env, MAKERS: which === 'minutes' || which === 'open' ? 'own' : 'real' }, stdio: ['ignore', 'inherit', 'inherit'] });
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
  /** Lets go of Chrome, which goes on by itself. While Playwright holds a page, that page is told that somebody looks at it, whatever lies in front. */
  async alone() { await this.on.close(); }
  async tabs() { return (await fetch(`http://127.0.0.1:${this.port}/json/list`).then((r) => r.json())).filter((t) => t.type === 'page'); }
  async front(url) { const t = (await this.tabs()).find((x) => x.url === url); if (!t) throw new Error(`no tab at ${url}`); await fetch(`http://127.0.0.1:${this.port}/json/activate/${t.id}`); }
  /** What a tab says of itself, with nobody holding it. */
  async asks(at, js) {
    const t = (await this.tabs()).find((x) => x.url.startsWith(at)); if (!t) throw new Error(`no tab at ${at}`); const s = new WebSocket(t.webSocketDebuggerUrl); await new Promise((yes, no) => { s.onopen = yes; s.onerror = () => no(new Error('no line to the tab')); });
    try { return await new Promise((yes, no) => { s.onmessage = (m) => { const { id, result } = JSON.parse(m.data); if (id === 1) yes(result?.result?.value); }; s.onclose = () => no(new Error('the tab hung up')); s.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: js, returnByValue: true } })); }); } finally { s.close(); }
  }
  /** As somebody who closes Chrome itself, and not a window of it. */
  async quit() { if (!this.on.isConnected()) { this.run.kill(); return; } const gone = new Promise((r) => { this.run.once('exit', r); }), cdp = await this.on.newBrowserCDPSession(); await cdp.send('Browser.close').catch(() => {}); await Promise.race([gone, wait(20_000)]); if (this.run.exitCode === null && this.run.signalCode === null) { tell(this.name, 'did not end by itself'); this.run.kill('SIGKILL'); } }
}
const press = (name) => new Promise((yes, no) => { const p = spawn('/usr/bin/python3', [path.join(HERE, 'press.py'), name, '30'], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; }); p.on('exit', (code) => { if (code) no(new Error(out)); else yes(out.trim()); }); });

const at = (door, place = '') => `http://localhost:${door}/${place}`, button = (page, name) => page.getByRole('button', { name }), goes = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
async function say(page, words) {
  await goes(page, '#/'); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); const yes = page.locator('.may-go').getByRole('button', { name: 'Yes, you may' }), done = page.locator('main').getByRole('button', { name: /^(Undo|Right)$/ });
  await yes.or(done).first().waitFor({ timeout: 60_000 }); if (await yes.isVisible()) { await yes.click(); await done.first().waitFor({ timeout: 60_000 }); }
  // A medicine is on a card first, and rings only after its Right.
  const right = page.locator('main').getByRole('button', { name: 'Right', exact: true }); if (await right.count()) { await right.first().click(); await until('the card to be taken', async () => !await right.count(), 30_000); } return page.locator('main').innerText();
}
const copied = async (page) => { await goes(page, '#/devices'); await until('the locked copy', async () => /^Last locked copy: /.test(await page.locator('.title p').textContent().catch(() => '') ?? ''), 60_000); };

/** A new person in a Chrome of their own, who has allowed it to ring by Chrome's own question. */
async function allowed(chrome, page, opens = 'choices,medicines') {
  await page.goto(at(ONE, `i#${await world('invite', opens)}`)); await button(page, 'I am 18 or over. Use my invite').click();
  // What is said before the invite is taken waits under Notes, and nobody asks whether the AI may read it. A person is slower than this script.
  // And the page loads itself afresh once the invite is taken: what is typed before that goes with the old one (31 December).
  await copied(page); await wait(4000); await copied(page); await say(page, 'Remind me to water the plants'); await copied(page);
  await so('the page has not been allowed anything yet', async () => { const p = await page.evaluate(() => Notification.permission); if (p !== 'default') throw new Error(p); });
  const far = Date.now() + 5 * 3_600_000; await say(page, `Remind me to feed the cat on ${day(far)} at ${clock(far)}`);
  await so('under the answer it asks, and Chrome shows its own question', async () => { await button(page, 'Allow').click({ timeout: 30_000 });
    // Chrome passes over a press in the first half second of its question, so that nobody allows by accident. So it is pressed until Chrome says that it was.
    let n = 0; for (;;) { await wait(1000); const now = await page.evaluate(() => Notification.permission); if (now === 'granted') return `pressed Allow, ${n} times`; if (n === 5) throw new Error(`pressed five times, and it stands at ${now}`); n++; await press('Allow'); } });
  await so('Chrome has a place at its maker, and our server took it', async () => { await page.getByText(/I am ringing once now|I have just rung once/).first().waitFor({ timeout: 90_000 }); const p = await page.evaluate(async () => { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); return s && new URL(s.endpoint).host; }); if (!p) throw new Error('no place'); return p; });
  await so('the first ring, to try it, stands on the desktop', async () => { const x = await until('it', () => rings('This is how I ring.')[0], 90_000); return `${x.app}: ${x.title} ${x.body}`; });
  await so('and the page has heard that it came', () => page.getByText(/I have just rung once/).first().waitFor({ timeout: 90_000 }));
  if (wrong.length) throw new Error('Without that nothing can ring, so the rest is not waited for.');
}
/** The nearest hour that leaves so much time for what has to be done before it, and the ones after it. */
const hours = (n, leave) => { const t = Math.ceil((Date.now() + leave) / STEP) * STEP; return Array.from({ length: n }, (_, i) => t + i * STEP); };
const came = (title, t, body = '', more = 90_000) => until('it', () => rings(title, t - STEP, body)[0], Math.max(0, t - Date.now()) + more).then((x) => `${Math.round((x.when - t) / 1000)} s after the hour`);
const never = async (title, end) => { await wait(Math.max(0, end - Date.now())); const all = rings(title); if (all.length) throw new Error(JSON.stringify(all)); };
const blankOnly = async (chrome) => { const blank = await chrome.page(); for (const p of chrome.at.pages()) if (p !== blank) await p.close(); return blank; };

const open = [];
const WALKS = {
  /** Things to do and appointments: with the page open, with it closed, and with Chrome itself closed. */
  async tasks() {
    const first = await new Chrome('one', 9333).open(); open.push(first); tell('Chrome', first.on.version()); let page = await first.page(); await allowed(first, page);
    const [t1, t2, t3] = hours(3, 2 * MIN), at1 = clock(t1), at2 = clock(t2), at3 = clock(t3), dentist = t2 + 60 * MIN;
    tell(await say(page, `Remind me to call the bank on ${day(t1)} at ${at1}`)); await say(page, `Remind me an hour before dentist on ${day(dentist)} at ${clock(dentist)}`); await say(page, `Remind me to post the letter on ${day(t3)} at ${at3}`); await copied(page);
    await so(`a task: with the page open it rings at ${at1}`, () => came('Call the bank', t1, at1)); await blankOnly(first);
    await so(`an appointment, an hour before: with the page closed it rings at ${at2}`, () => came('Dentist', t2));
    await so('a tap opens Vidura at what rang', async () => { const x = rings('Dentist')[0]; if (!x) throw new Error('nothing to tap'); const news = first.at.waitForEvent('page', { timeout: 30_000 }); desk.stdin.write(`tap ${x.id}\n`); page = await news; await page.getByText('Dentist').first().waitFor({ timeout: 30_000 }); return new URL(page.url()).hash.split('/').slice(0, 2).join('/'); });
    // Chrome is closed altogether.
    await first.quit(); await wait(Math.max(0, t3 - Date.now() + 40_000)); const again = Date.now(); if (rings('Post the letter').length) tell('it rang while Chrome was closed');
    await first.open(); await so(`with Chrome itself closed at ${at3} it comes when Chrome is opened again, with no page of ours`, async () => { const x = await until('it', () => rings('Post the letter', again)[0], 120_000); return `${Math.round((x.when - again) / 1000)} s after the opening`; });
  },
  /** Medicines, with a second Chrome that is another device of the same person. The first one is closed but for an empty page while the second one marks, stops and moves. */
  async medicines() {
    const first = await new Chrome('one', 9333).open(); open.push(first); const page = await first.page(); await allowed(first, page);
    await goes(page, '#/recovery'); await button(page, 'Show my key').click(); const paper = await page.locator('[data-paper]').textContent({ timeout: 30_000 }); await button(page, 'I have written it down').click(); await copied(page);
    const second = await new Chrome('two', 9334).open(); open.push(second); const other = await second.page(); await other.goto(at(TWO, '#/enter')); const field = other.getByLabel(/our key on paper$/), way = button(other, 'Use my key on paper'); await field.or(way).first().waitFor({ timeout: 30_000 }); if (await way.isVisible()) await way.click(); await field.fill(paper); await button(other, 'Open').click(); await other.locator('main').getByText(/^Back\. Everything is here/).first().waitFor({ timeout: 60_000 });
    const [t1, t2, t3, t4] = hours(4, 4 * MIN), pill = (name, t) => say(page, `Remind me to take ${name} at ${clock(t)} every day`);
    const told = await pill('Telma', t1); tell(told.replace(/\s+/g, ' ').slice(0, 400)); await so('the answer about a medicine does not say that this page cannot ring', async () => { if (/cannot ring|phone app|not ready for medicines/.test(told)) throw new Error(told); });
    await pill('Pantocid', t2); await pill('Ecosprin', t3); await pill('Metformin', t3); await pill('Thyronorm', t3); await copied(page); await blankOnly(first); tell('the first Chrome shows an empty page now');
    const does = async (words) => { const got = (await say(other, words)).replace(/\s+/g, ' ').slice(0, 400); tell(words, '->', got); if (/No day yet|not ready for medicines/.test(got)) throw new Error('It was written down as something to do, so nothing after this would mean anything.'); };
    await does('Took Ecosprin'); await does(`Move Metformin to ${clock(t4)} today`); await does('Stop Thyronorm'); await copied(other);
    await so(`a medicine rings at ${clock(t1)}`, () => came(`Medicine, ${clock(t1)}`, t1, 'Telma')); await does('Took Telma'); await copied(other);
    await so(`marked by nobody: it rings at ${clock(t2)}`, () => came(`Medicine, ${clock(t2)}`, t2, 'Pantocid'));
    await so(`one taken before its hour on the other device, one moved there and one stopped there: nothing at ${clock(t3)}`, () => never(`Medicine, ${clock(t3)}`, t3 + 90_000)); await so(`moved on the other device: it rings at its new hour, ${clock(t4)}`, () => came(`Medicine, ${clock(t4)}`, t4, 'Metformin'));
    await so('marked on the other device after its first ring: no second one half an hour later', async () => { await wait(Math.max(0, t1 + 30 * MIN + 90_000 - Date.now())); const n = rings(`Medicine, ${clock(t1)}`).length; if (n !== 1) throw new Error(`it rang ${n} times`); });
    await so(`marked by nobody: the second one comes half an hour after ${clock(t2)}`, async () => { const x = await until('it', () => rings(`Medicine, ${clock(t2)}`)[1], Math.max(0, t2 + 30 * MIN - Date.now()) + 90_000); return `${Math.round((x.when - t2 - 30 * MIN) / 1000)} s after its time, ${x.replaces ? 'in the place of the first' : 'as a new one'}`; });
  },
  /** With TO_THE_MINUTE turned off, so that nothing comes from Google: our server is told five minutes and no less, so what is nearer never comes from Google. The open page rings for it by itself, on its minute and once. */
  async open() {
    const first = await new Chrome('one', 9333).open(); open.push(first); const page = await first.page(); await allowed(first, page);
    // Its five minutes have begun when it is said, as in the owner's try of 28 December.
    await until('a minute with room behind it', () => Math.floor(Date.now() / MIN) % 5 < 3, 3 * MIN); const t = Math.floor(Date.now() / MIN + 2) * MIN, title = 'Call the bank'; await say(page, `Remind me to call the bank on ${day(t)} at ${clock(t)}`); tell(`said for ${clock(t)}, ${Math.round((t - Date.now()) / 1000)} s ahead`);
    await so(`Google brings nothing, and the open page rings on its minute: ${clock(t)}, once`, async () => { const x = await until('it', () => rings(title)[0], Math.max(0, t - Date.now()) + 60_000); await wait(45_000); const n = rings(title).length, late = Math.round((x.when - t) / 1000); if (n !== 1) throw new Error(`${n} times`); if (late < 15 || late >= 60) throw new Error(`${late} s after its minute, and the page waits twenty for Google`); return `${late} s after its minute`; });
  },
  /** One, two, four and seven minutes ahead, at whatever minute it is. The server sends by itself here, as it does online. And what the open page does when Google brings nothing. */
  async minutes() {
    const first = await new Chrome('one', 9333).open(); open.push(first); const page = await first.page(); await allowed(first, page);
    const soon = async (n, what) => { let t = Math.floor(Date.now() / MIN + n) * MIN; if (t % STEP === 0) t += MIN; await say(page, `Remind me to ${what} on ${day(t)} at ${clock(t)}`); tell(`said for ${clock(t)}, ${Math.round((t - Date.now()) / 1000)} s ahead`); return t; };
    /** On its minute and not before it, and from Google: the page itself waits for twenty seconds. */
    const rang = async (t, what) => { const x = await until('it', () => rings(what, 0, clock(t))[0], Math.max(0, t - Date.now()) + 60_000), late = (x.when - t) / 1000; if (late < 0 || late > 15) throw new Error(`${late} s after its minute`); return `${late.toFixed(1)} s after its minute`; };
    const a = await soon(1, 'call the bank'); await so(`a minute ahead, with the page open: ${clock(a)}`, () => rang(a, 'call the bank'));
    const b = await soon(2, 'water the lemon tree'), c = await soon(4, 'post the letter'), d = await soon(7, 'buy a ladder'); await copied(page); await blankOnly(first);
    for (const [t, n, what] of [[b, 'two', 'water the lemon tree'], [c, 'four', 'post the letter'], [d, 'seven', 'buy a ladder']]) await so(`${n} minutes ahead, with the page closed: ${clock(t)}`, () => rang(t, what));
    // The place at Google is given up behind the back of the page, so whatever the server sends goes nowhere.
    const again = await first.page(); await again.goto(at(ONE)); await copied(again); await wait(5000); await again.evaluate(async () => (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe());
    const e = Math.floor(Date.now() / MIN + 2) * MIN; await say(again, `Remind me to feed the birds on ${day(e)} at ${clock(e)}`);
    await so(`nothing comes from Google: the open page rings by itself for ${clock(e)}, once`, async () => { const x = await until('it', () => rings('Feed the birds')[0], e - Date.now() + 60_000); await wait(40_000); const n = rings('Feed the birds').length; if (n !== 1) throw new Error(`${n} times`); return `${Math.round((x.when - e) / 1000)} s after its minute`; });
  },
  /** Asked by name in a group, while Vidura is open in a tab that nobody looks at. */
  async groups() {
    const first = await new Chrome('meera', 9333).open(), second = await new Chrome('arjun', 9334).open(); open.push(first, second); const finger = async (chrome) => { const page = await chrome.page(), cdp = await chrome.at.newCDPSession(page); await cdp.send('WebAuthn.enable'); await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true } }); return page; };
    const lock = async (page) => { await goes(page, '#/devices'); await button(page, 'Lock it').click(); await page.locator('main').getByText(/^Locked with/).first().waitFor({ timeout: 60_000 }); }, meera = await finger(first), arjun = await finger(second);
    await allowed(second, arjun); await lock(arjun); await meera.goto(at(ONE, `i#${await world('invite')}`)); await button(meera, 'I am 18 or over. Use my invite').click(); await say(meera, 'Remind me to water the plants'); await lock(meera);
    await goes(meera, '#/groups'); await button(meera, 'Make a group').click(); await meera.getByLabel('What it is called').fill('Flat 402'); await meera.getByLabel('Your name, if you like').fill('Meera'); await button(meera, 'Make it').click(); await button(meera, 'Invite somebody').click(); await meera.locator('.code').waitFor({ timeout: 60_000 });
    await meera.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async (x) => { window.sent = x.url; } }); }); await button(meera, 'Send the link').click(); const link = await meera.evaluate(() => window.sent); await arjun.goto('about:blank'); await arjun.goto(link); await arjun.getByLabel('Your name, if you like').fill('Arjun', { timeout: 60_000 }); await button(arjun, 'Join').click();
    const digits = (page) => page.locator('[data-digits] .hidden').textContent({ timeout: 60_000 }); await so('both see the same six digits', async () => { const [x, y] = [await digits(meera), await digits(arjun)]; if (x !== y) throw new Error('they differ'); }); for (const p of [meera, arjun]) await button(p, 'Yes, the same').click(); await arjun.getByText('Who is in it').first().waitFor({ timeout: 60_000 });
    await second.page(); await second.alone(); await second.front('about:blank'); await until('his tab to lie behind another', () => second.asks(at(ONE), 'document.hidden'), 30_000); const title = 'Something new in Flat 402';
    await say(meera, 'Add milk to the Flat 402 list'); await so('something put on the list rings nobody', async () => { await wait(20_000); if (rings(title).length) throw new Error('it rang'); });
    tell((await say(meera, 'Ask Arjun to buy candles')).replace(/\s+/g, ' ').slice(0, 300)); await so('asked by name, his Chrome says so while Vidura lies behind another tab', async () => { const x = await until('it', () => rings(title)[0], 90_000); if (/candles|Meera/.test(JSON.stringify(x))) throw new Error('it says too much'); return `${x.title} ${x.body}`; });
    await so('a tap brings the tab to the front, at that group', async () => { desk.stdin.write(`tap ${rings(title)[0].id}\n`); await until('the group', () => second.asks(at(ONE), "!document.hidden && /^#\\/group/.test(location.hash) && /Buy candles/.test(document.body.innerText)"), 30_000); });
  },
};
const walk = WALKS[which]; if (!walk) throw new Error(`no such walk: ${which}`);
try { await walk(); } catch (e) { wrong.push('the way itself'); tell('BROKEN', e.stack); for (const c of open) for (const p of c.on.isConnected() ? c.at.pages() : []) tell(c.name, p.url().replace(/#.*/, ''), (await p.locator('body').innerText({ timeout: 3000 }).catch(() => 'no words')).slice(0, 1500)); }
tell('the server sent', JSON.stringify(await world('pushed').catch(() => 'nothing: no server')));
for (const c of open) await c.quit().catch(() => {}); server.kill(); desk.kill();
console.log(`\n${which}: ${judged} looked at, ${wrong.length} wrong${wrong.map((w) => `\n  - ${w}`).join('')}`); process.exit(wrong.length || !judged ? 1 : 0);
