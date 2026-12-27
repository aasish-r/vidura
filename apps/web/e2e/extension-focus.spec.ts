// "What pulled you here?" in a real Chromium (#191): our page before the site, beside a tab that is open already, and never in the way.
import { ID, expect, type Rig, test, wait } from './extension-rig.ts';

const MIN = 60_000, app = (id: string, name: string) => ({ id, name, ask: 'What pulled you here?', open: `Open ${name} for 5 min`, free: `Open ${name}` });
const focus = (more: object = {}) => { const from = Date.now() - 38 * MIN, until = from + 90 * MIN; return { id: 'focus:deck', from, until, last: until, apps: [app('app:web:pull.example', 'Pull'), app('app:web:chess.example', 'Chess')], about: 'Meridian deck', left: '{n} minutes to go', why: [{ key: 'stuck', label: 'I got stuck' }, { key: 'habit', label: 'Just habit' }, { key: 'break', label: 'Need a break' }, { key: 'need', label: 'I need it for this', needs: true }], own: 'Or in your own words', back: 'Back to the deck', running: '', locked: '', done: '', ...more }; };
const begin = async (rig: Rig, more: object = {}) => { await rig.ask({ ask: 'begin' }); await rig.ask({ ask: 'focus', focus: focus(more) }); return rig.page('http://calm.example/'); };
const pulls = async (rig: Rig) => ((await rig.ask({ ask: 'pulls' })) as { pulls: Record<string, unknown>[] }).pulls.map(({ id: _, at: __, ...p }) => p);
const ASK = new RegExp(`^chrome-extension://${ID}/ask.html`);

test('our page stands before the site, goes on for five minutes to the very address, and back leads to where they were', async ({ rig }, info) => {
  const p = await begin(rig); await p.goto('http://pull.example/list?page=2#here').catch(() => {}); await expect(p).toHaveURL(ASK); await expect(p.getByRole('heading')).toHaveText('What pulled you here?'); await expect(p.locator('#about')).toHaveText('Meridian deck, 52 minutes to go');
  await p.setViewportSize({ width: 760, height: 476 }); await p.screenshot({ path: `pictures/${info.project.name}/FocusAskWeb.png` }); await p.emulateMedia({ colorScheme: 'dark' }); await p.screenshot({ path: `pictures/${info.project.name}/FocusAskWebDark.png` });
  await p.getByRole('button', { name: 'Back to the deck' }).click(); await expect(p).toHaveURL('http://calm.example/');
  await p.goto('http://pull.example/list?page=2#here').catch(() => {}); await expect(p).toHaveURL(ASK); await p.getByRole('button', { name: 'I got stuck' }).click(); await p.getByRole('textbox').fill('Waiting for Neha 🙃'); await p.getByRole('button', { name: 'Open Pull for 5 min' }).click(); await expect(p).toHaveURL('http://pull.example/list?page=2#here');
  await p.goto('http://calm.example/'); await p.goto('http://pull.example/other'); await wait(500); await expect(p, 'within the five minutes').toHaveURL('http://pull.example/other');
  await p.goto('http://chess.example/').catch(() => {}); await expect(p, 'another one is asked about').toHaveURL(ASK); await p.goto('http://calm.example/');
  expect(await pulls(rig)).toEqual([{ focus: 'focus:deck', app: 'app:web:pull.example', way: 'back' }, { focus: 'focus:deck', app: 'app:web:pull.example', why: 'stuck', own: 'Waiting for Neha 🙃', way: 'open' }, { focus: 'focus:deck', app: 'app:web:chess.example' }]);
});

test('a tab that is open already is not touched: the question opens beside it, and what stands in it is there afterwards', async ({ rig }) => {
  await rig.ask({ ask: 'begin' }); const open = await rig.page('http://pull.example/'); await open.evaluate(() => { document.title = 'half a letter'; }); const calm = await rig.page('http://calm.example/'); await rig.ask({ ask: 'focus', focus: focus() });
  const [q] = await Promise.all([rig.c.waitForEvent('page'), open.bringToFront()]); await expect(q).toHaveURL(ASK); await wait(600); expect(rig.c.pages().filter((x) => ASK.test(x.url())).length, 'one question').toBe(1);
  await Promise.all([q.waitForEvent('close'), q.getByRole('button', { name: 'Back to the deck' }).click()]); await expect.poll(() => calm.evaluate(() => document.visibilityState), 'to where they were before').toBe('visible'); expect(await open.title()).toBe('half a letter'); await expect(open).toHaveURL('http://pull.example/');
  const [r] = await Promise.all([rig.c.waitForEvent('page'), open.bringToFront()]); await r.getByRole('button', { name: 'I need it for this' }).click(); await Promise.all([r.waitForEvent('close'), r.getByRole('button', { name: 'Open Pull', exact: true }).click()]); await expect.poll(() => open.evaluate(() => document.visibilityState)).toBe('visible');
  await calm.bringToFront(); await open.bringToFront(); await wait(800); expect(rig.c.pages().some((x) => ASK.test(x.url())), 'needed for this: quiet until the end').toBe(false); expect(await open.title()).toBe('half a letter');
});

test('a link in a new tab, a site that another one sends to, and a tab opened behind', async ({ rig }) => {
  const p = await begin(rig); await p.evaluate(() => { const a = document.createElement('a'); a.href = 'http://pull.example/new'; a.target = '_blank'; a.textContent = 'new'; document.body.append(a); });
  const [n] = await Promise.all([rig.c.waitForEvent('page'), p.getByText('new').click()]); await expect(n).toHaveURL(ASK); await Promise.all([n.waitForEvent('close'), n.getByRole('button', { name: 'Back to the deck' }).click()]); await p.bringToFront();
  await p.goto('http://calm.example/to-pull').catch(() => {}); await expect(p).toHaveURL(ASK); await p.getByRole('button', { name: 'Back to the deck' }).click(); await expect(p, 'and not round in a circle').toHaveURL('http://calm.example/');
  await p.evaluate(() => { const a = document.createElement('a'); a.href = 'http://pull.example/behind'; a.textContent = 'later'; document.body.append(a); }); const [b] = await Promise.all([rig.c.waitForEvent('page'), p.getByText('later').click({ modifiers: ['ControlOrMeta'] })]); await wait(800); await expect(b, 'nobody looks at it yet').toHaveURL('http://pull.example/behind');
});

test('it stands in nobody’s way: no focus, one that is over, one of another Vidura, and a page of ours with nothing to ask', async ({ rig }) => {
  await rig.ask({ ask: 'begin' }); const p = await rig.page('http://pull.example/1'); await expect(p, 'no focus').toHaveURL('http://pull.example/1'); await p.goto('http://calm.example/');
  await rig.ask({ ask: 'focus', focus: focus({ until: Date.now() - 1000, last: Date.now() - 1000 }) }); await p.goto('http://pull.example/2'); await wait(400); await expect(p, 'one second after the end').toHaveURL('http://pull.example/2'); await p.goto('http://calm.example/');
  await rig.home.evaluate(([id, f]) => new Promise((y) => { (globalThis as unknown as { chrome: { runtime: { sendMessage(id: unknown, q: object, b: (x: unknown) => void): void } } }).chrome.runtime.sendMessage(id, { v: 1, who: 'somebody-elses-name', ask: 'focus', focus: f }, y); }), [ID, focus()] as const); await p.goto('http://pull.example/3'); await wait(400); await expect(p).toHaveURL('http://pull.example/3');
  // The page itself, reached with nothing behind it.
  await p.goto(`chrome-extension://${ID}/ask.html#to=${encodeURIComponent('http://pull.example/4')}`).catch(() => {}); await expect(p).toHaveURL('http://pull.example/4'); await p.goto(`chrome-extension://${ID}/ask.html#to=${encodeURIComponent('javascript:alert(1)')}`).catch(() => {}); await wait(400); await expect(p, 'and it leads to sites only').toHaveURL(ASK);
});
