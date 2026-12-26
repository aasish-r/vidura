// WebKit now and then loses the answer to the first request of a window (errors.ts). The tests open such a window once more, and nothing else is forgiven.
import { expect, opensAgain, test } from './errors.ts';

test.beforeEach(({ browserName }, info) => { test.skip(browserName !== 'webkit' || !info.project.name.endsWith('light'), 'only WebKit does this'); });
test('a first opening without any answer is asked for once more', async ({ browser }) => {
  const context = await browser.newContext(); opensAgain(context, 500); const page = await context.newPage(); let asked = 0;
  await page.route('http://lost.localhost/', async (r) => { if (++asked > 1) await r.fulfill({ contentType: 'text/html', body: '<h1>here</h1>' }); });
  await page.goto('http://lost.localhost/'); await expect(page.getByText('here')).toBeVisible(); expect(asked).toBe(2); await context.close();
});
test('a page that answers and is never done still fails, and is not opened twice', async ({ browser }) => {
  const context = await browser.newContext(); opensAgain(context, 500); const page = await context.newPage(); let asked = 0;
  await page.route('http://slow.localhost/**', async (r) => { if (new URL(r.request().url()).pathname === '/') { asked++; await r.fulfill({ contentType: 'text/html', body: '<h1>here</h1><img src="/never">' }); } });
  await expect(page.goto('http://slow.localhost/', { timeout: 2500 })).rejects.toThrow(/Timeout/); expect(asked).toBe(1); await context.close();
});
test('an address that nobody answers at all still fails', async ({ browser }) => {
  const context = await browser.newContext(); opensAgain(context, 300); const page = await context.newPage(); let asked = 0; await page.route('http://gone.localhost/', () => { asked++; });
  await expect(page.goto('http://gone.localhost/', { timeout: 1500 })).rejects.toThrow(/Timeout/); expect(asked).toBe(2); await context.close();
});
