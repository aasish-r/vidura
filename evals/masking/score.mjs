// What the masker catches, misses and hides for nothing. node evals/masking/score.mjs [--show]
import fs from 'node:fs'; import { leaks, Mask, sealed } from '../../packages/assistant/src/mask.ts'; import { world } from '../assistant/phone.mjs';
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l)), show = process.argv.includes('--show');
const has = (t, p) => new RegExp(`(?<![\\p{L}\\d])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'iu').test(t);
const known = { people: world.people.map((p, i) => ({ id: `p${i}`, name: p.name, is: p.is })), places: world.places }; let bad = 0;
function run(name, rows) {
  let spans = 0, caught = 0, clean = 0, over = 0, exact = 0; const missed = [], extra = [];
  for (const c of rows) {
    const stop = sealed(c.text), m = new Mask(known), t = m.hide(c.text);
    for (const p of c.pii) { spans++; if (stop.some((x) => x.text.includes(p)) || !has(t, p)) caught++; else missed.push(`${c.id} ${p}`); }
    if (!c.pii.length && !c.over) { clean++; if (m.size) { over++; extra.push(`${c.id} ${t}`); } }
    if (m.show(t).text === c.text) exact++; if (!stop.length && leaks(t, known).length) { console.log(`  the last gate would stop ${c.id}: ${leaks(t, known)}`); bad++; }
  }
  if (exact < rows.length) bad++;
  console.log(`${name}: hid ${caught} of ${spans}; hid something in ${over} of ${clean} lines with nothing to hide; ${exact} of ${rows.length} came back exactly`);
  if (show) { for (const m of missed) console.log(`  missed ${m}`); for (const e of extra) console.log(`  for nothing: ${e}`); }
}
run('assistant cases', fs.readdirSync(new URL('../assistant/cases/', import.meta.url)).flatMap((f) => read(`../assistant/cases/${f}`)));
run('masking cases, seen while building', read('cases.jsonl'));
run('fresh assistant cases', read('../assistant/fresh/cases.jsonl')); run('fresh masking cases', read('fresh.jsonl'));
process.exit(bad ? 1 : 0);
