// Vidura does not speak (decision 133). Whoever has a screen reader hears its answers from that, so every answer has to be told to it: all of the words, and once.
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light' && look !== 'laptop', 'what is told does not change with the look'));
/** Everything that the page's quiet places say from now on, in order. */
const listen = (page: Page) => page.evaluate(() => {
  const heard: string[] = []; Object.assign(globalThis, { heard });
  new MutationObserver((all) => { for (const m of all) { const at = (m.target instanceof Element ? m.target : m.target.parentElement)?.closest('[role=status], [role=alert], [aria-live]'); const words = at?.textContent?.trim(); if (words) heard.push(words); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
});
/** The page looks at each answer twice: as it comes back, and once more from the records. Two tellings within a blink are one, so the second look comes late here, and one that tells again is surely heard. */
const lookAgainLate = (page: Page) => page.addInitScript(() => {
  Object.assign(globalThis, { late: 0 });
  globalThis.Worker = class extends Worker {
    override addEventListener(kind: string, f: EventListenerOrEventListenerObject) {
      super.addEventListener(kind, kind !== 'message' ? f : (e) => {
        const m = (e as MessageEvent<{ k?: string; out?: { said?: string; became?: unknown; state?: string } }>).data, go = () => { (f as (e: Event) => void)(e); };
        if (m.k === 'draw' && m.out?.said && m.out.became && m.out.state !== 'reading') setTimeout(() => { go(); (globalThis as unknown as { late: number }).late++; }, 500); else go();
      });
    }
  } as typeof Worker;
});
const heard = (page: Page) => page.evaluate(() => (globalThis as unknown as { heard: string[] }).heard);

for (const [what, words] of [['something filed', 'Lunch with the team, 400'], ['a choice', 'Asha wants to see a film tonight. Should I say yes?'], ['a question back', 'move the zebra to Saturday'], ['a sentence that is only kept', 'zebra marmalade perhaps'], ['the past', 'What did I say about the Goa budget?'], ['a refusal', 'Which mutual fund should I buy?']] as const)
  test(`the answer is told to a screen reader once: ${what}`, async ({ page }) => {
    await lookAgainLate(page); await page.goto('/?demo'); await expect(page.locator('.voice').first()).toBeVisible();
    await listen(page);
    await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter');
    const line = page.locator('main').locator('.turn .voice, .turn .reading, .gutter-card .voice');
    await expect(line.first()).toBeVisible();
    await expect.poll(() => page.evaluate(() => (globalThis as unknown as { late: number }).late), 'the page has looked at the answer again').toBeGreaterThan(0); await page.waitForTimeout(500);
    const shown = (await line.allInnerTexts()).map((x) => x.trim()), told = await heard(page);
    for (const x of shown) expect(told.filter((y) => y === x), `"${x}" is told once, and all that was told is ${JSON.stringify(told)}`).toHaveLength(1);
  });
