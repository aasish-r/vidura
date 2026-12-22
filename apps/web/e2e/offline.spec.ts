import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });
test('the app opens with no connection', async ({ page, context, browserName }, info) => {
  test.skip(browserName !== 'chromium' || !info.project.name.endsWith('light'), 'WebKit in Playwright cannot go offline with a service worker');
  await page.goto('/?demo');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto('/?demo#/tasks/work');
  await page.reload();
  await expect(page.getByText('Present to the team')).toBeVisible();
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: 'What we cannot promise' })).toBeVisible();
});
