// The small window behind the button of the extension: today, on this computer. It draws what lies here and asks nobody.
import { behind, openPage } from './browser.ts';
import type { Seen } from './keep.ts';
import { long, MOST, today } from './today.ts';

declare const __AT__: string;
const el = <K extends keyof HTMLElementTagNameMap>(name: K, cls: string, ...inside: (Node | string)[]) => { const e = document.createElement(name); if (cls) e.className = cls; e.append(...inside); return e; };
const id = (x: string) => document.getElementById(x)!, NAMES = { takes: 'Took your time', useful: 'Useful' };
/** The script behind it writes, and this one only asks: so there is one queue and not two. */
async function draw(what: 'seen' | 'pause' | 'on' = 'seen'): Promise<void> {
  const s = await behind<Seen>(what), d = new Date(); if (!s) return;
  const from = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), t = today(s, from, d.getTime());
  id('line').textContent = s.paused ? `Paused until ${new Date(s.paused).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}.` : t.line;
  id('groups').replaceChildren(...t.groups.map((g) => el('section', g.word, el('h2', '', `${NAMES[g.word]}, ${long(g.ms)}`), (() => {
    const ul = el('ul', ''); ul.setAttribute('role', 'list');
    for (const x of g.sites.slice(0, MOST)) { const bar = el('i', ''); bar.style.width = `${Math.max(2, (100 * x.ms) / g.ms)}%`; const track = el('span', 'bar', bar); track.setAttribute('aria-hidden', 'true'); const name = el('span', 'site', x.site); name.title = x.site; ul.append(el('li', '', name, track, el('b', '', long(x.ms)))); }
    return ul;
  })())));
  const p = id('pause'); p.hidden = !s.on; p.textContent = s.paused ? 'Go on counting' : 'Pause for an hour'; p.onclick = () => { void draw(s.paused ? 'on' : 'pause'); };
}
id('open').onclick = () => { void openPage(__AT__).then(() => { close(); }); };
void draw();
