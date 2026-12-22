// node e2e/speed/run.mjs   How the app feels with 50,000 records on a phone that is four times slower than this machine. Needs `vite build --mode pictures`.
// A browser's own slowing leaves workers alone, and the engine is a worker. So its processes are stopped for three milliseconds of every four, from outside.
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, webkit } from '@playwright/test';

const PORT = 4175, AT = `http://localhost:${PORT}`, TIMES = 5, SLOWER = Number(process.env.SLOWER ?? 4), RECORDS = Number(process.env.RECORDS ?? 50_000);
const LOOK = { viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', serviceWorkers: 'block' };
/** What is promised, for the slowest of five. Where each comes from, and what changed when: docs/decisions/073-how-speed-is-measured.md. */
const MOST = { opening: 1000, tick: 100, sentence: 250, cold: 600, answer: 1000, early: 3000, memory: 250 };
/** A machine on which even 300 records take longer than this, the middle one of three, says nothing about the app. The job stays red and is started again. */
const FAST = 850;
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), told = [], wrong = []; let alone = [];
const say = (what, all, unit, most) => { const slowest = Math.max(...all); if (!(slowest > 0)) throw new Error(`nothing was measured: ${what}`); told.push(`${what.padEnd(58)} ${all.map((x) => Math.round(x)).join(', ')} ${unit}; the slowest ${Math.round(slowest)}${most ? `, at most ${most}` : ''}`); console.log(told.at(-1)); if (most && slowest > most) wrong.push(what); };

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
for (let i = 0; ; i++) { if (await fetch(AT).then((r) => r.ok, () => false)) break; if (i > 100) throw new Error('no server'); await wait(100); }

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
/** Says one sentence. When its words can be painted, and when the answer can. */
const first = async (page, words) => { await page.locator('textarea').first().fill(words); return page.evaluate(async (w) => {
  const box = document.querySelector('textarea'), t = performance.now(), said = () => document.querySelector('.turn .said')?.textContent === w; box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  if (!said()) await new Promise((yes) => { const o = new MutationObserver(() => { if (said()) { o.disconnect(); yes(); } }); o.observe(document.body, { childList: true, subtree: true, characterData: true }); });
  document.body.getBoundingClientRect(); const laid = performance.now() - t; await new Promise((r) => requestAnimationFrame(r)); const drawn = performance.now() - t, voice = () => document.querySelector('.turn .voice');
  if (!voice()) await new Promise((yes) => { const o = new MutationObserver(() => { if (voice()) { o.disconnect(); yes(); } }); o.observe(document.body, { childList: true, subtree: true }); });
  await new Promise((r) => requestAnimationFrame(r)); return { laid, drawn, answered: performance.now() - t };
}, words); };
/** Ticks the first task that is not done, and waits until the page shows it done. */
const tick = (page) => page.evaluate(async () => {
  const box = [...document.querySelectorAll('.task-row input')].find((x) => !x.checked), row = box.closest('li'), id = row.querySelector('input').getAttribute('aria-label'), t = performance.now(), done = () => { const now = [...document.querySelectorAll('.task-row input')].find((x) => x.getAttribute('aria-label') === id); return !now || !!now.closest('li.ticked'); };
  box.click(); if (!done()) await new Promise((yes) => { const o = new MutationObserver(() => { if (done()) { o.disconnect(); yes(); } }); o.observe(document.body, { childList: true, subtree: true, attributes: true }); });
  await new Promise((r) => requestAnimationFrame(r)); return performance.now() - t;
});

const dir = mkdtempSync(path.join(tmpdir(), 'speed-'));
try {
  /** Writes a long life, at full speed. */
  const write = async (d, how) => {
    const c = await chromium.launchPersistentContext(d, LOOK), p = await c.newPage(); await p.goto(`${AT}/long.html?records=${RECORDS}${how}`); await p.waitForFunction(() => /^(written|failed)/.test(document.title), undefined, { timeout: 300_000 });
    const title = await p.title(); console.log(title); if (title.startsWith('failed')) throw new Error(title); await c.close();
    execFileSync('sync');                                                       // tens of megabytes of our own are still on their way to the disk, and the next opening would wait behind them
  };
  await write(dir, '');
  alone = [];                                                             // how much of the opening is not about how much there is
  for (let i = 0; i < 3; i++) {
    const d = mkdtempSync(path.join(tmpdir(), 'speed-')), c = await chromium.launchPersistentContext(d, LOOK), p = await c.newPage(); await p.goto(`${AT}/long.html?records=300`); await p.waitForFunction(() => /^(written|failed)/.test(document.title), undefined, { timeout: 60_000 }); await c.close();
    const e = await chromium.launchPersistentContext(d, LOOK), page = e.pages()[0] ?? await e.newPage(); await page.addInitScript(seeDay); const slow = await slowed(e.browser()); await page.goto(AT, { waitUntil: 'commit' }); await page.waitForFunction(() => window.dayAt, undefined, { timeout: 120_000 }); alone.push(await page.evaluate(() => window.dayAt)); await slow.stop(); await e.close(); rmSync(d, { recursive: true, force: true });
  }
  say(`Chromium, ${SLOWER} times slower: the same opening with 300 records`, alone, 'ms');
  // Nobody opened the app for years, or the records came from elsewhere: no old value has left the history, and that is done now, for the only time.
  const away = mkdtempSync(path.join(tmpdir(), 'speed-')); await write(away, '&away'); {
    const c = await chromium.launchPersistentContext(away, LOOK), page = c.pages()[0] ?? await c.newPage(); await page.addInitScript(seeDay); const { held, marks } = await engineOf(page), slow = await slowed(c.browser());
    await page.goto(AT, { waitUntil: 'commit' }); await page.waitForFunction(() => window.dayAt, undefined, { timeout: 120_000 }); const day = await page.evaluate(() => window.dayAt), f = await first(page, 'Lunch 399'), parts = await marks(); await page.goto(`${AT}/#/tasks/personal`); await page.locator('.task-row').first().waitFor({ timeout: 60_000 }); const g = await first(page, 'Remind me to buy soap'), mb = await held(); await slow.stop(); await c.close(); rmSync(away, { recursive: true, force: true });
    say(`Chromium, ${SLOWER} times slower: after years away, the first day`, [day], 'ms', MOST.opening); say(`Chromium, ${SLOWER} times slower: after years away, one said at once`, [f.answered], 'ms'); say(`Chromium, ${SLOWER} times slower: after years away, a later one`, [g.answered], 'ms', MOST.answer); say('Chromium: after years away, the engine', [mb], 'MB', MOST.memory); console.log(parts);
  }
  const opening = [], sentence = [], answered = [], early = [], ticks = [], memory = [], process_ = [];
  for (let i = 0; i < TIMES; i++) {
    const c = await chromium.launchPersistentContext(dir, LOOK), page = c.pages()[0] ?? await c.newPage(); await page.addInitScript(seeDay); const { held, marks } = await engineOf(page), slow = await slowed(c.browser());
    await page.goto(AT, { waitUntil: 'commit' }); await page.waitForFunction(() => window.dayAt, undefined, { timeout: 120_000 }); opening.push(await page.evaluate(() => window.dayAt)); const frame = await page.evaluate(() => Math.round(window.frameAt ?? 0)); memory.push(await held());
    const f = await first(page, `Lunch ${400 + i}`); sentence.push(f.drawn); early.push(f.answered); const parts = await marks(); await wait(1500);
    await page.goto(`${AT}/#/tasks/personal`); await page.locator('.task-row').first().waitFor({ timeout: 60_000 }); const g = await first(page, `Remind me to buy ${['milk', 'bread', 'rice', 'salt', 'tea'][i]}`); sentence.push(g.drawn); answered.push(g.answered); await wait(1000);
    await page.goto(`${AT}/#/tasks/personal`); await page.locator('.task-row input:not(:checked)').first().waitFor({ timeout: 60_000 }); ticks.push(await tick(page)); await wait(500); memory.push(await held());
    console.log(`${i + 1}: the page's frame ${frame} ms, day ${Math.round(opening.at(-1))} ms, sentence ${Math.round(sentence.at(-2))} ms, answered ${Math.round(early.at(-1))} ms, a later one ${Math.round(answered.at(-1))} ms, tick ${Math.round(ticks.at(-1))} ms, engine ${memory.slice(-2).map(Math.round).join(' and ')}MB; ${parts}`);
    process_.push(Math.max(...slow.pids().map(peak))); await slow.stop(); await c.close();
  }
  say(`Chromium, ${SLOWER} times slower: opening to the first day`, opening, 'ms', MOST.opening);
  say(`Chromium, ${SLOWER} times slower: a tick`, ticks, 'ms', MOST.tick);
  say(`Chromium, ${SLOWER} times slower: the first sentence`, sentence, 'ms', MOST.sentence);
  say(`Chromium, ${SLOWER} times slower: a sentence is answered`, answered, 'ms', MOST.answer);
  say(`Chromium, ${SLOWER} times slower: one said as the day appears`, early, 'ms', MOST.early);
  say('Chromium: the engine, after opening and after a tick', memory, 'MB', MOST.memory);
  say('Chromium: the most its whole process ever took', process_, 'MB');
  // WebKit draws here without a graphics card. With an empty cache of its drawing library the first visits take up to half a second, with a filled one a few
  // milliseconds, also in a new browser. That explains this machine and proves nothing for a phone: nobody has measured it on an iPhone yet. So both are
  // measured and both have a limit, and what is ours, the words standing on the page and laid out, is held to the promise on every visit, the first included.
  const visits = async (n) => {
    const w = await webkit.launch(), painted = [], ours = [];
    for (let i = 0; i < n; i++) { const c = await w.newContext(LOOK), page = await c.newPage(); await page.goto(`${AT}/?demo`); await page.locator('.day .row').first().waitFor(); const f = await first(page, 'Lunch with the team, 400'); painted.push(f.drawn); ours.push(f.laid); await c.close(); }
    await w.close(); return { painted, ours };
  };
  const cold = await visits(TIMES), warm = await visits(TIMES);
  say('WebKit, at its own speed: the first sentence stands there', [...cold.ours, ...warm.ours], 'ms', MOST.sentence);
  say('WebKit, on a machine that never drew with it: painted', cold.painted, 'ms', MOST.cold);
  say('WebKit, at its own speed: the first sentence', warm.painted, 'ms', MOST.sentence);
} finally { process.kill(-server.pid); rmSync(dir, { recursive: true, force: true }); }
const small = [...alone].sort((a, b) => a - b)[1], slow = small > FAST;
// What is inside every limit on a slow machine is inside them on a fast one too. Only a figure over its limit says nothing there.
told.push(`300 records took ${Math.round(small)} ms, at most ${FAST}: ${!slow ? 'judged' : wrong.length ? 'slow machine, not judged, start it again' : 'a slow machine, and inside every limit all the same'}`); console.log(told.at(-1));
if (process.env.GITHUB_STEP_SUMMARY) execFileSync('tee', ['-a', process.env.GITHUB_STEP_SUMMARY], { input: `\`\`\`\n${told.join('\n')}\n\`\`\`\n` });
// On GitHub the first machine may hand a figure it cannot judge to another one (web.yml, speed-again). On a fast machine, and on the second, over the limit is red.
const hand = slow && process.env.ANOTHER === 'yes' && process.env.GITHUB_OUTPUT;
if (wrong.length) { console.log(`\n${slow ? 'Over the limit on a slow machine' : 'More than promised'}: ${wrong.join('; ')}${hand ? '. Another machine measures again' : ''}`); if (hand) appendFileSync(process.env.GITHUB_OUTPUT, 'slow=yes\n'); else process.exitCode = 1; }
