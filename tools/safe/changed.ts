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
/** What decides about danger, medicines, keys and what leaves the device. Only its planted faults are asked for before a push (the lead, 27 December); all others play on `main`. By folder, or by a word in the file's name: `dose-said.ts`, `both-said.test.ts`, `Locks.kt`. */
const FOLDERS = /^(?:packages\/(?:crypto|sync)|workers|apps\/front)\/|\/screens\/keys\/|\/prompts\//;
const WORDS = new Set('care careful dying low heavy tender guard gate mask masking numbers digits secret secrets sealed seal unread unseen outward outside relay jobs reader shapes strict dose doses dosing medicine medicines tablet tablets remedy warning must twins both undone undo order rings ring ringing reminds reminders still stop taken take whose meant right key keys passkeys vault saved wire google lock locks invited invite trusted qr privacy opens envelope'.split(' '));
export const careful = (file: string): boolean => FOLDERS.test(file) || file.split('/').at(-1)!.split('.')[0].toLowerCase().split('-').some((w) => WORDS.has(w));
/** `--since origin/main` on a list of planted faults: those that stand on what this branch has changed. With `--careful` behind it only those whose file or test is `careful`. With `--count` last only how many. Nothing when it was not asked for. Whoever finds none is told so, and that is no red. */
export function pick<B>(root: string, faults: B[], places: (b: B) => string[], args: string[] = process.argv.slice(2), minds = (b: B): boolean => places(b).some(careful)): B[] | undefined {
  if (args[0] !== '--since') return undefined;
  const c = changed(root, args[1]); if (!c) throw new Error(`${args[1] ?? 'origin/main'} is not known here: git fetch origin main`);
  const list = near(faults, c.files, places).filter((b) => !args.includes('--careful') || minds(b)); if (args.at(-1) === '--count') { console.log(list.length); process.exit(0); }
  console.log(`${list.length} of ${faults.length} stand on what has changed since ${c.base.slice(0, 8)}`); if (!list.length) process.exit(0); return list;
}
