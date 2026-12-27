// The extension that counts websites, in a real Chromium (issue 189): one active tab at a time, whatever else is open, and then its way into the records of a real page of ours.
// Each site here answers from this machine under a name that belongs to nobody. What a test cannot do for real, a lock and an hour, it says to the browser's own answer.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type BrowserContext, chromium, expect, type Page, test as base, type Worker } from '@playwright/test';
import { build } from '../../extension/build.ts';
import { ID } from '../../extension/id.ts';
import type { Look } from './playwright.config.ts';
import { site } from './site.ts';

const HOME = 'http://localhost', DIST = path.resolve(import.meta.dirname, '../dist'), WHO = 'a-name-made-by-chance';
/** A tone that plays, for a page that is a film. */
const FILM = `<title>film</title><button onclick="const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); g.gain.value = 0.2; o.connect(g).connect(c.destination); o.start(); globalThis.stop = () => { o.stop(); void c.close(); }">Play</button>`;
type Chrome = { windows: { getAll(): Promise<{ id: number }[]>; update(id: number, o: object): Promise<unknown> }; idle: { queryState: unknown }; storage: { local: { get(k: null): Promise<Record<string, unknown>> } }; alarms: { create(n: string, o: object): Promise<void> }; runtime: { sendMessage(id: string, q: object, back: (x: unknown) => void): void } };
declare const chrome: Chrome;
type Row = [string, number, number];
/** Without a screen Chromium says of two windows that both are in front, and of nothing that it plays. So it gets a screen that nobody sees. */
async function screen(): Promise<{ at?: string; end(): void }> {
  if (process.platform !== 'linux' || process.env.DISPLAY) return { end() {} }; const x = spawn('Xvfb', ['-displayfd', '3', '-screen', '0', '1400x900x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
  const at = await new Promise<string>((yes, no) => { x.once('error', no); x.stdio[3]!.once('data', (d) => { yes(`:${String(d).trim()}`); }); }); return { at, end() { x.kill(); } };
}
interface Rig { c: BrowserContext; sw(): Promise<Worker>; page(at: string): Promise<Page>; ask(q: object): Promise<unknown>; is(state?: string): Promise<void>; clock(by: number): Promise<void>; rows(): Promise<Row[]>; open(): Promise<string | undefined>; home: Page; passed(): number }
const SITES = '--host-resolver-rules=MAP *.example 127.0.0.1:';
const test = base.extend<{ look: Look; rig: Rig }>({
  look: ['light', { option: true, scope: 'worker' } as never],
  // biome-ignore lint/correctness/noEmptyPattern: Playwright reads the names from here
  rig: async ({}, use) => {
    const folder = mkdtempSync(path.join(tmpdir(), 'extension-')), web = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }).end(q.url === '/film' ? FILM : '<title>secret title</title>x'); }); await new Promise<void>((y) => { web.listen(0, '127.0.0.1', y); });
    const ours = await site(DIST); await build(folder, ours.at);
    const seen = await screen(), c = await chromium.launchPersistentContext('', { channel: 'chromium', headless: false, ...(seen.at ? { env: { ...process.env as Record<string, string>, DISPLAY: seen.at } } : {}), args: [`--disable-extensions-except=${folder}`, `--load-extension=${folder}`, SITES + (web.address() as AddressInfo).port, '--autoplay-policy=no-user-gesture-required'] });
    const sw = async () => c.serviceWorkers()[0] ?? await c.waitForEvent('serviceworker'); await sw(); const home = c.pages()[0]; await home.goto(`${ours.at}/fresh`); const began = Date.now(); let moved = 0;
    const all = async () => (await sw()).evaluate(() => chrome.storage.local.get(null));
    await use({
      c, sw, home, passed: () => Date.now() - began + moved,
      page: async (at) => { const p = await c.newPage(); await p.goto(at); return p; },
      ask: (q) => home.evaluate(([id, q]) => new Promise((y) => { chrome.runtime.sendMessage(id as string, q as object, y); }), [ID, { v: 1, who: WHO, ...q }] as const),
      // The beat of 30 seconds, sooner. What is asked is the same.
      is: async (state) => { const w = await sw(); await w.evaluate((s) => { if (s) chrome.idle.queryState = async () => s; }, state); },
      clock: async (by) => { moved += by; await (await sw()).evaluate((by) => { const was = Date.now; Date.now = () => was() + by; }, by); },
      rows: async () => Object.entries(await all()).filter(([k]) => k.startsWith('d:')).flatMap(([, v]) => v as Row[]), open: async () => ((await all()).open as { site: string } | undefined)?.site,
    });
    await c.close(); seen.end(); web.close(); await ours.close(); rmSync(folder, { recursive: true, force: true });
  },
});
test.beforeEach(({ look, browserName }) => { test.skip(look !== 'light' || browserName !== 'chromium', 'Chrome alone has it, and it looks at nothing of ours'); });
const names = (rows: Row[]) => [...new Set(rows.map((r) => r[0]))].sort();
/** No two stretches share a moment, and together they are never more than the time that passed. */
const honest = (r: Rig, rows: Row[]) => { const s = [...rows].sort((a, b) => a[1] - b[1]); for (const [i, x] of s.entries()) expect(!i || x[1] >= s[i - 1][2], `${x[0]} shares a moment with ${s[i - 1]?.[0]}`).toBe(true); expect(s.reduce((n, x) => n + x[2] - x[1], 0)).toBeLessThanOrEqual(r.passed()); };
const wait = (ms: number) => new Promise((y) => { setTimeout(y, ms); });

test('two tabs and two windows: only the active tab of the one in front counts, music behind it does not, and nothing but the name of a site is kept', async ({ rig }) => {
  const music = await rig.page('http://music.example/film'); expect(await rig.open(), 'nobody has connected anything yet').toBeUndefined(); await rig.ask({ ask: 'begin' });
  await music.getByRole('button').click(); await expect.poll(rig.open).toBe('music.example'); await wait(1500);
  const read = await rig.page('http://www.reading.example/secret/path?q=secret#secret'); await expect.poll(rig.open).toBe('reading.example'); await wait(3000);
  const [other] = await Promise.all([rig.c.waitForEvent('page'), read.evaluate(() => { globalThis.open('http://second.example/', '_blank', 'width=500,height=400'); })]); await other.waitForLoadState(); await expect.poll(rig.open).toBe('second.example'); await wait(1500);
  await read.goto('http://later.example/'); await wait(500); expect(await rig.open(), 'a page that loads in the window behind').toBe('second.example');
  await other.close(); await read.bringToFront(); await expect.poll(rig.open).toBe('later.example'); await wait(1200); await rig.home.bringToFront(); await expect.poll(rig.open).toBeUndefined();
  const rows = await rig.rows(); expect(names(rows)).toEqual(['later.example', 'music.example', 'reading.example', 'second.example']); honest(rig, rows); const of = (n: string) => rows.filter((r) => r[0] === n).reduce((s, r) => s + r[2] - r[1], 0); expect(of('music.example'), 'it plays on behind the others').toBeLessThan(3000); expect(of('reading.example')).toBeGreaterThan(2500);
  expect(JSON.stringify(await (await rig.sw()).evaluate(() => chrome.storage.local.get(null)))).not.toMatch(/secret|path|www/);
});

test('another program in front, a film without a touch that ends, and a lock', async ({ rig }) => {
  await rig.ask({ ask: 'begin' }); const film = await rig.page('http://films.example/film'); await expect.poll(rig.open).toBe('films.example');
  await film.getByRole('button').click(); await rig.is('idle'); await wait(3500); expect(await rig.open(), 'it plays, and nobody touches anything').toBe('films.example');
  await film.evaluate(() => { (globalThis as unknown as { stop(): void }).stop(); }); await expect.poll(rig.open, { timeout: 15_000, message: 'the film is over and nobody is there' }).toBeUndefined();
  await rig.is('active'); const read = await rig.page('http://reading.example/'); await expect.poll(rig.open).toBe('reading.example'); await wait(1200);
  await rig.is('locked'); await read.goto('http://reading.example/2'); const turn = await rig.page('http://films.example/film'); await turn.getByRole('button').click(); await wait(1500); expect(await rig.open(), 'locked, whatever plays').toBeUndefined();
  await rig.is('active'); await read.bringToFront(); await expect.poll(rig.open).toBe('reading.example');
  honest(rig, await rig.rows());
});

test('no window of Chrome is in front: this machine tells nobody of it, so the look every 30 seconds finds it, and what was not seen does not count', async ({ rig }) => {
  test.setTimeout(75_000); await rig.ask({ ask: 'begin' }); await rig.page('http://reading.example/'); await expect.poll(rig.open).toBe('reading.example'); await wait(1500);
  await (await rig.sw()).evaluate(async () => { for (const w of await chrome.windows.getAll()) await chrome.windows.update(w.id, { focused: false }); }); await expect.poll(rig.open, { timeout: 45_000 }).toBeUndefined(); honest(rig, await rig.rows());
});

test('Chrome stops the script in the middle of a visit, and the visit goes on', async ({ rig }) => {
  await rig.ask({ ask: 'begin' }); await rig.page('http://reading.example/'); await expect.poll(rig.open).toBe('reading.example'); await wait(1000);
  const cdp = await rig.c.newCDPSession(rig.home), alive = async () => (await cdp.send('Target.getTargets')).targetInfos.filter((t) => t.url.includes(ID)).length;
  await cdp.send('ServiceWorker.enable'); await cdp.send('ServiceWorker.stopAllWorkers'); await expect.poll(alive, 'it is gone').toBe(0); await wait(1500); await rig.home.bringToFront(); await expect.poll(alive, 'and what happens wakes it').toBe(1);
  const said = await rig.ask({ ask: 'days', until: Date.now() + 1000 }) as { all: Row[] }, rows = said.all.filter((r) => r[0] === 'reading.example'); expect(rows.length).toBe(1); expect(rows[0][2] - rows[0][1]).toBeGreaterThan(2400); honest(rig, said.all);
});

test('the whole way: Connect in Vidura, a day at the computer, and it is in the records and gone from the extension', async ({ rig }, info) => {
  test.setTimeout(60_000); const { home } = rig, row = home.getByRole('listitem').filter({ hasText: 'Screen time' }), waits = async () => (await rig.rows()).filter((r) => r[0] === 'reading.example').length;
  await expect(home.getByRole('button', { name: 'By my name' })).toBeVisible({ timeout: 15_000 }); await home.evaluate(() => { location.hash = '#/reads'; }); await expect(row).toContainText('The site in front, and for how long');
  await home.screenshot({ path: `pictures/${info.project.name}/Sites.png` }); expect((await rig.sw()) && await rig.open(), 'nothing is counted before the tap').toBeUndefined();
  await row.getByRole('button', { name: 'Connect' }).click(); await expect(row).toContainText('Not yet'); await expect.poll(async () => Object.keys(await (await rig.sw()).evaluate(() => chrome.storage.local.get(null)))).toContain('whose');
  // Counting began in the middle of a day. The day after is the first whole one, and the one after that is when it is fetched.
  const day = 86_400_000, noon = new Date(); noon.setHours(36, 0, 0, 0); await rig.clock(noon.getTime() - Date.now()); const read = await rig.page('http://reading.example/'); await expect.poll(rig.open).toBe('reading.example'); await rig.clock(90_000); await rig.home.bringToFront(); await expect.poll(waits).toBe(1);
  await rig.clock(day); await rig.c.addInitScript((by) => { const was = Date.now; Date.now = () => was() + by; }, noon.getTime() - Date.now() + 90_000 + day); await home.reload(); await expect.poll(waits, { timeout: 15_000, message: 'it is forgotten once the page has it' }).toBe(0);
  await home.evaluate(() => { location.hash = '#/reads'; }); await expect(row.getByText('On', { exact: true })).toBeVisible({ timeout: 15_000 });
  await row.getByRole('button').click(); await expect(row.getByRole('button', { name: 'Connect' })).toBeVisible(); await read.bringToFront(); await wait(800); expect(await rig.open(), 'turned off, it counts no more').toBeUndefined(); expect(await rig.rows()).toEqual([]);
});

test('the small window as it was drawn', async ({ rig }, info) => {
  await rig.ask({ ask: 'begin' }); const now = Date.now(), start = new Date().setHours(0, 0, 0, 0), M = 60_000, w = await rig.c.newPage(); await w.setViewportSize({ width: 390, height: 366 });
  const at = (from: number, n: number, name: string): Row => [name, start + from * M, start + (from + n) * M]; expect(now).toBeGreaterThan(start);
  await (await rig.sw()).evaluate(([rows, day]) => { const was = Date.now; void was; Date.now = () => day as number; return (chrome.storage.local as unknown as { set(o: object): Promise<void> }).set({ [`d:${new Date(day as number).toISOString().slice(0, 10)}`]: rows }); }, [[at(1, 48, 'youtube.com'), at(60, 22, 'reddit.com'), at(100, 150, 'docs.google.com'), at(260, 95, 'github.com'), at(400, 9, 'bank.example')], start + 1000 * M] as const);
  await rig.ask({ ask: 'tell', words: {}, work: [[start, start + 600 * M]] }); await w.addInitScript((t) => { const D = Date; globalThis.Date = class extends D { constructor(...a: []) { super(...(a.length ? a : [t]) as []); } } as DateConstructor; }, start + 1000 * M);
  await w.goto(`chrome-extension://${ID}/window.html`); await expect(w.locator('#line')).toHaveText('YouTube had 48 minutes of your workday.'); await expect(w.getByRole('heading')).toHaveText(['Took your time, 1h 10m', 'Useful, 4h 05m']); await expect(w.getByText('bank.example')).toHaveCount(0);
  await w.screenshot({ path: `pictures/${info.project.name}/SmallWindow.png` }); await w.emulateMedia({ colorScheme: 'dark' }); await w.screenshot({ path: `pictures/${info.project.name}/SmallWindowDark.png` });
  await w.getByRole('button', { name: 'Pause for an hour' }).click(); await expect(w.locator('#line')).toContainText('Paused until'); await w.getByRole('button', { name: 'Go on counting' }).click(); await expect(w.locator('#line')).toHaveText('YouTube had 48 minutes of your workday.');
});
