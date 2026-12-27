// A person's calendar beside their own day (#140): the clash is said, and it can be mended from there.
import { expect, test } from '@playwright/test';

test('from "The review runs into the concert" to a review that does not', async ({ page }) => {
  await page.goto('/?demo=calendar'); await expect(page.getByText(/The review runs into “School concert, Divya” at 18:45/).first()).toBeVisible();
  await page.getByRole('link', { name: 'Move the review' }).click(); await page.getByRole('button', { name: 'Move', exact: true }).click();
  await page.getByLabel('Time').fill('20:00'); await page.getByRole('button', { name: 'Move it' }).click(); await expect(page.getByRole('button', { name: 'Undo' }).first()).toBeVisible();
  await page.goBack(); await expect(page.getByText(/runs into/)).toHaveCount(0); await expect(page.getByRole('link', { name: 'Move the review' })).toHaveCount(0);
});

test('the title of an invitation nobody has answered is there after a tap, and not before', async ({ page }) => {
  await page.goto('/?demo=calendar#/day/2026-12-19'); const it = page.getByText('An invitation, not answered yet').first(), title = page.getByText('Meeting of the neighbours'); await expect(it).toBeVisible(); await expect(title).toBeHidden();
  await it.click(); await expect(title).toBeVisible(); await expect(title).toHaveAttribute('dir', 'auto'); await expect(page.locator('.invitation a, .invitation button')).toHaveCount(0);
});
