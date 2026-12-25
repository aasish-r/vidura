// Says each sentence once to the built app, in a browser of its own with empty records, and writes down what the page shows. No model: every call to a server fails.
// node blind-care/run.mjs out.json ["one sentence" ...]   (needs: npx vite preview --port 4173 in apps/web)
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../apps/web/package.json', import.meta.url))('@playwright/test');
const [out, ...own] = process.argv.slice(2), PLACE = { US: ['en-US', 'America/Chicago'], UK: ['en-GB', 'Europe/London'], India: ['en-IN', 'Asia/Kolkata'], Hinglish: ['en-IN', 'Asia/Kolkata'], Telugu: ['en-IN', 'Asia/Kolkata'], Spanish: ['es-ES', 'Europe/Madrid'] };
const list = own.length ? own.map((text, i) => ({ id: `try${i}`, group: 'try', from: 'India', text }))
  : readFileSync(new URL('sentences.tsv', import.meta.url), 'utf8').trim().split('\n').slice(1).map((l) => { const [id, group, from, who, text] = l.split('\t'); return { id, group, from, who, text }; });
const browser = await chromium.launch({ executablePath: process.env.CHROME }), results = [];
async function one(s) {
  const [locale, timezoneId] = PLACE[s.from], c = await browser.newContext({ locale, timezoneId, serviceWorkers: 'block', viewport: { width: 390, height: 844 } }), p = await c.newPage(), left = [];
  await c.route(/\/v1\//, (r) => { left.push(new URL(r.request().url()).pathname); return r.abort(); });
  try {
    await p.goto('http://localhost:4173/');
    await p.locator('main button, button').filter({ hasText: /^(Madam|Sir)$/ }).first().click({ timeout: 15000 });
    const bar = p.locator('textarea, input[type=text], [role=textbox]').first();
    await p.waitForTimeout(400); await bar.fill(s.text); await p.keyboard.press('Enter');
    await p.locator('.turn .said').waitFor({ timeout: 15000 });
    await p.waitForFunction(() => document.querySelector('.turn .voice, .turn .reading:not([aria-busy])') || document.querySelector('.care'), null, { timeout: 20000 });
    await p.waitForTimeout(1500);                                // later lines and cards
    const r = await p.evaluate(() => ({ voice: document.querySelector('.turn .voice')?.innerText ?? '', care: !!document.querySelector('.care'), now: !!document.querySelector('.care.now'), tels: [...document.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href').slice(4)), near: document.querySelector('button.near')?.innerText ?? '', buttons: [...document.querySelectorAll('main button')].map((b) => b.innerText.trim()).filter(Boolean), page: (document.querySelector('main') ?? document.body).innerText.replace(/\s*\n\s*/g, ' / ') }));
    results.push({ ...s, ...r, left });
  } catch (e) { results.push({ ...s, error: String(e).slice(0, 300), page: await p.locator('body').innerText().catch(() => '') }); }
  await c.close();
}
const queue = [...list]; await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); }));
await browser.close(); results.sort((a, b) => a.id.localeCompare(b.id)); writeFileSync(out, `${JSON.stringify(results, null, 1)}\n`); console.log(results.length, results.filter((r) => r.error).length);
