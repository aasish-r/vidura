// A picture of every screen in every look. While there: nothing is wider than the page, nothing is fetched from
// elsewhere, nothing is refused by the page's own policy, and axe finds nothing serious.
import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Page } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { FIRST, FIRST_LAPTOP } from './first.ts';
import { grow, isBig, LAPTOP as MAIN_LAPTOP, open, PHONE as MAIN } from './screens.ts';
import { TRACK, TRACK_LAPTOP } from './track.ts';
import { YOU, YOU_LAPTOP } from './you.ts';
import { SITE } from './port.ts';

const PHONE = [...MAIN, ...FIRST, ...TRACK, ...YOU], LAPTOP = [...MAIN_LAPTOP, ...FIRST_LAPTOP, ...TRACK_LAPTOP, ...YOU_LAPTOP];
const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });

/** Anything whose right edge is off the page, unless it sits in a stretch that is meant to scroll sideways or is only heard. */
const tooWide = (page: Page) => page.evaluate(() => {
  const width = document.documentElement.clientWidth, out: string[] = [];
  if (document.documentElement.scrollWidth > width) out.push(`the page is ${document.documentElement.scrollWidth} wide`);
  for (const e of document.querySelectorAll<HTMLElement>('body *')) {
    if (e.closest('.hidden, .lane-row, svg') || e.matches('.week-now, .ring input, .block a, .can-del > .row-del')) continue;   // "Delete" waits beyond the end of its row until the row is drawn aside: the row scrolls, and the page does not (delete.spec.ts). A block cuts a long name, and the day under it says it whole
    const box = e.getBoundingClientRect(), row = e.closest('.sub-words.chips');
    // The tags on the page of tasks are one row that a finger pushes aside (takes.spec.ts). The row itself stays on the page, and each of its words fits it whole.
    if (row && e !== row) { if (box.width > row.clientWidth) out.push(`too wide for its row: ${e.textContent}`); continue; }
    if (box.width && (box.right > width + 1 || box.left < -1)) out.push(`${e.tagName}.${e.className} ${Math.round(box.left)} to ${Math.round(box.right)}`);
    // Words that are cut: a box that holds text and hides what does not fit.
    const style = getComputedStyle(e);
    if (style.overflowY === 'hidden' && e.scrollHeight > e.clientHeight + 2 && e.textContent && !e.closest('.block')) out.push(`cut: ${e.className}: ${e.textContent.slice(0, 40)}`);
  }
  // The name of a target that leaves the card its line is drawn on.
  for (const e of document.querySelectorAll('.chart .goal-text')) { const own = e.getBoundingClientRect(), card = e.closest('.chart')!.getBoundingClientRect(); if (own.right > card.right || own.left < card.left) out.push(`out of its card: ${e.textContent} ${Math.round(own.right)} of ${Math.round(card.right)}`); }
  // A name in the timetable shows whole lines only: a line is all there, or it is not there. A word that goes on past the edge ends in dots.
  for (const name of document.querySelectorAll<HTMLElement>('.timetable .name')) {
    const block = name.closest('.block')!.getBoundingClientRect(), box = name.getBoundingClientRect(), all = document.createRange(); if (!box.width || name.closest('.hidden')) continue;
    all.selectNodeContents(name);
    const end = Math.min(box.bottom, block.bottom), lines = [...all.getClientRects()];
    if (lines.some((l) => l.top < end - 2 && l.bottom > end + 1) || !lines.some((l) => l.bottom <= end + 1)) out.push(`half a line: ${name.textContent}`);
    if (name.scrollWidth > name.clientWidth + 1 && getComputedStyle(name).textOverflow !== 'ellipsis') out.push(`cut at the side: ${name.textContent}`);
  }
  // Words that run out of their own box, over what stands beside them.
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    let box = n.parentElement!;
    while (getComputedStyle(box).display === 'inline') box = box.parentElement!;
    if (!n.textContent!.trim() || box.closest('.hidden, .lane-row, .timetable, svg, details:not([open]) > :not(summary)') || getComputedStyle(box).textOverflow === 'ellipsis') continue;   // an ellipsis says that there is more, and a tap shows it
    range.selectNodeContents(n);
    const words = range.getBoundingClientRect(), own = box.getBoundingClientRect();
    if (words.right > own.right + 2) out.push(`out of its box: ${box.className}: ${n.textContent!.slice(0, 40)}`);
  }
  return out;
});

/** Whatever can be tapped and is lower than a finger needs, or narrower than 24 px: the four words at the top are drawn 27 to 42 wide. From
 *  its middle the page is asked how far it can be hit, so an area that is larger than what is drawn counts. What a bar covers is not asked about. */
const tooSmall = (page: Page) => page.evaluate(() => {
  const out: string[] = [], FAR = 44, over = [...document.querySelectorAll('.say, .top-bar, .back-bar, main .date')];
  for (const e of document.querySelectorAll<HTMLElement>('a[href], button, summary, select, input, textarea')) {
    if (e.closest('.placed')) continue;                            // the planned week is drawn with rows of 40, so that its question is in sight
    const bars = over.filter((b) => !b.contains(e)).map((b) => b.getBoundingClientRect());
    // Words over two lines are two boxes, and each is tapped by itself. A checkbox lies over its ring, and its label can be tapped too.
    for (const box of e.getClientRects()) {
      const x = box.left + box.width / 2, y = box.top + box.height / 2;
      const hits = (dx: number, dy: number) => { const at = document.elementFromPoint(x + dx, y + dy); return !!at && (e.contains(at) || !!at.closest('label')?.contains(e)); };
      if (!hits(0, 0) || y < FAR && scrollY > 0 || y > innerHeight - FAR || bars.some((b) => b.bottom > y - FAR && b.top < y + FAR)) continue;
      const reach = (dx: number, dy: number) => { let n = 0; while (n < FAR && hits(dx * (n + 1), dy * (n + 1))) n++; return n; };
      const high = reach(0, -1) + reach(0, 1) + 1, wide = reach(-1, 0) + reach(1, 0) + 1;
      if (high < 43 || wide < 24) out.push(`${e.tagName}.${e.className} ${wide}x${high}: ${(e.ariaLabel ?? e.textContent ?? '').slice(0, 40)}`);
    }
  }
  return out;
});

/** How much of the page's end stays behind the say bar when the page is scrolled as far as it goes. */
const behindBar = (page: Page) => page.evaluate(() => {
  const say = document.querySelector('.say:not(.open)'), end = document.querySelector('main .page-in');
  if (!say || !end) return 0;
  window.scrollTo(0, document.documentElement.scrollHeight);
  return Math.max(0, Math.round(end.getBoundingClientRect().bottom - say.getBoundingClientRect().top));
});

/** Without this, a picture of "large text" could show usual text and pass. A line of text is 20 px high at the usual size. */
const lineHeight = (page: Page) => page.evaluate(() => document.querySelector<HTMLElement>('.probe')!.offsetHeight);
const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze())
  .violations.map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')}`);

for (const s of [...PHONE, ...LAPTOP]) {
  test(s.name, async ({ page, look: which }, info) => {
    test.skip(LAPTOP.includes(s) !== (which === 'laptop'), 'drawn for the other size');
    if (isBig(which)) await grow(page, which);
    const outside: string[] = [], refused: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith(`${SITE}/`)) outside.push(r.url()); });
    page.on('console', (m) => { if (m.type() === 'error') refused.push(m.text()); });
    page.on('pageerror', (e) => refused.push(e.message));
    await open(page, s);
    // Before the picture: to take one in WebKit, Playwright adds a style tag of its own, and the page's policy refuses it.
    expect.soft(refused, 'no error in the page').toEqual([]);
    if (isBig(which)) expect(await lineHeight(page), 'the text really is large').toBeGreaterThanOrEqual(38);
    await page.screenshot({ path: `pictures/${info.project.name}/${s.name}.png` });
    expect.soft(await tooWide(page), 'nothing wider than the page, no words cut').toEqual([]);
    expect.soft(await axe(page), 'axe').toEqual([]);
    if (which === 'light' || which === 'narrow') expect.soft(await tooSmall(page), 'nothing smaller than a finger').toEqual([]);
    expect.soft(await behindBar(page), 'the end of the page stands above the bar').toBe(0);
    expect.soft(outside, 'nothing fetched from elsewhere').toEqual([]);
  });
}

test('Parts', async ({ page, look: which }, info) => {
  test.skip(which === 'laptop');
  if (isBig(which)) await grow(page, which);
  await page.goto('/parts.html');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `pictures/${info.project.name}/Parts.png`, fullPage: true });
  expect.soft(await tooWide(page)).toEqual([]);
  expect.soft(await axe(page)).toEqual([]);
});

// It has no script, so nothing on it can say that it is ready, and nothing needs to.
for (const [name, at] of [['Privacy', '/privacy'], ['Early', '/early']] as const) test(name, async ({ page, look: which }, info) => {
  if (isBig(which)) await grow(page, which);
  const outside: string[] = [], refused: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith(`${SITE}/`)) outside.push(r.url()); });
  page.on('console', (m) => { if (m.type() === 'error') refused.push(m.text()); });
  await page.goto(at);
  await page.evaluate(() => document.fonts.ready);
  expect.soft(refused).toEqual([]);
  await page.screenshot({ path: `pictures/${info.project.name}/${name}.png`, fullPage: true });
  expect.soft(await tooWide(page)).toEqual([]);
  expect.soft(await axe(page)).toEqual([]);
  expect.soft(outside, 'nothing fetched from elsewhere').toEqual([]);
});
