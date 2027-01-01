// The packages of another version beside ours, so that two versions can meet in one test: the one that is online, or one that is still to come.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '../../..'), made: string[] = []; process.on('exit', () => { for (const d of made) rmSync(d, { recursive: true, force: true }); });
/** The commit whose app people have. One line in docs/going-online.md says it, and whoever puts another version online changes it there. */
export const online = (): string => { const m = /^\*\*Online now:\*\* `([0-9a-f]{40})`/m.exec(readFileSync(path.join(root, 'docs/going-online.md'), 'utf8')); if (!m) throw new Error('docs/going-online.md does not say in one line which commit is online'); return m[1]; };
function fetched(commit: string): void {
  const git = (...a: string[]) => execFileSync('git', a, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  const there = () => { try { git('cat-file', '-e', `${commit}^{commit}`); return true; } catch { return false; } };
  // A runner has only the newest commit. Several tests run side by side and ask for it at once: git lets one of them in, and the others wait for what it brings (four planted faults were said to be stale on 1 January 2027).
  for (let n = 1; !there(); n++) try { git('fetch', '--quiet', '--no-tags', '--depth', '1', 'origin', commit); } catch (e) { if (n === 20 || !/\.lock/.test(String((e as { stderr?: unknown }).stderr ?? e))) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500 * (1 + n % 3)); }
}
export interface Version { engine: typeof import('../src/host.ts'); core: typeof import('@vidura/core'); at: string }
/** `from`: a commit, or `here` for the files as they lie here. `change`: lines that are otherwise in it, each of which must be there once. */
export async function version(from: string, change: [file: string, find: string, put: string][] = []): Promise<Version> {
  const at = mkdtempSync(path.join(tmpdir(), 'version-')); made.push(at);
  if (from === 'here') cpSync(path.join(root, 'packages'), path.join(at, 'packages'), { recursive: true, filter: (f) => !/node_modules|packages\/\w+\/(test|e2e|tools)(\/|$)/.test(f.slice(root.length)) });
  else { fetched(from); execFileSync('tar', ['-x', '-C', at], { input: execFileSync('git', ['archive', from, 'packages'], { cwd: root, maxBuffer: 2 ** 30 }) }); }
  for (const [file, find, put] of change) { const f = path.join(at, file), s = readFileSync(f, 'utf8'); if (s.split(find).length !== 2) throw new Error(`${file} has not once: ${find}`); writeFileSync(f, s.replace(find, () => put)); }
  // Everything from outside is what lies here. Only our own packages are of that version.
  const mods = path.join(root, 'node_modules'); mkdirSync(path.join(at, 'node_modules/@vidura'), { recursive: true });
  for (const d of readdirSync(mods)) if (d !== '@vidura' && !d.startsWith('.')) symlinkSync(path.join(mods, d), path.join(at, 'node_modules', d));
  for (const d of readdirSync(path.join(at, 'packages'))) if (existsSync(path.join(at, 'packages', d, 'package.json'))) symlinkSync(path.join(at, 'packages', d), path.join(at, 'node_modules/@vidura', d));
  const load = (f: string): Promise<never> => import(pathToFileURL(path.join(at, 'packages', f)).href) as Promise<never>;
  return { engine: await load('engine/src/host.ts'), core: await load('core/src/index.ts'), at };
}
