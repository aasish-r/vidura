// Every way into somebody's records, walked and counted: taps, touches of the sheet, letters typed, words on the way, and the time our side takes.
// `node e2e/world/world.mjs` has to run (or WORLD=…); then `node e2e/world/ways.mjs [out.json]`. It measures and judges nothing: the bars are in ways.spec.ts.
// A way that ends in nothing is written down as that. What a person needs for reading and tapping is reckoned by people() from these counts and is no measurement.
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = Number(process.env.WORLD ?? 4170), DOORS = [BASE + 11, BASE + 12, BASE + 13], at = (door, place = '') => `http://localhost:${DOORS[door]}/${place}`;
const world = async (name, more = '') => { const r = await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`); if (!r.ok) throw new Error(await r.text()); return r.json(); };
/** Who keeps the passkey. `synced`: Google's or Apple's own keeper. `stays`: Windows Hello, a key on a stick. `mute`: one that makes a passkey and no secret. */
const KEEPERS = { synced: { hasPrf: true, defaultBackupEligibility: true, defaultBackupState: true }, stays: { hasPrf: true, defaultBackupEligibility: false, defaultBackupState: false }, mute: { hasPrf: false, defaultBackupEligibility: true, defaultBackupState: true } };

export class Walk {
  constructor(name) { this.name = name; this.taps = 0; this.touches = 0; this.typed = 0; this.words = 0; this.ms = 0; this.screens = 0; this.seen = new Set(); this.every = 0; this.whole = new Set(); this.notes = []; }
  async open(browser, { keeper, creds, ...more } = {}) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', serviceWorkers: 'block', ...more }), page = await context.newPage();
    if (keeper) {
      const cdp = await context.newCDPSession(page); await cdp.send('WebAuthn.enable');
      const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, ...KEEPERS[keeper] } });
      page.keeper = { cdp, authenticatorId };
      void creds;                                                          // a secret made by a passkey cannot be carried to a second made-up keeper, so a second device with the same keeper is the same page at another door
      cdp.on('WebAuthn.credentialAsserted', () => { this.touches++; }); cdp.on('WebAuthn.credentialAdded', () => { this.touches++; });
    }
    page.setDefaultTimeout(8000); return page;
  }
  /** What stands there now and was not there before. Every word is counted once, also what nobody has to read. `words` stops at `upTo`, for somebody who comes back and looks for one thing; `every` does not. */
  async read(page, upTo) {
    const all = await page.evaluate(() => [...document.querySelectorAll('main, dialog, [role=dialog]')].map((x) => x.innerText).join('\n')), text = upTo ? all.slice(0, all.indexOf(upTo) + upTo.length) : all, count = (t, seen) => { let n = 0; for (const line of t.split('\n').map((x) => x.trim()).filter(Boolean)) if (!seen.has(line)) { seen.add(line); n += line.split(/\s+/).length; if (process.env.LINES && seen === this.whole) console.log(`${this.name.slice(0, 2)} | ${line}`); } return n; };
    const fresh = count(text, this.seen); this.every += count(all, this.whole);
    if (fresh) this.screens++; this.words += fresh;
  }
  /** Our side's time: from the tap to what it leads to. `home`: the line that says one is in. Where it stands already, the way has ended with it, and the words of the day under it are not on the way. */
  async tap(page, target, then, upTo, home) { await this.read(page, upTo); await target.waitFor(); const t = performance.now(); await target.click(); this.taps++; await then?.(); this.ms += performance.now() - t; await this.read(page, home && (await page.locator('main').innerText()).split('\n').map((x) => x.trim()).find((x) => home.test(x))); }
  async type(page, target, words) { await target.waitFor(); await this.read(page); await target.fill(words); this.typed += words.length; }
  async go(page, url, then, upTo) { const t = performance.now(); await page.goto(url); await then(); this.ms += performance.now() - t; await this.read(page, upTo); }
  end(works, more = '') { return { way: this.name, works, taps: this.taps, touches: this.touches, typed: this.typed, words: this.words, every: this.every, screens: this.screens, ours: Math.round(this.ms) / 1000, ...(more ? { note: more } : {}) }; }
}
/** The button for one's own lock, whatever it is called on this device, and what it was called before. */
const BEFORE = 'I have used Vidura before', FINGER = /^Use (my passkey|my fingerprint|my face or fingerprint|this computer’s lock)$/;
const b = (p, name) => p.getByRole('button', { name }).first(), sees = (p, what, timeout = 30_000) => p.locator('main').getByText(what).first().waitFor({ timeout }), has = (p, what, timeout = 1500) => sees(p, what, timeout).then(() => true, () => false);
const hash = (p, h) => p.evaluate((x) => { location.hash = x; }, h);
const SAID = ['Remind me to water the plants', 'Remind me to call the bank', 'Remind me to oil the door'];
/** Somebody's first minute, as it is drawn, up to so many sentences. Counted by `w`, or by nobody when it only sets the stage. */
async function first(w, p, sentences = 1) {
  await w.go(p, at(0, `i#${await world('invite')}`), () => b(p, 'I am 18 or over. Use my invite').waitFor());
  await w.tap(p, b(p, 'I am 18 or over. Use my invite'), () => b(p, 'Madam').waitFor());
  await w.tap(p, b(p, 'Madam'), () => sees(p, 'People say things like'));
  for (const s of SAID.slice(0, sentences)) { await w.type(p, p.getByRole('textbox', { name: 'Tell Vidura, or ask' }), s); await p.keyboard.press('Enter'); w.taps++; await p.locator('.turn .voice, .gutter-card .voice').first().waitFor(); await p.waitForTimeout(400); await w.read(p);
    // The first sentence of all asks whether an AI may read it. Without the yes nothing is filed, and nothing is offered.
    const may = b(p, 'Yes, you may'); if (await may.isVisible().catch(() => false)) { await w.tap(p, may, () => may.waitFor({ state: 'hidden' })); await p.getByText('Water the plants').first().waitFor({ timeout: 30_000 }); await p.waitForTimeout(400); await w.read(p); }
    // A question is an answer too. It gets its own, and nothing else may be offered beside it.
    const asked = p.locator('main .gutter-card'); if (await asked.isVisible().catch(() => false)) { if (await b(p, /^Lock it$/).isVisible()) throw new Error('something else is offered beside a question'); await w.tap(p, asked.getByRole('button', { name: 'No reminder' }), () => asked.waitFor({ state: 'hidden' })); await p.waitForTimeout(400); await w.read(p); }
}
}
/** The lock, from wherever somebody is offered it. `led`: Vidura itself offered it; otherwise they had to look for it. */
async function lock(w, p) {
  // The offer comes once the invite has been used, a moment after the answer.
  const led = await b(p, /^Lock it$/).waitFor({ timeout: 5000 }).then(() => true, () => false);
  if (!led) {
    await w.tap(p, b(p, 'Day'), () => p.getByRole('link', { name: 'You and Vidura' }).waitFor()); await w.tap(p, p.getByRole('link', { name: 'You and Vidura' }), () => p.getByRole('link', { name: /^Your devices/ }).waitFor());
    await w.tap(p, p.getByRole('link', { name: /^Your devices/ }), () => b(p, /^Lock it$/).waitFor({ timeout: 30_000 }));
  }
  await w.tap(p, b(p, /^Lock it$/), () => p.waitForTimeout(700)); return led;
}
async function paper(w, p) {
  await hash(p, '#/recovery'); await w.tap(p, b(p, /Show my key/), () => p.locator('[data-paper]').waitFor()); const key = await p.locator('[data-paper]').textContent();
  await w.tap(p, b(p, 'I have written it down'), () => p.waitForTimeout(500)); return key;
}
const ready = async (p) => { await hash(p, '#/devices'); await p.getByText(/^Last locked copy: /).first().waitFor({ timeout: 30_000 }); };
/** The life is there: what was said on the first device stands among the tasks. */
const whole = async (p) => { await hash(p, '#/tasks/personal'); return has(p, 'Water the plants', 20_000); };
/** Straight to the day, or a page with a button that leads there. */
const inside = async (w, p) => { const done = b(p, 'Done'); if (await done.isVisible().catch(() => false)) await w.tap(p, done, () => p.waitForTimeout(100)); };
const cameIn = (p) => Promise.race([sees(p, /^(Back\.|You are in\.)/, 15_000), p.waitForFunction(() => !!document.querySelector('.cane, .day-page, [data-in]'), undefined, { timeout: 15_000 })]);
const HOME = /^(Back\.|You are in\.)/;
async function comeByFinger(w, p, door, start = '') {
  await w.go(p, at(door, start), () => b(p, 'Madam').waitFor(), BEFORE);
  await w.tap(p, p.getByRole('link', { name: 'I have used Vidura before' }).or(b(p, 'I have used Vidura before')).first(), () => p.waitForTimeout(500), BEFORE, HOME);
  const mine = b(p, FINGER), t = performance.now();
  // It may ask for the finger by itself. Where it does not, the button is tapped.
  await sees(p, HOME, 3000).then(() => { w.ms += performance.now() - t; }, () => w.tap(p, mine, () => cameIn(p), undefined, HOME));
  await inside(w, p); return whole(p);
}

async function byPaper(w, p, key) {
  await w.go(p, at(1), () => b(p, 'Madam').waitFor(), BEFORE); await w.tap(p, p.getByRole('link', { name: 'I have used Vidura before' }).or(b(p, 'I have used Vidura before')).first(), () => b(p, 'Use my key on paper').or(p.getByLabel(/key on paper/)).first().waitFor(), BEFORE);
  if (!await p.getByLabel(/key on paper/).isVisible().catch(() => false)) await w.tap(p, b(p, 'Use my key on paper'), () => p.getByLabel(/key on paper/).waitFor());
  await w.type(p, p.getByLabel(/key on paper/), key.replaceAll('-', '').toLowerCase()); await w.tap(p, b(p, 'Open'), () => cameIn(p)); await inside(w, p);
}

export const WAYS = {
  'a1 first device, the fingerprint is kept by Google or Apple': async (w, br) => { const p = await w.open(br, { keeper: 'synced' }); await first(w, p, 1); const led = await lock(w, p); return w.end(await has(p, /Locked with /), led ? 'offered by itself' : 'NEVER OFFERED in the first minute; found only by looking'); },
  'a2 the same, not offered after three sentences either?': async (w, br) => { const p = await w.open(br, { keeper: 'synced' }); await first(w, p, 3); const led = await b(p, /^Lock it$/).isVisible().catch(() => false); return w.end(led, led ? '' : 'nothing says that all of it goes with this device'); },
  'a3 first device, the passkey stays on it (Windows Hello)': async (w, br) => { const p = await w.open(br, { keeper: 'stays' }); await first(w, p, 1); await lock(w, p); const lie = await has(p, /opens on your other devices too\.$/), told = await has(p, /on this device only/); return w.end(told && !lie, lie ? 'SAYS "It opens on your other devices too", and it does not' : ''); },
  'a4 first device, the keeper gives no secret, so paper': async (w, br) => { const p = await w.open(br, { keeper: 'mute' }); await first(w, p, 1); await lock(w, p); await paper(w, p); await ready(p); return w.end(true); },
  'b1 a second device, the fingerprint is there too': async (w, br) => { const s = new Walk(''), p = await s.open(br, { keeper: 'synced' }); await first(s, p); await lock(s, p); await ready(p); p.keeper.cdp.on('WebAuthn.credentialAsserted', () => { w.touches++; }); return w.end(await comeByFinger(w, p, 1)); },
  'b2 an office laptop, nothing to touch, the first device in hand': async (w, br) => link(w, br, 'synced'),
  'c1 Android and iPhone, each with a keeper of its own': async (w, br) => link(w, br, 'synced', 'synced'),
  'd1 a new phone, the old one in hand, never locked': async (w, br) => link(w, br, 'synced', undefined, false),
  'e1 lost, no paper, the fingerprint is kept by Google or Apple': async (w, br) => { const s = new Walk(''), p = await s.open(br, { keeper: 'synced' }); await first(s, p); await lock(s, p); await ready(p); p.keeper.cdp.on('WebAuthn.credentialAsserted', () => { w.touches++; }); return w.end(await comeByFinger(w, p, 2)); },
  'e2 lost, no paper, never locked': async (w, br) => { const s = new Walk(''), old = await s.open(br, { keeper: 'synced' }); await first(s, old); await ready(old); await old.context().close(); const p = await w.open(br, { keeper: 'synced' }); await w.go(p, at(1, '#/enter'), () => p.waitForTimeout(500)); const f = b(p, FINGER); await w.tap(p, f, () => p.waitForTimeout(900)); return w.end(false, 'everything is lost'); },
  'e3 lost, the passkey stayed on it, and whatever was asked was done': async (w, br) => {
    const s = new Walk(''), old = await s.open(br, { keeper: 'stays' }); await first(s, old); await lock(s, old); const led = await old.getByRole('link', { name: 'Make a key on paper' }).waitFor({ timeout: 3000 }).then(() => true, () => false), key = led ? await paper(s, old) : ''; await ready(old); await old.context().close();
    const p = await w.open(br); if (!led) { await w.go(p, at(1, '#/enter'), () => p.waitForTimeout(500)); return w.end(false, 'everything is lost: nobody said that a key on paper was needed'); }
    await byPaper(w, p, key); return w.end(await whole(p));
  },
  'e4 lost, with the paper': async (w, br) => { const s = new Walk(''), old = await s.open(br); await first(s, old); const key = await paper(s, old); await ready(old); const p = await w.open(br); await byPaper(w, p, key); return w.end(await whole(p)); },
  'g1 leaving a shared tablet without ending the records': async (w, br) => {
    const s = new Walk(''), p = await s.open(br, { keeper: 'synced' }); await first(s, p); await lock(s, p); await ready(p); p.keeper.cdp.on('WebAuthn.credentialAsserted', () => { w.touches++; }); const here = p.locator('.list-row a').first(); if (!await here.isVisible().catch(() => false) || !await p.locator('.list-row').first().getByRole('link').count()) return w.end(false, 'no way but "Forget everything", which ends the records on every device');
    await w.tap(p, here, () => p.waitForTimeout(400)); const leave = b(p, 'Close Vidura here'); if (!await leave.isVisible().catch(() => false)) return w.end(false, 'the only way out is "Forget everything", which ends the records on every device');
    await w.tap(p, leave, () => p.getByText(/^Closed here\./).waitFor()); const back = new Walk(''); return w.end(await comeByFinger(back, p, 0), 'and the records are still there for whoever comes in again');
  },
  'h1 the browser was cleared, the fingerprint is there': async (w, br) => { const s = new Walk(''), p = await s.open(br, { keeper: 'synced' }); await first(s, p); await lock(s, p); await ready(p); await p.goto('about:blank'); const c = await p.context().newCDPSession(p); await c.send('Storage.clearDataForOrigin', { origin: `http://localhost:${DOORS[0]}`, storageTypes: 'all' }); p.keeper.cdp.on('WebAuthn.credentialAsserted', () => { w.touches++; }); return w.end(await comeByFinger(w, p, 0)); },
};
async function link(w, br, keeper, other, locked = true) {
  const s = new Walk(''), old = await s.open(br, { keeper }); await first(s, old); if (locked) await lock(s, old); await ready(old); for (const e of ['Asserted', 'Added']) old.keeper.cdp.on(`WebAuthn.credential${e}`, () => { w.touches++; });
  const p = await w.open(br, other ? { keeper: other } : {}); await w.go(p, at(1), () => b(p, 'Madam').waitFor(), BEFORE);
  await w.tap(p, p.getByRole('link', { name: 'I have used Vidura before' }).or(b(p, 'I have used Vidura before')).first(), () => p.waitForTimeout(500), BEFORE);
  if (!await p.locator('svg.code').isVisible().catch(() => false)) { const way = b(p, /^Use (a device that is in already|my other device)$/); await w.tap(p, way, () => p.locator('svg.code').waitFor()); }
  // What the camera would read, taken from the page's own link.
  await p.evaluate(() => { navigator.clipboard.writeText = async (t) => { window.code = t; }; }); await b(p, 'Copy the link').click(); const code = await p.evaluate(() => window.code);
  // The camera is pointed at the code, and what the camera shows is tapped. That tap is counted; the pointing is time of the person's.
  w.taps++; await w.go(old, `${at(0, 'link')}${code.slice(code.indexOf('#'))}`, () => b(old, /^(Use (my passkey|my fingerprint|my face or fingerprint|this computer’s lock)|Lock it|Start again)$/).or(old.locator('[data-digits]')).first().waitFor({ timeout: 20_000 }));
  if (await b(old, 'Start again').isVisible().catch(() => false)) { await w.read(old); return w.end(false, 'refused on the old one, and nothing there leads on'); }
  if (await b(old, 'Lock it').isVisible().catch(() => false)) await w.tap(old, b(old, 'Lock it'), () => b(old, FINGER).or(old.locator('[data-digits]')).first().waitFor({ timeout: 20_000 }));
  if (await b(old, FINGER).isVisible().catch(() => false)) await w.tap(old, b(old, FINGER), () => old.locator('[data-digits]').waitFor({ timeout: 30_000 }));
  await Promise.all([old, p].map((x) => x.locator('[data-digits]').waitFor({ timeout: 30_000 }))); await w.read(p);
  if (await b(p, 'It is the same').isVisible().catch(() => false)) await w.tap(p, b(p, 'It is the same'));
  await w.tap(old, b(old, 'It is the same'), () => cameIn(p)); await inside(w, p); return w.end(await whole(p));
}

/** How each of the eight takes it. Reckoned from the person's own page in docs/personas: words a minute, how much of a page they read, letters a second, seconds for a tap that has to be found. */
export const PEOPLE = { Grace: [200, 0.4, 3, 1.5], Ingrid: [230, 1, 3.5, 1.5], Dani: [250, 0.25, 4, 1], Rosa: [110, 0.5, 2.5, 2], Nadia: [250, 0.6, 4, 1.2], Kabir: [220, 0.3, 4, 1], Shanta: [80, 0.8, 0.8, 4], Thiago: [150, 0.5, 3, 1.5] };
export const reckon = (r, [wpm, part, cps, tap]) => Math.round(r.ours + (r.words * part * 60) / wpm + r.typed / cps + r.taps * tap + r.touches * 2);

if (process.argv[1]?.endsWith('ways.mjs')) {
  const br = await chromium.launch(), only = process.env.ONLY, all = Object.entries(WAYS).filter(([n]) => !only || only.split(',').some((x) => n.startsWith(x))), out = [], next = all.values();
  await Promise.all(Array.from({ length: 3 }, async () => { for (const [name, walk] of next) { const w = new Walk(name); out.push(await walk(w, br).catch((e) => ({ ...w.end(false), stopped: String(e.message).split('\n').slice(0, 3).join(' | ') }))); } }));
  await br.close(); out.sort((x, y) => (x.way < y.way ? -1 : 1));
  for (const r of out) { r.people = Object.fromEntries(Object.entries(PEOPLE).map(([n, how]) => [n, reckon(r, how)])); console.log(r.works ? 'yes' : 'NO ', r.way, `· ${r.taps} taps, ${r.touches} touches, ${r.typed} typed, ${r.words} words of ${r.every}, ${r.ours} s`, r.note ?? '', r.stopped ?? ''); }
  if (process.argv[2]) writeFileSync(process.argv[2], `${JSON.stringify(out, null, 1)}\n`);
}
