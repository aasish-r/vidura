// node e2e/speed/compare.mjs <built app> <built app> …   Several versions measured in turn on one machine, slowed as in run.mjs: the day, the first sentence as it appears, a later one. It judges nothing.
// Build each with `npx vite build --mode pictures --outDir <a folder outside the repository>`. N=15 rounds; USUAL=yes measures without "after years away" and with a pause before the second sentence.
// A browser's own slowing leaves workers alone, and the engine is a worker. So its processes are stopped for three milliseconds of every four, from outside.
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, webkit } from '@playwright/test';
import { FAIR, judge, middle, MOST_SLOWER } from './judge.ts';

const PORT = 4175, AT = `http://localhost:${PORT}`, TIMES = 5, SLOWER = Number(process.env.SLOWER ?? 4), RECORDS = Number(process.env.RECORDS ?? 50_000);
const LOOK = { viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', serviceWorkers: 'block' };
/** What is promised, for the slowest of five, and for the first day after an opening also for the middle one. Where each comes from, and what changed when: docs/decisions/073-how-speed-is-measured.md. */
const MOST = { opening: 1000, oneOfFive: 1500, small: 1000, tick: 100, sentence: 250, cold: 600, answer: 1000, early: 3000, earlyOne: 4500, memory: 250 };
/** The fixed work that every figure is judged beside (judge.ts): a sum, and SQLite as delivered over a table that never changes. Nothing of Vidura is in it.
 *  It was our own opening with 300 records once, and then a slower opening made every machine look slow. If the SQLite in packages/engine/vendor is replaced, the number in judge.ts is measured again. */
const YARD = path.resolve(import.meta.dirname, '../../../../packages/engine/vendor');
/** The fixed work, in the slowed browser, on a page that holds nothing of ours. */
async function yardstick() {
  const d = mkdtempSync(path.join(tmpdir(), 'speed-')), c = await chromium.launchPersistentContext(d, LOOK), page = c.pages()[0] ?? await c.newPage();
  await page.route('http://yard.localhost/**', (r) => { const f = new URL(r.request().url()).pathname.slice(1); return f ? r.fulfill({ path: path.join(YARD, f), contentType: f.endsWith('.wasm') ? 'application/wasm' : 'text/javascript' }) : r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>yard</title>' }); });
  await page.goto('http://yard.localhost/'); const slow = await slowed(c.browser());
  const ms = await page.evaluate(async () => {
    const t = performance.now(); let x = 1; for (let i = 0; i < 6e6; i++) x = (Math.imul(x, 48271) + i) | 0; const words = new Map(); for (let i = 0; i < 60_000; i++) words.set(`${(i * 7919) % 100_003} word`, i);
    const { default: init } = await import('/sqlite3.mjs'), lib = await init({ print() {}, printErr() {} }), db = new lib.oo1.DB(':memory:');
    db.exec('CREATE TABLE t(a INTEGER PRIMARY KEY, b TEXT, c INTEGER)'); db.exec('WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 40000) INSERT INTO t SELECT i, printf(\'%d word\', i * 7919 % 100003), i % 97 FROM n');
    const rows = db.exec({ sql: 'SELECT c, count(*), max(b) FROM t GROUP BY c ORDER BY 2, 3', returnValue: 'resultRows' }); db.close(); if (rows.length !== 97 || !words.size || !x) throw new Error('the yardstick did not do its work'); return performance.now() - t;
  });
  await slow.stop(); await c.close(); rmSync(d, { recursive: true, force: true }); return ms;
}
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), told = [], figures = [], yard = [];
const say = (what, all, unit, most) => { const slowest = Math.max(...all); if (!(slowest > 0)) throw new Error(`nothing was measured: ${what}`); told.push(`${what.padEnd(66)} ${all.map((x) => Math.round(x)).join(', ')} ${unit}; the slowest ${Math.round(slowest)}${most ? `, at most ${most}` : ''}`); console.log(told.at(-1)); figures.push({ what, unit, slowest, most }); };

/** Runs a browser's drawing processes for one part in `SLOWER` of the time. */
async function slowed(browser) {
  const cdp = await browser.newBrowserCDPSession(); let pids = [], on = true;
  const look = async () => { const { processInfo } = await cdp.send('SystemInfo.getProcessInfo'); pids = processInfo.filter((p) => p.type === 'renderer').map((p) => p.id); };
  const all = (signal) => { for (const p of pids) try { process.kill(p, signal); } catch { /* it has ended */ } };
  await look(); const finding = (async () => { while (on) { await look().catch(() => {}); await wait(20); } })();
  const turning = (async () => { while (on) { all('SIGCONT'); await wait(2); all('SIGSTOP'); await wait(2 * (SLOWER - 1)); } all('SIGCONT'); })();
  return { cdp, pids: () => pids, async stop() { on = false; await Promise.all([finding, turning]); all('SIGCONT'); } };
}
/** What the engine's worker holds, its database included, with whatever it has not cleared away yet. A page's workers show themselves only to that page. */
async function engineOf(page) {
  const cdp = await page.context().newCDPSession(page), workers = [], answers = new Map(); let n = 0;
  cdp.on('Target.attachedToTarget', (e) => { if (e.targetInfo.type === 'worker') workers.push(e.sessionId); });
  cdp.on('Target.receivedMessageFromTarget', (e) => { const m = JSON.parse(e.message); answers.get(m.id)?.(m.result); });
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  /** When each part of the opening was done, counted from the page's own beginning. */
  const marks = async () => {
    const zero = await page.evaluate(() => performance.timeOrigin), out = [];
    for (const sessionId of workers) { const id = ++n, got = new Promise((yes) => { answers.set(id, yes); setTimeout(yes, 5000); }); await cdp.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method: 'Runtime.evaluate', params: { returnByValue: true, expression: '[["worker", performance.timeOrigin], ...performance.getEntriesByType("mark").map((m) => [m.name, performance.timeOrigin + m.startTime])]' } }) }).catch(() => {}); for (const [name, at] of (await got)?.result?.value ?? []) out.push(`${name} ${Math.round(at - zero)}`); }
    return out.join(', ');
  };
  return { marks, held: async () => {
    let most = 0; for (const sessionId of workers) {
      const id = ++n, got = new Promise((yes) => { answers.set(id, yes); setTimeout(yes, 20_000); }); await cdp.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method: 'Runtime.getHeapUsage' }) }).catch(() => {});
      const u = await got; most = Math.max(most, ((u?.usedSize ?? 0) + (u?.embedderHeapUsedSize ?? 0) + (u?.backingStorageSize ?? 0)) / 1e6);
    }
    if (most < 5) throw new Error('the engine was not found, so what it holds is not known'); return most;
  } };
}
const peak = (pid) => Number(readFileSync(`/proc/${pid}/status`, 'utf8').match(/VmHWM:\s+(\d+)/)?.[1] ?? 0) / 1000;
/** Marks the moment the day is on the page and ready to be painted, counted from the opening. */
const seeDay = () => { const look = () => { if (document.querySelector('.day .row') && !document.querySelector('[aria-busy=true]')) { o.disconnect(); requestAnimationFrame(() => { window.dayAt = performance.now(); }); } else if (!window.frameAt && document.querySelector('textarea')) window.frameAt = performance.now(); }, o = new MutationObserver(look); o.observe(document, { childList: true, subtree: true, attributes: true }); };
const OVER = Symbol('over');
/** Nothing ends a wait inside the page by itself. Without a limit, one that never came true held a machine for twenty minutes, three times on 22 December, and said nothing. */
const within = async (page, what, doing) => {
  let late; const over = new Promise((yes) => { late = setTimeout(yes, 60_000, OVER); }), got = await Promise.race([doing, over]); clearTimeout(late); if (got !== OVER) return got;
  const stood = await Promise.race([page.locator('main').innerText({ timeout: 10_000 }).catch(() => 'nothing that could be read'), wait(15_000)]); throw new Error(`a minute, and nothing came: ${what}. On the page stood:\n${stood ?? 'nothing that could be read'}`);
};
/** An answer is a line of Vidura's in the turn. After "remind me to" it may be the question when, and that stands in a card behind the turn. */
const LINE = '.turn .voice', LINE_OR_QUESTION = '.turn .voice, .turn ~ .gutter-card .voice';
/** Says one sentence. When its words can be painted, and when the answer can. */
const first = async (page, words, answer = LINE) => { await page.locator('textarea').first().fill(words); return within(page, `the answer to "${words}"`, page.evaluate(async ([w, answer]) => {
  const box = document.querySelector('textarea'), t = performance.now(), said = () => document.querySelector('.turn .said')?.textContent === w; box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  if (!said()) await new Promise((yes) => { const o = new MutationObserver(() => { if (said()) { o.disconnect(); yes(); } }); o.observe(document.body, { childList: true, subtree: true, characterData: true }); });
  document.body.getBoundingClientRect(); const laid = performance.now() - t; await new Promise((r) => requestAnimationFrame(r)); const drawn = performance.now() - t, voice = () => document.querySelector(answer);
  if (!voice()) await new Promise((yes) => { const o = new MutationObserver(() => { if (voice()) { o.disconnect(); yes(); } }); o.observe(document.body, { childList: true, subtree: true }); });
  await new Promise((r) => requestAnimationFrame(r)); return { laid, drawn, answered: performance.now() - t };
}, [words, answer])); };
/** Ticks the first task that is not done, and waits until the page shows it done. */
const tick = (page) => within(page, 'the tick', page.evaluate(async () => {
  const box = [...document.querySelectorAll('.task-row input')].find((x) => !x.checked), row = box.closest('li'), id = row.querySelector('input').getAttribute('aria-label'), t = performance.now(), done = () => { const now = [...document.querySelectorAll('.task-row input')].find((x) => x.getAttribute('aria-label') === id); return !now || !!now.closest('li.ticked'); };
  box.click(); if (!done()) await new Promise((yes) => { const o = new MutationObserver(() => { if (done()) { o.disconnect(); yes(); } }); o.observe(document.body, { childList: true, subtree: true, attributes: true }); });
  await new Promise((r) => requestAnimationFrame(r)); return performance.now() - t;
}));


const B = process.argv.slice(2).map((d, i) => ({ d, n: path.basename(d), port: 4181 + i, at: `http://localhost:${4181 + i}`, early: [], later: [], day: [] })), SP = [];
const line = (b) => b.n.padEnd(14) + ['day', 'early', 'later'].map((k) => ` ${k} ${Math.round(middle(b[k]))} (${b[k].map(Math.round).join(' ')})`).join('');
try {
  for (const b of B) {
    SP.push(spawn('npx', ['vite', 'preview', '--outDir', b.d, '--port', String(b.port), '--strictPort', '--bypass-lock'], { stdio: 'ignore', detached: true })); for (let i = 0; ; i++) { if (await fetch(b.at).then((r) => r.ok, () => false)) break; if (i > 150) throw new Error('no server'); await wait(100); }
    b.dir = mkdtempSync(path.join(tmpdir(), 'speed-')); const c = await chromium.launchPersistentContext(b.dir, LOOK), p = await c.newPage(); await p.goto(`${b.at}/long?records=${RECORDS}${process.env.USUAL ? '' : '&away'}`); await p.waitForFunction(() => /^(written|failed)/.test(document.title), undefined, { timeout: 300_000 }); console.log(b.n, await p.title()); await c.close(); execFileSync('sync'); }
  for (let r = 0; r < Number(process.env.N ?? 15); r++) { yard.push(await yardstick()); for (const b of r % 2 ? B : [...B].reverse()) {
    const d = mkdtempSync(path.join(tmpdir(), 'speed-')); cpSync(b.dir, d, { recursive: true }); execFileSync('sync'); const c = await chromium.launchPersistentContext(d, LOOK), page = c.pages()[0] ?? await c.newPage(); await page.addInitScript(seeDay); const slow = await slowed(c.browser());
    await page.goto(b.at, { waitUntil: 'commit' }); await page.waitForFunction(() => window.dayAt, undefined, { timeout: 120_000 }); b.day.push(await page.evaluate(() => window.dayAt)); b.early.push((await first(page, 'Lunch 399')).answered); if (process.env.USUAL) await wait(1500);
    await page.goto(`${b.at}/#/tasks/personal`); await page.locator('.task-row').first().waitFor({ timeout: 60_000 }); b.later.push((await first(page, 'Remind me to buy soap', LINE_OR_QUESTION)).answered);
    await slow.stop(); await c.close(); rmSync(d, { recursive: true, force: true });
  } if (r % 5 === 4) console.log(`after ${r + 1} rounds, fixed work ${Math.round(middle(yard))} ms\n${B.map(line).join('\n')}`); }
} finally { for (const p of SP) try { process.kill(-p.pid); } catch { /* ended */ } for (const b of B) if (b.dir) rmSync(b.dir, { recursive: true, force: true }); }
process.exit(0);
