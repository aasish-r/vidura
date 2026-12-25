// node e2e/apple.mjs safari|ios   The built app, as people get it, in Safari on the Mac and in the simulated iPhone. Nothing drives them: a script beside the page plays the person and says what it saw.
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { quiet, STILL, visit } from '../../../packages/engine/e2e/apple-open.mjs';
import { site } from './site.ts';

const on = process.argv[2], home = mkdtempSync(path.join(tmpdir(), 'apple-')), page = path.join(home, 'index.html'), calm = quiet(), OPENINGS = 6;
cpSync(path.resolve(import.meta.dirname, '../dist'), home, { recursive: true }); cpSync(path.join(import.meta.dirname, 'apple-person.js'), path.join(home, 'apple-person.js'));
writeFileSync(page, readFileSync(page, 'utf8').replace('</body>', '<script type="module" src="./apple-person.js"></script></body>'));
const s = await site(home), told = []; let taken = 0, failed = 0;
const say = (ok, name, note = '') => { if (!ok) failed++; process.stdout.write(`${ok ? 'ok   ' : 'FAIL '} ${name}${note ? ` · ${note}` : ''}\n`); };
/** What the person says stands in the address that is asked for, so the site needs no ear of its own. */
const listen = () => { for (; taken < s.asked.length; taken++) { const x = s.asked[taken]; if (x.startsWith('/said/')) told.push(JSON.parse(decodeURIComponent(x.slice(6)))); else calm.heard(); } };
await visit(on, `${s.at}/`, () => { listen(); return told.length; });
for (let i = 0; ; i++) {
  await new Promise((r) => { setTimeout(r, 500); }); listen(); const last = told.at(-1);
  if (last?.end) break; if (i > 600) { say(false, 'it went through every opening', `the last word: ${JSON.stringify(last)}`); break; }
  if (last?.waits && calm.seconds >= STILL) { say(false, `opening ${last.n} stands still`, `nothing was asked for in ${STILL} seconds: ${JSON.stringify(last)}`); break; }
}
process.stdout.write(`${on}, the built app\n`); for (const x of told) if (x.waits) process.stdout.write(`      opening ${x.n} waits for ${x.waits}, ${(x.ms / 1000).toFixed(1)} s, threads: ${x.threads}\n`); for (const x of told) if (x.wrong) say(false, `opening ${x.n}`, x.wrong);
const open = told.filter((x) => x.open); say(open.length === OPENINGS, 'opened, answered, left and opened again', open.map((x) => `${x.open} ms${x.threads > 1 ? ` with ${x.threads} threads` : ''}`).join(', '));
const seen = told.filter((x) => x.ladder !== undefined), off = seen.find((x) => x.ladder !== 1);
say(seen.length === OPENINGS - 1 && !off, 'what was said is there once, each time', seen.length === OPENINGS - 1 && !off ? '' : `${seen.map((x) => x.ladder).join(', ')} times${off ? `, and on the page stood: ${JSON.stringify(off.page)}` : ''}`); process.stdout.write(`      the page of tasks stood empty for ${seen.map((x) => `${x.empty} ms`).join(', ')}\n`); rmSync(home, { recursive: true, force: true }); await s.close(); process.exit(failed ? 1 : 0);
