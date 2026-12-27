// Writes src/india-words.ts: the words of src/india.ts as people type them in Latin letters. By them a sentence tells that it needs the table (needsIndia in src/numbers.ts). test/india.test.ts is red when this was forgotten.
import fs from 'node:fs';
import { fold } from '@vidura/core';
import { INDIA } from '../src/india.ts';

/** They mean something else when they are typed: a car is no number. The same list as in src/numbers.ts. */
const OTHERWISE = new Set('siter senti sentis costi cialis tetis cotis conti contis coter cursi corsi testi tentis trepa tripa biali bialis covis cornu iruptio curlis tetris tiris pensat cosat cesti pstis'.split(' '));
const typed = (w) => fold(w).replace(/(?<=[^aeiou])a(?=[^aeiou]+[aeiou])/g, '');
export const typedWords = () => [...new Set(Object.values(INDIA).flatMap((row) => row.split(/[ /]/)).filter((w) => w !== '-').map(typed).filter((w) => w.length > 4 && !OTHERWISE.has(w)))].sort().join(' ');
if (import.meta.main) fs.writeFileSync(new URL('../src/india-words.ts', import.meta.url), `// Made by tools/india-words.mjs from india.ts. Not written by hand.\nexport const TYPED_WORDS = '${typedWords()}';\n`);
