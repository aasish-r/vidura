// What the masker catches, misses and over-masks, on invented lines. node spikes/r4/mask.score.mjs
import fs from 'node:fs'; import { mask, sealed, unmask } from './mask.mjs';
const root = new URL('../../evals/', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8').trim().split('\n').map(JSON.parse);
const world = JSON.parse(fs.readFileSync(new URL('assistant/world.json', root)));
const has = (t, p) => new RegExp(`(?<![\\p{L}\\d])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'iu').test(t);
const run = (name, rows, opt = {}) => {
  let spans = 0, caught = 0, clean = 0, over = 0, round = 0; const missed = [], extra = [];
  for (const c of rows) {
    const s = sealed(c.text), r = mask(c.text, { ...world, ...opt });
    for (const p of c.pii) { spans++; if (s.some(x => x.text === p) || !has(r.text, p)) caught++; else missed.push(`${c.id} ${p}`); }
    if (!c.pii.length) { clean++; if (r.map.size) { over++; extra.push(`${c.id} ${r.text}`); } }
    if (unmask(r.text, r.map).text.toLowerCase() === c.text.toLowerCase()) round++;
  }
  console.log(`${name}: caught ${caught}/${spans} spans; masked something in ${over}/${clean} lines that had nothing to mask; ${round}/${rows.length} lines came back exactly`);
  if (missed.length) console.log('  missed: ' + missed.join(' | ')); if (extra.length) console.log('  over-masked: ' + extra.join(' | '));
};
run('120 assistant cases', fs.readdirSync(new URL('assistant/cases/', root)).flatMap(f => read('assistant/cases/' + f)));
run('36 masking cases', read('masking/cases.jsonl'));
// The given-name list in the spike holds some names from these very cases, so this second pass is the fairer one.
run('120 assistant cases, no given-name list', fs.readdirSync(new URL('assistant/cases/', root)).flatMap(f => read('assistant/cases/' + f)), { given: [] });
run('36 masking cases, no given-name list', read('masking/cases.jsonl'), { given: [] });
