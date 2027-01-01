// node e2e/speed/run.mjs   How the app feels with 50,000 records on a phone that is four times slower than this machine. Needs `vite build --mode pictures`.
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
const MOST = { opening: 1000, oneOfFive: 1500, small: 1000, tick: 100, sentence: 250, cold: 600, answer: 1000, early: 3000, earlyOne: 4500, memory: 250, minute: 15_000 };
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

const dir = mkdtempSync(path.join(tmpdir(), 'speed-'));
try {
  /** Writes a long life, at full speed. */
  const write = async (d, how) => {
    const c = await chromium.launchPersistentContext(d, LOOK), p = await c.newPage(); await p.goto(`${AT}/long.html?records=${RECORDS}${how}`); await p.waitForFunction(() => /^(written|failed)/.test(document.title), undefined, { timeout: 300_000 });
    const title = await p.title(); console.log(title); if (title.startsWith('failed')) throw new Error(title); await c.close();
    execFileSync('sync');                                                       // tens of megabytes of our own are still on their way to the disk, and the next opening would wait behind them
  };
  await write(dir, '');
  const alone = [];                                                       // how much of the opening is not about how much there is
  for (let i = 0; i < 3; i++) {
    const d = mkdtempSync(path.join(tmpdir(), 'speed-')), c = await chromium.launchPersistentContext(d, LOOK), p = await c.newPage(); await p.goto(`${AT}/long.html?records=300`); await p.waitForFunction(() => /^(written|failed)/.test(document.title), undefined, { timeout: 60_000 }); await c.close();
    const e = await chromium.launchPersistentContext(d, LOOK), page = e.pages()[0] ?? await e.newPage(); await page.addInitScript(seeDay); const slow = await slowed(e.browser()); await page.goto(AT, { waitUntil: 'commit' }); await page.waitForFunction(() => window.dayAt, undefined, { timeout: 120_000 }); alone.push(await page.evaluate(() => window.dayAt)); await slow.stop(); await e.close(); rmSync(d, { recursive: true, force: true }); yard.push(await yardstick());
  }
  say(`Chromium, ${SLOWER} times slower: the same opening with 300 records`, alone, 'ms', MOST.small); say(`Chromium, ${SLOWER} times slower: a fixed piece of work, nothing of ours`, yard, 'ms');
  // The first minute of somebody new, from the opening to the first thing in its place: the app's own share of it.
  const minute = []; for (let i = 0; i < 3; i++) {
    const d = mkdtempSync(path.join(tmpdir(), 'speed-')), c = await chromium.launchPersistentContext(d, LOOK), page = c.pages()[0] ?? await c.newPage(), slow = await slowed(c.browser()), began = performance.now();
    await page.goto(AT, { waitUntil: 'commit' }); await page.getByRole('button', { name: 'Madam', exact: true }).click({ timeout: 60_000 }); await page.getByText('Madam, then.').first().waitFor({ timeout: 60_000 }); await first(page, 'Lunch 400'); minute.push(performance.now() - began); await slow.stop(); await c.close(); rmSync(d, { recursive: true, force: true });
  }
  say(`Chromium, ${SLOWER} times slower: the first minute of somebody new`, minute, 'ms', MOST.minute);
  // Nobody opened the app for years, or the records came from elsewhere: no old value has left the history, and that is done now, for the only time.
  // Five openings, each on a fresh copy of the same records: one and the same version differs by a quarter from one to the next. The middle one is judged, and the slowest has a limit of its own, because it is the one that a person remembers.
  const away = mkdtempSync(path.join(tmpdir(), 'speed-')); await write(away, '&away'); const days = [], early1 = [], later = [], held1 = [], when = [];
  for (let i = 0; i < TIMES; i++) {
    const d = mkdtempSync(path.join(tmpdir(), 'speed-')); cpSync(away, d, { recursive: true }); execFileSync('sync');
    const c = await chromium.launchPersistentContext(d, LOOK), page = c.pages()[0] ?? await c.newPage(); await page.addInitScript(seeDay); const { held, marks } = await engineOf(page), slow = await slowed(c.browser());
    await page.goto(AT, { waitUntil: 'commit' }); await page.waitForFunction(() => window.dayAt, undefined, { timeout: 120_000 }); days.push(await page.evaluate(() => window.dayAt)); early1.push((await first(page, 'Lunch 399')).answered); when.push(await marks());
    await page.goto(`${AT}/#/tasks`); await page.locator('.task-row').first().waitFor({ timeout: 60_000 }); later.push((await first(page, 'Remind me to buy soap', LINE_OR_QUESTION)).answered); held1.push(await held()); await slow.stop(); await c.close(); rmSync(d, { recursive: true, force: true });
  }
  rmSync(away, { recursive: true, force: true }); const years = `Chromium, ${SLOWER} times slower: after years away,`;
  console.log(`${years} the first day: ${days.map((x) => Math.round(x)).join(', ')} ms\n${when.join('\n')}`);
  say(`${years} the first day, the middle of five`, [middle(days)], 'ms', MOST.opening); say(`${years} the first day, the slowest of five`, [Math.max(...days)], 'ms', MOST.oneOfFive);
  say(`${years} one said at once`, early1, 'ms'); say(`${years} a later one`, later, 'ms', MOST.answer); say('Chromium: after years away, the engine', held1, 'MB', MOST.memory);
  const opening = [], sentence = [], answered = [], early = [], ticks = [], memory = [], process_ = [];
  for (let i = 0; i < TIMES; i++) {
    const c = await chromium.launchPersistentContext(dir, LOOK), page = c.pages()[0] ?? await c.newPage(); await page.addInitScript(seeDay); const { held, marks } = await engineOf(page), slow = await slowed(c.browser());
    await page.goto(AT, { waitUntil: 'commit' }); await page.waitForFunction(() => window.dayAt, undefined, { timeout: 120_000 }); opening.push(await page.evaluate(() => window.dayAt)); const frame = await page.evaluate(() => Math.round(window.frameAt ?? 0)); memory.push(await held());
    const f = await first(page, `Lunch ${400 + i}`); sentence.push(f.drawn); early.push(f.answered); const parts = await marks(); await wait(1500);
    await page.goto(`${AT}/#/tasks`); await page.locator('.task-row').first().waitFor({ timeout: 60_000 }); const g = await first(page, `Remind me to buy ${['milk', 'bread', 'rice', 'salt', 'tea'][i]}`, LINE_OR_QUESTION); sentence.push(g.drawn); answered.push(g.answered); await wait(1000);
    await page.goto(`${AT}/#/tasks`); await page.locator('.task-row input:not(:checked)').first().waitFor({ timeout: 60_000 }); ticks.push(await tick(page)); await wait(500); memory.push(await held());
    console.log(`${i + 1}: the page's frame ${frame} ms, day ${Math.round(opening.at(-1))} ms, sentence ${Math.round(sentence.at(-2))} ms, answered ${Math.round(early.at(-1))} ms, a later one ${Math.round(answered.at(-1))} ms, tick ${Math.round(ticks.at(-1))} ms, engine ${memory.slice(-2).map(Math.round).join(' and ')}MB; ${parts}`);
    process_.push(Math.max(...slow.pids().map(peak))); await slow.stop(); await c.close();
  }
  const day = `Chromium, ${SLOWER} times slower: opening to the first day`; console.log(`${day}: ${opening.map((x) => Math.round(x)).join(', ')} ms`);       // judged like the same opening after years away
  say(`${day}, the middle of five`, [middle(opening)], 'ms', MOST.opening); say(`${day}, the slowest of five`, [Math.max(...opening)], 'ms', MOST.oneOfFive);
  say(`Chromium, ${SLOWER} times slower: a tick`, ticks, 'ms', MOST.tick);
  say(`Chromium, ${SLOWER} times slower: the first sentence`, sentence, 'ms', MOST.sentence);
  say(`Chromium, ${SLOWER} times slower: a sentence is answered`, answered, 'ms', MOST.answer);
  const said = `Chromium, ${SLOWER} times slower: one said as the day appears`; console.log(`${said}: ${early.map((x) => Math.round(x)).join(', ')} ms`);       // judged like the opening it falls into
  say(`${said}, the middle of five`, [middle(early)], 'ms', MOST.early); say(`${said}, the slowest of five`, [Math.max(...early)], 'ms', MOST.earlyOne);
  say('Chromium: the engine, after opening and after a tick', memory, 'MB', MOST.memory);
  say('Chromium: the most its whole process ever took', process_, 'MB');
  // Only when it is asked for: we build for Android and Chrome (27 December).
  if (process.env.SAFARI === 'true') {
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
  }
} finally { process.kill(-server.pid); rmSync(dir, { recursive: true, force: true }); }
// Before going online a fast machine is no proof (web.yml, `strict`): every limit is taken for a fair machine, both ways. For a join to `main` the plain limits count.
const BOTH = process.env.BOTH_WAYS === 'yes', fixed = middle(yard), { verdict, slower, wrong } = judge(figures, fixed, BOTH), print = (line) => { told.push(line); console.log(line); };
print(`The fixed work took ${Math.round(fixed)} ms, on a fair machine ${FAIR}: ${slower > MOST_SLOWER ? 'too slow to tell what is over a limit' : slower > 1 ? `a time may be ${Math.round((slower - 1) * 100)}% over its limit here` : BOTH ? `a time has to be ${Math.round((1 - slower) * 100)}% under its limit here` : 'the plain limits hold'}`);
for (const f of figures) if (f.unit === 'ms' && f.most) { const fair = Math.round(f.slowest * FAIR / fixed); print(`On a fair machine: ${f.what.padEnd(66)} about ${fair} ms, at most ${f.most}${fair > f.most ? '   OVER, which counts before going online' : ''}`); }
print(verdict === 'green' ? 'Green' : `${verdict === 'red' ? 'More than promised' : 'Not measured, this machine is too slow'}: ${wrong.join('; ')}`);
if (process.env.GITHUB_STEP_SUMMARY) execFileSync('tee', ['-a', process.env.GITHUB_STEP_SUMMARY], { input: `\`\`\`\n${told.join('\n')}\n\`\`\`\n` });
if (process.env.FIGURES) { mkdirSync(path.dirname(process.env.FIGURES), { recursive: true }); writeFileSync(process.env.FIGURES, JSON.stringify({ figures, fixed })); }
// On GitHub another machine measures at once when the first could not tell (web.yml, speed-again). When that one cannot either, it is red: not measured is not green.
// Before going online anything but green is measured on two more machines, and the middle of the three counts (three.ts).
if (BOTH && verdict !== 'green' && process.env.ANOTHER === 'yes') { if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'over=yes\n'); }
else if (verdict === 'not measured' && process.env.ANOTHER === 'yes' && process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'slow=yes\n'); else if (verdict !== 'green') process.exitCode = 1;
