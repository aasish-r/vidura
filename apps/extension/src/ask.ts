// The page before the site. It stands in the way of nothing: without a question, without an answer from the script behind it, or after a mistake of ours it goes on by itself to where the person wanted to go.
import { behind } from './browser.ts';
import type { Question } from './pull.ts';
import { siteOf } from './site.ts';

const at = new URLSearchParams(location.hash.slice(1)), to = at.get('to') ?? '', beside = Number(at.get('beside')) || undefined, id = (x: string) => document.getElementById(x)!;
/** On to the site: here, or back in the tab where it is open already. */
async function on(): Promise<void> { if (beside !== undefined && await behind<boolean>({ ask: 'show', tab: beside })) { close(); return; } if (siteOf(to)) location.replace(to); }
/** Away from it: to the page before, or to another tab. */
async function back(): Promise<void> { await behind({ ask: 'away', tab: beside }); if (beside !== undefined) close(); }

function draw(q: Question): void {
  const minutes = q.until === undefined ? undefined : Math.max(0, Math.ceil((q.until - Date.now()) / 60_000)); let why: string | undefined;
  const own = id('own') as HTMLInputElement, go = id('on'), say = () => { go.textContent = q.why.some((w) => w.key === why && w.needs) ? q.free : q.open; for (const b of id('why').children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.key === why)); };
  id('about').textContent = minutes === undefined ? q.about : `${q.about}, ${(minutes === 1 ? q.left.replace('minutes', 'minute') : q.left).replace('{n}', String(minutes))}`; id('what').textContent = q.ask; own.placeholder = q.own; own.setAttribute('aria-label', q.own); id('back').textContent = q.back;
  // Pressed twice it is taken back. Neither way needs an answer.
  id('why').replaceChildren(...q.why.map((w) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = w.label; b.dataset.key = w.key; b.onclick = () => { why = why === w.key ? undefined : w.key; say(); }; return b; }));
  const went = async (way: 'back' | 'open') => { await behind({ ask: 'answered', answer: { id: q.id, ...(why ? { why } : {}), ...(own.value.trim() ? { own: own.value } : {}), way } }).catch(() => {}); await (way === 'open' ? on() : back()); };
  go.onclick = () => { void went('open'); }; (id('ask') as HTMLFormElement).onsubmit = (e) => { e.preventDefault(); void went('back'); }; say(); id('ask').hidden = false; document.title = `${siteOf(to) ?? ''} is waiting`;
}
const late = new Promise<undefined>((y) => { setTimeout(y, 2000, undefined); });
void (async () => { const q = await Promise.race([behind<Question>({ ask: 'question', site: siteOf(to) }), late]).catch(() => undefined); if (q) try { draw(q); return; } catch { /* then it goes on */ } await on(); })();
