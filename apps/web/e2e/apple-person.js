// Plays a person in a browser that nothing can drive (apple.mjs). It is laid beside a copy of the built app, and never ships.
const n = Number(sessionStorage.getItem('opening') ?? 0), wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), tell = (x) => fetch(`/said/${encodeURIComponent(JSON.stringify({ n, ...x }))}`).catch(() => {});
/** How many threads of the engine this page has started. One, if the browser answers. */
const threads = () => performance.getEntriesByType('resource').filter((e) => /\/worker-[\w-]+\.js$/.test(e.name)).length;
const find = (words) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === words);
/** Until it is there. `what` is said from the fifth second on, with what stands on the page instead. */
async function until(what, look, most) {
  for (let from = performance.now(), said = 1; ;) { const x = look(); if (x) return x; const ms = performance.now() - from; if (ms > most) throw new Error(`${what} did not come: ${document.body.innerText.slice(0, 200)}`); if (ms > said * 5000) { said++; void tell({ waits: what, ms: Math.round(ms), threads: threads(), page: document.body.innerText.slice(0, 80) }); } await wait(50); }
}
/** The rows of the page of tasks, by its own list. The day beside it on a wide screen, or still there on a slow phone, names what has no day too: twice on 23 December that row was taken for the first look at this page. Whether the day names it is held by packages/engine/test/first-no.test.ts. */
const ladders = () => [...document.querySelectorAll('main .groups .name, main .columns .name')].filter((x) => x.checkVisibility() && x.textContent.includes('Buy a ladder'));
/** How long the page of tasks stood there with nothing on it, by the browser's own pictures. */
const onTasks = () => document.title.startsWith('Tasks'), empty = () => { let from, most = 0, on = true; const look = () => { if (!on) return; const now = performance.now(); if (onTasks() && !document.querySelector('main .page-in')?.textContent.includes('Buy a ladder')) { from ??= now; most = now - from; } requestAnimationFrame(look); }; look(); return () => { on = false; return Math.round(most); }; };
const opened = () => tell({ open: Math.round(performance.now()), threads: threads() });
try {
  if (!n) {
    const madam = await until('Hello', () => find('Madam'), 90_000); await opened(); madam.click();
    const bar = await until('the bar', () => document.querySelector('textarea'), 30_000); bar.focus(); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(bar, 'Buy a ladder by Friday'); bar.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await wait(100); bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })); await until('the answer', () => document.querySelector('.turn .voice'), 30_000);
  } else {
    await until('the day', () => document.querySelector('.day'), 30_000); await opened(); const stood = empty(); location.hash = '#/tasks/personal';
    await until('the ladder', () => ladders().length, 30_000); await wait(300); await tell({ ladder: ladders().length, empty: stood(), page: document.body.innerText.slice(0, 200) });
  }
  if (n === 5) await tell({ end: true }); else { await wait(500); sessionStorage.setItem('opening', n + 1); if (n % 2) { location.hash = '#/'; await wait(100); location.reload(); } else location.href = `/?opening=${n + 1}`; }
} catch (e) { await tell({ wrong: e.message, end: true }); }
