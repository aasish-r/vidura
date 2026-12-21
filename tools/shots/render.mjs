// Draws every screen in docs/design/screens to docs/design/shots, at the size the screen asks for.
import { chromium } from 'playwright';
import { readdir, readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const from = path.join(root, 'docs/design/screens');
const to = path.join(root, 'docs/design/shots');
await mkdir(to, { recursive: true });

const browser = await chromium.launch();
const files = (await readdir(from)).filter((f) => f.endsWith('.dc.html'));
for (const file of files) {
  const source = await readFile(path.join(from, file), 'utf8');
  const width = Number(source.match(/"width":\s*(\d+)/)?.[1] ?? 390);
  const height = Number(source.match(/"height":\s*(\d+)/)?.[1] ?? 844);
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(pathToFileURL(path.join(from, file)).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(to, file.replace('.dc.html', '.png')) });
  await page.close();
}
await browser.close();
console.log(`${files.length} screens drawn`);
