// Is a sentence clearly in another language (#183)? The first promise is to English: none of ours may be turned away. The second is to a tablet: what is said of one in another language never reaches the rules that move a ring.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { namesOne, saysMedicine } from '../src/medicine.ts';
import { MORE_WORDS } from '../src/more-words.ts';
import { hashes, inAnother, stem } from '../src/other-tongue.ts';
import { setWords } from '../src/tongues.ts';

setWords(MORE_WORDS);      // the app fetches them before it asks (wordsFor)

const EVALS = path.resolve(import.meta.dirname, '../../../evals'), near = (t: string): boolean => saysMedicine(t) || namesOne(t);
const rows = (f: string): Record<string, unknown>[] => readFileSync(f, 'utf8').split('\n').flatMap((l) => { try { const o = JSON.parse(l) as unknown; return o && typeof o === 'object' && !Array.isArray(o) ? [o as Record<string, unknown>] : []; } catch { return []; } });
const SET = rows(path.join(EVALS, 'tongue/set.jsonl')) as { text: string; is: string; tablet?: true; note: string }[], wrong = (of: typeof SET): string[] => of.filter((x) => inAnother(x.text, !!x.tablet || near(x.text)) !== (x.is !== 'english')).map((x) => x.text);

test('no sentence of our sets that is marked as English is taken for another language', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? /recorded|trials|readers|tongue/.test(f) ? [] : walk(p) : f.endsWith('.jsonl') ? [p] : []; });
  const all = [...new Set(walk(EVALS).flatMap(rows).filter((o) => o.lang === 'en' || o.language === 'en').map((o) => String(o.text ?? o.said ?? '')))].filter((t) => t && t.length < 400);
  // Marked as English there, and in another language all the same: only the marks are wrong.
  const NOT = /goli|kha li|nigal|comprimidos|ingoiato|ich habe|avalé|pastillas|subah|ki gaadi/; assert.ok(all.length > 2000, `${all.length} were judged`);
  assert.deepEqual(all.filter((t) => inAnother(t, near(t)) && !NOT.test(t)), []);
});
test('English with something from elsewhere in it stays English, as somebody wrote it who did not know the rule', () => {
  const all = SET.filter((x) => x.is === 'english'), bad = wrong(all); assert.ok(all.length > 550); assert.ok(bad.length <= 6, bad.join('\n'));
  for (const t of ['chai 20', 'Amma physio fri 5', 'La La Land at 7', 'puja thali from the market', 'Kal Ho Naa Ho with Divya', "practise 'ich habe' and 'du hast'", 'lunch at Casa del Sol 900', '2 lakh from Das', 'telma 9pm', 'dolo refill', 'Haircut', 'Diwali']) assert.equal(inAnother(t, near(t)), false, t);
});
test('another language is seen, and best where a tablet is spoken of', () => {
  const other = SET.filter((x) => x.is !== 'english' && !x.tablet), pills = SET.filter((x) => x.tablet); assert.ok(wrong(other).length <= other.length * 0.08, `${wrong(other).length} of ${other.length}`); assert.ok(wrong(pills).length <= pills.length * 0.04, wrong(pills).join('\n'));
  for (const t of ['Telma band karo', 'Telma le li', 'Metformin nahi leni', 'ya tomé la Telma', 'Metformin absetzen', 'acha Metformin', 'टेल्मा बंद करो', 'Telma vesukunna']) assert.ok(inAnother(t, true), t);
});
test('a word that is in the filter is always found, and few that are not', () => {
  assert.equal(stem('gardens'), stem('garden')); assert.equal(new Set(hashes('breakfast', 131_072)).size, 4);
  for (const t of ['garden furniture', 'curtain hooks', 'passport photos', 'umbrella repair', 'squash racket']) assert.equal(inAnother(t), false, t); for (const t of ['mvua inanyesha', 'Fenster putzen', 'zgubiłam klucze']) assert.ok(inAnother(t), t);
});
