// What a branch has changed against `main`, for the checks that ask only about that.
import { execFileSync } from 'node:child_process';

/** Every file that differs from the commit where this branch left `ref`, what is not committed yet too. Undefined when that commit is not known here: then nobody may say "nothing changed". */
export function changed(root: string, ref = 'origin/main'): { base: string; files: string[] } | undefined {
  const git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    const base = git('merge-base', ref, 'HEAD').trim(), names = (s: string) => s.split('\0').filter(Boolean);
    return { base, files: [...new Set([...names(git('diff', '--name-only', '--no-renames', '-z', base)), ...names(git('ls-files', '--others', '--exclude-standard', '-z'))])] };
  } catch { return undefined; }
}
/** The planted faults that stand on a changed file, or whose test does. On 25 December one went blind in a commit that had changed its test's file and not its own. */
export const near = <B>(faults: B[], files: string[], places: (b: B) => string[]): B[] => { const set = new Set(files); return faults.filter((b) => places(b).some((f) => set.has(f))); };
/** `--since origin/main` on a list of planted faults: those that stand on what this branch has changed. With `--count` behind it only how many. Nothing when it was not asked for. Whoever finds none is told so, and that is no red. */
export function pick<B>(root: string, faults: B[], places: (b: B) => string[], args: string[] = process.argv.slice(2)): B[] | undefined {
  if (args[0] !== '--since') return undefined;
  const c = changed(root, args[1]); if (!c) throw new Error(`${args[1] ?? 'origin/main'} is not known here: git fetch origin main`);
  const list = near(faults, c.files, places); if (args[2] === '--count') { console.log(list.length); process.exit(0); }
  console.log(`${list.length} of ${faults.length} stand on what has changed since ${c.base.slice(0, 8)}`); if (!list.length) process.exit(0); return list;
}
