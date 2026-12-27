// The first minute without a connection: the app has not put its files aside yet, and what is fetched only for some sentences does not come. What needs none of it is done all the same.
import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });
test.beforeEach(({ browserName: _ }, info) => { test.skip(!info.project.name.endsWith('light'), 'behaviour does not change with the look'); });
for (const [said, line] of [['Call Amma at six', /^Call Amma, .* at/], ['Buy milk', /^Buy milk/], ['Remind me to mend the fence', /When is it for\?/], ['zephyr quilt marmalade ponder', /^I wrote that down under Notes/]] as const)
  test(`after a question that is still open, and with no file to be had: "${said}" is understood as ever`, async ({ page, context }) => {
    const bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), answer = page.locator('.turn .voice, .gutter-card .voice').first(); await page.goto('/');
    await bar.fill('Remind me to water the plants'); await page.keyboard.press('Enter'); await expect(answer).toContainText('When is it for?');
    await context.route('**/assets/**', (r) => r.abort()); await bar.fill(said); await page.keyboard.press('Enter'); await expect(answer).toHaveText(line);
  });
