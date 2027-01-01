// Page tests on several machines, dealt out by the time each took and not by how many there are (deal.ts).
//   node tools/safe/pages.ts pages 2/5 [what stands behind `playwright test`]       all pages in Chromium, in each look; a piece is one file in one look
//   node tools/safe/pages.ts world 1/4                                              the walks with a server; a piece is one walk
// Playwright itself says which tests there are, and is handed the list of those to play. Were one lost on the way, the count would not fit, and that is red.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { dealt } from './deal.ts';

const web = path.resolve(import.meta.dirname, '../../apps/web');
export const KINDS = { pages: { config: 'e2e/playwright.config.ts', more: ['--project', 'chromium-*'] }, world: { config: 'e2e/world/world.config.ts', more: ['--project', 'chromium'] } } as const;
export type Kind = keyof typeof KINDS;
export interface Listed { line: string; piece: string }
/** What `--list` says, and which piece each test belongs to. The place in the file is no part of a name: it moves with every line above it. */
export function listed(kind: Kind, said: string): Listed[] {
  const all = said.split('\n').map((l) => /^\s+(\[(.+?)\] › (.+?):\d+:\d+ › (.*))$/.exec(l)).filter((m) => m !== null).map((m) => ({ line: m[1], piece: kind === 'pages' ? `${m[2]} ${m[3]}` : `${m[3]} ${m[4]}` })), total = /^Total: (\d+) tests?/m.exec(said)?.[1];
  if (!all.length || all.length !== Number(total)) throw new Error(`Playwright names ${total ?? 'no'} tests, and ${all.length} can be read`); return all;
}
export function mine(kind: Kind, all: Listed[], part: string): string[] { const has = new Set(dealt(kind, [...new Set(all.map((t) => t.piece))], part)); return all.filter((t) => has.has(t.piece)).map((t) => t.line); }

if (import.meta.main) {
  const [kind, part, ...rest] = process.argv.slice(2), k = KINDS[kind as Kind]; if (!k || !part) { console.error('node tools/safe/pages.ts pages|world 2/5'); process.exit(2); }
  const run = (a: string[], quiet: boolean) => spawnSync('npx', ['playwright', 'test', '-c', k.config, ...a], { cwd: web, encoding: 'utf8', maxBuffer: 1 << 28, stdio: quiet ? ['ignore', 'pipe', 'inherit'] : 'inherit' });
  const all = listed(kind as Kind, run([...k.more, '--list'], true).stdout), lines = mine(kind as Kind, all, part); if (!lines.length) { console.log('No test is in this share, so nothing was tested'); process.exit(1); }
  const list = path.join(mkdtempSync(path.join(tmpdir(), 'pages-')), 'list.txt'); writeFileSync(list, `${lines.join('\n')}\n`);
  const taken = listed(kind as Kind, run(['--test-list', list, '--list'], true).stdout).length; if (taken !== lines.length) { console.log(`Playwright takes ${taken} of the ${lines.length} tests of this share`); process.exit(1); }
  console.log(`${lines.length} of ${all.length} tests, share ${part}`); process.exit(run(['--test-list', list, ...rest], false).status ?? 1);
}
