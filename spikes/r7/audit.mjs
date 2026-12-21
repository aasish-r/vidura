// What a finger meets on the drawn screens: every link and button lower than 44 px. Run: node spikes/r7/audit.mjs
import fs from 'node:fs';
const dir = new URL('../../docs/design/screens/', import.meta.url);
const skip = /^(Map|Parts|MemoryMap|Web)/; // not part of the phone
let all = 0, low = 0; const by = {};
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.dc.html') && !skip.test(f))) {
  const t = fs.readFileSync(new URL(f, dir), 'utf8');
  for (const m of t.matchAll(/<(a|button)\b([^>]*)>([^<]*)/g)) {
    const style = (m[2].match(/style="([^"]*)"/) || [])[1] || '';
    const num = (k) => { const v = style.match(new RegExp(`(?:^|; ?)${k}: (\\d+)px`)); return v ? +v[1] : undefined; };
    const line = num('line-height') ?? (num('font-size') ?? 15) * 1.21;
    const h = num('height') ?? 2 * (num('padding') ?? 0) + line;
    const nested = !num('height') && num('padding') === undefined; // plain text link: its row decides
    all++;
    if (h < 44) { low++; const k = nested ? 'text link inside a row' : `${Math.round(h)} px`; (by[k] ??= new Set()).add(f.slice(0, -8)); }
  }
}
console.log(`${all} links and buttons, ${low} lower than 44 px`);
for (const [k, v] of Object.entries(by)) console.log(k.padEnd(24), v.size, 'screens:', [...v].slice(0, 9).join(', '));
