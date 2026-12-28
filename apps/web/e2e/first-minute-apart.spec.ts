// The first minute, and then the site is out of reach: what one sentence needed is there for the next one as well, and nothing has to be fetched for it.
import { expect, test } from './errors.ts';

test.use({ serviceWorkers: 'block' });
test.beforeEach(({ browserName: _ }, info) => { test.skip(!info.project.name.endsWith('light'), 'behaviour does not change with the look'); });
for (const [said, line] of [['Buy milk', /Buy milk/], ['Paid 80 for tea', /₹80/], ['Call Amma tomorrow at 5 pm', /17:00/]] as const) test(`after a first sentence, and with no file to be had: "${said}" is filed as ever`, async ({ page, context }) => {
  const bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), answer = page.locator('.turn .voice').first(); await page.goto('/');
  await bar.fill('Remind me to water the plants'); await page.keyboard.press('Enter'); await expect(answer).toContainText('Water the plants');
  await context.route('**/assets/**', (r) => r.abort()); await bar.fill(said); await page.keyboard.press('Enter'); await expect(page.locator('.turn .said')).toHaveText(said); await expect(answer).toContainText(line);
});
