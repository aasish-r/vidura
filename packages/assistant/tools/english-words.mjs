// node packages/assistant/tools/english-words.mjs <folder of the unpacked package wordlist-english 1.2.1>   writes src/english-words.ts anew. Nothing of the app runs it, and the package is none of ours.
// A Bloom filter: one bit pattern for each word. It never says no to a word that is in it, and yes to about one in twenty-five that is not. So it errs towards English, as the rule does (other-tongue.ts).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { hashes, LOANS, stem } from '../src/other-tongue.ts';

const from = process.argv[2]; if (!from) { console.error('Where is the package? npm pack wordlist-english@1.2.1, and unpack it outside the repository'); process.exit(1); }
const BYTES = 16_384, bits = new Uint8Array(BYTES), all = new Set(LOANS);
for (const level of [10, 20, 35]) for (const of of ['english', 'british', 'american']) for (const w of JSON.parse(readFileSync(path.join(from, `${of}-words-${level}.json`), 'utf8'))) if (w.length > 1) all.add(stem(w.toLowerCase()));
for (const w of all) for (const h of hashes(w, BYTES * 8)) bits[h >> 3] |= 1 << (h & 7);
writeFileSync(path.join(import.meta.dirname, '../src/english-words.ts'), `// Made by tools/english-words.mjs and not by hand: ${all.size} English words, their endings taken off, as a filter that only says "perhaps" or "no".
// From SCOWL, the word lists of Kevin Atkinson, by way of the package wordlist-english 1.2.1. Copyright 2000-2016 by Kevin Atkinson. Permission to use, copy, modify, distribute and sell these word lists, the associated scripts,
// the output created from the scripts, and its documentation for any purpose is hereby granted without fee, provided that the above copyright notice appears in all copies and that both that copyright notice and this permission notice
// appear in supporting documentation. Kevin Atkinson makes no representations about the suitability of this array for any purpose. It is provided "as is" without express or implied warranty.
export const WORDS = '${Buffer.from(bits).toString('base64')}';
`); console.log(`${all.size} words, ${BYTES} bytes`);
