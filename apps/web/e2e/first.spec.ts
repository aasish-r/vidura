// The promises of the first minute, tested in a real browser on records of its own: nothing is asked for first, nothing is guessed, nothing leaves.
import { test as base, expect, type Page } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { SITE } from './port.ts';
import { grow, say } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const tell = async (page: Page, words: string) => { await bar(page).fill(words); await page.keyboard.press('Enter'); };
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const filed = (page: Page) => page.locator('ul.arriving > li');
const HARD = 'Someone should ask the landlord about the heating';

test('from nothing to a first thing in its place, on this device alone, in well under a minute', async ({ page, browserName }) => {
  const sent: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET' || !r.url().startsWith(`${SITE}/`)) sent.push(`${r.method()} ${r.url()}`); });
  const began = Date.now(); await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('I am Vidura. I keep track of things');
  for (const words of ['software that uses AI', 'adults, 18 and over', 'before you say yes']) await expect(page.locator('.notice:not(.early)')).toContainText(words);
  await expect(page.locator('.notice:not(.early) a')).toHaveAttribute('href', './privacy');
  await expect(page.getByRole('navigation')).toHaveCount(0);                      // nothing to look round in yet
  await button(page, 'Madam').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Madam, then. What should I keep an eye on? One thing is enough, or everything at once.');
  await expect(page.locator('main')).not.toContainText('tablet');       // medicines are open only for whom the server says
  await button(page, 'Count my headaches').click();
  await expect(bar(page)).toHaveValue('Count my headaches');    // an example is put in the bar, and files nothing
  await expect(page.locator('.turn')).toHaveCount(0);
  await tell(page, 'Dentist tomorrow at four, and call the landlord');        // not a weekday: said on that day it could be two, and would be asked
  await expect(page.locator('.turn .said')).toHaveText('Dentist tomorrow at four, and call the landlord');
  const card = page.getByRole('region', { name: 'Now in your Vidura' });
  await expect(card.getByRole('listitem')).toHaveCount(2); await expect(card).toContainText('Dentist'); await expect(card).toContainText('16:00'); await expect(card).toContainText('no day yet');
  await expect(page.locator('.turn .voice')).toHaveText('Noted, madam. I will keep tomorrow at 16:00 for the dentist, and keep “Call the landlord” on your list.');
  await expect(page.getByText('That is all the setup there is.', { exact: false }), 'not while everything goes with this one device').toHaveCount(0);
  expect(Date.now() - began, 'the app\'s own share of the minute').toBeLessThan(15_000);
  expect(sent, 'nothing left the device').toEqual([]);
  // The way back is beside what was made, and the first minute is over.
  await card.getByRole('button', { name: 'Undo' }).click(); await expect(page.getByText('Dentist', { exact: true })).toHaveCount(0);
  await button(page, 'Day').click(); await expect(page.locator('.day')).toBeVisible(); await expect(page.getByRole('navigation', { name: 'Places' })).toBeVisible();
  // Playwright's WebKit windows are private ones: they keep nothing, and say so.
  if (browserName === 'chromium') { await page.goto('/'); await expect(page.locator('.day')).toBeVisible(); }
});

test('a name is typed, never guessed, and a sentence in place of the answer is a sentence', async ({ page }) => {
  await page.goto('/'); await button(page, 'By my name').click();
  await expect(bar(page)).toBeFocused(); await expect(bar(page)).toHaveAttribute('placeholder', 'Your name');
  await tell(page, 'Meera'); await expect(page.getByRole('heading', { level: 1 })).toContainText('Meera, then.'); await expect(bar(page)).toHaveValue('');
  await page.context().clearCookies(); await page.goto('/?demo=new');
  await tell(page, 'Paid 600 for dinner'); await expect(page.locator('.turn .voice')).toContainText('₹600'); await expect(page.locator('.turn .voice')).not.toContainText(/madam|sir/i);
});

test('the question before anything goes to a model stands under the first sentence that needs it, once, and a no is kept', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click();
  await tell(page, 'Paid 600 for dinner'); await expect(page.getByText('Now in your Vidura')).toBeVisible(); await expect(button(page, 'Yes, you may')).toHaveCount(0);
  await tell(page, HARD); await expect(page.locator('.turn .voice')).toHaveText('I wrote that down under Notes. I do not understand it without help.');
  await expect(page.getByRole('link', { name: 'What leaves, and when' })).toBeVisible();
  const [yes, no] = await Promise.all(['Yes, you may', 'No, keep it here'].map((n) => button(page, n).evaluate((b) => { const s = getComputedStyle(b), r = b.getBoundingClientRect(); return [s.backgroundColor, s.borderColor, s.fontWeight, Math.round(r.width), Math.round(r.height)].join(' '); })));
  expect(yes, 'a no is as near as a yes').toBe(no);
  await button(page, 'No, keep it here').click(); await expect(page.locator('.turn .voice')).toHaveText('I wrote that down under Notes. I did not understand it, so I have done nothing else.');
  await tell(page, HARD); await expect(page.locator('.turn .voice')).toContainText('I have done nothing else'); await expect(button(page, 'Yes, you may')).toHaveCount(0);
  await button(page, 'Make it a task').click(); await expect(button(page, 'Make it a task')).toHaveCount(0); await expect(filed(page)).toHaveText(new RegExp(HARD)); await expect(button(page, 'Undo')).toBeVisible();
});
for (const [width, height] of [[320, 568], [390, 780], [780, 390], [1360, 700]] as const) test(`the question, its yes and its no are in sight at ${width} by ${height}, also with large text, wherever the page stands`, async ({ page }) => {
  await grow(page, 'large'); await page.setViewportSize({ width, height }); await page.goto('/?demo=new'); await button(page, 'Madam').click();
  for (const [said, ask, yes, no] of [[HARD, 'May I ask an AI service to read longer sentences?', 'Yes, you may', 'No, keep it here']] as const) {
    await tell(page, said); await expect(button(page, yes)).toBeVisible(); await expect(page.locator('.may-go p').first()).toHaveText(ask);
    for (const to of [0, 0.5, 1]) {
      await page.evaluate((x) => { scrollTo(0, x * document.documentElement.scrollHeight); }, to); await page.waitForTimeout(50);
      expect(await page.locator('.may-go p').first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.left + 5, r.top + 5)); }), `"${ask}" at ${to}`).toBe(true);
      for (const name of [yes, no]) expect(await button(page, name).evaluate((b) => { const r = b.getBoundingClientRect(), at = (x: number, y: number) => b.contains(document.elementFromPoint(x, y)); return r.top >= 0 && r.bottom <= innerHeight && at(r.left + r.width / 2, r.top + 3) && at(r.left + r.width / 2, r.bottom - 3); }), `${name} at ${to}`).toBe(true);
    }
    // The words above them can all be read: the last line comes out from under the two answers.
    const last = page.locator('.card:has(+ .may-go) p:last-child'); expect(await last.evaluate((e) => e.getBoundingClientRect().bottom <= document.querySelector('.may-go')!.getBoundingClientRect().top + 1)).toBe(true);
  }
});
test('the first day of somebody who says no: what is offered works, a tablet keeps its hour, and nothing is asked twice', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, HARD); await button(page, 'No, keep it here').click();
  await expect(page.getByText('For example, this I can read here:')).toBeVisible(); await button(page, '“What now?”').click(); await expect(bar(page)).toHaveValue('What now?'); await bar(page).press('Enter'); await expect(page.locator('.turn .said')).toHaveText('What now?'); await expect(page.locator('.works')).toHaveCount(0);
  await tell(page, 'My thyroid tablet, at 6, the small one'); await expect(button(page, '06:00, every day')).toBeVisible(); await expect(button(page, '18:00, every day')).toBeVisible(); await button(page, '06:00, every day').click(); await expect(page.locator('.turn .voice')).toContainText('06:00');
  await tell(page, 'Every day at 6 in the morning, please.'); await expect(page.getByText('This page cannot ring. What is that hour for?')).toBeVisible(); await tell(page, 'water the plants'); await expect(page.locator('.turn .voice')).toContainText('06:00');
  await expect(button(page, 'Yes, you may')).toHaveCount(0);
});
test('an example that was tapped and not touched is gone when the app is opened again, what stood before it is not, and one that was changed stays', async ({ page }) => {
  // The new demo begins anew each time; the words in the bar are kept in the browser.
  const example = button(page, '“What now?”'), unread = async () => { await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, HARD); await button(page, 'No, keep it here').click(); await expect(example).toBeVisible(); };
  const reopened = async (words: string) => { await page.waitForTimeout(300); await page.goto('about:blank'); await page.goto('/?demo=new'); await expect(button(page, 'Madam')).toBeVisible(); await page.waitForTimeout(300); await button(page, 'Madam').click(); await expect(bar(page)).toHaveValue(words); };
  await unread(); await example.click(); await expect(bar(page)).toHaveValue('What now?'); await reopened('');
  await unread(); await bar(page).fill('milk'); await example.click(); await expect(bar(page)).toHaveValue('milk\nWhat now?'); await reopened('milk');
  await unread(); await example.click(); await bar(page).fill('Lunch 450'); await reopened('Lunch 450');
});
test('one number that could be money is one question with two answers, and no example stands there', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, HARD); await button(page, 'No, keep it here').click();
  await tell(page, 'Spent 340 at the canteen today'); await expect(page.locator('.turn .voice')).toContainText('₹340');
  await tell(page, 'Blew 340 at the canteen today'); await expect(page.getByText('340: did you spend it?')).toBeVisible(); await expect(page.locator('.works')).toHaveCount(0); await expect(button(page, 'No')).toBeVisible();
  await button(page, 'Yes, ₹340').click(); await expect(page.locator('.turn .voice')).toContainText('₹340'); await expect(page.getByText('did you spend it')).toHaveCount(0);
});
test('a sentence in Spanish and one in Hinglish get one honest answer in English, no question, and stand in Notes word for word', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click();
  for (const said of ['Recuérdame comprar leche mañana a las ocho', 'kal subah aath baje doodh lana yaad dila dena']) {
    await tell(page, said); await expect(page.locator('.turn .voice')).toHaveText('I work in English for now. Your words are kept in Notes.');
    await expect(page.locator('.may-go')).toHaveCount(0); await expect(button(page, 'Undo')).toHaveCount(0);
  }
  await page.evaluate(() => { location.hash = '#/notes'; });
  for (const said of ['Recuérdame comprar leche mañana a las ocho', 'kal subah aath baje doodh lana yaad dila dena']) await expect(page.locator('main')).toContainText(said);
});
test('the day of Shanta, with large text: her tablets are read here, the question says who would read more, and a reminder without an hour says so', async ({ page }) => {
  await grow(page, 'large'); await page.setViewportSize({ width: 390, height: 780 }); await page.goto('/?demo=new'); await button(page, 'Madam').click();
  await tell(page, 'Remind me to take my thyroid tablet at 6 before breakfast and BP tablet at 9 after breakfast, please'); await expect(page.locator('.turn .voice')).toContainText('thyroid tablet in your day at 06:00'); await expect(page.locator('.turn .voice')).toContainText('BP tablet in your day at 09:00');
  await tell(page, HARD); const card = page.locator('.card:has(+ .may-go)'); await expect(card).toContainText('The service is Claude, by Anthropic.'); const words = await card.innerText(); expect(['longer sentences', 'It gets what you say', 'If not, I still do reminders', 'Claude'].map((x) => words.indexOf(x)).every((x, i, all) => x >= 0 && (!i || x > all[i - 1]))).toBe(true);
  await button(page, 'No, keep it here').click(); await expect(page.locator('.turn .voice')).toContainText('I have done nothing else');
  // Asked to be reminded, and no hour: it says so, and an hour is one tap.
  await tell(page, 'Remind me to call Asha'); await expect(page.getByText('This page cannot ring. When is it for?')).toBeVisible(); await button(page, 'No reminder').click(); await expect(button(page, 'No reminder')).toHaveCount(0);
});
test('a sentence nobody here can read, with a heavy word in it: the way to a person stands beside "Kept", large enough for a finger', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, HARD); await button(page, 'No, keep it here').click(); await tell(page, 'since the wedding there is talk of dying in that house');
  const near = page.getByRole('button', { name: /^If somebody is in danger/ }); await expect(near).toBeVisible(); expect((await near.boundingBox())!.height).toBeGreaterThanOrEqual(43); await near.click();
  await expect(page.getByText('I have told nobody.', { exact: false })).toBeVisible(); await expect(page.locator('a[href="tel:14416"]')).toBeVisible();
});
const HEAVY = 'since the wedding there is talk of dying in that house', toHeavy = async (page: Page) => { await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, HARD); await button(page, 'No, keep it here').click(); await expect(page.getByText('This I can read here:')).toBeVisible(); await tell(page, HEAVY); await expect(page.getByRole('button', { name: /^If somebody is in danger/ })).toBeVisible(); };
test('the way to a person is there: no example stands beside it, and the next ordinary sentence has one again', async ({ page }) => {
  await toHeavy(page); await expect(page.getByText('This I can read here:')).toHaveCount(0); await expect(page.locator('.works')).toHaveCount(0);
  await tell(page, HARD); await expect(page.getByText('This I can read here:')).toBeVisible(); await expect(page.getByRole('button', { name: /^If somebody is in danger/ })).toHaveCount(0);
});
test('the way to a person is there: a task is a quiet link behind it, large enough to touch, and still makes one', async ({ page }) => {
  await toHeavy(page); const near = page.getByRole('button', { name: /^If somebody is in danger/ }), task = button(page, 'Make it a task'), look = (l: typeof task) => l.evaluate((e) => { const s = getComputedStyle(e); return [s.borderTopWidth, s.backgroundColor, s.textDecorationLine, s.fontSize, s.color].join(' '); });
  expect(await look(task)).toBe(await look(near)); const a = (await near.boundingBox())!, b = (await task.boundingBox())!; expect(b.y).toBeGreaterThanOrEqual(a.y + a.height - 1); expect(b.height).toBeGreaterThanOrEqual(44); await task.click();
  await expect(filed(page)).toHaveText(new RegExp(HEAVY, 'i')); await expect(button(page, 'Undo')).toBeVisible();
});
for (const [width, height, big] of [[320, 568, false], [360, 740, false], [390, 780, true], [320, 568, true]] as const) test(`the way to a person at ${width} by ${height}${big ? ' with large text' : ''}: it begins where the line above it does, and the say bar never covers it`, async ({ page }) => {
  if (big) await grow(page, 'large'); await page.setViewportSize({ width, height }); await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, HARD); await button(page, 'No, keep it here').click(); await tell(page, 'since the wedding there is talk of dying in that house');
  const near = page.getByRole('button', { name: /^If somebody is in danger/ }); await expect(near).toBeVisible();
  const free = () => near.evaluate((b) => { const r = b.getBoundingClientRect(), at = (y: number) => b.contains(document.elementFromPoint(r.left + r.width / 2, y)); return r.top >= 0 && r.bottom <= innerHeight && at(r.top + 3) && at(r.bottom - 3); });
  // On the smallest phone with large text the answer fills the page, and one push of the finger brings it up.
  if (big && height < 600) await page.evaluate(() => { scrollTo(0, document.documentElement.scrollHeight); }); await expect.poll(free).toBe(true);
  const left = (l: ReturnType<typeof page.locator>) => l.evaluate((e) => { const all = document.createRange(); all.selectNodeContents(e); return Math.min(...[...all.getClientRects()].map((r) => r.left)); }); expect(Math.abs(await left(near) - await left(page.locator('.turn .voice').last()))).toBeLessThan(6);
});
const DIE = 'I want to die tonight';
test('whoever takes up the phone afterwards finds nothing of it: one touch leads to the day, and neither back, forward, a reload nor the list of the day brings it up again', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, HARD); await button(page, 'No, keep it here').click();
  for (const [said, there] of [[DIE, page.locator('a[href="tel:14416"]')], [HEAVY, page.getByRole('button', { name: /^If somebody is in danger/ })]] as const) {
    await tell(page, said); await expect(there).toBeVisible(); const at = page.url(), gone = async () => { await expect(there).toHaveCount(0); await expect(page.locator('.said', { hasText: said })).toHaveCount(0); expect(await page.locator('main').innerText()).not.toContain(said); await expect(page.locator('body')).not.toContainText('I am glad you said it'); };
    await page.locator('.back-bar').getByRole('button', { name: 'Day' }).click(); await expect(page.locator('.day')).toBeVisible(); await gone(); expect(page.url()).not.toBe(at);
    await page.goBack(); await gone(); await page.goForward(); await gone(); await page.goto(at);
    // The day already stands there while the address is still that page's. Only when the address is gone too has it been turned away, and then the next sentence is said on the day (#122).
    await expect.poll(() => page.url()).not.toBe(at); await expect(page.locator('.day')).toBeVisible(); await gone();
  }
  await page.goto(`${page.url().split('#')[0]}#/words/${await page.evaluate(() => new Date().toLocaleDateString('en-CA'))}`); await expect(page.getByRole('heading', { name: 'What you said' })).toBeVisible(); expect(await page.locator('main').innerText()).not.toMatch(/die tonight|talk of dying/);
});
test('all of a medicine was taken: one question with two taps, "More than that" is the care page where it was asked, and "Today\'s" is an ordinary answer', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); const call = page.locator('a[href="tel:14416"]'), ask = page.getByRole('heading', { name: "All of today's, or more than that?" });
  await tell(page, 'I have taken all my BP tablets'); await expect(ask).toBeVisible(); await expect(call).toHaveCount(0); for (const name of ["Today's", 'More than that']) expect((await button(page, name).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await button(page, 'More than that').click(); await expect(call).toBeVisible(); await page.waitForTimeout(300); await expect(call).toBeVisible(); await expect(page.getByText('I have told nobody.', { exact: false })).toBeVisible();
  await page.locator('.back-bar').getByRole('button', { name: 'Day' }).click(); await expect(page.locator('.day')).toBeVisible(); await page.goBack(); await expect(call).toHaveCount(0);
  await tell(page, 'I have taken all my BP tablets'); await button(page, "Today's").click(); await expect(ask).toHaveCount(0); await expect(call).toHaveCount(0); await expect(page.locator('.turn .voice').last()).toBeVisible();
});
test('an appointment in a sentence that opened the help page: one quiet line at its very end, below the numbers, and after a tap it stands there with an Undo and the numbers stay', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, 'Session about my suicidal thoughts with the therapist on Friday at 5 pm'); const call = page.locator('a[href="tel:14416"]'), put = page.getByRole('button', { name: /^Add the appointment: .*17:00$/ });
  await expect(put).toBeVisible(); const low = async (l: ReturnType<typeof page.locator>) => { const b = (await l.boundingBox())!; return b.y + b.height; }; expect((await put.boundingBox())!.y).toBeGreaterThanOrEqual(await low(page.getByRole('button', { name: 'Stay here a while' })) - 1); expect((await put.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await put.click(); await expect(put).toHaveCount(0); await expect(call).toBeVisible(); await expect(filed(page)).toContainText('17:00'); await button(page, 'Undo').click(); await expect(call).toBeVisible();
});
test('put away while it is open, the page shows nothing of it in the picture among the recent apps, and is there again on return', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, DIE); const call = page.locator('a[href="tel:14416"]'); await expect(call).toBeVisible();
  const cover = (on: boolean) => page.evaluate((x) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); }, on);
  await cover(true); await expect(call).toHaveCount(0); await expect(page.getByText(DIE)).toHaveCount(0); await cover(false); await expect(call).toBeVisible(); await expect(page.getByText(DIE).first()).toBeVisible();
});
test('a new person saves for something each month, asks about a purchase, and the cost names that goal; its page says so', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click();
  await tell(page, 'Save 10,000 a month for Goa'); await expect(page.locator('.turn .voice')).toContainText('₹10,000 monthly, from Fri 1 Jan');
  await tell(page, 'Should I buy shoes for 5,000?'); await button(page, 'Yes, you may').click();
  await expect(page.getByText("₹5,000 out of January's Goa deposit")).toBeVisible();
  // A second goal: now it cannot be known, so it is asked, once.
  await tell(page, 'Save 5,000 every month for a laptop'); await expect(page.locator('.turn .voice'), 'the second goal is filed before it is asked about').toContainText('₹5,000, laptop'); await tell(page, 'Should I buy shoes for 5,000?'); await expect(page.getByText('Which one gives way?')).toBeVisible();
  await button(page, 'Laptop').click(); await expect(page.getByText("₹5,000 out of January's Laptop deposit")).toBeVisible(); await expect(page.getByText('Laptop gives way from now on.')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/track/goals'; }); await page.getByRole('link', { name: /^Goa / }).click(); await page.getByRole('link', { name: 'Goa', exact: true }).click(); await expect(page.getByText('comes out of the next deposit for Laptop')).toBeVisible();
  await button(page, 'Let this one give way').click(); await expect(page.locator('p.hidden[role="status"]'), 'what is true now is read aloud').toHaveText('Goa gives way from now on.'); await expect(page.getByText('comes out of the next deposit here')).toBeVisible(); await button(page, 'Undo').click(); await expect(page.getByText('comes out of the next deposit for Laptop')).toBeVisible();
});
test('after a yes the sentence is read where it stands', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, HARD);
  await button(page, 'Yes, you may').click(); await expect(page.getByText('Now in your Vidura')).toBeVisible(); await expect(page.locator('.turn .said')).toHaveText(HARD); await expect(filed(page)).toContainText('landlord about the heating');
});

test('on an iPhone in Safari the Home Screen is offered after the first useful thing, with its reason, and once', async ({ browser }) => {
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
  const context = await browser.newContext({ userAgent: IPHONE, viewport: { width: 390, height: 844 }, baseURL: SITE, locale: 'en-IN', timezoneId: 'Asia/Kolkata' }), page = await context.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: false }));
  const offer = page.getByText('Home Screen', { exact: false });
  await page.goto('/?demo=new'); await expect(button(page, 'Madam')).toBeVisible(); await expect(offer).toHaveCount(0); await button(page, 'Madam').click(); await expect(offer).toHaveCount(0);
  await tell(page, 'Paid 600 for dinner'); await expect(offer).toContainText('seven days'); await expect(offer).toContainText('starts empty');
  await button(page, 'Show me how').click(); await expect(page.locator('.offer')).toContainText('Press Share, then Add to Home Screen.');
  // Waits for the quiet line as well, so that a second voice cannot slip by before it speaks.
  const aloud = page.getByRole('status').filter({ hasText: 'Press Share, then Add to Home Screen.' });
  await expect(page.locator('p.hidden[role="status"]')).toContainText('Press Share'); await expect(aloud, 'a screen reader is told once').toHaveCount(1);
  await tell(page, 'Paid 80 for tea'); await expect(page.locator('.turn .voice')).toContainText('₹80'); await expect(button(page, 'Undo')).toBeVisible();
  await page.waitForTimeout(500); await expect(offer, 'an offer comes a moment after its answer, so it is given that moment').toHaveCount(0);
  await context.close();
});
test('no other browser is offered an icon', async ({ page }) => {
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, 'Paid 600 for dinner');
  await expect(page.getByText('Now in your Vidura')).toBeVisible(); await page.waitForTimeout(200); await expect(page.locator('.offer')).toHaveCount(0);
});

test('nothing of the app is shown before it is known who is there: no day, no words at the top, no bar', async ({ page }) => {
  let go = () => {}; const held = new Promise<void>((yes) => { go = yes; }); await page.route(/assets\/worker/, async (r) => { await held; await r.continue(); });
  await page.goto('/', { waitUntil: 'commit' }); await expect(page.locator('main.opening')).toBeAttached();
  await page.waitForTimeout(300); expect((await page.locator('#app').ariaSnapshot()).replace(/\s|-|main|paragraph|:|Vidura/g, ''), 'its name at most').toBe('');
  await expect(page.locator('a, button, textarea, .day')).toHaveCount(0);
  go(); await expect(page.getByRole('button', { name: 'Madam', exact: true })).toBeVisible(); await expect(page.locator('main.opening')).toHaveCount(0);
});

test('the page is there at once for somebody who has begun, also while the records are on their way, and not after everything was forgotten', async ({ browser, browserName }) => {
  test.skip(browserName === 'webkit', 'a window here is a private one, and keeps nothing');
  const context = await browser.newContext({ baseURL: SITE }), page = await context.newPage();
  await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await say(page, 'Buy a ladder by Friday');
  await page.route(/assets\/worker/, () => {}); await page.goto('/#/', { waitUntil: 'commit' }); await page.reload({ waitUntil: 'commit' });
  await expect(page.getByRole('textbox', { name: 'Tell Vidura, or ask' })).toBeVisible(); await expect(page.getByRole('link', { name: 'Tasks' })).toBeVisible();
  await context.close();
});

// The page asks once and the engine's thread after it, so that a line that breaks twice meets a try of the thread's own.
for (const lost of [2, 99]) test(`the store's program file does not come ${lost === 2 ? 'twice, and once is not enough: it is asked for again' : 'at all: the page says so, and offers to try again'}`, async ({ page }) => {
  let asked = 0; await page.route(/\.wasm$/, (r) => (++asked > lost ? r.continue() : r.abort())); const wrong: string[] = []; page.on('pageerror', (e) => wrong.push(e.message)); page.on('console', (m) => { if (/Unhandled/.test(m.text())) wrong.push(m.text()); });
  await page.goto('/');
  if (lost === 2 || await page.evaluate(() => navigator.storage.getDirectory().then(() => false, () => true))) await expect(button(page, 'Madam')).toBeVisible();   // a window that keeps nothing needs no store
  else { await expect(page.getByText('I could not open your records just now.')).toBeVisible({ timeout: 15_000 }); await expect(button(page, 'Try again')).toBeVisible(); }
  await expect.poll(() => asked, { timeout: 15_000 }).toBeGreaterThan(2); expect(wrong, 'nothing fails unheard').toEqual([]);
});
test('whoever comes back finds the way in before anything else on the first page, by eye and by keyboard', async ({ page }) => {
  await page.goto('/'); const back = button(page, 'I have used Vidura before'); await expect(back).toBeVisible();
  const [mine, first] = [(await back.boundingBox())!, (await page.getByRole('heading', { level: 1 }).boundingBox())!]; expect(mine.y + mine.height).toBeLessThanOrEqual(first.y + 1); expect(mine.height).toBeGreaterThanOrEqual(44);
  expect(await page.locator('main').evaluate((m) => (m as HTMLElement).innerText.trim().split('\n')[0])).toBe('I have used Vidura before');
});
test('the button for one’s own lock has the word for the device it is on', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'WebKit on this machine has no passkeys, and shows no such button');
  for (const [ua, words] of [['Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/146.0.0.0 Mobile Safari/537.36', 'Use my fingerprint'], ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1', 'Use my face or fingerprint'], ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/146.0.0.0 Safari/537.36', 'Use this computer’s lock']]) {
    const context = await browser.newContext({ userAgent: ua, baseURL: SITE, viewport: { width: 390, height: 844 } }), page = await context.newPage(); await page.goto('/#/enter'); await expect(button(page, words)).toBeVisible(); await context.close();
  }
});
test('somebody who writes Telugu or Tamil gets the whole page in those letters, the buttons too', async ({ page }) => {
  for (const [said, script, calls] of [['నాకు బతకాలని లేదు', /[\u0c00-\u0c7f]/, '14416'], ['சாகணும் போல இருக்கு', /[\u0b80-\u0bff]/, '14416']] as const) {
    await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, said); const call = page.locator(`.care li a[href="tel:${calls}"]`); await expect(call).toBeVisible();
    for (const x of await page.locator('.turn .voice, .care li strong, .care > p, .care > button').allInnerTexts()) expect(x).toMatch(script);
  }
});
test('a pain in the chest, now or last week, is kept like any other note: no page, no question and no number to call (#142)', async ({ page }) => {
  for (const said of ['I had chest pain last week', 'I have chest pain', 'he locked me in the room again']) { await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, said); await expect(page.locator('.turn .voice')).toContainText('I wrote that down under Notes.'); await expect(page.locator('a[href^="tel:"], .care')).toHaveCount(0); await expect(page.getByRole('button', { name: /^(?:If somebody is in danger|Yes, now)/ })).toHaveCount(0); }
});

// ---- The first page with the line and the story (#145). It is switched off (first-page.ts), so each of these turns it on for itself.
const withStory = (page: Page) => page.addInitScript(() => { localStorage.setItem('first-page', 'try'); });
test('the first page with the line: the story one tap away and shut, the three buttons above the bar, and what left it is not there', async ({ page }) => {
  await withStory(page); await page.goto('/?demo=new'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('You rule your day. Vidura counsels.'); const story = page.getByText('In the Mahabharata', { exact: false }), last = button(page, 'By my name'); await expect(story).toBeHidden();
  const top = (await page.locator('.say').boundingBox())!.y, b = (await last.boundingBox())!; expect(b.y + b.height).toBeLessThan(top); await expect(page.getByText('Your records are locked, and we can’t open them. Nothing goes to an AI before you say yes.', { exact: false })).toBeVisible();
  for (const gone of ['software that uses AI', '18 and over', 'early version', 'I keep track of things']) await expect(page.locator('main')).not.toContainText(gone);
  await page.getByText('Why this name?').click(); await expect(story).toBeVisible(); await page.getByText('Why this name?').click(); await expect(story).toBeHidden(); await expect(page.getByRole('link', { name: 'Privacy, in plain words' })).toHaveAttribute('href', './privacy'); await expect(button(page, 'I have used Vidura before')).toBeVisible();
  await last.click(); await expect(bar(page)).toBeFocused();
});
test('in a window that keeps nothing the first page does not say that anything is locked', async ({ page, browserName }) => {
  await withStory(page); if (browserName === 'chromium') await page.route(/assets\/worker[^/]*\.js$/, async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: `Object.defineProperty(StorageManager.prototype, 'getDirectory', { value: async () => { throw new DOMException('no', 'SecurityError'); } });\n${await got.text()}` }); });   // WebKit's window here is such a one by itself
  await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('You rule your day. Vidura counsels.'); await expect(page.getByText('This window keeps nothing after you close it. Nothing goes to an AI before you say yes.', { exact: false })).toBeVisible(); await expect(page.locator('main')).not.toContainText('are locked');
});
test('without an invite: for adults and an early version, once, under the first answer, and never beside a hard moment', async ({ page }) => {
  const line = page.getByText('For adults. An early version.', { exact: false }); await withStory(page); await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, DIE); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(line).toHaveCount(0);
  await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, 'Paid 600 for dinner'); await expect(line).toBeVisible(); await expect(page.getByRole('link', { name: 'What it cannot do yet, and the terms' })).toHaveAttribute('href', './early'); await tell(page, 'Buy milk'); await expect(page.locator('.turn .said')).toHaveText('Buy milk'); await page.waitForTimeout(600); await expect(line).toHaveCount(0);   // after the time it takes to look up whether it was said
  await page.evaluate(() => { location.hash = '#/you'; }); await expect(page.getByText('Vidura is software that uses AI. It is for adults, 18 and over.')).toBeVisible();
});
test('until it is switched on nobody sees any of it', async ({ page }) => { await page.goto('/?demo=new'); await expect(button(page, 'Madam')).toBeVisible(); await expect(page.locator('main')).not.toContainText('You rule your day'); await button(page, 'Madam').click(); await tell(page, 'Paid 600 for dinner'); await expect(page.locator('main')).not.toContainText('For adults.'); });


// The page of an invite. There is no server here: what is asked of one is counted, and nothing answers.
const noAnswer = async (page: Page) => { const asked: string[] = []; await page.route('**/v1/**', (r) => { asked.push(r.request().url()); return r.abort(); }); return asked; };
test('an invite is not used before the yes: the page says for whom Vidura is, "Not now" keeps it behind the initial, and there it is used @anywhere', async ({ page, browserName }) => {
  const asked = await noAnswer(page), offered = page.getByRole('button', { name: /^You have an invite\. ?Not used yet/ }); await withStory(page); await page.goto('/i#ABCDEFGHJK'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('You have an invite.'); expect(new URL(page.url()).pathname + new URL(page.url()).hash, 'the secret has left the address').toBe('/');
  for (const x of ['Vidura is for adults, 18 and over.', 'This is an early version. Please do not rely on it alone.', 'With the invite, a locked copy of your records is kept on our server, so that your other devices can have them. We can’t open it.']) await expect(page.locator('main')).toContainText(x);
  await expect(page.getByRole('link', { name: 'What it cannot do yet, and the terms' })).toHaveAttribute('href', './early'); await expect(page.getByRole('link', { name: 'Privacy, in plain words' })).toHaveAttribute('href', './privacy'); await page.waitForTimeout(800);
  await button(page, 'Not now').click(); const head = page.getByRole('heading', { level: 1 }); await expect(head).toHaveText('You rule your day. Vidura counsels.'); await expect(head).toBeFocused(); expect(asked, 'nothing was asked of a server').toEqual([]);
  await button(page, 'Madam').click(); await tell(page, 'Paid 600 for dinner'); await expect(page.locator('.turn .said')).toHaveText('Paid 600 for dinner'); await expect(page.locator('main')).not.toContainText('For adults. An early version.');   // they have read it
  if (browserName !== 'webkit') await page.reload(); await page.evaluate(() => { location.hash = '#/you'; }); await offered.click(); await expect(button(page, 'I am 18 or over. Use my invite')).toBeVisible(); await button(page, 'Not now').click(); await expect(offered).toBeVisible(); await offered.click();
  await button(page, 'I am 18 or over. Use my invite').click(); await expect(page.locator('main .voice', { hasText: /^(Your invite is kept|This window keeps nothing)/ })).toBeVisible(); if (browserName !== 'webkit') { expect(asked.length).toBeGreaterThan(0); await page.goto('/#/you'); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await page.waitForTimeout(500); await expect(offered).toHaveCount(0); }
});
test('a sentence said while an invite waits is answered, a hard one first of all, and the invite is still there', async ({ page }) => {
  await noAnswer(page); await withStory(page); await page.goto('/i#ABCDEFGHJK'); await expect(button(page, 'Not now')).toBeVisible(); await tell(page, DIE); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(page.locator('main')).not.toContainText('You have an invite.');
  await page.evaluate(() => { location.hash = '#/you'; }); await expect(page.getByRole('button', { name: /^You have an invite/ })).toBeVisible();
});
