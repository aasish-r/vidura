// Every test in a browser fails on an error that nobody caught, in the page or in its worker. One such error lived for weeks because no test listened.
import { type BrowserContext, expect, test as base } from '@playwright/test';

export { expect, type Locator, type Page } from '@playwright/test';
/** What went wrong in any page of this context, or in a worker of one. */
export function listen(context: BrowserContext): string[] {
  const wrong: string[] = [];
  context.on('weberror', (e) => { wrong.push(e.error().message); });
  return wrong;
}
export const test = base.extend<{ uncaught: undefined }>({
  uncaught: [async ({ context }, use) => { const wrong = listen(context); await use(undefined); expect(wrong, 'no error that nobody caught').toEqual([]); }, { auto: true }],
});
