// Writes src/india-words.ts: the words of src/india.ts as people type them in Latin letters. By them a sentence tells that it needs the table (needsIndia in src/numbers.ts). test/india.test.ts is red when this was forgotten.
import fs from 'node:fs';
import { typedWords } from '../src/numbers.ts';
fs.writeFileSync(new URL('../src/india-words.ts', import.meta.url), `// Made by tools/india-words.mjs from india.ts. Not written by hand.\nexport const TYPED_WORDS = '${typedWords()}';\n`);
