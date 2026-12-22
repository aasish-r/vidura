// Puts each built screen beside the drawn one: `node e2e/sheet.mjs`. Two pairs to a sheet, at full size.
import { existsSync, mkdirSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { FIRST, FIRST_LAPTOP } from './first.ts';
import { TRACK, TRACK_LAPTOP } from './track.ts';
import { YOU, YOU_LAPTOP } from './you.ts';

const here = path.resolve(import.meta.dirname, '..'), pictures = path.join(here, 'pictures'), drawn = path.resolve(here, '../../docs/design/shots');
const PHONE = ['Main', 'DayWeek', 'Week', 'Night', 'Said', 'Say', 'Ask', 'Fit', 'WhatNow', 'PlanWeek', 'AskAgain', 'SealCatch', 'Tasks', 'TasksWork', 'Task', 'Bell', 'Guess', 'Care', 'New', 'NewWeek', 'NewTasks', 'NewBell', ...FIRST.map((s) => s.name), ...TRACK.map((s) => s.name), ...YOU.map((s) => s.name)];
const LAPTOP = ['WebWeek', 'WebTasks', 'WebAsk', 'WebTask', 'WebBell', 'WebNew', ...FIRST_LAPTOP.map((s) => s.name), ...TRACK_LAPTOP.map((s) => s.name), ...YOU_LAPTOP.map((s) => s.name)];
const url = async (file) => `data:image/png;base64,${(await readFile(file)).toString('base64')}`;
const out = path.join(pictures, 'sheets');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch(), page = await browser.newPage();
async function sheet(name, files, width) {
  const cells = await Promise.all(files.map(async ([title, file]) => `<figure><figcaption>${title}</figcaption>${existsSync(file) ? `<img src="${await url(file)}" width="${width}">` : `<p style="width:${width}px">none drawn</p>`}</figure>`));
  const html = path.join(out, 'sheet.html');
  await writeFile(html, `<!doctype html><body style="margin:0;padding:8px;display:inline-flex;gap:8px;background:#888;font:14px sans-serif">${cells.join('')}<style>figure{margin:0}img{display:block}</style>`);
  await page.goto(pathToFileURL(html).href);
  await page.locator('body').screenshot({ path: path.join(out, `${name}.png`) });
}
const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const shot = (project, name) => path.join(pictures, project, `${name}.png`);

for (const [i, two] of chunk(PHONE, 2).entries()) await sheet(`phone-${i + 1}`, two.flatMap((n) => [[`${n}, drawn`, path.join(drawn, `${n}.png`)], [`${n}, built`, shot('chromium-light', n)]]), 390);
for (const [i, four] of chunk(PHONE, 4).entries()) for (const look of ['chromium-dark', 'chromium-large', 'chromium-zoomed', 'webkit-light', 'webkit-large']) await sheet(`${look}-${i + 1}`, four.map((n) => [`${n}, ${look}`, shot(look, n)]), 390);
for (const n of LAPTOP) await sheet(`laptop-${n}`, [[`${n}, drawn`, path.join(drawn, `${n}.png`)], [`${n}, built`, shot('chromium-laptop', n)]], 1000);
await browser.close();
console.log('Contact sheets are in pictures/sheets');
