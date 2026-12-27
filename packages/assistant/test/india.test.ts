// The table of India is a file of its own that comes when a sentence needs it (src/india.ts, src/numbers.ts; decision 135). Nothing may read a sentence that needs it without it.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { amountsIn, parseAmount } from '../src/amounts.ts';
import { INDIA } from '../src/india.ts';
import { TYPED_WORDS } from '../src/india-words.ts';
import { Mask, sealed } from '../src/mask.ts';
import { digitWord, fillIndia, known, lacksIndia, needsIndia, NoTable, odd, rows, setIndia, worth } from '../src/numbers.ts';
// @ts-expect-error: a plain script
import { typedWords } from '../tools/india-words.mjs';

afterEach(() => { setIndia(INDIA); });
const hide = (s: string) => new Mask({ people: [], places: [] }).hide(s), all = Object.values(INDIA).flatMap((r) => r.split(' ')).filter((w) => w !== '-');
test('the words by which a sentence tells that it needs the table are made from the table, none forgotten', () => {
  assert.equal(TYPED_WORDS, typedWords(), 'run: node packages/assistant/tools/india-words.mjs'); assert.ok(all.length > 600); for (const w of all) assert.ok(needsIndia(`x ${w} y`), w);
  const keys = new Set(TYPED_WORDS.split(' ')); assert.ok(keys.size > 300); for (const w of ['ekvis', 'panchvis', 'panchavees', 'ippattondu', 'muvatteradu', 'Ippattaidu']) assert.ok(needsIndia(`otp ${w}`), w);
});
test('without the table no rule about numbers reads such a sentence: each stops by name', () => {
  setIndia(undefined);
  for (const w of [...all, 'ekvis', 'Panchvis', 'ippattondu']) for (const f of [odd, rows, worth, known, digitWord, sealed, hide, amountsIn, parseAmount]) assert.throws(() => f(`${w}`), NoTable, `${f.name} ${w}`);
  assert.throws(() => sealed('otp ekvis panchvis'), NoTable); assert.equal(lacksIndia('Lunch 400'), false); assert.equal(sealed('my card is 4111 1111 1111 1111').length, 1);
});
test('a sentence that does not need it is read the same with it and without it', () => {
  const said = new Set<string>(), walk = (d: URL): void => { for (const f of readdirSync(d, { withFileTypes: true })) { if (f.isDirectory()) { if (!/^(?:trials|recorded)$/.test(f.name)) walk(new URL(`${f.name}/`, d)); } else if (f.name.endsWith('.jsonl')) for (const l of readFileSync(new URL(f.name, d), 'utf8').split('\n')) { const m = /"text":\s*("(?:[^"\\]|\\.)*")/.exec(l); if (m) said.add(JSON.parse(m[1]) as string); } } }; walk(new URL('../../../evals/', import.meta.url));
  const free = [...said].filter((s) => !needsIndia(s)), look = () => free.map((s) => JSON.stringify([hide(s), sealed(s), amountsIn(s)])); assert.ok(free.length > 1500, String(free.length));
  const having = look(); setIndia(undefined); const without = look(); free.forEach((s, i) => { assert.equal(without[i], having[i], s); });
});
test('it comes, and everything is made anew with it', async () => {
  setIndia(undefined); assert.equal(hide('note 482 people'), hide('note 482 people')); assert.equal(worth('dos mil')?.n, 2000); assert.ok(lacksIndia('otp ekvis panchvis')); await fillIndia(); assert.equal(lacksIndia('otp ekvis panchvis'), false); assert.ok(sealed('otp ekvis panchvis').length); assert.equal(parseAmount('ekvis hajar')?.minor, 2_100_000);
});
