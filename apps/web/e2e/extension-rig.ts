// A real Chromium with our extension in it, and sites that answer from this machine under names that belong to nobody. What a test cannot do for real, a lock and an hour, it says to the browser's own answer.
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
import { withEar } from './errors.ts';
import { site } from './site.ts';

const HOME = 'http://localhost', DIST = path.resolve(import.meta.dirname, '../dist'), WHO = 'a-name-made-by-chance';
/** A tone that plays, for a page that is a film. */
const FILM = `<title>film</title><button onclick="const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); g.gain.value = 0.2; o.connect(g).connect(c.destination); o.start(); globalThis.stop = () => { o.stop(); void c.close(); }">Play</button>`;
type Chrome = { windows: { getAll(): Promise<{ id: number }[]>; update(id: number, o: object): Promise<unknown> }; idle: { queryState: unknown }; storage: { local: { get(k: null): Promise<Record<string, unknown>> } }; alarms: { create(n: string, o: object): Promise<void> }; runtime: { sendMessage(id: string, q: object, back: (x: unknown) => void): void } };
declare const chrome: Chrome;
export type Row = [string, number, number];
/** Without a screen Chromium says of two windows that both are in front, and of nothing that it plays. So it gets a screen that nobody sees. */
async function screen(): Promise<{ at?: string; end(): void }> {
  if (process.platform !== 'linux' || process.env.DISPLAY) return { end() {} }; const x = spawn('Xvfb', ['-displayfd', '3', '-screen', '0', '1400x900x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
  const at = await new Promise<string>((yes, no) => { x.once('error', no); x.stdio[3]!.once('data', (d) => { yes(`:${String(d).trim()}`); }); }); return { at, end() { x.kill(); } };
}
export interface Rig { c: BrowserContext; sw(): Promise<Worker>; page(at: string): Promise<Page>; ask(q: object): Promise<unknown>; is(state?: string): Promise<void>; clock(by: number): Promise<void>; rows(): Promise<Row[]>; open(): Promise<string | undefined>; home: Page; passed(): number }
/** sharechat.com stands for a well-known site that is an app too. Nothing of it is asked for: it answers from here as well. */
const sites = (port: number) => `--host-resolver-rules=${['*.example', 'sharechat.com'].map((x) => `MAP ${x} 127.0.0.1:${port}`).join(', ')}`;
export const test = base.extend<{ look: Look; here: undefined; rig: Rig }>({
  look: ['light', { option: true, scope: 'worker' } as never],
  /** Asked before anything is opened. A `beforeEach` in this file holds only in the first test file that a worker loads: in the next one everything ran in every look, beside three others, and what counts seconds was red (28 and 31 December). */
  here: [async ({ look, browserName }, use, info) => { info.skip(look !== 'light' || browserName !== 'chromium', 'Chrome alone has it, and it looks at nothing of ours'); await use(undefined); }, { auto: true }],
  // biome-ignore lint/correctness/noEmptyPattern: Playwright reads the names from here
  rig: async ({}, use) => {
    const folder = mkdtempSync(path.join(tmpdir(), 'extension-')), web = http.createServer((q, r) => { if (q.url === '/to-pull') { r.writeHead(302, { location: 'http://pull.example/sent' }).end(); return; } r.writeHead(200, { 'content-type': 'text/html' }).end(q.url === '/film' ? FILM : '<title>secret title</title>x'); }); await new Promise<void>((y) => { web.listen(0, '127.0.0.1', y); });
    const ours = await site(DIST); await build(folder, ours.at);
    const seen = await screen(), c = await chromium.launchPersistentContext('', { channel: 'chromium', headless: false, ...(seen.at ? { env: { ...process.env as Record<string, string>, DISPLAY: seen.at } } : {}), args: [`--disable-extensions-except=${folder}`, `--load-extension=${folder}`, sites((web.address() as AddressInfo).port), '--autoplay-policy=no-user-gesture-required'] });
    const sw = async () => c.serviceWorkers()[0] ?? await c.waitForEvent('serviceworker'); await sw(); await withEar(c, 'yes'); const home = c.pages()[0]; await home.goto(`${ours.at}/fresh`); const began = Date.now(); let moved = 0;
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
export const names = (rows: Row[]) => [...new Set(rows.map((r) => r[0]))].sort();
/** No two stretches share a moment, and together they are never more than the time that passed. */
export const honest = (r: Rig, rows: Row[]) => { const s = [...rows].sort((a, b) => a[1] - b[1]); for (const [i, x] of s.entries()) expect(!i || x[1] >= s[i - 1][2], `${x[0]} shares a moment with ${s[i - 1]?.[0]}`).toBe(true); expect(s.reduce((n, x) => n + x[2] - x[1], 0)).toBeLessThanOrEqual(r.passed()); };
export const wait = (ms: number) => new Promise((y) => { setTimeout(y, ms); });

export { expect, ID };
