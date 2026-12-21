// Draws chosen screens in the dark theme, and measures what breaks when text grows. Runs in CI (r7-preview.yml).
// It repaints the drawn screens by role, so it is a preview of the tokens and not of the product.
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const root = path.resolve(import.meta.dirname, '../..'), from = path.join(root, 'docs/design/screens'), out = path.join(root, 'preview');
const { color } = JSON.parse(await readFile(path.join(root, 'docs/design/tokens.json'), 'utf8'));
await mkdir(out, { recursive: true });

const repaint = (d) => {
  const hex = (v) => { const m = v && v.match(/^rgba?\((\d+), (\d+), (\d+)/); return m ? '#' + m.slice(1, 4).map((x) => (+x).toString(16).padStart(2, '0')).join('').toUpperCase() : null; };
  const strip = (e) => e.closest('[style*="height: 10px"]');
  const grid = (e) => e.style.position === 'absolute' && e.closest('[style*="494px"]');
  const plain = { '#15171A': 'ink', '#5B6168': 'ink2', '#1F5C4A': 'plan', '#B4541A': 'attention', '#4A5057': 'onBlockDone', '#F4F5F2': 'canvas', '#FFFFFF': 'surface', '#C9CDC6': 'edge', '#AEB4AB': 'edgeButton', '#DADDD6': 'rule', '#E0E3DC': 'track', '#DDE1DA': 'track', '#E9ECE6': 'column', '#D5DAD1': 'blockDone', '#8A9088': 'share3' };
  const todo = [];
  for (const e of document.querySelectorAll('body *')) {
    const s = e.style; if (!s) continue;
    const bg = hex(s.backgroundColor), r = s.borderRadius || '', on = {};
    let b = bg && plain[bg];
    if (bg === '#15171A') b = r.startsWith('20px 20px 4px') ? 'said' : strip(e) && !(s.width === '10px') || grid(e) || (s.height === '40px' && r === '12px') ? 'sleep' : 'action';
    if (bg === '#15171A' && (s.width === '10px' || e.parentElement.style.height === '14px')) b = 'share1';
    if (bg === '#E9ECE6' && s.height === '6px') b = 'track';
    if (bg === '#5B6168') b = strip(e) ? 'stripOwn' : grid(e) ? 'sleepAhead' : 'share2';
    if (bg === '#C9CDC6') b = strip(e) ? 'stripWork' : 'share5';
    if (bg === '#AEB4AB') b = 'share4';
    if (bg === '#FFFFFF' && s.height === '10px') b = 'stripFree';
    if (bg === '#FFFFFF' && s.height === '494px') b = 'columnToday';
    if (bg === '#1F5C4A') b = 'plan';
    if (bg === '#B4541A') b = 'attentionFill';
    if (b) on.backgroundColor = d[b];
    if (b === 'sleep' && s.height === '40px') on.boxShadow = `inset 0 0 0 1px ${d.sleepEdge}`;
    const c = hex(s.color);
    if (c) on.color = b === 'said' ? d.onSaid : b === 'sleep' ? d.onSleep : b === 'sleepAhead' ? d.onSleepAhead : b === 'attentionFill' ? d.onAttentionFill : b === 'action' ? d.onAction : d[plain[c]] ?? null;
    else if (e.tagName === 'A' && !e.closest('[style*="color: rgb(244"]')) on.color = d.ink2;
    for (const k of ['borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor']) { const v = hex(s[k]); if (v && plain[v]) on[k] = e.matches('[data-say] a, input') || s.width === '18px' ? d.field : d[plain[v]]; }
    if (/inset/.test(s.boxShadow)) on.boxShadow = `inset 0 -2px 0 ${d.ink}`;
    todo.push([e, on]);
  }
  for (const e of document.querySelectorAll('svg [fill], svg [stroke], svg[fill]')) for (const k of ['fill', 'stroke']) { const v = e.getAttribute(k)?.toUpperCase(); if (plain[v]) e.setAttribute(k, d[plain[v]]); }
  for (const [e, on] of todo) for (const k in on) if (on[k]) e.style[k] = on[k];
  document.body.style.background = d.canvas;
};
// Grow text only, the way a phone does, and count boxes whose words no longer fit.
const grow = (k) => {
  const seen = [...document.querySelectorAll('body *')].filter((e) => e.style?.fontSize || e.style?.lineHeight);
  const was = seen.map((e) => [e, parseFloat(getComputedStyle(e).fontSize), parseFloat(e.style.lineHeight)]);
  for (const [e, f, l] of was) { if (e.style.fontSize) e.style.fontSize = f * k + 'px'; if (l) e.style.lineHeight = l * k + 'px'; }
  const page = document.querySelector('[style*="844px"]'); let cut = 0;
  for (const e of document.querySelectorAll('body *')) { if (e.closest('svg') || !e.style?.height || e.style.height === '1px' || e === page) continue; if (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) cut++; }
  return { cut, pageOver: page ? page.scrollHeight - page.clientHeight : 0 };
};
const browser = await chromium.launch(), rows = [];
const open = async (n) => { const p = await browser.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(pathToFileURL(path.join(from, `${n}.dc.html`)).href, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); return p; };
for (const n of ['Main', 'Week', 'Ask', 'Lines', 'Bell', 'Tasks', 'Time', 'Body']) { const p = await open(n); await p.evaluate(repaint, color.dark); await p.screenshot({ path: path.join(out, `dark-${n}.png`) }); await p.close(); }
for (const n of (await readdir(from)).filter((f) => f.endsWith('.dc.html')).map((f) => f.slice(0, -8)).filter((n) => !/^(Map|Parts|MemoryMap|Web.*)$/.test(n))) {
  const r = [n]; for (const k of [1, 1.3, 2]) { const p = await open(n); const v = await p.evaluate(grow, k); r.push(v.cut, v.pageOver); if (k === 2 && ['Main', 'Ask'].includes(n)) await p.screenshot({ path: path.join(out, `text200-${n}.png`) }); await p.close(); }
  rows.push(r);
}
await browser.close();
await writeFile(path.join(out, 'text.json'), JSON.stringify(rows));
const sum = (i) => rows.reduce((s, r) => s + r[i], 0), hit = (i) => rows.filter((r) => r[i] > 0).length;
console.log(`${rows.length} phone screens. Boxes whose text no longer fits (screens hit): 100% ${sum(1)} (${hit(1)}), 130% ${sum(3)} (${hit(3)}), 200% ${sum(5)} (${hit(5)}). Screens taller than the phone: 100% ${hit(2)}, 130% ${hit(4)}, 200% ${hit(6)}.`);
for (const r of rows) console.log(r.join('\t'));
