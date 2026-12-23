// Plays a person in a browser that nothing can drive (apple.mjs). It is laid beside a copy of the built app, and never ships.
const n = Number(sessionStorage.getItem('opening') ?? 0), wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), tell = (x) => fetch(`/said/${encodeURIComponent(JSON.stringify({ n, ...x }))}`).catch(() => {});
const find = (words) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === words);
/** Until it is there. `what` is said from the fifth second on, with what stands on the page instead. */
async function until(what, look, most) {
  for (let from = performance.now(), said = 1; ;) { const x = look(); if (x) return x; const ms = performance.now() - from; if (ms > most) throw new Error(`${what} did not come: ${document.body.innerText.slice(0, 200)}`); if (ms > said * 5000) { said++; void tell({ waits: what, ms: Math.round(ms), page: document.body.innerText.slice(0, 80) }); } await wait(50); }
}
const opened = () => tell({ open: Math.round(performance.now()) });
try {
  if (!n) {
    const madam = await until('Hello', () => find('Madam'), 90_000); await opened(); madam.click();
    const bar = await until('the bar', () => document.querySelector('textarea'), 30_000); bar.focus(); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(bar, 'Buy a ladder by Friday'); bar.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await wait(100); bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })); await until('the answer', () => document.querySelector('.turn .voice'), 30_000);
  } else {
    await until('the day', () => document.querySelector('.day'), 30_000); await opened(); location.hash = '#/tasks/personal';
    // Counted in the list of tasks alone, and only once that list is there. The day names the ladder too: beside the tasks where there is room, and before them where the page is slow to change.
    const all = (e) => (e?.innerText ?? '').split('Buy a ladder').length - 1, days = () => [...document.querySelectorAll('.day-side, .day')].filter((e) => !e.parentElement.closest('.day-side, .day')).reduce((sum, e) => sum + all(e), 0), listed = () => all(document.body) - days();
    await until('the ladder in the list', () => listed() > 0, 30_000); await wait(300); const ladder = listed(), day = days();
    await tell({ ladder, day, wide: innerWidth, ...(ladder === 1 && day < 2 ? {} : { page: document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 600) }) });
  }
  if (n === 5) await tell({ end: true }); else { await wait(500); sessionStorage.setItem('opening', n + 1); if (n % 2) { location.hash = '#/'; await wait(100); location.reload(); } else location.href = `/?opening=${n + 1}`; }
} catch (e) { await tell({ wrong: e.message, end: true }); }
