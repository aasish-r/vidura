// Only on this branch, for a question of the LEAD: several versions of the app, built and then measured in turn on one machine. It judges nothing.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const VERSIONS = '66b1d9f5e44dc3513c3d328a5110b34dec2eb578 b7f1d8852807969c2139b9da88ca304c9b5b129a'.split(' '), ROUNDS = '15', here = import.meta.dirname, root = path.resolve(here, '../../../..'), web = path.join(root, 'apps/web');
const keep = readFileSync(path.join(here, 'compare.mjs')), go = (c, a, cwd = root) => execFileSync(c, a, { cwd, stdio: 'inherit' }), out = (c) => `/tmp/builds/${c.slice(0, 8)}`;
for (const c of VERSIONS) { go('git', ['fetch', '-q', '--depth', '1', 'https://github.com/aasish-r/vidura.git', c]); go('git', ['checkout', '-q', '-f', c]); go('npx', ['vite', 'build', '--mode', 'pictures', '--logLevel', 'error', '--outDir', out(c)], web); }
writeFileSync(path.join(here, 'compare.mjs'), keep);
execFileSync('node', ['e2e/speed/compare.mjs', ...VERSIONS.map(out)], { cwd: web, stdio: 'inherit', env: { ...process.env, N: ROUNDS } });
