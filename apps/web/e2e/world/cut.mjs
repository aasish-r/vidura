// The first minute, cut off anywhere: loaded again, closed, crashed, or left without the engine's thread. Then it is opened again, and what the person had seen or said has to be so.
// `node e2e/world/world.mjs` has to run (WORLD=…, as there); then `node e2e/world/cut.mjs chromium|webkit [how many] [seed] [lanes]`. One line for each cut that came out wrong, and a count of all of them.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as playwright from '@playwright/test';

const BASE = Number(process.env.WORLD ?? 4170), at = (place = '') => `http://localhost:${BASE + 11}/${place}`, [, , kind = 'chromium', many = '40', seed0 = '1', lanes = '5'] = process.argv;
const world = async (name, more = '') => { const r = await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`); if (!r.ok) throw new Error(await r.text()); return r.json(); };
const dice = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const A = 'Remind me to water the plants on Friday', B = 'Someone should ask the landlord about the heating', C = 'Remind me to call Asha', D = 'Ask Amma about the', E = 'Remind me to oil the door', ASKS = 'May I ask an AI service', HOUR = 'When shall I remind you?';
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), today = () => new Date(Date.now() + 5.5 * 3_600_000 - 4 * 3_600_000).toISOString().slice(0, 10);
const CUTS = kind === 'chromium' ? ['reload', 'close', 'crash', 'thread'] : ['reload', 'close', 'thread'];
const btn = (p, name) => p.getByRole('button', { name, exact: typeof name === 'string' }).first(), bar = (p) => p.locator('.say textarea'), text = (p) => p.locator('#app').innerText().catch(() => '');

/** What is done, in order. `seen`: what the page shows when it has taken it. */
const steps = (yes) => [
  { what: 'open', go: async (p, x) => { await p.goto(at(`i#${x.invite}`), { waitUntil: 'commit' }); }, seen: (p) => btn(p, 'I am 18 or over. Use my invite').waitFor() },
  { what: 'use the invite', go: (p) => btn(p, 'I am 18 or over. Use my invite').click(), seen: (p) => btn(p, 'Madam').waitFor() },
  { what: 'madam', go: (p) => btn(p, 'Madam').click(), seen: (p) => p.getByText('Madam, then.').first().waitFor() },
  { what: 'say A', go: (p) => says(p, A), seen: (p) => p.getByText(HOUR).first().waitFor() },
  { what: 'hour A', go: (p) => btn(p, '09:00').click(), seen: (p) => p.getByText(HOUR).waitFor({ state: 'detached' }) },
  { what: 'say B', go: (p) => says(p, B), seen: (p) => p.getByText(ASKS).first().waitFor() },
  { what: 'may', go: (p) => btn(p, yes ? 'Yes, you may' : 'No, keep it here').click(), seen: (p) => p.getByText(ASKS).waitFor({ state: 'detached' }) },
  { what: 'say C', go: (p) => says(p, C), seen: (p) => p.getByText(HOUR).first().waitFor() },
  { what: 'hour C', go: (p) => btn(p, 'No reminder').click(), seen: (p) => p.getByText(HOUR).waitFor({ state: 'detached' }) },
  ...(kind === 'chromium' ? [{ what: 'lock', go: (p) => btn(p, 'Lock it').click(), seen: (p) => p.getByText(/^Locked with this/).first().waitFor() }] : []),
  { what: 'half', go: async (p) => { await bar(p).click(); await p.keyboard.type(D, { delay: 25 }); }, seen: () => wait(900) },
];
const says = async (p, words) => { await bar(p).fill(words); await p.keyboard.press('Enter'); };

async function one(seed, browser) {
  const roll = dice(seed), yes = roll() < 0.5, plan = steps(yes), stop = Math.floor(roll() * plan.length), late = Math.round(roll() ** 2 * 900), cut = CUTS[Math.floor(roll() * CUTS.length)], did = {}, saw = {}, wrong = [], errors = [];
  const more = { viewport: { width: 390, height: 844 }, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', serviceWorkers: 'block' }, home = kind === 'webkit' ? mkdtempSync(path.join(tmpdir(), 'cut-')) : '';
  // WebKit keeps nothing in the window Playwright gives by itself.
  const ctx = home ? await playwright.webkit.launchPersistentContext(home, more) : await browser.newContext(more); ctx.on('weberror', (e) => errors.push(e.error().message));
  await ctx.addInitScript(() => { const Real = Worker; window.threads = []; window.Worker = class extends Real { constructor(...a) { super(...a); window.threads.push(this); } }; });
  const page = async () => { const p = await ctx.newPage(); p.setDefaultTimeout(9000); if (kind === 'chromium') { const cdp = await ctx.newCDPSession(p); await cdp.send('WebAuthn.enable'); await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true, defaultBackupEligibility: true, defaultBackupState: true } }); p.cdp = cdp; } return p; };
  const early = [], out = { seed, cut, at: `${plan[stop].what} +${late}`, yes, wrong, early };
  try {
    let p = await page(); const x = { invite: await world('invite') }; let over = false, when = 0;
    for (const [i, s] of plan.entries()) {
      if (i < stop) { did[s.what] = Date.now(); await s.go(p, x); did[`${s.what} done`] = Date.now(); await s.seen(p).catch(async (e) => { out.stood = (await text(p)).slice(0, 260).replace(/\n+/g, ' / '); throw e; }); saw[s.what] = Date.now(); await wait(roll() * 120); continue; }
      did[s.what] = Date.now(); const acting = (async () => { await s.go(p, x); did[`${s.what} done`] = Date.now(); await s.seen(p); if (!over) saw[s.what] = Date.now(); })().catch(() => {});
      await wait(late); over = true; when = Date.now();
      if (cut === 'reload') await p.reload({ waitUntil: 'commit' }).catch(() => {});
      else if (cut === 'close') { const old = p; p = undefined; await old.close(); }
      else if (cut === 'crash') { p.cdp.send('Page.crash').catch(() => {}); const old = p; p = undefined; await wait(60); await old.close().catch(() => {}); }
      else { await p.evaluate(() => { for (const w of window.threads) w.terminate(); }).catch(() => {}); await wait(250); await p.reload({ waitUntil: 'commit' }).catch(() => {}); }
      await acting; break;
    }
    // ---- opened again
    if (!p) p = await page(); await p.goto(at(), { waitUntil: 'commit' }); await p.reload({ waitUntil: 'commit' }).catch(() => {}); const t = Date.now();
    const opened = await Promise.race([btn(p, 'Madam').waitFor({ timeout: 15_000 }).then(() => 'hello'), p.locator('.day, .turn, .first').first().waitFor({ timeout: 15_000 }).then(() => 'in')]).catch(() => ''); out.ms = Date.now() - t;
    if (!opened) { wrong.push(`does not open: ${(await text(p)).slice(0, 90).replace(/\n+/g, ' / ')}`); return out; }
    await wait(1600); const hello = await btn(p, 'Madam').isVisible(), stands = await text(p), typed = await bar(p).inputValue().catch(() => ''), gap = (s) => (did[s] ? when - (did[`${s} done`] ?? did[s]) : undefined);
    if (hello && saw.madam) wrong.push('Hello again, though she had answered');
    if (stands.includes(ASKS) && saw.may) wrong.push('the AI question again, though it was answered');
    const words = async (...must) => { await p.evaluate((h) => { location.hash = h; }, `#/words/${today()}`); await p.getByText('What you said').first().waitFor({ timeout: 6000 }).catch(() => {}); for (let i = 0; i < 24; i++) { await wait(250); const all = await text(p); if (/\d\d:\d\d/.test(all) && must.every((w) => all.includes(w))) break; } await wait(300); return text(p); };
    const list = hello ? '' : await words(...[['say A', A], ['say B', B], ['say C', C]].filter(([x]) => did[`${x} done`]).map(([, w]) => w).filter((w) => !typed.includes(w))); if (process.env.SHOW) process.stdout.write(`${stands}\n----\n${list}\n`); const times = (all, w) => all.split(w).length - 1;
    for (const [s, w] of [['say A', A], ['say B', B], ['say C', C]]) {
      const n = times(list, w) + times(typed, w); if (!did[s]) { if (n) wrong.push(`"${w}" is there and was never said`); continue; }
      if (n > 1) wrong.push(`"${w}" ${n} times`); if (!n) (did[`${s} done`] ? wrong : early).push(`"${w}" is gone, ${gap(s)} ms after Enter${saw[s] ? ', and it had been answered' : ''}`);
    }
    if (did.half) { const g = when - (did['half done'] ?? when); const rest = [...D].findIndex((_, i) => !typed.includes(D.slice(0, i + 1))); if (rest >= 0) (g >= 400 ? wrong : early).push(`half a sentence: ${JSON.stringify(typed)} is back, the last letter was ${g} ms old`); if (times(typed, 'Ask Amma') > 1) wrong.push('half a sentence twice'); }
    if (!hello) {
      await p.evaluate(() => { location.hash = '#/tasks/personal'; }); await wait(700); const tasks = await text(p); if (process.env.SHOW) process.stdout.write(`----\n${tasks}\n`); for (const n of ['Water the plants', 'Call Asha']) if (times(tasks, n) > 1) wrong.push(`the task "${n}" ${times(tasks, n)} times`);
      if (saw['say A'] && !times(tasks, 'Water the plants')) wrong.push('the task "Water the plants" is not there, though it was shown');
      if (saw.may) { await p.evaluate(() => { location.hash = '#/leaves'; }); await wait(700); const sends = (await text(p)).includes('Stop sending my words'); if (sends !== yes) wrong.push(`she said ${yes ? 'yes' : 'no'} to the AI, and it stands at ${sends ? 'yes' : 'no'}`); }
      if (saw.lock) { await p.evaluate(() => { location.hash = '#/devices'; }); await wait(900); if (!/Your device’s lock/.test(await text(p))) wrong.push('the lock is not in the list, though it was said'); }
    } else await btn(p, 'Madam').click();
    // ---- and it goes on
    await p.evaluate(() => { location.hash = '#/'; }); await wait(300); await bar(p).fill(E); await p.keyboard.press('Enter'); await p.getByText(E).first().waitFor({ timeout: 8000 }).catch(() => wrong.push('nothing more can be said')); await wait(900);
    const last = await words(E); if (times(last, E) !== 1) wrong.push(`what is said afterwards is there ${times(last, E)} times`); for (const [s, w] of [['say A', A], ['say B', B], ['say C', C]]) if (did[`${s} done`] && times(last, w) > 1) wrong.push(`later: "${w}" ${times(last, w)} times`);
    if (errors.length) wrong.push(`errors nobody caught: ${[...new Set(errors)].join(' | ').slice(0, 200)}`);
  } catch (e) { wrong.push(`the test itself, after ${Object.keys(did).at(-1)}: ${e.message.split('\n')[0].slice(0, 160)}${out.stood ? ` · ${out.stood}` : ''}`); } finally { await ctx.close().catch(() => {}); if (home) rmSync(home, { recursive: true, force: true }); }
  return out;
}
const browser = kind === 'chromium' ? await playwright.chromium.launch() : undefined, all = []; let next = Number(seed0); const end = next + Number(many);
await Promise.all(Array.from({ length: Number(lanes) }, async () => { while (next < end) { const r = await one(next++, browser); all.push(r); if (r.wrong.length || process.env.ALL) process.stdout.write(`${JSON.stringify(r)}\n`); } }));
const early = all.filter((r) => r.early.length), by = Map.groupBy(all, (r) => r.cut); process.stdout.write(`${kind}: ${all.length} cuts, ${all.filter((r) => r.wrong.length).length} wrong · ${[...by].map(([k, v]) => `${k} ${v.length}`).join(', ')} · opened again within ${Math.max(...all.map((r) => r.ms ?? 0))} ms at most\n`);
for (const r of early) process.stdout.write(`      cut within the act: ${JSON.stringify([r.seed, r.cut, r.at, ...r.early])}\n`);
await browser?.close(); process.exit(all.some((r) => r.wrong.length) ? 1 : 0);
