// "I am there now" on a phone, with the phone made up: first why, then its own questions, and whatever comes of it the hour stands (docs/decisions/171). A place in the middle of a sea.
import { test as base, expect, type Page } from './errors.ts';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
interface Plan { leave: 'yes' | 'ask'; answer: 'yes' | 'no'; knows: boolean; off?: true }
/** Everything the page asked of the phone, and the last agenda it was handed. */
type Seen = typeof globalThis & { asked: string[]; agenda?: { entries: { at: number }[]; places?: { circles: object[] } } };
async function phone(page: Page, plan: Plan) {
  await page.addInitScript((p: Plan) => {
    const w = globalThis as Seen & { Capacitor?: object }; let { leave }: { leave: string } = p; w.asked = []; if (!p.off) localStorage.setItem('places', 'try');
    const says: Record<string, (o: { agenda: string }) => object | undefined> = {
      'Shell.start': () => ({ opened: { by: 'person' }, facts: 0, database: btoa(String.fromCharCode(...Array<number>(32).fill(7))) }), 'Keys.canSeal': () => ({ leave: 'no' }), 'Shell.tile': () => ({ tile: 'cannot' }), 'Inbox.take': () => ({ facts: [] }),
      'Reminders.leave': () => ({ ring: 'yes', exact: true }), 'Reminders.set': (o) => { w.agenda = JSON.parse(o.agenda); return undefined; }, 'Speech.languages': () => ({ here: [], could: [], mine: [] }), 'Sources.leave': () => ({}),
      'Places.leave': () => ({ leave }), 'Places.ask': () => { leave = p.answer; return { leave }; }, 'Places.now': () => (p.knows ? { lat: 1_234_567, lon: -2_345_678 } : {}),
    };
    w.Capacitor = { nativePromise: async (plugin: string, method: string, o: { agenda: string }) => { w.asked.push(`${plugin}.${method}`); return says[`${plugin}.${method}`]?.(o) ?? {}; }, nativeCallback: () => '1', addListener: () => ({ remove: async () => {} }) };
  }, plan);
  await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); const bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
  await bar.fill('Remind me to call Asha when I get home'); await page.keyboard.press('Enter'); if (!plan.off) await page.getByRole('button', { name: 'I am there now' }).click();
}
const asked = (page: Page) => page.evaluate(() => (globalThis as Seen).asked.filter((x) => x === 'Places.ask' || x === 'Places.now')), handed = (page: Page) => page.evaluate(() => { const a = (globalThis as Seen).agenda; return [a?.entries.length ? 'an hour' : 'nothing', a?.places?.circles.length ?? 0]; });

test('why comes before the phone’s own question, and a yes gives a circle beside the hour', async ({ page }) => {
  await phone(page, { leave: 'ask', answer: 'yes', knows: true }); await expect(page.getByText('your phone has to allow your location all the time', { exact: false })).toBeVisible(); expect(await asked(page)).toEqual([]);
  await expect(page.getByRole('button', { name: 'Not now' })).toHaveCount(1); await page.getByRole('button', { name: 'Go on' }).click();
  await expect(page.getByText('When you get home. If I cannot tell by', { exact: false }).first()).toBeVisible(); expect(await asked(page)).toEqual(['Places.ask', 'Places.now']); await expect.poll(() => handed(page)).toEqual(['an hour', 1]); await expect(page.getByText('12.34', { exact: false })).toHaveCount(0);
});
test('a no to the phone costs the place alone: nothing is looked up, and the hour stands', async ({ page }) => {
  await phone(page, { leave: 'ask', answer: 'no', knows: true }); await page.getByRole('button', { name: 'Go on' }).click(); await expect(page.getByText(/^Then at \d\d:\d\d\.$/).first()).toBeVisible(); expect(await asked(page)).toEqual(['Places.ask']); expect(await handed(page)).toEqual(['an hour', 0]);
});
test('"Not now" under the reason asks the phone nothing', async ({ page }) => {
  await phone(page, { leave: 'ask', answer: 'yes', knows: true }); await page.getByRole('button', { name: 'Not now' }).click(); await expect(page.getByText(/^Then at \d\d:\d\d\.$/).first()).toBeVisible(); expect(await asked(page)).toEqual([]); expect(await handed(page)).toEqual(['an hour', 0]);
});
test('with the leave given nothing is explained again, and a phone that does not know where it is says so', async ({ page }) => {
  await phone(page, { leave: 'yes', answer: 'yes', knows: false }); await expect(page.getByText('Your phone could not tell where you are just now. The hour stands.').first()).toBeVisible(); await expect(page.getByRole('button', { name: 'I am there now' })).toBeVisible(); expect(await asked(page)).toEqual(['Places.now']); expect(await handed(page)).toEqual(['an hour', 0]);
});
test('switched off, nobody is asked where they are: the hour is said, and the phone hears nothing of places', async ({ page }) => {
  await phone(page, { leave: 'yes', answer: 'yes', knows: true, off: true }); await expect(page.getByText('I cannot tell from here where you are, so the hour counts.', { exact: false }).first()).toBeVisible(); await expect(page.getByRole('button', { name: 'I am there now' })).toHaveCount(0);
  expect(await page.evaluate(() => (globalThis as Seen).asked.filter((x) => x.startsWith('Places')))).toEqual([]); expect(await handed(page)).toEqual(['an hour', 0]);
});
