// The walk: every page of the app as somebody meets it, on a phone and on a laptop, light and dark, with Meera's life and with an empty one.
//   npx vite build --mode pictures && node e2e/walk.ts [name ...]
// The pictures go to pictures/walk/<look>/<page>.png. What was seen in them stands in docs/design/walk.md.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { FIRST } from './first.ts';
import { open, PHONE, type Shot } from './screens.ts';
import { TRACK } from './track.ts';
import { YOU } from './you.ts';

const PORT = 4190, only = process.argv.slice(2), all: Shot[] = [...PHONE, ...FIRST, ...TRACK, ...YOU].filter((s) => !only.length || only.includes(s.name));
const LOOKS = { 'phone-light': [390, 844, 'light'], 'phone-dark': [390, 844, 'dark'], 'laptop-light': [1360, 900, 'light'], 'laptop-dark': [1360, 900, 'dark'] } as const;
const here = path.resolve(import.meta.dirname, '..'), server = spawn(process.execPath, [path.join(here, '../../node_modules/vite/bin/vite.js'), 'preview', '--port', `${PORT}`, '--strictPort'], { cwd: here, stdio: 'ignore' });
const browser = await chromium.launch();
try {
  for (let i = 0; i < 50 && !await fetch(`http://localhost:${PORT}/`).then((r) => r.ok, () => false); i++) await new Promise((r) => setTimeout(r, 200));
  const jobs = Object.entries(LOOKS).flatMap(([look, how]) => { mkdirSync(path.join(here, 'pictures/walk', look), { recursive: true }); return all.map((s) => ({ look, how, s })); });
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { look, how: [width, height, colorScheme], s } = job;
      const context = await browser.newContext({ viewport: { width, height }, colorScheme, hasTouch: width < 840, baseURL: `http://localhost:${PORT}`, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', serviceWorkers: 'block' }), page = await context.newPage();
      page.setDefaultTimeout(8000); page.on('pageerror', (e) => console.log(`${look} ${s.name}: ${e.message}`));
      try { await open(page, s); } catch (e) { console.log(`${look} ${s.name} was not reached: ${(e as Error).message.split('\n')[0]}`); }
      await page.screenshot({ path: path.join(here, 'pictures/walk', look, `${s.name}.png`) }); await context.close();
    }
  }));
} finally { await browser.close(); server.kill(); }
