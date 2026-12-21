import { readFileSync } from 'node:fs';
import { open } from './pdf.mjs';
import { candidates } from './passwords.mjs';
import { FACTS } from '../fixtures/facts.mjs';
const two = { ...FACTS, names: ['Meera Sample', 'M Sample', 'Meera S Arjun'], customerIds: ['99008802', '11223344', '55667788'], cardLast4: ['4321', '8765', '0009'], accounts: ['1', '2', '3'] };
for (const [who, f] of [['one bank, one card', FACTS], ['three name spellings, three banks, three cards', two]]) {
  console.log(`${who}: ${[...candidates(f)].length} candidates`);
  for (const file of ['rc4-128', 'aes-128', 'aes-256', 'own-code']) {
    const bytes = readFileSync(new URL(`../fixtures/out/${file}.pdf`, import.meta.url));
    const t = performance.now(), r = await open(bytes, f), ms = performance.now() - t;
    console.log(`  ${file.padEnd(9)} ok=${r.ok} tried=${r.tried} ${ms.toFixed(0)} ms (${(ms / r.tried).toFixed(1)} ms each) ${r.shape ?? r.reason}`);
  }
}
