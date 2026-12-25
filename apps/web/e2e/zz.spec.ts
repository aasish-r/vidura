import { expect, test } from './errors.ts';
const b = (p: any, n: string) => p.getByRole('button', { name: n, exact: true });
test('pics', async ({ page }, info) => { const d = `pictures/${info.project.name}/`;
  await page.goto('/?demo=new'); await expect(b(page, 'Madam')).toBeVisible(); await page.screenshot({ path: d + 'E1.png' });
  await page.goto('/early'); await page.screenshot({ path: d + 'E2.png', fullPage: true });
  await page.goto('/?demo=counted#/you'); await page.waitForTimeout(1500); await page.screenshot({ path: d + 'E3.png', fullPage: true });
});
